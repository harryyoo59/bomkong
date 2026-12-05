"use client";

import { useState } from "react";

type Props = {
  shareUrl: string;
  untilLabel: string | null;
};

/** 결제 직후 · 보내는 분에게 선물 링크 보여 주기 */
export function EmoticonGiftLinkCard({ shareUrl, untilLabel }: Props) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="status-box status-box-info" role="status">
      <p className="status-title">선물 링크가 준비됐어요</p>
      <p className="tiny">
        이 링크를 친구에게 보내 주세요. 받는 분은 로그인 없이
        {untilLabel ? ` ${untilLabel}까지` : " 기간 동안"} 이모티콘을 쓸 수
        있어요.
      </p>
      <p className="tiny" style={{ wordBreak: "break-all", marginTop: 8 }}>
        {shareUrl}
      </p>
      <button
        type="button"
        className="btn btn-primary btn-wide"
        style={{ marginTop: 10 }}
        onClick={() => void copyLink()}
      >
        {copied ? "복사했어요" : "링크 복사하기"}
      </button>
    </div>
  );
}
