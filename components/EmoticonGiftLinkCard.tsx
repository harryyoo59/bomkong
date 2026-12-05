"use client";

import { useState } from "react";
import { shareSiteViaKakao } from "@/lib/kakao-share";

type Props = {
  shareUrl: string;
  untilLabel: string | null;
};

const GIFT_SHARE_TEXT = "봄이콩이 이모티콘 선물이에요. 로그인 없이 바로 쓸 수 있어요.";

function giftShareMessage(shareUrl: string) {
  return `${GIFT_SHARE_TEXT}\n${shareUrl}`;
}

/** 전화 문자 앱 열기 (번호 없으면 문자 앱만 열고 본문만 채움) */
function openSmsWithGift(phoneRaw: string, shareUrl: string) {
  const phone = phoneRaw.replace(/[^\d+]/g, "");
  const body = encodeURIComponent(giftShareMessage(shareUrl));
  const ua = typeof navigator !== "undefined" ? navigator.userAgent || "" : "";
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  const href = phone
    ? isIos
      ? `sms:${phone}&body=${body}`
      : `sms:${phone}?body=${body}`
    : isIos
      ? `sms:&body=${body}`
      : `sms:?body=${body}`;
  window.location.href = href;
}

/** 결제 직후 · 지인에게 문자·카톡으로 선물 링크 바로 보내기 */
export function EmoticonGiftLinkCard({ shareUrl, untilLabel }: Props) {
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState<string | null>(null);

  async function sendKakao() {
    setNote(null);
    const msg = await shareSiteViaKakao(shareUrl, GIFT_SHARE_TEXT);
    if (msg) setNote(msg);
  }

  return (
    <div className="status-box status-box-info" role="status">
      <p className="status-title">선물 보낼 준비가 됐어요</p>
      <p className="tiny">
        받는 분은 로그인 없이
        {untilLabel ? ` ${untilLabel}까지` : " 기간 동안"} 이모티콘을 쓸 수
        있어요. 아래에서 바로 보내 주세요.
      </p>
      <div className="admin-form" style={{ marginTop: 10 }}>
        <label htmlFor="emoticon-gift-share-phone">
          전화번호 (선택)
          <input
            id="emoticon-gift-share-phone"
            className="lobby-share-phone-input"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="예: 0412 345 678"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              setNote(null);
            }}
          />
        </label>
      </div>
      {note ? (
        <p className="muted tiny" role="status">
          {note}
        </p>
      ) : (
        <p className="muted tiny">
          「카카오톡으로」또는 번호를 넣고 「문자로」를 눌러 주세요. 번호 없이도
          문자 앱은 열립니다.
        </p>
      )}
      <div
        className="guardian-actions lobby-share-actions"
        style={{ marginTop: 10 }}
      >
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => openSmsWithGift(phone.trim(), shareUrl)}
        >
          문자로
        </button>
        <button
          type="button"
          className="btn btn-soft"
          onClick={() => void sendKakao()}
        >
          카카오톡으로
        </button>
      </div>
    </div>
  );
}
