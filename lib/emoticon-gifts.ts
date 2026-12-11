import { createHash, randomBytes } from "crypto";
import { cookies } from "next/headers";
import { EMOTICON_GIFT_CLIENT_COOKIE } from "@/lib/emoticon-gift-client";
import { callMemberAdminRpc } from "@/lib/member-admin-rpc";
import type { MemberBillingStatus } from "@/lib/members-billing";
import { getPublicSiteOrigin } from "@/lib/parent-auth";

export const EMOTICON_GIFT_COOKIE = "bomkong_emoticon_gift";
export { EMOTICON_GIFT_CLIENT_COOKIE };

export type EmoticonGiftPlan = "monthly" | "yearly";

export type EmoticonGiftRow = {
  id: string;
  token: string;
  gifter_member_id: string;
  recipient_member_id?: string | null;
  plan: EmoticonGiftPlan;
  billing_status: MemberBillingStatus;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  paid_until: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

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
    recipient_member_id:
      typeof row.recipient_member_id === "string"
        ? row.recipient_member_id.trim() || null
        : null,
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
  return `${getPublicSiteOrigin()}${emoticonGiftClaimPath(token)}`;
}

export async function createEmoticonGiftRecord(input: {
  id: string;
  token: string;
  gifterMemberId: string;
  plan: EmoticonGiftPlan;
}): Promise<void> {
  await callMemberAdminRpc("create_emoticon_gift", {
    p_id: input.id,
    p_token: input.token,
    p_gifter_member_id: input.gifterMemberId,
    p_plan: input.plan,
  });
}

export async function applyEmoticonGiftBilling(input: {
  giftId: string;
  billingStatus: MemberBillingStatus;
  customerId?: string | null;
  subscriptionId?: string | null;
  paidUntil?: string | null;
}): Promise<void> {
  await callMemberAdminRpc("apply_emoticon_gift_billing", {
    p_gift_id: input.giftId,
    p_billing_status: input.billingStatus,
    p_stripe_customer_id: input.customerId || null,
    p_stripe_subscription_id: input.subscriptionId || null,
    p_paid_until: input.paidUntil || null,
  });
}

export async function applyEmoticonGiftBillingBySubscription(input: {
  subscriptionId: string;
  billingStatus: MemberBillingStatus;
  customerId?: string | null;
  paidUntil?: string | null;
}): Promise<void> {
  await callMemberAdminRpc("apply_emoticon_gift_billing_by_subscription", {
    p_stripe_subscription_id: input.subscriptionId,
    p_billing_status: input.billingStatus,
    p_stripe_customer_id: input.customerId || null,
    p_paid_until: input.paidUntil || null,
  });
}

export async function fetchEmoticonGiftByToken(
  token: string,
): Promise<EmoticonGiftRow | null> {
  const want = token.trim();
  if (want.length < 16) return null;
  const data = await callMemberAdminRpc<unknown>("get_emoticon_gift_by_token", {
    p_token: want,
  });
  return parseGiftJson(data);
}

