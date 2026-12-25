import { callMemberAdminRpc } from "@/lib/member-admin-rpc";

/** 운영자(사장님) 계정 — 모든 회원 통계에서 제외 */
export const MEMBERS_STATS_EXCLUDED_EMAILS = [
  "harryyoo59@gmail.com",
] as const;

/** 사장님(운영자) 부모 로그인인지 */
export function isOperatorParentEmail(
  email: string | null | undefined,
): boolean {
  const normalized = (email || "").trim().toLowerCase();
  if (!normalized) return false;
  return MEMBERS_STATS_EXCLUDED_EMAILS.some(
    (allowed) => allowed.toLowerCase() === normalized,
  );
}

export type ParentSignupCounts = {
  total: number;
  lastMonth: number;
  thisMonth: number;
  lastWeek: number;
  thisWeek: number;
  today: number;
};

const EMPTY: ParentSignupCounts = {
  total: 0,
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

export async function fetchParentSignupCounts(): Promise<ParentSignupCounts> {
  try {
    const data = await callMemberAdminRpc<unknown>("parent_signup_counts");
    if (data == null) return EMPTY;
    const row =
      typeof data === "string"
        ? (JSON.parse(data) as Record<string, unknown>)
        : (data as Record<string, unknown>);
    return {
      total: asCount(row.total),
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

export function formatParentSignupCountsLine(
  counts: ParentSignupCounts,
): string {
  return `가입 회원 :  전체 ${counts.total}     전월 ${counts.lastMonth} · 금월 ${counts.thisMonth} · 전주 ${counts.lastWeek} · 금주 ${counts.thisWeek} · 오늘 ${counts.today}`;
}

export type ParentActiveCounts = {
  lastMonth: number;
  thisMonth: number;
  lastWeek: number;
  thisWeek: number;
  today: number;
};

const EMPTY_ACTIVE: ParentActiveCounts = {
  lastMonth: 0,
  thisMonth: 0,
  lastWeek: 0,
  thisWeek: 0,
  today: 0,
};

export async function fetchParentActiveCounts(): Promise<ParentActiveCounts> {
  try {
    const data = await callMemberAdminRpc<unknown>("parent_active_counts");
    if (data == null) return EMPTY_ACTIVE;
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
    return EMPTY_ACTIVE;
  }
}
export function formatParentActiveCountsLine(
  counts: ParentActiveCounts,
): string {
  return `활동 회원 :  전월 ${counts.lastMonth} · 금월 ${counts.thisMonth} · 전주 ${counts.lastWeek} · 금주 ${counts.thisWeek} · 오늘 ${counts.today}`;
}

export type ParentLoginVisitCounts = {
  loggedInNow: number;
  loggedInVisited: number;
  loggedInNotVisited: number;
  loggedInVisited24h: number;
  loggedInNotVisited24h: number;
  loggedInVisited7d: number;
  loggedInNotVisited7d: number;
  guestPurchase: number;
  guestPurchaseLastMonth: number;
  guestPurchaseThisMonth: number;
  guestPurchaseLastWeek: number;
  guestPurchaseThisWeek: number;
  guestPurchaseToday: number;
};

const EMPTY_LOGIN_VISIT: ParentLoginVisitCounts = {
  loggedInNow: 0,
  loggedInVisited: 0,
  loggedInNotVisited: 0,
  loggedInVisited24h: 0,
  loggedInNotVisited24h: 0,
  loggedInVisited7d: 0,
  loggedInNotVisited7d: 0,
  guestPurchase: 0,
  guestPurchaseLastMonth: 0,
  guestPurchaseThisMonth: 0,
  guestPurchaseLastWeek: 0,
  guestPurchaseThisWeek: 0,
  guestPurchaseToday: 0,
};

export async function fetchParentLoginVisitCounts(): Promise<ParentLoginVisitCounts> {
  try {
    const data = await callMemberAdminRpc<unknown>("parent_login_visit_counts");
    if (data == null) return EMPTY_LOGIN_VISIT;
    const row =
      typeof data === "string"
        ? (JSON.parse(data) as Record<string, unknown>)
        : (data as Record<string, unknown>);
    return {
      loggedInNow: asCount(row.loggedInNow),
      loggedInVisited: asCount(row.loggedInVisited),
      loggedInNotVisited: asCount(row.loggedInNotVisited),
      loggedInVisited24h: asCount(row.loggedInVisited24h),
      loggedInNotVisited24h: asCount(row.loggedInNotVisited24h),
      loggedInVisited7d: asCount(row.loggedInVisited7d),
      loggedInNotVisited7d: asCount(row.loggedInNotVisited7d),
      guestPurchase: asCount(row.guestPurchase),
      guestPurchaseLastMonth: asCount(row.guestPurchaseLastMonth),
      guestPurchaseThisMonth: asCount(row.guestPurchaseThisMonth),
      guestPurchaseLastWeek: asCount(row.guestPurchaseLastWeek),
      guestPurchaseThisWeek: asCount(row.guestPurchaseThisWeek),
      guestPurchaseToday: asCount(row.guestPurchaseToday),
    };
  } catch {
    return EMPTY_LOGIN_VISIT;
  }
}

export function formatParentLoggedInNowLine(
  counts: ParentLoginVisitCounts,
): string {
  return [
    `현재 로그인한 회원 :  ${counts.loggedInNow}명`,
    `24시간 방문 ${counts.loggedInVisited24h}명 · 미방문 ${counts.loggedInNotVisited24h}명`,
    `7일 방문 ${counts.loggedInVisited7d}명 · 미방문 ${counts.loggedInNotVisited7d}명`,
  ].join("\n");
}

export function formatGuestPurchaseLine(
  counts: ParentLoginVisitCounts,
): string {
  return `로그인 없이 물건구매로 간 사람 :  전월 ${counts.guestPurchaseLastMonth}명 · 금월 ${counts.guestPurchaseThisMonth}명 · 전주 ${counts.guestPurchaseLastWeek}명 · 금주 ${counts.guestPurchaseThisWeek}명 · 오늘 ${counts.guestPurchaseToday}명`;
}

export type ParentLoggedInUser = {
  email: string;
  loggedInAt: string | null;
  lastActiveAt: string | null;
  visited: boolean;
  visited24h: boolean;
  visited7d: boolean;
};

function asIso(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function asLoggedInUser(value: unknown): ParentLoggedInUser | null {
  if (value == null || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const email = typeof row.email === "string" ? row.email.trim() : "";
  if (!email) return null;
  return {
    email,
    loggedInAt: asIso(row.loggedInAt),
    lastActiveAt: asIso(row.lastActiveAt),
    visited: row.visited === true,
    visited24h: row.visited24h === true,
    visited7d: row.visited7d === true,
  };
}

export function formatLoggedInVisitWindows(user: ParentLoggedInUser): string {
  const day = user.visited24h ? "앱 방문" : "방문 안 함";
  const week = user.visited7d ? "앱 방문" : "방문 안 함";
  return `24시간: ${day} · 7일: ${week}`;
}

export async function fetchParentLoggedInUsers(): Promise<ParentLoggedInUser[]> {
  try {
    const data = await callMemberAdminRpc<unknown>("parent_logged_in_users");
    if (data == null) return [];
    const parsed =
      typeof data === "string" ? (JSON.parse(data) as unknown) : data;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(asLoggedInUser)
      .filter((row): row is ParentLoggedInUser => row != null);
  } catch {
    return [];
  }
}

/** 정기 구독 결제 붙기 전 자리. 지금은 0. */
export const SUBSCRIBER_COUNTS_PLACEHOLDER_LINE =
  "정기 구독 회원 :  전체 0명 0원     전월 0명 0원 · 금월 0명 0원 · 전주 0명 0원 · 금주 0명 0원 · 오늘 0명 0원";

/** 정기 구독·시청 기록이 붙기 전 자리. 지금은 0. */
export const SUBSCRIBER_WATCH_AVG_PLACEHOLDER_LINE =
  "정기 구독 1일 평균 시청 :  전월 0분(0편) · 금월 0분(0편) · 전주 0분(0편) · 금주 0분(0편) · 오늘 0분(0편)";

/**
 * 나중에 기록 붙일 통계 자리. 필요 없으면 줄만 지우면 됨.
 * 지금은 전부 0 / 자리 표시.
 */
export const MEMBERS_EXTRA_STAT_PLACEHOLDER_LINES: string[] = [
  "이탈 회원(지난주 왔다가 이번주 안 옴) :  0명",
  "새 가입 재방문율 :  전월 0% · 금월 0% · 전주 0% · 금주 0% · 오늘 0%",
  "기기 비율 :  폰 0% · 컴퓨터 0%",
];

