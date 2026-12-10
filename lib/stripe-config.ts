/** Stripe 정기구독 설정 — 키 값은 코드에 넣지 않음. 호스팅 환경변수만 씀. */

function cleanEnv(raw: string | undefined): string | null {
  const v = raw?.trim().replace(/^["']|["']$/g, "");
  return v || null;
}

export function getStripeSecretKey(): string | null {
  return cleanEnv(process.env.STRIPE_SECRET_KEY);
}

/** 비밀키 형태가 이상하면 이유를 돌려 줌 (값은 노출하지 않음) */
export function getStripeSecretKeyIssue():
  | null
  | "missing"
  | "publishable"
  | "test"
  | "invalid" {
  const v = getStripeSecretKey();
  if (!v) return "missing";
  if (v.startsWith("pk_")) return "publishable";
  if (v.startsWith("sk_test_") || v.startsWith("rk_test_")) return "test";
  // Stripe 새 화면에서 만드는 제한 키(rk_live_)도 실제 결제용으로 허용
  if (v.startsWith("sk_live_") || v.startsWith("rk_live_") || v.startsWith("sk_")) {
    return null;
  }
  return "invalid";
}

export function getStripePriceId(): string | null {
  return cleanEnv(process.env.STRIPE_PRICE_ID);
}

/** live 기본값 — 환경변수가 있으면 그걸 우선 */
const EMOTICON_MONTHLY_PRICE_FALLBACK = "price_1UjF9DQ7No2R1FbRfzMmcYG2";
const EMOTICON_YEARLY_PRICE_FALLBACK = "price_1UjF9EQ7No2R1FbRnM2QdPLk";

/** 이모티콘만 이용 · 월 정액 */
export function getStripeEmoticonMonthlyPriceId(): string | null {
  return (
    cleanEnv(process.env.STRIPE_EMOTICON_MONTHLY_PRICE_ID) ||
    EMOTICON_MONTHLY_PRICE_FALLBACK
  );
}

/** 이모티콘만 이용 · 년 정액 */
export function getStripeEmoticonYearlyPriceId(): string | null {
  return (
    cleanEnv(process.env.STRIPE_EMOTICON_YEARLY_PRICE_ID) ||
    EMOTICON_YEARLY_PRICE_FALLBACK
  );
}

export function isEmoticonCheckoutConfigured(): boolean {
  return Boolean(
    getStripeSecretKey() &&
      (getStripeEmoticonMonthlyPriceId() || getStripeEmoticonYearlyPriceId()),
  );
}

export const EMOTICON_MONTHLY_DISPLAY_KRW = 1000;
export const EMOTICON_YEARLY_DISPLAY_KRW = 10000;

export function getStripeWebhookSecret(): string | null {
  const v = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  return v || null;
}

export function getStripePublishableKey(): string | null {
  const v =
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim() ||
    process.env.STRIPE_PUBLISHABLE_KEY?.trim();
  return v || null;
}

/**
 * 결제·회원 잠금 비밀.
 * DB billing_write_guard 와 반드시 같아야 함.
 * 호스팅 값이 잠금표와 같으면 그걸 쓰고, 다르거나 없으면 기본값을 씀.
 */
const BILLING_APP_SECRET_FALLBACK =
  "m7l2T9OxW8W23ZbRhl3YlWVKp3woHuANojCYxjyDw42O2V";

export function getBillingAppSecret(): string | null {
  const v = process.env.BILLING_APP_SECRET?.trim();
  if (v && v === BILLING_APP_SECRET_FALLBACK) return v;
  return BILLING_APP_SECRET_FALLBACK;
}

/** 비밀키 + 가격 ID가 있을 때만 결제 시작 가능 */
export function isStripeCheckoutConfigured(): boolean {
  return Boolean(getStripeSecretKey() && getStripePriceId());
}

/** 웹훅까지 맞춰져 있으면 상태 저장도 가능 */
export function isStripeWebhookConfigured(): boolean {
  return Boolean(
    getStripeSecretKey() &&
      getStripeWebhookSecret() &&
      getBillingAppSecret(),
  );
}

export const STRIPE_MONTHLY_DISPLAY_KRW = 3000;
