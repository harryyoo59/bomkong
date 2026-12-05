"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GuardianGate } from "@/components/GuardianGate";
import {
  createEmoticonCheckoutAction,
  type EmoticonPlan,
} from "@/app/emoticons/checkout-actions";

type Props = {
  checkoutReady: boolean;
  parentLoggedIn: boolean;
  videoSubscribed: boolean;
  emoticonPaid: boolean;
  monthlyLabel: string;
  yearlyLabel: string;
  emoticonUntilLabel?: string | null;
};

export function EmoticonCheckoutPanel({
  checkoutReady,
  parentLoggedIn,
  videoSubscribed,
  emoticonPaid,
  monthlyLabel,
  yearlyLabel,
  emoticonUntilLabel = null,
}: Props) {
  const router = useRouter();
  const [plan, setPlan] = useState<EmoticonPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function startCheckout(next: EmoticonPlan) {
    setBusy(true);
    setMessage(null);
    try {
      const result = await createEmoticonCheckoutAction(next);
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

  if (emoticonPaid && !videoSubscribed) {
    return (
      <div className="subscribe-checkout">
        <p className="status-box status-box-info tiny" role="status">
          {emoticonUntilLabel
            ? `이모티콘 이용 중이에요. (이용 ~ ${emoticonUntilLabel})`
            : "이모티콘 이용 중이에요."}
        </p>
      </div>
    );
  }

  function choosePlan(next: EmoticonPlan) {
    setMessage(null);
    if (videoSubscribed) {
      setPlan(null);
      setMessage(
        "정기 구독 중이라 이미 무료예요. 따로 결제할 필요 없어요.",
      );
      return;
    }
    if (!checkoutReady) {
      setPlan(null);
      setMessage(
        "아직 결제 준비 중이에요. 설정이 끝나면 이 버튼으로 이용할 수 있어요.",
      );
      return;
    }
    setPlan(next);
  }

  return (
    <div className="subscribe-checkout">
      {videoSubscribed ? (
        <p className="status-box status-box-info tiny" role="status">
          정기 구독 중이라 이모티콘은 구독 기간 동안 무료예요.
        </p>
      ) : null}
      <p className="tiny muted center-text">
        {videoSubscribed
          ? "구독이 끝나면 아래 중 하나로 이모티콘만 이어 쓸 수 있어요."
          : "정기 구독 없이 이모티콘만 쓰려면 아래 중 하나를 고르세요."}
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
      {!checkoutReady && !videoSubscribed ? (
        <p className="tiny muted center-text">
          결제 연결이 끝나면 이 버튼으로 바로 이용할 수 있어요.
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
        title="이모티콘 이용 · 보호자 확인"
        confirmLabel={
          parentLoggedIn
            ? plan === "yearly"
              ? "보호자 확인 · 년 결제로"
              : "보호자 확인 · 월 결제로"
            : "보호자 확인 · 부모 로그인"
        }
        onCancel={() => setPlan(null)}
        onConfirm={() => {
          const next = plan;
          setPlan(null);
          if (!next) return;
          if (videoSubscribed) {
            setMessage(
              "정기 구독 중이라 이미 무료예요. 따로 결제할 필요 없어요.",
            );
            return;
          }
          if (!checkoutReady) {
            setMessage(
              "아직 결제 준비 중이에요. 설정이 끝나면 이 버튼으로 이용할 수 있어요.",
            );
            return;
          }
          if (!parentLoggedIn) {
            router.push("/parent-login?next=/emoticons");
            return;
          }
          void startCheckout(next);
        }}
      >
        <p>
          아이 혼자 결제하지 않도록, 보호자가 확인한 뒤에만 다음으로 가요.
        </p>
        <p className="muted tiny">
          {plan === "yearly"
            ? `년 ${yearlyLabel} 이용권입니다.`
            : `월 ${monthlyLabel} 이용권입니다.`}{" "}
          정기 구독(영상)과는 별도예요. 원하지 않으면 결제 창에서 취소할 수
          있어요.
        </p>
      </GuardianGate>
    </div>
  );
}
