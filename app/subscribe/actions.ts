"use server";

import { getParentSession } from "@/lib/parent-auth-server";
import { getSiteOrigin } from "@/lib/parent-auth";
import {
  getStripePriceId,
  isStripeCheckoutConfigured,
} from "@/lib/stripe-config";
import { getStripe } from "@/lib/stripe-server";

export type CheckoutResult =
  | { ok: true; url: string }
  | { ok: false; code: "not_ready" | "need_login" | "error"; message: string };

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
      message: "결제 창을 열지 못했어요. 잠시 후 다시 해 주세요.",
    };
  }
}
