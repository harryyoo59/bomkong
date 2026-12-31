import { callMemberAdminRpc } from "@/lib/member-admin-rpc";

/** 운영자(사장님) 계정 — 모든 회원 통계에서 제외 */
export const MEMBERS_STATS_EXCLUDED_EMAILS = [
  "harryyoo59@gmail.com",
] as const;

/** 사장님 전화·카카오 로그인 계정. 이메일이 없어도 통계에서 뺀다. */
export const MEMBERS_STATS_EXCLUDED_USER_IDS = [
  "d78ff8a8-4d5b-4315-a5bd-abf898d6239a",
  "8cfd07f4-2db2-4430-b0d1-4c0bd6f2830d",
] as const;

/** 사장님 전화번호. 아이디를 못 읽어도 이 번호면 통계에서 뺀다. */
export const MEMBERS_STATS_EXCLUDED_PHONES = [
  "61413991588",
] as const;

type OperatorParentLike = {
  id?: string | null;
  email?: string | null;
  phone?: string | null;
};

function digitsOnly(value: string | null | undefined): string {
  return (value || "").replace(/\D/g, "");
}

function isOperatorParentPhone(phone: string | null | undefined): boolean {
  const digits = digitsOnly(phone);
  if (!digits) return false;
  return MEMBERS_STATS_EXCLUDED_PHONES.some((allowed) => {
    const allowedDigits = digitsOnly(allowed);
    if (!allowedDigits) return false;
    if (digits === allowedDigits) return true;
    if (digits === `0${allowedDigits.slice(2)}` && allowedDigits.startsWith("61")) {
      return true;
    }
    if (allowedDigits === `0${digits.slice(2)}` && digits.startsWith("61")) {
      return true;
    }
    return false;
  });
}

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

/** 사장님 이메일·전화·카카오 계정인지. 회원 통계에서 뺄 때 쓴다. */
export function isOperatorParentUser(
  user: OperatorParentLike | null | undefined,
): boolean {
  if (!user) return false;
  if (isOperatorParentEmail(user.email)) return true;
  const id = (user.id || "").trim().toLowerCase();
  if (
    id &&
    MEMBERS_STATS_EXCLUDED_USER_IDS.some((allowed) => allowed === id)
  ) {
    return true;
  }
  return isOperatorParentPhone(user.phone);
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
  return `현재 로그인한 회원 :  ${counts.loggedInNow}명     앱 방문 ${counts.loggedInVisited}명 · 방문 안 함 ${counts.loggedInNotVisited}명`;
}

export function formatGuestPurchaseLine(
  counts: ParentLoginVisitCounts,
): string {
  return `로그인 없이 물건구매로 간 사람 :  전월 ${counts.guestPurchaseLastMonth}명 · 금월 ${counts.guestPurchaseThisMonth}명 · 전주 ${counts.guestPurchaseLastWeek}명 · 금주 ${counts.guestPurchaseThisWeek}명 · 오늘 ${counts.guestPurchaseToday}명`;
}

export type ParentGuestVisitCounts = {
  lastMonth: number;
  thisMonth: number;
  lastWeek: number;
  thisWeek: number;
  today: number;
};

const EMPTY_GUEST_VISIT: ParentGuestVisitCounts = {
  lastMonth: 0,
  thisMonth: 0,
  lastWeek: 0,
  thisWeek: 0,
  today: 0,
};

export async function fetchParentGuestVisitCounts(): Promise<ParentGuestVisitCounts> {
  try {
    const data = await callMemberAdminRpc<unknown>("parent_guest_visit_counts");
    if (data == null) return EMPTY_GUEST_VISIT;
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
    return EMPTY_GUEST_VISIT;
  }
}

export function formatParentGuestVisitCountsLine(
  counts: ParentGuestVisitCounts,
): string {
  return `비로그인 방문 인원 :  전월 ${counts.lastMonth}명 · 금월 ${counts.thisMonth}명 · 전주 ${counts.lastWeek}명 · 금주 ${counts.thisWeek}명 · 오늘 ${counts.today}명`;
}

export type ParentVisitDays = {
  lastMonth: number;
  thisMonth: number;
  lastWeek: number;
  thisWeek: number;
  today: number;
};

const EMPTY_VISIT_DAYS: ParentVisitDays = {
  lastMonth: 0,
  thisMonth: 0,
  lastWeek: 0,
  thisWeek: 0,
  today: 0,
};

export type ParentLoggedInUser = {
  id: string;
  email: string;
  label: string;
  isLoggedIn: boolean;
  loggedInAt: string | null;
  visitDays: ParentVisitDays;
};

function asIso(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function asVisitDays(value: unknown): ParentVisitDays {
  if (value == null || typeof value !== "object") return EMPTY_VISIT_DAYS;
  const row = value as Record<string, unknown>;
  return {
    lastMonth: asCount(row.lastMonth),
    thisMonth: asCount(row.thisMonth),
    lastWeek: asCount(row.lastWeek),
    thisWeek: asCount(row.thisWeek),
    today: asCount(row.today),
  };
}

function asLoggedInUser(value: unknown): ParentLoggedInUser | null {
  if (value == null || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const email = typeof row.email === "string" ? row.email.trim() : "";
  const labelRaw = typeof row.label === "string" ? row.label.trim() : "";
  const label = labelRaw || email || "카카오 회원";
  const id = typeof row.id === "string" ? row.id.trim() : "";
  if (!label) return null;
  return {
    id: id || label,
    email,
    label,
    isLoggedIn: row.isLoggedIn === true,
    loggedInAt: asIso(row.loggedInAt),
    visitDays: asVisitDays(row.visitDays),
  };
}

export function formatVisitDaysLine(
  label: string,
  days: ParentVisitDays,
): string {
  return `${label} :  전월 ${days.lastMonth}일 · 금월 ${days.thisMonth}일 · 전주 ${days.lastWeek}일 · 금주 ${days.thisWeek}일 · 오늘 ${days.today}일`;
}

export function sumParentVisitDays(
  users: ParentLoggedInUser[],
): ParentVisitDays {
  return users.reduce<ParentVisitDays>(
    (total, user) => ({
      lastMonth: total.lastMonth + user.visitDays.lastMonth,
      thisMonth: total.thisMonth + user.visitDays.thisMonth,
      lastWeek: total.lastWeek + user.visitDays.lastWeek,
      thisWeek: total.thisWeek + user.visitDays.thisWeek,
      today: total.today + user.visitDays.today,
    }),
    { ...EMPTY_VISIT_DAYS },
  );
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

