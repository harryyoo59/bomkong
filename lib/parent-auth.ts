/** 부모(보호자) 로그인 — 아이 전용 계정은 없음 · 이메일·카카오·구글·전화 */

export const PARENT_AUTH_CALLBACK_PATH = "/auth/callback";
/** 카카오·구글 로그인 마무리(폰에서도 쿠키가 맞게 붙도록 브라우저에서 처리) */
export const PARENT_AUTH_FINISH_PATH = "/auth/finish";
export const PARENT_AUTH_CONFIRM_PATH = "/auth/confirm";
/** 메일 링크 타고 온 뒤 새 비밀번호 정하는 화면 */
export const PARENT_RESET_PASSWORD_PATH = "/parent-reset-password";

export function getSiteOrigin(): string {
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  const fromEnv =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.NEXT_PUBLIC_VERCEL_URL?.trim();
  if (fromEnv) {
    if (fromEnv.startsWith("http")) return fromEnv.replace(/\/$/, "");
    return `https://${fromEnv.replace(/\/$/, "")}`;
  }
  return "https://www.bom-kong.com";
}

/**
 * 손님·지인에게 보내는 공개 주소.
 * 미리보기 주소(베셀)로 가지 않게, 사이트 주소만 씀.
 */
export function getPublicSiteOrigin(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (fromEnv) {
    if (fromEnv.startsWith("http")) return fromEnv.replace(/\/$/, "");
    return `https://${fromEnv.replace(/\/$/, "")}`;
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    const origin = window.location.origin.replace(/\/$/, "");
    if (!origin.includes("vercel.app")) return origin;
  }
  return "https://www.bom-kong.com";
}

export function parentAuthCallbackUrl(nextPath = "/"): string {
  const origin = getSiteOrigin();
  const next = nextPath.startsWith("/") ? nextPath : `/${nextPath}`;
  const url = new URL(PARENT_AUTH_CALLBACK_PATH, origin);
  url.searchParams.set("next", next);
  return url.toString();
}

/** 카카오·구글 OAuth가 돌아올 주소 — 브라우저에서 로그인 마무리 */
export function parentAuthFinishUrl(nextPath = "/"): string {
  // 미리보기·다른 주소로 돌아가면 OAuth 로그인이 막히므로 공개 주소만 씀
  const origin = getPublicSiteOrigin();
  const next = nextPath.startsWith("/") ? nextPath : `/${nextPath}`;
  const url = new URL(PARENT_AUTH_FINISH_PATH, origin);
  url.searchParams.set("next", next);
  return url.toString();
}

/** 메일 템플릿(토큰 링크)용 — 다른 기기에서도 로그인 마무리 */
export function parentAuthConfirmUrl(nextPath = "/"): string {
  const origin = getSiteOrigin();
  const next = nextPath.startsWith("/") ? nextPath : `/${nextPath}`;
  const url = new URL(PARENT_AUTH_CONFIRM_PATH, origin);
  url.searchParams.set("next", next);
  return url.toString();
}

/** 비밀번호 찾기 메일 → 돌아와서 새 비밀번호 정하기 */
export function parentPasswordResetRedirectUrl(): string {
  return parentAuthCallbackUrl(PARENT_RESET_PASSWORD_PATH);
}

export function safeNextPath(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  return raw;
}

/**
 * 카카오 로그인 주소에서 이메일 동의를 뺍니다.
 * 이메일 항목은 사업자 앱만 켤 수 있어서, 그대로 두면 카카오가 로그인을 거절합니다.
 * 닉네임·사진 동의만 남깁니다.
 */
export function kakaoAuthorizeUrlWithoutEmail(rawUrl: string): string {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return rawUrl;
  }
  const scope = url.searchParams.get("scope");
  if (!scope) return rawUrl;
  const parts = scope.split(/[\s,]+/).filter(Boolean);
  const next = parts.filter((item) => item !== "account_email");
  if (next.length === parts.length) return rawUrl;
  if (next.length === 0) {
    url.searchParams.delete("scope");
  } else {
    const joiner = scope.includes(",") && !scope.includes(" ") ? "," : " ";
    url.searchParams.set("scope", next.join(joiner));
  }
  return url.toString();
}
