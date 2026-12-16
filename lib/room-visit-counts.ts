import { callMemberAdminRpc } from "@/lib/member-admin-rpc";

export type RoomVisitRoom = "coupang" | "shops";

export type RoomVisitCounts = {
  lastMonth: number;
  thisMonth: number;
  lastWeek: number;
  thisWeek: number;
  today: number;
};

const EMPTY: RoomVisitCounts = {
  lastMonth: 0,
  thisMonth: 0,
  lastWeek: 0,
  thisWeek: 0,
  today: 0,
};

function asCount(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

export async function fetchRoomVisitCounts(
  room: RoomVisitRoom,
): Promise<RoomVisitCounts> {
  try {
    const data = await callMemberAdminRpc<unknown>("room_visit_counts", {
      p_room: room,
    });
    if (data == null) return EMPTY;
    const row =
      typeof data === "string"
        ? (JSON.parse(data) as Record<string, unknown>)
        : (data as Record<string, unknown>);
    return {
      lastMonth: asCount(row.lastMonth),
      thisMonth: asCount(row.thisMonth),
      lastWeek: asCount(row.lastWeek),
      thisWeek: asCount(row.thisWeek),
      today: asCount(row.today),
    };
  } catch {
    return EMPTY;
  }
}

export function formatRoomVisitCountsLine(
  label: string,
  counts: RoomVisitCounts,
): string {
  return `${label} :  전월 (${counts.lastMonth}명) · 금월 (${counts.thisMonth}명) · 전주 (${counts.lastWeek}명) · 금주 (${counts.thisWeek}명) · 금일 (${counts.today}명)`;
}
