"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  createEmoticonGiftCheckoutAction,
  createEmoticonGiftDirectAction,
  type EmoticonPlan,
} from "@/app/emoticons/checkout-actions";

type Props = {
  checkoutReady: boolean;
  parentLoggedIn: boolean;
  /** 사장님만: 결제 없이 바로 보내기 */
  freeSend?: boolean;
  monthlyLabel: string;
  yearlyLabel: string;
};

/**
 * 기간만 고르면 바로 선물 준비 → 공유 창.
 * 문자/카톡 고르기·보호자 확인 창 없음.
 */
export function EmoticonGiftPanel({
  checkoutReady,
  parentLoggedIn,
  freeSend = false,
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

  async function startGiftFreeSend(next: EmoticonPlan) {
    setBusy(true);
    setMessage(null);
    try {
      const result = await createEmoticonGiftDirectAction(next);
      if (result.ok) {
        router.push(
          `/emoticons?pay=gift_success&gt=${encodeURIComponent(result.token)}`,
        );
        return;
      }
      if (result.code === "need_login") {
        router.push("/parent-login?next=/emoticons");
        return;
      }
      setMessage(result.message);
    } catch {
      setMessage("선물을 만들지 못했어요. 잠시 후 다시 해 주세요.");
    } finally {
      setBusy(false);
      setPlan(null);
    }
  }

  function choosePlan(next: EmoticonPlan) {
    setMessage(null);
    if (!parentLoggedIn) {
      router.push("/parent-login?next=/emoticons");
      return;
    }
    if (!freeSend && !checkoutReady) {
      setMessage(
        "아직 결제 준비 중이에요. 설정이 끝나면 이 버튼으로 선물할 수 있어요.",
      );
      return;
    }
    setPlan(next);
    if (freeSend) void startGiftFreeSend(next);
    else void startGiftCheckout(next);
  }

  return (
    <div className="subscribe-checkout">
      <p className="eyebrow">선물하기</p>
      <h2 className="section-title">지인에게 선물</h2>

      <div className="guardian-card lobby-share-card" style={{ marginTop: 8 }}>
        <p className="eyebrow">지인에게 보내기</p>
        <h3 className="section-title">기간만 고르면 바로 보내요</h3>
        <div className="guardian-body">
          <p>
            월 또는 년을 누르면{" "}
            {freeSend ? (
              <>
                <strong>바로</strong> 공유 창이 열려요. (결제는 없어요.)
              </>
            ) : (
              <>
                <strong>결제</strong> 후 공유 창이 열려요.
              </>
            )}{" "}
            카톡·문자는 폰 공유 창에서 고르면 돼요.
          </p>
        </div>
        <div className="guardian-actions lobby-share-actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy || (!freeSend && !checkoutReady)}
            onClick={() => choosePlan("monthly")}
          >
            {busy && plan === "monthly" ? "…" : `월 ${monthlyLabel} 보내기`}
          </button>
          <button
            type="button"
            className="btn btn-soft"
            disabled={busy || (!freeSend && !checkoutReady)}
            onClick={() => choosePlan("yearly")}
          >
            {busy && plan === "yearly" ? "…" : `년 ${yearlyLabel} 보내기`}
          </button>
        </div>
      </div>

      {!parentLoggedIn ? (
        <p className="tiny muted center-text">
          보내려면 부모 로그인이 필요해요.
        </p>
      ) : null}
      {message ? (
        <p className="status-box status-box-warn tiny" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}
