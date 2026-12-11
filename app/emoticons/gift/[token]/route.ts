import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { EMOTICON_GIFT_CLIENT_COOKIE } from "@/lib/emoticon-gift-client";
import {
  EMOTICON_GIFT_COOKIE,
  claimEmoticonGiftForMember,
  fetchEmoticonGiftByToken,
  isEmoticonGiftActive,
  type EmoticonGiftRow,
} from "@/lib/emoticon-gifts";
import { getPublicSiteOrigin } from "@/lib/parent-auth";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase-public";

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

/** 선물 링크 열기 → 이용 기억(+로그인 계정이면 계정에도 묶음) → 이모티콘 방 */
export async function GET(request: NextRequest, ctx: Ctx) {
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

    // 로그인되어 있으면 이 선물을 그 계정에 붙임 (쿠키가 없어도 다음에 열리게)
    let bound = gift;
    try {
      const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll() {
            /* redirect 응답에 선물 쿠키만 씀 */
          },
        },
      });
      const { data } = await supabase.auth.getUser();
      const userId = data.user?.id?.trim() || "";
      if (userId) {
        const claimed = await claimEmoticonGiftForMember(gift.token, userId);
        if (claimed) bound = claimed;
      }
    } catch (bindErr) {
      console.error("emoticon gift bind recipient", bindErr);
    }

    const res = NextResponse.redirect(`${origin}/emoticons?gift=ok`);
    attachGiftCookie(res, bound);
    return res;
  } catch (err) {
    console.error("emoticon gift claim failed", err);
    return NextResponse.redirect(`${origin}/emoticons?gift=invalid`);
  }
}
