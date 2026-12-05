import { shareSiteViaKakao } from "@/lib/kakao-share";

export const GIFT_SHARE_TEXT =
  "봄이콩이 이모티콘 선물이에요. 로그인 없이 바로 쓸 수 있어요.";

export type EmoticonGiftSendMethod = "sms" | "kakao";

const INTENT_KEY = "bomkong_emoticon_gift_send";

export type EmoticonGiftSendIntent = {
  method: EmoticonGiftSendMethod;
  phone: string;
};

export function giftShareMessage(shareUrl: string) {
  return `${GIFT_SHARE_TEXT}\n${shareUrl}`;
}

/** 전화 문자 앱 열기 (번호 없으면 문자 앱만 열고 본문만 채움) */
export function openSmsWithGift(phoneRaw: string, shareUrl: string) {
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
  // 거실 9번 「지인에게 알리기」와 같은 방식
  window.location.href = href;
}

export function saveEmoticonGiftSendIntent(intent: EmoticonGiftSendIntent) {
  try {
    sessionStorage.setItem(INTENT_KEY, JSON.stringify(intent));
  } catch {
    /* 저장 실패해도 결제는 진행 */
  }
}

export function readEmoticonGiftSendIntent(): EmoticonGiftSendIntent | null {
  try {
    const raw = sessionStorage.getItem(INTENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<EmoticonGiftSendIntent>;
    if (parsed.method !== "sms" && parsed.method !== "kakao") return null;
    return {
      method: parsed.method,
      phone: typeof parsed.phone === "string" ? parsed.phone : "",
    };
  } catch {
    return null;
  }
}

export function clearEmoticonGiftSendIntent() {
  try {
    sessionStorage.removeItem(INTENT_KEY);
  } catch {
    /* ignore */
  }
}

/** 결제 전 고른 방법으로 보내기. 안내 문장을 돌려줄 수 있음. */
export async function sendEmoticonGiftByIntent(
  intent: EmoticonGiftSendIntent,
  shareUrl: string,
): Promise<string | null> {
  if (intent.method === "sms") {
    openSmsWithGift(intent.phone, shareUrl);
    return null;
  }
  return shareSiteViaKakao(shareUrl, GIFT_SHARE_TEXT);
}
