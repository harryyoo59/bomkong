/** 선물 토큰을 폰·브라우저에 남겨 로그아웃 후에도 다시 붙이기 */

export const EMOTICON_GIFT_STORAGE_KEY = "bomkong_emoticon_gift_v1";
/** httpOnly 가 날아도 JS가 읽을 수 있는 보조 기억 */
export const EMOTICON_GIFT_CLIENT_COOKIE = "bomkong_emoticon_gift_client";

export function readStoredEmoticonGiftToken(): string {
  if (typeof window === "undefined") return "";
  try {
    const fromStore =
      window.localStorage.getItem(EMOTICON_GIFT_STORAGE_KEY)?.trim() || "";
    if (fromStore.length >= 16) return fromStore;
  } catch {
    /* ignore */
  }
  try {
    const raw = document.cookie || "";
    const parts = raw.split(";").map((p) => p.trim());
    for (const part of parts) {
      if (!part.startsWith(`${EMOTICON_GIFT_CLIENT_COOKIE}=`)) continue;
      const value = decodeURIComponent(
        part.slice(EMOTICON_GIFT_CLIENT_COOKIE.length + 1),
      ).trim();
      if (value.length >= 16) return value;
    }
  } catch {
    /* ignore */
  }
  return "";
}

export function rememberEmoticonGiftToken(token: string | null | undefined) {
  if (typeof window === "undefined") return;
  const next = token?.trim() || "";
  if (next.length < 16) return;
  try {
    window.localStorage.setItem(EMOTICON_GIFT_STORAGE_KEY, next);
  } catch {
    /* ignore */
  }
}
