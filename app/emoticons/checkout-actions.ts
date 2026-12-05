"use server";

import { getParentSession } from "@/lib/parent-auth-server";
import { getSiteOrigin } from "@/lib/parent-auth";
import { findMemberIdByEmail } from "@/lib/members-billing";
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

export type EmoticonGiftCheckoutResult =
  | { ok: true; url: string }
  | {
      ok: false;
      code:
        | "not_ready"
        | "need_login"
        | "invalid_email"
        | "not_found"
        | "self"
        | "error";
      message: string;
    };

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
          ? "년 이용 결제가 아직 준비 중이에요."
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

function normalizeGiftEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

function looksLikeEmail(email: string): boolean {
  if (email.length < 3 || email.length > 120) return false;
  const at = email.indexOf("@");
  if (at < 1) return false;
  if (email.indexOf(".", at) < at + 2) return false;
  return true;
}

/** 이모티콘 선물 · 받는 분(성인·가입 회원) 이메일로 결제 창 */
export async function createEmoticonGiftCheckoutAction(
  plan: EmoticonPlan,
  recipientEmailRaw: string,
): Promise<EmoticonGiftCheckoutResult> {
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
      message: "부모 로그인 후 선물할 수 있어요.",
    };
  }

  const recipientEmail = normalizeGiftEmail(recipientEmailRaw);
  if (!looksLikeEmail(recipientEmail)) {
    return {
      ok: false,
      code: "invalid_email",
      message: "받는 분 이메일을 다시 확인해 주세요.",
    };
  }

  const gifterEmail =
    typeof user.email === "string" ? user.email.trim().toLowerCase() : "";
  if (gifterEmail && gifterEmail === recipientEmail) {
    return {
      ok: false,
      code: "self",
      message: "본인에게는 선물할 수 없어요. 위쪽에서 직접 이용을 골라 주세요.",
    };
  }

  let recipientId: string | null = null;
  try {
    recipientId = await findMemberIdByEmail(recipientEmail);
  } catch (err) {
    console.error("createEmoticonGiftCheckoutAction lookup", err);
    return {
      ok: false,
      code: "error",
      message: "받는 분을 찾지 못했어요. 잠시 후 다시 해 주세요.",
    };
  }

  if (!recipientId) {
    return {
      ok: false,
      code: "not_found",
      message:
        "그 이메일로 가입된 회원이 없어요. 받는 분이 먼저 부모로 가입해야 해요.",
    };
  }

  if (recipientId === user.id) {
    return {
      ok: false,
      code: "self",
      message: "본인에게는 선물할 수 없어요. 위쪽에서 직접 이용을 골라 주세요.",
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
          ? "년 선물 결제가 아직 준비 중이에요."
          : "월 선물 결제가 아직 준비 중이에요.",
    };
  }

  const origin = getSiteOrigin();

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${origin}/emoticons?pay=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/emoticons?pay=cancel`,
      client_reference_id: recipientId,
      customer_email: gifterEmail || undefined,
      metadata: {
        kind: "emoticon_gift",
        plan,
        member_id: recipientId,
        email: recipientEmail.slice(0, 120),
        gifter_member_id: user.id,
        gifter_email: gifterEmail.slice(0, 120),
      },
      subscription_data: {
        metadata: {
          kind: "emoticon_gift",
          plan,
          member_id: recipientId,
          email: recipientEmail.slice(0, 120),
          gifter_member_id: user.id,
          gifter_email: gifterEmail.slice(0, 120),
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
    console.error("createEmoticonGiftCheckoutAction", err);
    return {
      ok: false,
      code: "error",
      message: "결제 창을 열지 못했어요. 잠시 후 다시 해 주세요.",
    };
  }
}
