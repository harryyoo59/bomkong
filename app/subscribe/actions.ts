"use server";

import { fetchMemberById } from "@/lib/members-billing";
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
      automatic_tax: { enabled: true },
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

export type ManageResult =
  | { ok: true; message: string; cancelAtPeriodEnd: boolean; paidUntilLabel: string | null }
  | { ok: false; code: "need_login" | "not_ready" | "error"; message: string };

function formatPaidUntilLabel(unixSeconds: number | null | undefined): string | null {
  if (!unixSeconds) return null;
  try {
    return new Date(unixSeconds * 1000).toLocaleDateString("ko-KR", {
      timeZone: "Australia/Sydney",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return null;
  }
}

/** 구독 중일 때 해지 예약 여부·이용 만료일 */
export async function loadSubscriptionManageInfoAction(): Promise<{
  cancelAtPeriodEnd: boolean;
  paidUntilLabel: string | null;
} | null> {
  const user = await getParentSession();
  if (!user) return null;
  const member = await fetchMemberById(user.id);
  const subId = member?.stripe_subscription_id?.trim();
  if (!subId) {
    if (member?.paid_until) {
      const ms = Date.parse(member.paid_until);
      return {
        cancelAtPeriodEnd: false,
        paidUntilLabel: Number.isFinite(ms)
          ? new Date(ms).toLocaleDateString("ko-KR", {
              timeZone: "Australia/Sydney",
              year: "numeric",
              month: "long",
              day: "numeric",
            })
          : null,
      };
    }
    return null;
  }
  const stripe = getStripe();
  if (!stripe) return null;
  try {
    const sub = await stripe.subscriptions.retrieve(subId);
    return {
      cancelAtPeriodEnd: Boolean(sub.cancel_at_period_end),
      paidUntilLabel: formatPaidUntilLabel(sub.current_period_end),
    };
  } catch (err) {
    console.error("loadSubscriptionManageInfoAction", err);
    return null;
  }
}

/** 해지: 다음 결제는 막고, 이미 낸 달은 만료일까지 이용 */
export async function cancelSubscriptionAtPeriodEndAction(): Promise<ManageResult> {
  const user = await getParentSession();
  if (!user) {
    return {
      ok: false,
      code: "need_login",
      message: "부모 로그인 후 해지할 수 있어요.",
    };
  }
  const member = await fetchMemberById(user.id);
  const subId = member?.stripe_subscription_id?.trim();
  const stripe = getStripe();
  if (!stripe || !subId) {
    return {
      ok: false,
      code: "not_ready",
      message: "연결된 구독을 찾지 못했어요. 잠시 후 다시 해 주세요.",
    };
  }
  try {
    const sub = await stripe.subscriptions.update(subId, {
      cancel_at_period_end: true,
    });
    const paidUntilLabel = formatPaidUntilLabel(sub.current_period_end);
    return {
      ok: true,
      cancelAtPeriodEnd: true,
      paidUntilLabel,
      message: paidUntilLabel
        ? `해지 예약했어요. ${paidUntilLabel}까지는 그대로 이용할 수 있어요. 다음 달부터는 돈이 나가지 않아요.`
        : "해지 예약했어요. 이미 낸 달은 만료일까지 이용할 수 있어요. 다음 달부터는 돈이 나가지 않아요.",
    };
  } catch (err) {
    console.error("cancelSubscriptionAtPeriodEndAction", err);
    return {
      ok: false,
      code: "error",
      message: "해지를 예약하지 못했어요. 잠시 후 다시 해 주세요.",
    };
  }
}

/** 만료 전에 해지 예약 취소 → 다시 자동 연장 */
export async function resumeSubscriptionAction(): Promise<ManageResult> {
  const user = await getParentSession();
  if (!user) {
    return {
      ok: false,
      code: "need_login",
      message: "부모 로그인 후 다시 이어갈 수 있어요.",
    };
  }
  const member = await fetchMemberById(user.id);
  const subId = member?.stripe_subscription_id?.trim();
  const stripe = getStripe();
  if (!stripe || !subId) {
    return {
      ok: false,
      code: "not_ready",
      message: "연결된 구독을 찾지 못했어요. 잠시 후 다시 해 주세요.",
    };
  }
  try {
    const sub = await stripe.subscriptions.update(subId, {
      cancel_at_period_end: false,
    });
    return {
      ok: true,
      cancelAtPeriodEnd: false,
      paidUntilLabel: formatPaidUntilLabel(sub.current_period_end),
      message: "해지 예약을 취소했어요. 다음 달에도 자동으로 이어져요.",
    };
  } catch (err) {
    console.error("resumeSubscriptionAction", err);
    return {
      ok: false,
      code: "error",
      message: "다시 이어가지 못했어요. 잠시 후 다시 해 주세요.",
    };
  }
}
