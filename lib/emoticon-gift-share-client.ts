export const GIFT_SHARE_TEXT =
  "봄이콩이 이모티콘 선물이에요. 로그인 없이 바로 쓸 수 있어요.";

export function giftShareMessage(shareUrl: string) {
  return `${GIFT_SHARE_TEXT}\n${shareUrl}`;
}

export type GiftNativeShareResult = "shared" | "copied" | "failed";

/**
 * 폰 공유 창을 바로 연다. (카톡·문자 등은 폰에서 고름)
 * 공유 창이 없으면 주소를 복사한다.
 */
export async function openNativeGiftShare(
  shareUrl: string,
): Promise<GiftNativeShareResult> {
  const text = GIFT_SHARE_TEXT;
  const message = giftShareMessage(shareUrl);

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({
        title: "봄이콩이 이모티콘 선물",
        text,
        url: shareUrl,
      });
      return "shared";
    } catch (err) {
      const name =
        err && typeof err === "object" && "name" in err
          ? String((err as { name?: string }).name)
          : "";
      // 사용자가 닫으면 실패로 보지 않음 — 다시 열기 안내
      if (name === "AbortError") return "failed";
    }
  }

  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(message);
      return "copied";
    }
  } catch {
    /* ignore */
  }
  return "failed";
}
