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
  emoticon_billing_status: MemberBillingStatus;
  emoticon_stripe_subscription_id: string | null;
  emoticon_paid_until: string | null;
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
        "id,email,billing_status,stripe_customer_id,stripe_subscription_id,paid_until,emoticon_billing_status,emoticon_stripe_subscription_id,emoticon_paid_until",
      )
      .eq("id", memberId.trim())
      .maybeSingle();
    if (error || !data) return null;
    const row = data as Partial<MemberRow> & {
      id: string;
      email: string;
      billing_status: MemberBillingStatus;
    };
    return {
      id: row.id,
      email: row.email,
      billing_status: row.billing_status,
      stripe_customer_id: row.stripe_customer_id ?? null,
      stripe_subscription_id: row.stripe_subscription_id ?? null,
      paid_until: row.paid_until ?? null,
      emoticon_billing_status: row.emoticon_billing_status ?? "none",
      emoticon_stripe_subscription_id:
        row.emoticon_stripe_subscription_id ?? null,
      emoticon_paid_until: row.emoticon_paid_until ?? null,
    };
  } catch {
    return null;
  }
}

function isPaidUntilActive(
  status: MemberBillingStatus,
  paidUntil: string | null | undefined,
): boolean {
  if (status !== "paid" && status !== "past_due") return false;
  if (!paidUntil) return status === "paid";
  const until = Date.parse(paidUntil);
  if (!Number.isFinite(until)) return status === "paid";
  return until > Date.now() - 24 * 60 * 60 * 1000;
}

export function isMemberSubscriptionActive(
  row: MemberRow | null | undefined,
): boolean {
  if (!row) return false;
  return isPaidUntilActive(row.billing_status, row.paid_until);
}

/** 이모티콘 단독 결제(월/연)가 살아 있는지 */
export function isEmoticonOnlyPaid(
  row: MemberRow | null | undefined,
): boolean {
  if (!row) return false;
  return isPaidUntilActive(
    row.emoticon_billing_status,
    row.emoticon_paid_until,
  );
}

/** 정기 구독 중이거나 이모티콘 단독 결제가 살아 있으면 이모티콘 이용 가능 */
export function isEmoticonAccessActive(
  row: MemberRow | null | undefined,
): boolean {
  if (!row) return false;
  if (isMemberSubscriptionActive(row)) return true;
  return isEmoticonOnlyPaid(row);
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

/** 웹훅에서 호출 — 이모티콘 단독 구독 상태 저장 */
export async function applyEmoticonBilling(input: {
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
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/apply_emoticon_billing`, {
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
    throw new Error(`apply_emoticon_billing failed: ${text}`);
  }
}

/** 선물하기: 이메일로 이미 가입된 회원 id 찾기 */
export async function findMemberIdByEmail(
  email: string,
): Promise<string | null> {
  const want = email.trim().toLowerCase();
  if (want.length < 3 || !want.includes("@")) return null;
  const secret = getBillingAppSecret();
  if (!secret) {
    throw new Error("billing secret missing");
  }
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/rpc/find_member_id_by_email`,
    {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        p_secret: secret,
        p_email: want,
      }),
    },
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`find_member_id_by_email failed: ${text}`);
  }
  const data = (await res.json()) as string | null;
  if (typeof data !== "string" || !data.trim()) return null;
  return data.trim();
}
