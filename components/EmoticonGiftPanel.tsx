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

/**
 * 한 화면: 문자·카톡 고르기 + 금액 결제
 * 결제 끝난 뒤에 진짜로 문자·카톡 앱이 열림
 */
export function EmoticonGiftPanel({
  checkoutReady,
  parentLoggedIn,
  monthlyLabel,
  yearlyLabel,
}: Props) {
  const router = useRouter();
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
      setMessage("위에서 문자로 또는 카카오톡으로를 먼저 골라 주세요.");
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
      <p className="tiny muted">
        보내는 방법을 고르고 결제하면, <strong>결제 직후</strong> 문자·카카오톡이
        열려요. (지금은 방법만 고르는 단계예요.)
      </p>

      <div className="guardian-card lobby-share-card" style={{ marginTop: 8 }}>
        <p className="eyebrow">지인에게 알리기</p>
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
                if (method) {
                  saveEmoticonGiftSendIntent({
                    method,
                    phone: e.target.value.trim(),
                  });
                }
              }}
            />
          </label>
          <p className="muted tiny">
            「문자로」또는 「카카오톡으로」를 고른 뒤, 아래에서 금액을 눌러
            결제해 주세요. 결제 끝나면 앱이 열려요.
          </p>
          {method ? (
            <p className="tiny" role="status">
              선택:{" "}
              <strong>
                {method === "kakao" ? "카카오톡으로" : "문자로"}
              </strong>
            </p>
          ) : null}
        </div>
        <div className="guardian-actions lobby-share-actions">
          <button
            type="button"
            className={
              method === "sms" ? "btn btn-primary" : "btn btn-soft"
            }
            disabled={busy}
            onClick={() => chooseFriend("sms")}
          >
            문자로
          </button>
          <button
            type="button"
            className={
              method === "kakao" ? "btn btn-primary" : "btn btn-soft"
            }
            disabled={busy}
            onClick={() => chooseFriend("kakao")}
          >
            카카오톡으로
          </button>
        </div>
      </div>

      <p className="tiny muted" style={{ marginTop: 12 }}>
        금액 고르기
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
