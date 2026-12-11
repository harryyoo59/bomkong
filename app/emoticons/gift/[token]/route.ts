import { NextResponse } from "next/server";
import { EMOTICON_GIFT_CLIENT_COOKIE } from "@/lib/emoticon-gift-client";
import {
  EMOTICON_GIFT_COOKIE,
  fetchEmoticonGiftByToken,
  isEmoticonGiftActive,
  type EmoticonGiftRow,
} from "@/lib/emoticon-gifts";
import { getPublicSiteOrigin } from "@/lib/parent-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ token: string }> };

function cookieMaxAgeSeconds(paidUntil: string | null): number {
  const fallback = 60 * 60 * 24 * 40;
  if (!paidUntil) return fallback;
  const until = Date.parse(paidUntil);
  if (!Number.isFinite(until)) return fallback;
  const seconds = Math.floor((until - Date.now()) / 1000);
  if (seconds < 60) return 60;
  return Math.min(seconds, 60 * 60 * 24 * 400);
}

function attachGiftCookie(res: NextResponse, gift: EmoticonGiftRow) {
  const maxAge = cookieMaxAgeSeconds(gift.paid_until);
  const secure =
    process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
  res.cookies.set(EMOTICON_GIFT_COOKIE, gift.token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge,
  });
  res.cookies.set(EMOTICON_GIFT_CLIENT_COOKIE, gift.token, {
    httpOnly: false,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge,
  });
}

/** 선물 링크 열기 → 로그인 없이 이용 기억 → 이모티콘 방으로 */
export async function GET(_request: Request, ctx: Ctx) {
  const { token: raw } = await ctx.params;
  const token = decodeURIComponent(String(raw || "")).trim();
  const origin = getPublicSiteOrigin();

  if (token.length < 16) {
    return NextResponse.redirect(`${origin}/emoticons?gift=invalid`);
  }

  try {
    const gift = await fetchEmoticonGiftByToken(token);
    if (!isEmoticonGiftActive(gift) || !gift) {
      return NextResponse.redirect(`${origin}/emoticons?gift=expired`);
    }
    const res = NextResponse.redirect(`${origin}/emoticons?gift=ok`);
    attachGiftCookie(res, gift);
    return res;
  } catch (err) {
    console.error("emoticon gift claim failed", err);
    return NextResponse.redirect(`${origin}/emoticons?gift=invalid`);
  }
}