export async function fetchEmoticonGiftById(
  giftId: string,
): Promise<EmoticonGiftRow | null> {
  const want = giftId.trim();
  if (!want) return null;
  const data = await callMemberAdminRpc<unknown>("get_emoticon_gift_by_id", {
    p_id: want,
  });
  return parseGiftJson(data);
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

function giftCookieSecure(): boolean {
  return (
    process.env.NODE_ENV === "production" ||
    Boolean(process.env.VERCEL) ||
    Boolean(process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://"))
  );
}

export async function setEmoticonGiftCookie(
  gift: EmoticonGiftRow,
): Promise<void> {
  const jar = await cookies();
  const maxAge = cookieMaxAgeSeconds(gift.paid_until);
  const secure = giftCookieSecure();
  jar.set(EMOTICON_GIFT_COOKIE, gift.token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge,
  });
  // 로그아웃·로그인 후에도 JS가 다시 살릴 수 있게 보조 기억
  jar.set(EMOTICON_GIFT_CLIENT_COOKIE, gift.token, {
    httpOnly: false,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge,
  });
}

export async function clearEmoticonGiftCookie(): Promise<void> {
  const jar = await cookies();
  jar.delete(EMOTICON_GIFT_COOKIE);
  jar.delete(EMOTICON_GIFT_CLIENT_COOKIE);
}

export async function fetchEmoticonGiftForMember(
  memberId: string,
): Promise<EmoticonGiftRow | null> {
  const want = memberId.trim();
  if (!want) return null;
  const data = await callMemberAdminRpc<unknown>(
    "get_emoticon_gift_for_member",
    { p_member_id: want },
  );
  return parseGiftJson(data);
}

/** 선물 토큰을 로그인 계정에 붙임 */
export async function claimEmoticonGiftForMember(
  token: string,
  memberId: string,
): Promise<EmoticonGiftRow | null> {
  const wantToken = token.trim();
  const wantMember = memberId.trim();
  if (wantToken.length < 16 || !wantMember) return null;
  const data = await callMemberAdminRpc<unknown>(
    "claim_emoticon_gift_recipient",
    {
      p_token: wantToken,
      p_member_id: wantMember,
    },
  );
  return parseGiftJson(data);
}

/** 쿠키 또는 로그인 계정에 묶인 선물로 이용 가능 여부 */
export async function getActiveEmoticonGiftAccess(
  memberId?: string | null,
): Promise<EmoticonGiftRow | null> {
  const jar = await cookies();
  const token =
    jar.get(EMOTICON_GIFT_COOKIE)?.value?.trim() ||
    jar.get(EMOTICON_GIFT_CLIENT_COOKIE)?.value?.trim() ||
    "";

  // 1) 폰 쿠키에 선물이 있으면 그걸 쓰고, 로그인이면 계정에도 붙임
  if (token) {
    try {
      let gift = await fetchEmoticonGiftByToken(token);
      if (isEmoticonGiftActive(gift) && gift) {
        const uid = memberId?.trim() || "";
        if (uid) {
          try {
            const claimed = await claimEmoticonGiftForMember(gift.token, uid);
            if (claimed) gift = claimed;
          } catch {
            /* 계정 묶기 실패해도 쿠키 이용은 유지 */
          }
        }
        try {
          await setEmoticonGiftCookie(gift);
        } catch {
          /* Server Component 등에서 쓰기 실패할 수 있음 */
        }
        return gift;
      }
    } catch {
      /* 쿠키 조회 실패 → 계정 조회로 이어감 */
    }
  }

  // 2) 쿠키가 없어도 로그인 계정에 묶인 선물이 있으면 사용
  const uid = memberId?.trim() || "";
  if (!uid) return null;
  try {
    const gift = await fetchEmoticonGiftForMember(uid);
    if (!isEmoticonGiftActive(gift) || !gift) return null;
    try {
      await setEmoticonGiftCookie(gift);
    } catch {
      /* ignore */
    }
    return gift;
  } catch {
    return null;
  }
}

/** 토큰으로 선물 쿠키를 다시 붙임 (+로그인이면 계정에도 묶음) */
export async function restoreEmoticonGiftAccessFromToken(
  rawToken: string,
  memberId?: string | null,
): Promise<EmoticonGiftRow | null> {
  const token = rawToken.trim();
  if (token.length < 16) return null;
  let gift = await fetchEmoticonGiftByToken(token);
  if (!isEmoticonGiftActive(gift) || !gift) return null;
  const uid = memberId?.trim() || "";
  if (uid) {
    try {
      const claimed = await claimEmoticonGiftForMember(gift.token, uid);
      if (claimed) gift = claimed;
    } catch {
      /* 쿠키 복구는 유지 */
    }
  }
  await setEmoticonGiftCookie(gift);
  return gift;
}

/** 같은 결제 세션인지 가볍게 가리기용(로그용) */
export function shortGiftFingerprint(giftId: string): string {
  return createHash("sha256").update(giftId).digest("hex").slice(0, 8);
}
