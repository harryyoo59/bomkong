"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GuardianGate } from "@/components/GuardianGate";
import {
  createEmoticonGiftCheckoutAction,
  type EmoticonPlan,
} from "@/app/emoticons/checkout-actions";

type Props = {
  checkoutReady: boolean;
  parentLoggedIn: boolean;
  monthlyLabel: string;
  yearlyLabel: string;
};

/** 이모티콘 선물하기 — 결제 후 로그인 없이 쓰는 링크 */
export function EmoticonGiftPanel({
  checkoutReady,
  parentLoggedIn,
  monthlyLabel,
  yearlyLabel,
}: Props) {
  const router = useRouter();
  const [plan, setPlan] = useState<EmoticonPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function startGiftCheckout(next: EmoticonPlan) {
    setBusy(true);
    setMessage(null);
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
      setPlan(null);
    }
  }

  function choosePlan(next: EmoticonPlan) {
    setMessage(null);
    if (!checkoutReady) {
      setPlan(null);
      setMessage(
        "아직 결제 준비 중이에요. 설정이 끝나면 이 버튼으로 선물할 수 있어요.",
      );
      return;
    }
    setPlan(next);
  }

  return (
    <div className="subscribe-checkout">
      <p className="eyebrow">선물하기</p>
      <h2 className="section-title">친구에게 선물</h2>
      <p className="tiny muted">
        결제 다음 화면에 <strong>누구에게 보낼까요?</strong>가 나와요. 거기서
        문자·카카오톡으로 바로 보내요. 받는 분은 로그인 없이 그 기간 동안
        이모티콘을 쓸 수 있어요.
      </p>
      <button
        type="button"
        className="btn btn-primary btn-wide"
        disabled={busy}
        onClick={() => choosePlan("monthly")}
      >
        {busy && plan === "monthly"
          ? "여는 중…"
          : `월 ${monthlyLabel} · 선물하기`}
      </button>
      <button
        type="button"
        className="btn btn-soft btn-wide"
        disabled={busy}
        onClick={() => choosePlan("yearly")}
      >
        {busy && plan === "yearly"
          ? "여는 중…"
          : `년 ${yearlyLabel} · 선물하기`}
      </button>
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
        open={plan !== null}
        title="이모티콘 선물 · 보호자 확인"
        confirmLabel={
          parentLoggedIn
            ? plan === "yearly"
              ? "보호자 확인 · 년 선물"
              : "보호자 확인 · 월 선물"
            : "보호자 확인 · 부모 로그인"
        }
        onCancel={() => setPlan(null)}
        onConfirm={() => {
          const next = plan;
          setPlan(null);
          if (!next) return;
          if (!checkoutReady) {
            setMessage(
              "아직 결제 준비 중이에요. 설정이 끝나면 이 버튼으로 선물할 수 있어요.",
            );
            return;
          }
          if (!parentLoggedIn) {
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
            ? `년 ${yearlyLabel} 선물입니다.`
            : `월 ${monthlyLabel} 선물입니다.`}{" "}
          결제 후 문자나 카카오톡으로 바로 보낼 수 있어요. 원하지 않으면 결제
          창에서 취소할 수 있어요.
        </p>
      </GuardianGate>
    </div>
  );
}
