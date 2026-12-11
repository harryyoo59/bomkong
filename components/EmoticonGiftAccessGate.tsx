"use client";

import { useEffect, useState } from "react";
import { restoreEmoticonGiftCookieAction } from "@/app/emoticons/actions";
import {
  readStoredEmoticonGiftToken,
  rememberEmoticonGiftToken,
} from "@/lib/emoticon-gift-client";

type Props = {
  /** 복구 실패 시 보낼 주소 */
  loginHref: string;
};

/**
 * 서버에 선물 기억이 없을 때, 폰에 남은 토큰으로 한 번 더 붙인 뒤
 * 성공하면 새로고침, 실패하면 로그인으로 보냅니다.
 */
export function EmoticonGiftAccessGate({ loginHref }: Props) {
  const [message, setMessage] = useState("선물 이용을 확인하는 중…");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const stored = readStoredEmoticonGiftToken();
      if (!stored) {
        window.location.replace(loginHref);
        return;
      }
      rememberEmoticonGiftToken(stored);
      const result = await restoreEmoticonGiftCookieAction(stored);
      if (cancelled) return;
      if (result.ok) {
        setMessage("선물 이용을 다시 붙였어요. 잠시만요…");
        window.location.replace("/emoticons?gift=ok");
        return;
      }
      window.location.replace(loginHref);
    })();
    return () => {
      cancelled = true;
    };
  }, [loginHref]);

  return (
    <section className="panel stub-card">
      <p className="muted center-text" role="status">
        {message}
      </p>
    </section>
  );
}
