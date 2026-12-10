"use client";

import { useEffect, useRef, useState } from "react";
import {
  GIFT_SHARE_TEXT,
  giftShareMessage,
  openNativeGiftShare,
} from "@/lib/emoticon-gift-share-client";

type Props = {
  shareUrl: string;
  untilLabel: string | null;
};

/**
 * 선물 준비 직후: 폰 공유 창을 바로 연다.
 * 문자·카톡을 다시 고르게 하지 않음.
 */
export function EmoticonGiftLinkCard({ shareUrl, untilLabel }: Props) {
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [autoTried, setAutoTried] = useState(false);
  const autoRef = useRef(false);

  useEffect(() => {
    if (autoRef.current) return;
    autoRef.current = true;
    void (async () => {
      setBusy(true);
      try {
        const result = await openNativeGiftShare(shareUrl);
        if (result === "shared") {
          setNote("공유 창을 열었어요. 카톡·문자 등에서 보낼 곳을 고르면 돼요.");
        } else if (result === "copied") {
          setNote(
            "주소를 복사했어요. 카톡·문자 창에 붙여 넣고 보내 주세요.",
          );
        } else {
          setNote(
            "공유 창이 안 열렸어요. 아래 「다시 보내기」를 눌러 주세요.",
          );
        }
      } catch {
        setNote(
          "공유 창이 안 열렸어요. 아래 「다시 보내기」를 눌러 주세요.",
        );
      } finally {
        setBusy(false);
        setAutoTried(true);
      }
    })();
  }, [shareUrl]);

  async function retryShare() {
    setBusy(true);
    setNote(null);
    try {
      const result = await openNativeGiftShare(shareUrl);
      if (result === "shared") {
        setNote("공유 창을 다시 열었어요. 보낼 곳을 고르면 돼요.");
      } else if (result === "copied") {
        setNote("주소를 복사했어요. 카톡·문자에 붙여 넣으세요.");
      } else {
        setNote(
          `주소를 직접 복사해 주세요.\n${giftShareMessage(shareUrl)}`,
        );
      }
    } catch {
      setNote("다시 열지 못했어요. 잠시 후 다시 해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  async function copyOnly() {
    setBusy(true);
    try {
      await navigator.clipboard.writeText(giftShareMessage(shareUrl));
      setNote("주소를 복사했어요. 카톡·문자에 붙여 넣으세요.");
    } catch {
      setNote(`${GIFT_SHARE_TEXT}\n${shareUrl}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="guardian-card lobby-share-card" style={{ marginTop: 12 }}>
      <p className="eyebrow">선물 준비 완료</p>
      <h2 className="section-title">지인에게 바로 보내기</h2>
      <div className="guardian-body">
        <p>
          받는 분은 로그인 없이
          {untilLabel ? ` ${untilLabel}까지` : " 기간 동안"} 이모티콘을 쓸 수
          있어요.
        </p>
        {note ? (
          <p className="muted tiny" role="status" style={{ whiteSpace: "pre-wrap" }}>
            {note}
          </p>
        ) : !autoTried ? (
          <p className="muted tiny" role="status">
            공유 창 여는 중이에요…
          </p>
        ) : null}
      </div>
      <div className="guardian-actions lobby-share-actions">
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy}
          onClick={() => void retryShare()}
        >
          {busy ? "여는 중…" : "다시 보내기"}
        </button>
        <button
          type="button"
          className="btn btn-soft"
          disabled={busy}
          onClick={() => void copyOnly()}
        >
          주소 복사
        </button>
      </div>
    </div>
  );
}
