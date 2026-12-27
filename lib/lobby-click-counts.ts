import { callMemberAdminRpc } from "@/lib/member-admin-rpc";

export type LobbyClickButton = "share" | "company";

export type LobbyClickCounts = {
  lastMonth: number;
  thisMonth: number;
  lastWeek: number;
  thisWeek: number;
  today: number;
};

export type LobbyButtonClickCounts = Record<LobbyClickButton, LobbyClickCounts>;

const EMPTY: LobbyClickCounts = {
  lastMonth: 0,
  thisMonth: 0,
  lastWeek: 0,
  thisWeek: 0,
  today: 0,
};

const EMPTY_ALL: LobbyButtonClickCounts = {
  share: EMPTY,
  company: EMPTY,
};

export function isLobbyClickButton(value: unknown): value is LobbyClickButton {
  return value === "share" || value === "company";
}

function asCount(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

function asCounts(value: unknown): LobbyClickCounts {
  if (value == null || typeof value !== "object") return EMPTY;
  const row = value as Record<string, unknown>;
  return {
    lastMonth: asCount(row.lastMonth),
    thisMonth: asCount(row.thisMonth),
    lastWeek: asCount(row.lastWeek),
    thisWeek: asCount(row.thisWeek),
    today: asCount(row.today),
  };
}

export async function fetchLobbyButtonClickCounts(): Promise<LobbyButtonClickCounts> {
  try {
    const data = await callMemberAdminRpc<unknown>(
      "parent_lobby_button_click_counts",
    );
    if (data == null) return EMPTY_ALL;
    const row =
      typeof data === "string"
        ? (JSON.parse(data) as Record<string, unknown>)
        : (data as Record<string, unknown>);
    return {
      share: asCounts(row.share),
      company: asCounts(row.company),
    };
  } catch {
    return EMPTY_ALL;
  }
}

export function formatLobbyShareClickLine(counts: LobbyClickCounts): string {
  return `지인에게 이 사이트 알리기 누른 사람 :  전월 ${counts.lastMonth}명 · 금월 ${counts.thisMonth}명 · 전주 ${counts.lastWeek}명 · 금주 ${counts.thisWeek}명 · 오늘 ${counts.today}명`;
}

export function formatLobbyCompanyClickLine(counts: LobbyClickCounts): string {
  return `회사 사이트 누른 사람 :  전월 ${counts.lastMonth}명 · 금월 ${counts.thisMonth}명 · 전주 ${counts.lastWeek}명 · 금주 ${counts.thisWeek}명 · 오늘 ${counts.today}명`;
}
