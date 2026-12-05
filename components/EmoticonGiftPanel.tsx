"use client";

import { useState } from "react";
import { GuardianGate } from "@/components/GuardianGate";

type GiftPlan = "monthly" | "yearly";

type Props = {
  monthlyLabel: string;
  yearlyLabel: string;
};

/** 이모티콘 선물하기 칸 — 결제 연결은 다음 단계에서 */
export function EmoticonGiftPanel({ monthlyLabel, yearlyLabel }: Props) {
  const [plan, setPlan] = useState<GiftPlan | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="subscribe-checkout">
      <p className="eyebrow">선물하기</p>
      <h2 className="section-title">친구에게 선물</h2>
      <p className="tiny muted">
        구독 중이어도 다른 분께 이모티콘 이용을 선물할 수 있어요.
      </p>
      <button
        type="button"
        className="btn btn-primary btn-wide"
        onClick={() => {
          setMessage(null);
          setPlan("monthly");
        }}
      >
        {`월 ${monthlyLabel} · 선물하기`}
      </button>
      <button
        type="button"
        className="btn btn-soft btn-wide"
        onClick={() => {
          setMessage(null);
          setPlan("yearly");
        }}
      >
        {`년 ${yearlyLabel} · 선물하기`}
      </button>
      {message ? (
        <p className="status-box status-box-warn tiny" role="status">
          {message}
        </p>
      ) : null}

      <GuardianGate
        open={plan !== null}
        title="이모티콘 선물 · 보호자 확인"
        confirmLabel={
          plan === "yearly"
            ? "보호자 확인 · 년 선물"
            : "보호자 확인 · 월 선물"
        }
        onCancel={() => setPlan(null)}
        onConfirm={() => {
          setPlan(null);
          setMessage(
            "선물하기는 아직 준비 중이에요. 칸만 먼저 열어 두었어요.",
          );
        }}
      >
        <p>
          아이 혼자 결제하지 않도록, 보호자가 확인한 뒤에만 다음으로 가요.
        </p>
        <p className="muted tiny">
          {plan === "yearly"
            ? `년 ${yearlyLabel} 선물입니다.`
            : `월 ${monthlyLabel} 선물입니다.`}{" "}
          받는 분에게 이모티콘 이용을 보내 주는 칸이에요.
        </p>
      </GuardianGate>
    </div>
  );
}
