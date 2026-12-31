import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getAdminAuthStatus } from "@/lib/admin-auth";
import { isLobbyClickButton } from "@/lib/lobby-click-counts";
import { callMemberAdminRpc } from "@/lib/member-admin-rpc";
import { getParentSession } from "@/lib/parent-auth-server";
import { isOperatorParentUser } from "@/lib/parent-signup-counts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VISIT_COOKIE = "bomkong_visit_person";
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isExcludedMember(
  user: {
    id?: string | null;
    email?: string | null;
    phone?: string | null;
    user_metadata?: { is_bot?: unknown } | null;
  },
): boolean {
  if (String(user.user_metadata?.is_bot) === "true") return true;
  if (isOperatorParentUser(user)) return true;
  const trimmed = (user.email ?? "").trim();
  // 전화·카카오 로그인은 이메일이 비어 있을 수 있음. 빈 이메일만으로 빼지 않음.
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  if (lower.includes("+bomkong-probe")) return true;
  if (lower.endsWith("@example.com")) return true;
  if (/bot.*@/i.test(trimmed)) return true;
  return false;
}

function isBotOrProbeRequest(request: Request): boolean {
  const ua = (request.headers.get("user-agent") || "").trim();
  if (!ua) return true;
  const lower = ua.toLowerCase();
  if (lower.includes("bomkong-probe")) return true;
  return /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|quora link preview|whatsapp|telegrambot|preview|headless|phantom|selenium|puppeteer|playwright|curl\/|wget\/|python-requests|go-http-client|scrapy|httpclient|libwww|monitor|uptime|pingdom|statuscake/i.test(
    ua,
  );
}

async function readButton(request: Request): Promise<unknown> {
  const contentType = request.headers.get("content-type") || "";
  try {
    if (contentType.includes("application/json")) {
      const body = (await request.json()) as { button?: unknown };
      return body.button;
    }
    const text = await request.text();
    if (!text.trim()) return null;
    const parsed = JSON.parse(text) as { button?: unknown };
    return parsed.button;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const admin = await getAdminAuthStatus();
  if (admin.ready && admin.authenticated) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  if (isBotOrProbeRequest(request)) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const button = await readButton(request);
  if (!isLobbyClickButton(button)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const user = await getParentSession();
  if (user && isExcludedMember(user)) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  let personKey = "";
  if (user?.id && UUID_RE.test(user.id)) {
    personKey = `user:${user.id}`;
  } else if (!user) {
    const jar = await cookies();
    let id = jar.get(VISIT_COOKIE)?.value?.trim() ?? "";
    if (!UUID_RE.test(id)) {
      id = crypto.randomUUID();
      jar.set(VISIT_COOKIE, id, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 400,
        secure: process.env.NODE_ENV === "production",
      });
    }
    personKey = `anon:${id}`;
  } else {
    return NextResponse.json({ ok: true, skipped: true });
  }

  try {
    await callMemberAdminRpc("record_lobby_button_click", {
      p_person_key: personKey,
      p_button: button,
    });
  } catch {
    /* 화면은 기록 실패와 상관없이 그대로 */
  }

  return NextResponse.json({ ok: true });
}
