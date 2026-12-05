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

/** 이모티콘 선물하기 — 받는 분(성인·가입 회원) 이메일 + 월/년 결제 */
export function EmoticonGiftPanel({
  checkoutReady,
  parentLoggedIn,
  monthlyLabel,
  yearlyLabel,
}: Props) {
  const router = useRouter();
  const [recipientEmail, setRecipientEmail] = useState("");
  const [plan, setPlan] = useState<EmoticonPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function startGiftCheckout(next: EmoticonPlan) {
    setBusy(true);
    setMessage(null);
    try {
      const result = await createEmoticonGiftCheckoutAction(
        next,
        recipientEmail,
      );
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
    if (!recipientEmail.trim()) {
      setPlan(null);
      setMessage("받는 분의 이메일을 먼저 적어 주세요.");
      return;
    }
    setPlan(next);
  }

  return (
    <div className="subscribe-checkout">
      <p className="eyebrow">선물하기</p>
      <h2 className="section-title">친구에게 선물</h2>
      <p className="tiny muted">
        이미 가입한 성인 친구에게 이모티콘 이용을 선물할 수 있어요. 구독 중이어도
        보낼 수 있어요.
      </p>
      <div className="admin-form">
        <label htmlFor="emoticon-gift-email">
          받는 분 이메일
          <input
            id="emoticon-gift-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="친구@example.com"
            value={recipientEmail}
            disabled={busy}
            onChange={(e) => setRecipientEmail(e.target.value)}
          />
        </label>
      </div>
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
          받는 분(
          {recipientEmail.trim() || "이메일"}
          )에게 이모티콘 이용이 열려요. 원하지 않으면 결제 창에서 취소할 수
          있어요.
        </p>
      </GuardianGate>
    </div>
  );
}
