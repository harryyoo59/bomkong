"use server";

import { getParentSession } from "@/lib/parent-auth-server";
import { getSiteOrigin } from "@/lib/parent-auth";
import {
  getStripePriceId,
  getStripeSecretKeyIssue,
  isStripeCheckoutConfigured,
} from "@/lib/stripe-config";
import { getStripe } from "@/lib/stripe-server";

export type CheckoutResult =
  | { ok: true; url: string }
  | { ok: false; code: "not_ready" | "need_login" | "error"; message: string };

function secretKeyIssueMessage(
  issue: NonNullable<ReturnType<typeof getStripeSecretKeyIssue>>,
): string {
  if (issue === "publishable") {
    return "공개키(pk_)가 들어가 있어요. 비밀키(sk_live_)로 바꿔 주세요.";
  }
  if (issue === "test") {
    return "테스트용 비밀키가 들어가 있어요. 실제 결제용(sk_live_)으로 바꿔 주세요.";
  }
  if (issue === "invalid") {
    return "비밀키 형식이 이상해요. Stripe Secret key(sk_live_)를 다시 넣어 주세요.";
  }
  return "구독 결제가 아직 준비 중이에요. 사장님이 설정을 넣으면 열려요.";
}

function stripeCheckoutErrorMessage(err: unknown): string {
  if (!err || typeof err !== "object") {
    return "결제 창을 열지 못했어요. 잠시 후 다시 해 주세요.";
  }
  const e = err as { type?: string; code?: string; message?: string };
  const message = (e.message || "").toLowerCase();
  if (
    e.type === "StripeAuthenticationError" ||
    message.includes("invalid api key") ||
    message.includes("api key provided")
  ) {
    return "결제 비밀키가 맞지 않아요. Stripe Live 비밀키(sk_live_)를 다시 확인해 주세요.";
  }
  if (e.code === "resource_missing" || message.includes("no such price")) {
    return "가격 번호가 이 결제 계정에 없어요. STRIPE_PRICE_ID를 확인해 주세요.";
  }
  if (message.includes("no such customer")) {
    return "고객 정보가 맞지 않아요. 다시 로그인한 뒤 시도해 주세요.";
  }
  return "결제 창을 열지 못했어요. 잠시 후 다시 해 주세요.";
}

/**
 * 보호자 확인 뒤 호출. 부모 로그인 + Stripe 설정이 있을 때만 Checkout 주소를 줌.
 */
export async function createSubscriptionCheckoutAction(): Promise<CheckoutResult> {
  if (!isStripeCheckoutConfigured()) {
    return {
      ok: false,
      code: "not_ready",
      message: "구독 결제가 아직 준비 중이에요. 사장님이 설정을 넣으면 열려요.",
    };
  }

  const keyIssue = getStripeSecretKeyIssue();
  if (keyIssue) {
    return {
      ok: false,
      code: "not_ready",
      message: secretKeyIssueMessage(keyIssue),
    };
  }

  const user = await getParentSession();
  if (!user) {
    return {
      ok: false,
      code: "need_login",
      message: "부모 로그인 후 구독할 수 있어요.",
    };
  }

  const stripe = getStripe();
  const priceId = getStripePriceId();
  if (!stripe || !priceId) {
    return {
      ok: false,
      code: "not_ready",
      message: "구독 결제가 아직 준비 중이에요.",
    };
  }

  const origin = getSiteOrigin();
  const email = typeof user.email === "string" ? user.email : "";

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${origin}/subscribe?pay=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/subscribe?pay=cancel`,
      client_reference_id: user.id,
      customer_email: email || undefined,
      metadata: {
        member_id: user.id,
        email: email.slice(0, 120),
      },
      subscription_data: {
        metadata: {
          member_id: user.id,
          email: email.slice(0, 120),
        },
      },
      locale: "ko",
    });

    if (!session.url) {
      return {
        ok: false,
        code: "error",
        message: "결제 창을 만들지 못했어요. 잠시 후 다시 해 주세요.",
      };
    }

    return { ok: true, url: session.url };
  } catch (err) {
    console.error("createSubscriptionCheckoutAction", err);
    return {
      ok: false,
      code: "error",
      message: stripeCheckoutErrorMessage(err),
    };
  }
}
