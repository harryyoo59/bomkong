import { NextResponse } from "next/server";
import type Stripe from "stripe";
import {
  applyEmoticonBilling,
  applyMemberBilling,
  type MemberBillingStatus,
} from "@/lib/members-billing";
import {
  getStripeEmoticonMonthlyPriceId,
  getStripeEmoticonYearlyPriceId,
  getStripeWebhookSecret,
} from "@/lib/stripe-config";
import { getStripe } from "@/lib/stripe-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function memberIdFromObject(obj: {
  client_reference_id?: string | null;
  metadata?: Stripe.Metadata | null;
} | null): string {
  if (!obj) return "";
  if (obj.client_reference_id) return String(obj.client_reference_id).trim();
  if (obj.metadata?.member_id) return String(obj.metadata.member_id).trim();
  return "";
}

function paidUntilIso(sub: Stripe.Subscription): string | null {
  if (!sub.current_period_end) return null;
  return new Date(sub.current_period_end * 1000).toISOString();
}

function emoticonKindOf(
  meta: Stripe.Metadata | null | undefined,
): "emoticon" | "emoticon_gift" | null {
  const kind = String(meta?.kind || "").trim();
  if (kind === "emoticon" || kind === "emoticon_gift") return kind;
  return null;
}

function isEmoticonKind(meta: Stripe.Metadata | null | undefined): boolean {
  return emoticonKindOf(meta) !== null;
}

function subscriptionLooksEmoticon(sub: Stripe.Subscription): boolean {
  if (isEmoticonKind(sub.metadata)) return true;
  const monthly = getStripeEmoticonMonthlyPriceId();
  const yearly = getStripeEmoticonYearlyPriceId();
  const priceId = sub.items?.data?.[0]?.price?.id;
  if (!priceId) return false;
  return priceId === monthly || priceId === yearly;
}

/** 선물은 결제자(보내는 분) Stripe 고객번호를 받는 분 회원에 쓰지 않음 */
function customerIdForEmoticonApply(
  kind: "emoticon" | "emoticon_gift" | null,
  customerId: string | null,
): string | null {
  if (kind === "emoticon_gift") return null;
  return customerId;
}

function statusFromSubscription(sub: Stripe.Subscription): MemberBillingStatus {
  const statusRaw = String(sub.status || "");
  if (statusRaw === "active" || statusRaw === "trialing") return "paid";
  if (statusRaw === "past_due" || statusRaw === "unpaid") return "past_due";
  if (statusRaw === "canceled" || statusRaw === "incomplete_expired")
    return "canceled";
  if (statusRaw === "incomplete") return "none";
  return "past_due";
}

async function markVideoBilling(input: {
  memberId: string;
  status: MemberBillingStatus;
  customerId?: string | null;
  subscriptionId?: string | null;
  paidUntil?: string | null;
  email?: string | null;
}) {
  if (!input.memberId) return;
  await applyMemberBilling({
    memberId: input.memberId,
    billingStatus: input.status,
    customerId: input.customerId,
    subscriptionId: input.subscriptionId,
    paidUntil: input.paidUntil,
    email: input.email,
  });
}

async function markEmoticonBilling(input: {
  memberId: string;
  status: MemberBillingStatus;
  customerId?: string | null;
  subscriptionId?: string | null;
  paidUntil?: string | null;
  email?: string | null;
}) {
  if (!input.memberId) return;
  await applyEmoticonBilling({
    memberId: input.memberId,
    billingStatus: input.status,
    customerId: input.customerId,
    subscriptionId: input.subscriptionId,
    paidUntil: input.paidUntil,
    email: input.email,
  });
}

