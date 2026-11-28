"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GuardianGate } from "@/components/GuardianGate";
import { createSubscriptionCheckoutAction } from "@/app/subscribe/actions";

type Props = {
  checkoutReady: boolean;
  parentLoggedIn: boolean;
  alreadySubscribed: boolean;
  priceLabel: string;
};

export function SubscribeCheckoutPanel({
  checkoutReady,
  parentLoggedIn,
  alreadySubscribed,
  priceLabel,
}: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function startCheckout() {
    setBusy(true);
    setMessage(null);
    try {
      const result = await createSubscriptionCheckoutAction();
      if (result.ok) {
        window.location.href = result.url;
        return;
      }
      if (result.code === "need_login") {
        router.push("/parent-login?next=/subscribe");
        return;
      }
      setMessage(result.message);
    } catch {
      setMessage("결제 창을 열지 못했어요. 잠시 후 다시 해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  if (alreadySubscribed) {
    return (
      <div className="subscribe-checkout">
        <p className="status-box status-box-info tiny" role="status">
          지금 정기구독이 연결되어 있어요. 감사합니다.
        </p>
      </div>
    );
  }

  if (!checkoutReady) {
    return (
      <div className="subscribe-checkout">
        <button type="button" className="btn btn-primary btn-wide" disabled>
          나중에 결제 · 준비 중
        </button>
        <p className="tiny muted center-text">
          결제가 아직 준비 중이에요. 설정이 끝나면 여기서 구독할 수 있어요.
        </p>
      </div>
    );
  }

  return (
    <div className="subscribe-checkout">
      <button
        type="button"
        className="btn btn-primary btn-wide"
        disabled={busy}
        onClick={() => {
          setMessage(null);
          setOpen(true);
        }}
      >
        {busy ? "여는 중…" : `월 ${priceLabel} 정기구독 시작`}
      </button>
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
        open={open}
        title="정기 구독 · 보호자 확인"
        confirmLabel={
          parentLoggedIn
            ? "보호자 확인 · 결제로"
            : "보호자 확인 · 부모 로그인"
        }
        onCancel={() => setOpen(false)}
        onConfirm={() => {
          setOpen(false);
          if (!parentLoggedIn) {
            router.push("/parent-login?next=/subscribe");
            return;
          }
          void startCheckout();
        }}
      >
        <p>
          아이 혼자 결제하지 않도록, 보호자가 확인한 뒤에만 다음으로 가요.
        </p>
        <p className="muted tiny">
          확인 후 Stripe 결제 창으로 이동해요. 월 {priceLabel} 정기구독이며,
          원하지 않으면 결제 창에서 취소할 수 있어요.
        </p>
      </GuardianGate>
    </div>
  );
}
