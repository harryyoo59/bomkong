import { NextResponse } from "next/server";
import type Stripe from "stripe";
import {
  applyMemberBilling,
  type MemberBillingStatus,
} from "@/lib/members-billing";
import { getStripeWebhookSecret } from "@/lib/stripe-config";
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

async function markBilling(input: {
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
        const email =
          (session.metadata?.email as string | undefined) ||
          session.customer_details?.email ||
          session.customer_email ||
          null;
        if (session.subscription) {
          const sub = await stripe.subscriptions.retrieve(
            String(session.subscription),
          );
          await markBilling({
            memberId,
            status: "paid",
            customerId: session.customer ? String(session.customer) : null,
            subscriptionId: String(sub.id),
            paidUntil: paidUntilIso(sub),
            email,
          });
        } else {
          await markBilling({
            memberId,
            status: "paid",
            customerId: session.customer ? String(session.customer) : null,
            subscriptionId: null,
            paidUntil: null,
            email,
          });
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
        await markBilling({
          memberId,
          status: "paid",
          customerId: sub.customer ? String(sub.customer) : null,
          subscriptionId: String(sub.id),
          paidUntil: paidUntilIso(sub),
          email: (sub.metadata?.email as string | undefined) || null,
        });
      }
    }

    if (event.type === "invoice.payment_failed") {
      const invoice = event.data.object as Stripe.Invoice;
      if (invoice.subscription) {
        const sub = await stripe.subscriptions.retrieve(
          String(invoice.subscription),
        );
        const memberId = memberIdFromObject(sub);
        await markBilling({
          memberId,
          status: "past_due",
          customerId: sub.customer ? String(sub.customer) : null,
          subscriptionId: String(sub.id),
          paidUntil: paidUntilIso(sub),
          email: (sub.metadata?.email as string | undefined) || null,
        });
      }
    }

    if (event.type === "customer.subscription.updated") {
      const sub = event.data.object as Stripe.Subscription;
      const memberId = memberIdFromObject(sub);
      const statusRaw = String(sub.status || "");
      let status: MemberBillingStatus = "none";
      if (statusRaw === "active" || statusRaw === "trialing") status = "paid";
      else if (statusRaw === "past_due" || statusRaw === "unpaid")
        status = "past_due";
      else if (
        statusRaw === "canceled" ||
        statusRaw === "incomplete_expired"
      )
        status = "canceled";
      else if (statusRaw === "incomplete") status = "none";
      else status = "past_due";

      await markBilling({
        memberId,
        status,
        customerId: sub.customer ? String(sub.customer) : null,
        subscriptionId: String(sub.id),
        paidUntil: paidUntilIso(sub),
        email: (sub.metadata?.email as string | undefined) || null,
      });
    }

    if (event.type === "customer.subscription.deleted") {
      const sub = event.data.object as Stripe.Subscription;
      const memberId = memberIdFromObject(sub);
      await markBilling({
        memberId,
        status: "canceled",
        customerId: sub.customer ? String(sub.customer) : null,
        subscriptionId: String(sub.id),
        paidUntil: null,
        email: (sub.metadata?.email as string | undefined) || null,
      });
    }
  } catch (err) {
    console.error("stripe webhook handler failed", err);
    return NextResponse.json({ error: "handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
