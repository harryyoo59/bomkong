"use server";

import { getParentSession } from "@/lib/parent-auth-server";
import { getSiteOrigin } from "@/lib/parent-auth";
import {
  getStripeEmoticonMonthlyPriceId,
  getStripeEmoticonYearlyPriceId,
  getStripeSecretKeyIssue,
  isEmoticonCheckoutConfigured,
} from "@/lib/stripe-config";
import { getStripe } from "@/lib/stripe-server";

export type EmoticonPlan = "monthly" | "yearly";

export type EmoticonCheckoutResult =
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
  return "이모티콘 결제가 아직 준비 중이에요.";
}

function priceIdForPlan(plan: EmoticonPlan): string | null {
  if (plan === "yearly") return getStripeEmoticonYearlyPriceId();
  return getStripeEmoticonMonthlyPriceId();
}

/** 이모티콘만 이용 · 월/연 결제 창 */
export async function createEmoticonCheckoutAction(
  plan: EmoticonPlan,
): Promise<EmoticonCheckoutResult> {
  if (!isEmoticonCheckoutConfigured()) {
    return {
      ok: false,
      code: "not_ready",
      message: "이모티콘 결제가 아직 준비 중이에요. 사장님이 설정을 넣으면 열려요.",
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
      message: "부모 로그인 후 결제할 수 있어요.",
    };
  }

  const stripe = getStripe();
  const priceId = priceIdForPlan(plan);
  if (!stripe || !priceId) {
    return {
      ok: false,
      code: "not_ready",
      message:
        plan === "yearly"
          ? "연 이용 결제가 아직 준비 중이에요."
          : "월 이용 결제가 아직 준비 중이에요.",
    };
  }

  const origin = getSiteOrigin();
  const email = typeof user.email === "string" ? user.email : "";

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${origin}/emoticons?pay=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/emoticons?pay=cancel`,
      client_reference_id: user.id,
      customer_email: email || undefined,
      metadata: {
        kind: "emoticon",
        plan,
        member_id: user.id,
        email: email.slice(0, 120),
      },
      subscription_data: {
        metadata: {
          kind: "emoticon",
          plan,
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
    console.error("createEmoticonCheckoutAction", err);
    return {
      ok: false,
      code: "error",
      message: "결제 창을 열지 못했어요. 잠시 후 다시 해 주세요.",
    };
  }
}