export async function POST(request: Request) {
  const stripe = getStripe();
  const whSecret = getStripeWebhookSecret();
  if (!stripe || !whSecret) {
    return NextResponse.json(
      { error: "webhook not configured" },
      { status: 503 },
    );
  }

  const sig = request.headers.get("stripe-signature");
  if (!sig) {
    return NextResponse.json({ error: "missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    const rawBody = await request.text();
    event = stripe.webhooks.constructEvent(rawBody, sig, whSecret);
  } catch (err) {
    console.error("stripe webhook signature failed", err);
    return NextResponse.json({ error: "invalid signature" }, { status: 400 });
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode === "subscription") {
        const memberId = memberIdFromObject(session);
        const sessionKind = emoticonKindOf(session.metadata);
        const email =
          (session.metadata?.email as string | undefined) ||
          (sessionKind === "emoticon_gift"
            ? null
            : session.customer_details?.email || session.customer_email) ||
          null;
        const emoticonCheckout = sessionKind !== null;
        const rawCustomerId = session.customer
          ? String(session.customer)
          : null;
        if (session.subscription) {
          const sub = await stripe.subscriptions.retrieve(
            String(session.subscription),
          );
          const subKind = emoticonKindOf(sub.metadata) || sessionKind;
          const useEmoticon =
            emoticonCheckout || subscriptionLooksEmoticon(sub);
          const payload = {
            memberId,
            status: "paid" as const,
            customerId: useEmoticon
              ? customerIdForEmoticonApply(subKind, rawCustomerId)
              : rawCustomerId,
            subscriptionId: String(sub.id),
            paidUntil: paidUntilIso(sub),
            email,
          };
          if (useEmoticon) await markEmoticonBilling(payload);
          else await markVideoBilling(payload);
        } else {
          const payload = {
            memberId,
            status: "paid" as const,
            customerId: emoticonCheckout
              ? customerIdForEmoticonApply(sessionKind, rawCustomerId)
              : rawCustomerId,
            subscriptionId: null,
            paidUntil: null,
            email,
          };
          if (emoticonCheckout) await markEmoticonBilling(payload);
          else await markVideoBilling(payload);
        }
      }
    }

    if (event.type === "invoice.paid") {
      const invoice = event.data.object as Stripe.Invoice;
      if (invoice.subscription) {
        const sub = await stripe.subscriptions.retrieve(
          String(invoice.subscription),
        );
        const memberId = memberIdFromObject(sub);
        const kind = emoticonKindOf(sub.metadata);
        const rawCustomerId = sub.customer ? String(sub.customer) : null;
        const useEmoticon = subscriptionLooksEmoticon(sub);
        const payload = {
          memberId,
          status: "paid" as const,
          customerId: useEmoticon
            ? customerIdForEmoticonApply(kind, rawCustomerId)
            : rawCustomerId,
          subscriptionId: String(sub.id),
          paidUntil: paidUntilIso(sub),
          email: (sub.metadata?.email as string | undefined) || null,
        };
        if (useEmoticon) await markEmoticonBilling(payload);
        else await markVideoBilling(payload);
      }
    }

    if (event.type === "invoice.payment_failed") {
      const invoice = event.data.object as Stripe.Invoice;
      if (invoice.subscription) {
        const sub = await stripe.subscriptions.retrieve(
          String(invoice.subscription),
        );
        const memberId = memberIdFromObject(sub);
        const kind = emoticonKindOf(sub.metadata);
        const rawCustomerId = sub.customer ? String(sub.customer) : null;
        const useEmoticon = subscriptionLooksEmoticon(sub);
        const payload = {
          memberId,
          status: "past_due" as const,
          customerId: useEmoticon
            ? customerIdForEmoticonApply(kind, rawCustomerId)
            : rawCustomerId,
          subscriptionId: String(sub.id),
          paidUntil: paidUntilIso(sub),
          email: (sub.metadata?.email as string | undefined) || null,
        };
        if (useEmoticon) await markEmoticonBilling(payload);
        else await markVideoBilling(payload);
      }
    }

    if (event.type === "customer.subscription.updated") {
      const sub = event.data.object as Stripe.Subscription;
      const memberId = memberIdFromObject(sub);
      const kind = emoticonKindOf(sub.metadata);
      const rawCustomerId = sub.customer ? String(sub.customer) : null;
      const useEmoticon = subscriptionLooksEmoticon(sub);
      const payload = {
        memberId,
        status: statusFromSubscription(sub),
        customerId: useEmoticon
          ? customerIdForEmoticonApply(kind, rawCustomerId)
          : rawCustomerId,
        subscriptionId: String(sub.id),
        paidUntil: paidUntilIso(sub),
        email: (sub.metadata?.email as string | undefined) || null,
      };
      if (useEmoticon) await markEmoticonBilling(payload);
      else await markVideoBilling(payload);
    }

    if (event.type === "customer.subscription.deleted") {
      const sub = event.data.object as Stripe.Subscription;
      const memberId = memberIdFromObject(sub);
      const kind = emoticonKindOf(sub.metadata);
      const rawCustomerId = sub.customer ? String(sub.customer) : null;
      const useEmoticon = subscriptionLooksEmoticon(sub);
      const payload = {
        memberId,
        status: "canceled" as const,
        customerId: useEmoticon
          ? customerIdForEmoticonApply(kind, rawCustomerId)
          : rawCustomerId,
        subscriptionId: String(sub.id),
        paidUntil: null,
        email: (sub.metadata?.email as string | undefined) || null,
      };
      if (useEmoticon) await markEmoticonBilling(payload);
      else await markVideoBilling(payload);
    }
  } catch (err) {
    console.error("stripe webhook handler failed", err);
    return NextResponse.json({ error: "handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
