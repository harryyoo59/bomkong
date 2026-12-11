"use client";

import { useEffect } from "react";
import { restoreEmoticonGiftCookieAction } from "@/app/emoticons/actions";
import {
  rememberEmoticonGiftToken,
  readStoredEmoticonGiftToken,
} from "@/lib/emoticon-gift-client";

type Props = {
  /** 서버가 확인한 살아 있는 선물 토큰 */
  token?: string | null;
  /**
   * 서버에 선물이 없을 때 폰 기억으로 다시 붙이면 화면을 새로고침할지.
   * (로그인만 된 채 선물이 「안 뜨는」 화면을 바로 고쳐 줌)
   */
  refreshIfRestored?: boolean;
};

/**
 * 선물 이용을 폰에 남겨 두고, 빠졌으면 다시 붙입니다.
 * (로그인·로그아웃 후에도 무료 이용이 유지되게)
 */
export function EmoticonGiftKeepAlive({
  token = null,
  refreshIfRestored = false,
}: Props) {
  useEffect(() => {
    if (token?.trim()) {
      rememberEmoticonGiftToken(token);
      return;
    }

    const stored = readStoredEmoticonGiftToken();
    if (!stored) return;

    let cancelled = false;
    void (async () => {
      const result = await restoreEmoticonGiftCookieAction(stored);
      if (cancelled) return;
      if (!result.ok) return;
      rememberEmoticonGiftToken(stored);
      if (refreshIfRestored) {
        window.location.replace("/emoticons?gift=ok");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, refreshIfRestored]);

  return null;
}
