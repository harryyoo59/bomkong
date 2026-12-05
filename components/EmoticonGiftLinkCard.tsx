"use client";

import { useEffect, useRef, useState } from "react";
import {
  clearEmoticonGiftSendIntent,
  openSmsWithGift,
  readEmoticonGiftSendIntent,
  sendEmoticonGiftByIntent,
  GIFT_SHARE_TEXT,
} from "@/lib/emoticon-gift-share-client";
import { shareSiteViaKakao } from "@/lib/kakao-share";

type Props = {
  shareUrl: string;
  untilLabel: string | null;
};

/** 결제 직후 · 앞에서 고른 지인 방식으로 자동 보내기 + 다시 보내기 */
export function EmoticonGiftLinkCard({ shareUrl, untilLabel }: Props) {
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [autoTried, setAutoTried] = useState(false);
  const autoRef = useRef(false);

  useEffect(() => {
    if (autoRef.current) return;
    autoRef.current = true;
    const intent = readEmoticonGiftSendIntent();
    if (!intent) {
      setAutoTried(true);
      setNote(
        "결제가 끝났어요. 아래에서 문자나 카카오톡으로 보내 주세요.",
      );
      return;
    }
    setPhone(intent.phone);
    void (async () => {
      try {
        const msg = await sendEmoticonGiftByIntent(intent, shareUrl);
        if (msg) setNote(msg);
        else if (intent.method === "sms") {
          setNote("문자 보내기 화면을 열었어요. 보내기만 누르면 됩니다.");
        } else {
          setNote("카카오톡에서 받을 분을 고르고 보내 주세요.");
        }
      } catch {
        setNote("자동 보내기를 못 했어요. 아래에서 다시 보내 주세요.");
      } finally {
        clearEmoticonGiftSendIntent();
        setAutoTried(true);
      }
    })();
  }, [shareUrl]);

  async function sendKakao() {
    setNote(null);
    const msg = await shareSiteViaKakao(shareUrl, GIFT_SHARE_TEXT);
    if (msg) setNote(msg);
  }

  return (
    <div className="guardian-card lobby-share-card" style={{ marginTop: 12 }}>
      <p className="eyebrow">결제 완료</p>
      <h2 className="section-title">선물 보내기</h2>
      <div className="guardian-body">
        <p>
          받는 분은 로그인 없이
          {untilLabel ? ` ${untilLabel}까지` : " 기간 동안"} 이모티콘을 쓸 수
          있어요.
          {autoTried
            ? " 안 열렸으면 아래에서 다시 보내 주세요."
            : " 앞에서 고른 방법으로 보내는 중이에요…"}
        </p>
        <label className="lobby-share-phone-label">
          전화 번호 (문자로 보낼 때)
          <input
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
        {note ? (
          <p className="muted tiny" role="status">
            {note}
          </p>
        ) : null}
      </div>
      <div className="guardian-actions lobby-share-actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => openSmsWithGift(phone.trim(), shareUrl)}
        >
          문자로 다시
        </button>
        <button
          type="button"
          className="btn btn-soft"
          onClick={() => void sendKakao()}
        >
          카카오톡으로 다시
        </button>
      </div>
    </div>
  );
}
