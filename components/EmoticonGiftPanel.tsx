"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GuardianGate } from "@/components/GuardianGate";
import {
  createEmoticonGiftCheckoutAction,
  type EmoticonPlan,
} from "@/app/emoticons/checkout-actions";
import {
  saveEmoticonGiftSendIntent,
  type EmoticonGiftSendMethod,
} from "@/lib/emoticon-gift-share-client";

type Props = {
  checkoutReady: boolean;
  parentLoggedIn: boolean;
  monthlyLabel: string;
  yearlyLabel: string;
};

type Step = "pick_plan" | "pick_friend";

/** 이모티콘 선물하기 — 지인 먼저 정하고 결제 */
export function EmoticonGiftPanel({
  checkoutReady,
  parentLoggedIn,
  monthlyLabel,
  yearlyLabel,
}: Props) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("pick_plan");
  const [plan, setPlan] = useState<EmoticonPlan | null>(null);
  const [gateOpen, setGateOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function startGiftCheckout(
    next: EmoticonPlan,
    method: EmoticonGiftSendMethod,
  ) {
    setBusy(true);
    setMessage(null);
    saveEmoticonGiftSendIntent({ method, phone: phone.trim() });
    try {
      const result = await createEmoticonGiftCheckoutAction(next);
      if (result.ok) {
        window.location.href = result.url;
        return;
      }
      if (result.code === "need_login") {
        router.push("/parent-login?next=/emoticons");
        return;
      }
      setMessage(result.message);
    } catch {
      setMessage("결제 창을 열지 못했어요. 잠시 후 다시 해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  function choosePlan(next: EmoticonPlan) {
    setMessage(null);
    if (!checkoutReady) {
      setMessage(
        "아직 결제 준비 중이에요. 설정이 끝나면 이 버튼으로 선물할 수 있어요.",
      );
      return;
    }
    setPlan(next);
    setGateOpen(true);
  }

  function resetToPlan() {
    setStep("pick_plan");
    setPlan(null);
    setPhone("");
    setMessage(null);
  }

  return (
    <div className="subscribe-checkout">
      <p className="eyebrow">선물하기</p>
      <h2 className="section-title">친구에게 선물</h2>

      {step === "pick_plan" ? (
        <>
          <p className="tiny muted">
            먼저 월·년을 고르고, <strong>받을 지인</strong>을 정한 뒤 결제해요.
            받는 분은 로그인 없이 그 기간 동안 이모티콘을 쓸 수 있어요.
          </p>
          <button
            type="button"
            className="btn btn-primary btn-wide"
            disabled={busy}
            onClick={() => choosePlan("monthly")}
          >
            {`월 ${monthlyLabel} · 선물하기`}
          </button>
          <button
            type="button"
            className="btn btn-soft btn-wide"
            disabled={busy}
            onClick={() => choosePlan("yearly")}
          >
            {`년 ${yearlyLabel} · 선물하기`}
          </button>
        </>
      ) : (
        <div className="guardian-card lobby-share-card" style={{ marginTop: 8 }}>
          <p className="eyebrow">1단계 · 지인</p>
          <h3 className="section-title">누구에게 보낼까요?</h3>
          <div className="guardian-body">
            <p>
              {plan === "yearly"
                ? `년 ${yearlyLabel} 선물`
                : `월 ${monthlyLabel} 선물`}
              이에요. 받을 분을 정한 뒤 결제해요.
            </p>
            <label className="lobby-share-phone-label">
              새로운 전화 번호
              <input
                className="lobby-share-phone-input"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="예: 0412 345 678"
                value={phone}
                disabled={busy}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setMessage(null);
                }}
              />
            </label>
            <p className="muted tiny">
              「카카오톡으로 결제」를 누르면 결제 후 카톡에서 지인을 고를 수
              있어요. 「문자로 결제」는 번호를 넣거나, 비워 두고 결제 후 문자
              앱에서 고를 수 있어요.
            </p>
          </div>
          <div className="guardian-actions lobby-share-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || !plan}
              onClick={() => {
                if (!plan) return;
                void startGiftCheckout(plan, "sms");
              }}
            >
              {busy ? "여는 중…" : "문자로 결제"}
            </button>
            <button
              type="button"
              className="btn btn-soft"
              disabled={busy || !plan}
              onClick={() => {
                if (!plan) return;
                void startGiftCheckout(plan, "kakao");
              }}
            >
              {busy ? "여는 중…" : "카카오톡으로 결제"}
            </button>
            <button
              type="button"
              className="btn btn-soft"
              disabled={busy}
              onClick={resetToPlan}
            >
              뒤로
            </button>
          </div>
        </div>
      )}

      {!checkoutReady ? (
        <p className="tiny muted center-text">
          결제 연결이 끝나면 이 버튼으로 바로 선물할 수 있어요.
        </p>
      ) : null}
      {!parentLoggedIn ? (
        <p className="tiny muted center-text">
          보호자 확인 뒤, 부모 로그인이 필요해요.
        </p>
      ) : null}
      {message ? (
        <p className="status-box status-box-warn tiny" role="status">
          {message}
        </p>
      ) : null}

      <GuardianGate
        open={gateOpen}
        title="이모티콘 선물 · 보호자 확인"
        confirmLabel={
          parentLoggedIn
            ? "보호자 확인 · 받을 분 정하기"
            : "보호자 확인 · 부모 로그인"
        }
        onCancel={() => {
          setGateOpen(false);
          setPlan(null);
        }}
        onConfirm={() => {
          setGateOpen(false);
          if (!plan) return;
          if (!checkoutReady) {
            setMessage(
              "아직 결제 준비 중이에요. 설정이 끝나면 이 버튼으로 선물할 수 있어요.",
            );
            setPlan(null);
            return;
          }
          if (!parentLoggedIn) {
            setPlan(null);
            router.push("/parent-login?next=/emoticons");
            return;
          }
          setStep("pick_friend");
        }}
      >
        <p>
          아이 혼자 결제하지 않도록, 보호자가 확인한 뒤에만 다음으로 가요.
        </p>
        <p className="muted tiny">
          {plan === "yearly"
            ? `년 ${yearlyLabel} 선물입니다.`
            : `월 ${monthlyLabel} 선물입니다.`}{" "}
          다음에서 받을 분을 정한 뒤 결제해요.
        </p>
      </GuardianGate>
    </div>
  );
}
