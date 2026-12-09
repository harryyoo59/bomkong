"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GuardianGate } from "@/components/GuardianGate";
import {
  createEmoticonGiftDirectAction,
  type EmoticonPlan,
} from "@/app/emoticons/checkout-actions";
import {
  saveEmoticonGiftSendIntent,
  type EmoticonGiftSendMethod,
} from "@/lib/emoticon-gift-share-client";

type Props = {
  parentLoggedIn: boolean;
  monthlyLabel: string;
  yearlyLabel: string;
};

type Step = "pick_friend" | "pick_plan";

/** 지인(문자·카톡) 먼저 → 기간 고르기 → 결제 없이 바로 보내기 */
export function EmoticonGiftPanel({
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
    if (!method) {
      setMessage("문자·카카오톡을 먼저 골라 주세요.");
      setStep("pick_friend");
      return;
    }
    setPlan(next);
    setGateOpen(true);
  }

  async function startGiftSend(next: EmoticonPlan) {
    if (!method) return;
    setBusy(true);
    setMessage(null);
    saveEmoticonGiftSendIntent({ method, phone: phone.trim() });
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
              「문자로」또는 「카카오톡으로」를 먼저 골라 주세요. 고르면 다음에서
              기간을 고른 뒤, <strong>바로</strong> 문자·카톡이 열려요. (결제는
              없어요.)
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
          <p className="eyebrow">2. 이용 기간</p>
          <p className="tiny muted">
            {method === "kakao" ? "카카오톡으로" : "문자로"} 보낼게요. 아래
            기간을 고르면 <strong>바로</strong>{" "}
            {method === "kakao" ? "카카오톡" : "문자"}이 열려요. 결제는 하지
            않아요.
          </p>
          <div className="guardian-actions lobby-share-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={() => choosePlan("monthly")}
            >
              {busy && plan === "monthly" ? "…" : `월 ${monthlyLabel}`}
            </button>
            <button
              type="button"
              className="btn btn-soft"
              disabled={busy}
              onClick={() => choosePlan("yearly")}
            >
              {busy && plan === "yearly" ? "…" : `년 ${yearlyLabel}`}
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
              ? "보호자 확인 · 년 선물 보내기"
              : "보호자 확인 · 월 선물 보내기"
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
          if (!parentLoggedIn) {
            setPlan(null);
            router.push("/parent-login?next=/emoticons");
            return;
          }
          void startGiftSend(next);
        }}
      >
        <p>
          아이 혼자 보내지 않도록, 보호자가 확인한 뒤에만 다음으로 가요.
        </p>
        <p className="muted tiny">
          {plan === "yearly"
            ? `년 ${yearlyLabel} 기간 선물입니다.`
            : `월 ${monthlyLabel} 기간 선물입니다.`}{" "}
          확인하면 {method === "kakao" ? "카카오톡" : "문자"}이 열려요. 결제는
          없어요.
        </p>
      </GuardianGate>
    </div>
  );
}
