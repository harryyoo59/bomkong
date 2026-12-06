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

type Step = "pick_friend" | "pick_plan";

/** 무조건: 지인(문자·카톡) 먼저 → 그다음 결제 → 결제 후 앱 열림 */
export function EmoticonGiftPanel({
  checkoutReady,
  parentLoggedIn,
  monthlyLabel,
  yearlyLabel,
}: Props) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("pick_friend");
  const [method, setMethod] = useState<EmoticonGiftSendMethod | null>(null);
  const [phone, setPhone] = useState("");
  const [plan, setPlan] = useState<EmoticonPlan | null>(null);
  const [gateOpen, setGateOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function chooseFriend(next: EmoticonGiftSendMethod) {
    setMessage(null);
    setMethod(next);
    saveEmoticonGiftSendIntent({ method: next, phone: phone.trim() });
    setStep("pick_plan");
  }

  function choosePlan(next: EmoticonPlan) {
    setMessage(null);
    if (!checkoutReady) {
      setMessage(
        "아직 결제 준비 중이에요. 설정이 끝나면 이 버튼으로 선물할 수 있어요.",
      );
      return;
    }
    if (!method) {
      setMessage("문자·카카오톡을 먼저 골라 주세요.");
      setStep("pick_friend");
      return;
    }
    setPlan(next);
    setGateOpen(true);
  }

  async function startGiftCheckout(next: EmoticonPlan) {
    if (!method) return;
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
      setGateOpen(false);
      setPlan(null);
    }
  }

  return (
    <div className="subscribe-checkout">
      <p className="eyebrow">선물하기</p>
      <h2 className="section-title">지인에게 선물</h2>

      {step === "pick_friend" ? (
        <div className="guardian-card lobby-share-card" style={{ marginTop: 8 }}>
          <p className="eyebrow">1. 지인에게 알리기</p>
          <h3 id="emoticon-gift-share-title" className="section-title">
            어떻게 보낼까요?
          </h3>
          <div className="guardian-body">
            <p>폰에 저장된 전화번호나 카카오톡으로보낼수 있어요</p>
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
              「문자로」또는 「카카오톡으로」를 먼저 골라 주세요. 고르면{" "}
              <strong>다음에서 결제</strong>해요. 결제 끝나면 문자·카톡이
              열려요.
            </p>
          </div>
          <div className="guardian-actions lobby-share-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={() => chooseFriend("sms")}
            >
              문자로
            </button>
            <button
              type="button"
              className="btn btn-soft"
              disabled={busy}
              onClick={() => chooseFriend("kakao")}
            >
              카카오톡으로
            </button>
          </div>
        </div>
      ) : (
        <div style={{ marginTop: 8 }}>
          <p className="eyebrow">2. 결제</p>
          <p className="tiny muted">
            {method === "kakao" ? "카카오톡으로" : "문자로"} 보낼게요. 아래
            금액을 누르면 결제하고, <strong>결제 직후</strong>{" "}
            {method === "kakao" ? "카카오톡" : "문자"}이 열려요.
          </p>
          <div className="guardian-actions lobby-share-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={() => choosePlan("monthly")}
            >
              {busy && plan === "monthly" ? "…" : monthlyLabel}
            </button>
            <button
              type="button"
              className="btn btn-soft"
              disabled={busy}
              onClick={() => choosePlan("yearly")}
            >
              {busy && plan === "yearly" ? "…" : yearlyLabel}
            </button>
          </div>
          <button
            type="button"
            className="btn btn-soft btn-wide"
            disabled={busy}
            onClick={() => {
              setStep("pick_friend");
              setPlan(null);
              setMessage(null);
            }}
          >
            ← 지인 보내는 방법 다시 고르기
          </button>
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
            ? plan === "yearly"
              ? "보호자 확인 · 년 결제"
              : "보호자 확인 · 월 결제"
            : "보호자 확인 · 부모 로그인"
        }
        onCancel={() => {
          setGateOpen(false);
          setPlan(null);
        }}
        onConfirm={() => {
          const next = plan;
          setGateOpen(false);
          if (!next) return;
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
          void startGiftCheckout(next);
        }}
      >
        <p>
          아이 혼자 결제하지 않도록, 보호자가 확인한 뒤에만 다음으로 가요.
        </p>
        <p className="muted tiny">
          {plan === "yearly"
            ? `년 ${yearlyLabel} 선물 결제입니다.`
            : `월 ${monthlyLabel} 선물 결제입니다.`}{" "}
          결제 후 {method === "kakao" ? "카카오톡" : "문자"}이 열려요.
        </p>
      </GuardianGate>
    </div>
  );
}
