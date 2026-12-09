"use client";

import { useEffect, useRef, useState } from "react";
import {
  clearEmoticonGiftSendIntent,
  openSmsWithGift,
  readEmoticonGiftSendIntent,
  sendEmoticonGiftByIntent,
  GIFT_SHARE_TEXT,
  type EmoticonGiftSendMethod,
} from "@/lib/emoticon-gift-share-client";
import { shareSiteViaKakao } from "@/lib/kakao-share";

type Props = {
  shareUrl: string;
  untilLabel: string | null;
};

/**
 * 결제 직후: 앞에서 고른 방법으로 바로 열기.
 * 문자·카톡을 다시 고르게 하지 않음. 안 열렸을 때만 「다시 열기」.
 */
export function EmoticonGiftLinkCard({ shareUrl, untilLabel }: Props) {
  const [method, setMethod] = useState<EmoticonGiftSendMethod | null>(null);
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [autoTried, setAutoTried] = useState(false);
  const autoRef = useRef(false);

  useEffect(() => {
    if (autoRef.current) return;
    autoRef.current = true;
    const intent = readEmoticonGiftSendIntent();
    if (!intent) {
      setAutoTried(true);
      setNote(
        "선물이 준비됐어요. 아래에서 보내기를 눌러 지인에게 선물 주소를 전해 주세요.",
      );
      return;
    }
    setMethod(intent.method);
    setPhone(intent.phone);
    void (async () => {
      try {
        const msg = await sendEmoticonGiftByIntent(intent, shareUrl);
        if (msg) setNote(msg);
        else if (intent.method === "sms") {
          setNote(
            "선물이 준비됐어요. 문자 보내기 화면을 열었어요. 지인을 고르고 보내기만 누르면 됩니다.",
          );
        } else {
          setNote(
            "선물이 준비됐어요. 카카오톡을 열었어요. 받을 분을 고르고 보내 주세요.",
          );
        }
      } catch {
        setNote(
          "선물은 준비됐어요. 아래 「다시 열기」를 눌러 지인에게 보내 주세요.",
        );
      } finally {
        clearEmoticonGiftSendIntent();
        setAutoTried(true);
      }
    })();
  }, [shareUrl]);

  function retrySms() {
    setNote(null);
    openSmsWithGift(phone, shareUrl);
    setNote("문자 화면을 다시 열었어요. 보내기만 누르면 됩니다.");
  }

  async function retryKakao() {
    setBusy(true);
    setNote(null);
    try {
      const msg = await shareSiteViaKakao(shareUrl, GIFT_SHARE_TEXT);
      if (msg) setNote(msg);
      else setNote("카카오톡을 다시 열었어요. 받을 분을 고르고 보내 주세요.");
    } catch {
      setNote("카카오톡을 열지 못했어요. 잠시 후 다시 해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  const methodLabel =
    method === "kakao" ? "카카오톡" : method === "sms" ? "문자" : null;

  return (
    <div className="guardian-card lobby-share-card" style={{ marginTop: 12 }}>
      <p className="eyebrow">선물 준비 완료</p>
      <h2 className="section-title">
        {methodLabel
          ? `${methodLabel}으로 보내는 중`
          : "지인에게 선물 보내기"}
      </h2>
      <div className="guardian-body">
        <p>
          받는 분은 로그인 없이
          {untilLabel ? ` ${untilLabel}까지` : " 기간 동안"} 이모티콘을 쓸 수
          있어요.
        </p>
        {note ? (
          <p className="muted tiny" role="status">
            {note}
          </p>
        ) : !autoTried ? (
          <p className="muted tiny" role="status">
            앞에서 고른 방법으로 여는 중이에요…
          </p>
        ) : null}
      </div>
      <div className="guardian-actions lobby-share-actions">
        {method === "sms" ? (
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={retrySms}
          >
            문자 다시 열기
          </button>
        ) : null}
        {method === "kakao" ? (
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={() => void retryKakao()}
          >
            카카오톡 다시 열기
          </button>
        ) : null}
        {!method && autoTried ? (
          <>
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={retrySms}
            >
              문자로
            </button>
            <button
              type="button"
              className="btn btn-soft"
              disabled={busy}
              onClick={() => void retryKakao()}
            >
              카카오톡으로
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
