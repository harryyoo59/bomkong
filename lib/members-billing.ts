import { createParentAuthServerClient } from "@/lib/parent-auth-server";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase-public";
import { getBillingAppSecret } from "@/lib/stripe-config";

export type MemberBillingStatus = "none" | "paid" | "past_due" | "canceled";

export type MemberRow = {
  id: string;
  email: string;
  billing_status: MemberBillingStatus;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  paid_until: string | null;
};

/** 부모 로그인 쿠키로 자기 구독 상태만 읽음 */
export async function fetchMemberById(
  memberId: string,
): Promise<MemberRow | null> {
  if (!memberId.trim()) return null;
  try {
    const supabase = await createParentAuthServerClient();
    const { data, error } = await supabase
      .from("members")
      .select(
        "id,email,billing_status,stripe_customer_id,stripe_subscription_id,paid_until",
      )
      .eq("id", memberId.trim())
      .maybeSingle();
    if (error || !data) return null;
    return data as MemberRow;
  } catch {
    return null;
  }
}

export function isMemberSubscriptionActive(
  row: MemberRow | null | undefined,
): boolean {
  if (!row) return false;
  if (row.billing_status !== "paid" && row.billing_status !== "past_due") {
    return false;
  }
  if (!row.paid_until) return row.billing_status === "paid";
  const until = Date.parse(row.paid_until);
  if (!Number.isFinite(until)) return row.billing_status === "paid";
  return until > Date.now() - 24 * 60 * 60 * 1000;
}

/** 웹훅에서 호출 — 비밀글이 맞을 때만 회원 결제 상태 저장 */
export async function applyMemberBilling(input: {
  memberId: string;
  billingStatus: MemberBillingStatus;
  customerId?: string | null;
  subscriptionId?: string | null;
  paidUntil?: string | null;
  email?: string | null;
}): Promise<void> {
  const secret = getBillingAppSecret();
  if (!secret) {
    throw new Error("billing secret missing");
  }
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/apply_member_billing`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      p_secret: secret,
      p_member_id: input.memberId,
      p_billing_status: input.billingStatus,
      p_stripe_customer_id: input.customerId || null,
      p_stripe_subscription_id: input.subscriptionId || null,
      p_paid_until: input.paidUntil || null,
      p_email: input.email || null,
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`apply_member_billing failed: ${text}`);
  }
}
