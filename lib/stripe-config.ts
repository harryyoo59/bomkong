/** Stripe 정기구독 설정 — 키 값은 코드에 넣지 않음. 호스팅 환경변수만 씀. */

export function getStripeSecretKey(): string | null {
  const v = process.env.STRIPE_SECRET_KEY?.trim();
  return v || null;
}

export function getStripePriceId(): string | null {
  const v = process.env.STRIPE_PRICE_ID?.trim();
  return v || null;
}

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

export function getBillingAppSecret(): string | null {
  const v = process.env.BILLING_APP_SECRET?.trim();
  return v || null;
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
