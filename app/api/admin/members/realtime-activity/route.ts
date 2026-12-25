import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-auth";
import { requireMembersRoomSession } from "@/lib/members-room-auth";
import { fetchParentRealtimeActivity2h } from "@/lib/parent-realtime-activity";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const adminGate = await requireAdminSession();
  if (!adminGate.ok) {
    return NextResponse.json(
      { ok: false, error: "관리자로 로그인해 주세요." },
      { status: 401 },
    );
  }

  const roomGate = await requireMembersRoomSession();
  if (!roomGate.ok) {
    return NextResponse.json(
      { ok: false, error: "회원현황 방에 먼저 들어와 주세요." },
      { status: 401 },
    );
  }

  try {
    const activity = await fetchParentRealtimeActivity2h();
    return NextResponse.json({ ok: true, ...activity });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "실시간 회원 활동을 불러오지 못했어요.",
      },
      { status: 500 },
    );
  }
}
