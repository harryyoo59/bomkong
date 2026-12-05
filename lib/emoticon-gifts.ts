import { createHash, randomBytes } from "crypto";
import { cookies } from "next/headers";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase-public";
import { getBillingAppSecret } from "@/lib/stripe-config";
import type { MemberBillingStatus } from "@/lib/members-billing";
import { getSiteOrigin } from "@/lib/parent-auth";

export const EMOTICON_GIFT_COOKIE = "bomkong_emoticon_gift";

export type EmoticonGiftPlan = "monthly" | "yearly";

export type EmoticonGiftRow = {
  id: string;
  token: string;
  gifter_member_id: string;
  plan: EmoticonGiftPlan;
  billing_status: MemberBillingStatus;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  paid_until: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

function billingHeaders() {
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    "Content-Type": "application/json",
  };
}

function requireSecret(): string {
  const secret = getBillingAppSecret();
  if (!secret) throw new Error("billing secret missing");
  return secret;
}

function parseGiftJson(data: unknown): EmoticonGiftRow | null {
  if (!data || typeof data !== "object") return null;
  const row = data as Record<string, unknown>;
  const id = typeof row.id === "string" ? row.id.trim() : "";
  const token = typeof row.token === "string" ? row.token.trim() : "";
  if (!id || !token) return null;
  const plan = row.plan === "yearly" ? "yearly" : "monthly";
  const statusRaw = String(row.billing_status || "none");
  const billing_status = (
    ["none", "paid", "past_due", "canceled"].includes(statusRaw)
      ? statusRaw
      : "none"
  ) as MemberBillingStatus;
  return {
    id,
    token,
    gifter_member_id: String(row.gifter_member_id || ""),
    plan,
    billing_status,
    stripe_customer_id:
      typeof row.stripe_customer_id === "string"
        ? row.stripe_customer_id
        : null,
    stripe_subscription_id:
      typeof row.stripe_subscription_id === "string"
        ? row.stripe_subscription_id
        : null,
    paid_until:
      typeof row.paid_until === "string"
        ? row.paid_until
        : row.paid_until
          ? String(row.paid_until)
          : null,
  };
}

/** 선물 이용 기간이 살아 있는지 */
export function isEmoticonGiftActive(
  row: EmoticonGiftRow | null | undefined,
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

export function makeEmoticonGiftIds(): { id: string; token: string } {
  const id = randomBytes(16).toString("hex");
  const token = randomBytes(24).toString("base64url");
  return { id, token };
}

export function emoticonGiftClaimPath(token: string): string {
  return `/emoticons/gift/${encodeURIComponent(token)}`;
}

export function emoticonGiftShareUrl(token: string): string {
  return `${getSiteOrigin()}${emoticonGiftClaimPath(token)}`;
}

export async function createEmoticonGiftRecord(input: {
  id: string;
  token: string;
  gifterMemberId: string;
  plan: EmoticonGiftPlan;
}): Promise<void> {
  const secret = requireSecret();
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/create_emoticon_gift`, {
    method: "POST",
    headers: billingHeaders(),
    body: JSON.stringify({
      p_secret: secret,
      p_id: input.id,
      p_token: input.token,
      p_gifter_member_id: input.gifterMemberId,
      p_plan: input.plan,
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`create_emoticon_gift failed: ${text}`);
  }
}

export async function applyEmoticonGiftBilling(input: {
  giftId: string;
  billingStatus: MemberBillingStatus;
  customerId?: string | null;
  subscriptionId?: string | null;
  paidUntil?: string | null;
}): Promise<void> {
  const secret = requireSecret();
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/rpc/apply_emoticon_gift_billing`,
    {
      method: "POST",
      headers: billingHeaders(),
      body: JSON.stringify({
        p_secret: secret,
        p_gift_id: input.giftId,
        p_billing_status: input.billingStatus,
        p_stripe_customer_id: input.customerId || null,
        p_stripe_subscription_id: input.subscriptionId || null,
        p_paid_until: input.paidUntil || null,
      }),
    },
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`apply_emoticon_gift_billing failed: ${text}`);
  }
}

export async function applyEmoticonGiftBillingBySubscription(input: {
  subscriptionId: string;
  billingStatus: MemberBillingStatus;
  customerId?: string | null;
  paidUntil?: string | null;
}): Promise<void> {
  const secret = requireSecret();
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/rpc/apply_emoticon_gift_billing_by_subscription`,
    {
      method: "POST",
      headers: billingHeaders(),
      body: JSON.stringify({
        p_secret: secret,
        p_stripe_subscription_id: input.subscriptionId,
        p_billing_status: input.billingStatus,
        p_stripe_customer_id: input.customerId || null,
        p_paid_until: input.paidUntil || null,
      }),
    },
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `apply_emoticon_gift_billing_by_subscription failed: ${text}`,
    );
  }
}

export async function fetchEmoticonGiftByToken(
  token: string,
): Promise<EmoticonGiftRow | null> {
  const want = token.trim();
  if (want.length < 16) return null;
  const secret = requireSecret();
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/rpc/get_emoticon_gift_by_token`,
    {
      method: "POST",
      headers: billingHeaders(),
      body: JSON.stringify({
        p_secret: secret,
        p_token: want,
      }),
    },
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`get_emoticon_gift_by_token failed: ${text}`);
  }
  return parseGiftJson(await res.json());
}

export async function fetchEmoticonGiftById(
  giftId: string,
): Promise<EmoticonGiftRow | null> {
  const want = giftId.trim();
  if (!want) return null;
  const secret = requireSecret();
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/rpc/get_emoticon_gift_by_id`,
    {
      method: "POST",
      headers: billingHeaders(),
      body: JSON.stringify({
        p_secret: secret,
        p_id: want,
      }),
    },
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`get_emoticon_gift_by_id failed: ${text}`);
  }
  return parseGiftJson(await res.json());
}

function cookieMaxAgeSeconds(paidUntil: string | null): number {
  const fallback = 60 * 60 * 24 * 40; // ~40일
  if (!paidUntil) return fallback;
  const until = Date.parse(paidUntil);
  if (!Number.isFinite(until)) return fallback;
  const seconds = Math.floor((until - Date.now()) / 1000);
  if (seconds < 60) return 60;
  return Math.min(seconds, 60 * 60 * 24 * 400);
}

export async function setEmoticonGiftCookie(
  gift: EmoticonGiftRow,
): Promise<void> {
  const jar = await cookies();
  jar.set(EMOTICON_GIFT_COOKIE, gift.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: cookieMaxAgeSeconds(gift.paid_until),
  });
}

export async function clearEmoticonGiftCookie(): Promise<void> {
  const jar = await cookies();
  jar.delete(EMOTICON_GIFT_COOKIE);
}

/** 브라우저에 저장된 선물 토큰으로 이용 가능 여부 */
export async function getActiveEmoticonGiftAccess(): Promise<EmoticonGiftRow | null> {
  const jar = await cookies();
  const token = jar.get(EMOTICON_GIFT_COOKIE)?.value;
  if (!token) return null;
  try {
    const gift = await fetchEmoticonGiftByToken(token);
    if (!isEmoticonGiftActive(gift)) return null;
    return gift;
  } catch {
    return null;
  }
}

/** 같은 결제 세션인지 가볍게 가리기용(로그용) */
export function shortGiftFingerprint(giftId: string): string {
  return createHash("sha256").update(giftId).digest("hex").slice(0, 8);
}
