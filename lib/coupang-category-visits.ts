import { callMemberAdminRpc } from "@/lib/member-admin-rpc";
import {
  COUPANG_GENERAL_CORNERS,
  COUPANG_GOODS_GROUPS,
  type CoupangGoodsGroup,
  type CoupangGoodsGroupId,
} from "@/lib/coupang-goods";
import type { RoomVisitCounts } from "@/lib/room-visit-counts";

/** 회원현황에 이 순서로 보여 준다. 일반 상품 바로 아래 하위 코너. */
export const COUPANG_CATEGORY_VISIT_GROUPS: CoupangGoodsGroup[] =
  COUPANG_GOODS_GROUPS.flatMap((group) =>
    group.id === "general" ? [group, ...COUPANG_GENERAL_CORNERS] : [group],
  );

const COUPANG_CATEGORY_KEYS = new Set<string>(
  COUPANG_CATEGORY_VISIT_GROUPS.map((group) => group.id),
);

export function isCoupangCategoryVisitKey(
  value: string,
): value is CoupangGoodsGroupId {
  return COUPANG_CATEGORY_KEYS.has(value);
}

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

function asCounts(value: unknown): RoomVisitCounts {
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

export async function fetchCoupangCategoryVisitCounts(): Promise<
  Record<CoupangGoodsGroupId, RoomVisitCounts>
> {
  const empty = Object.fromEntries(
    COUPANG_CATEGORY_VISIT_GROUPS.map((group) => [group.id, EMPTY]),
  ) as Record<CoupangGoodsGroupId, RoomVisitCounts>;

  try {
    const data = await callMemberAdminRpc<unknown>(
      "coupang_category_visit_counts",
    );
    if (data == null) return empty;
    const row =
      typeof data === "string"
        ? (JSON.parse(data) as Record<string, unknown>)
        : (data as Record<string, unknown>);
    const next = { ...empty };
    for (const group of COUPANG_CATEGORY_VISIT_GROUPS) {
      next[group.id] = asCounts(row[group.id]);
    }
    return next;
  } catch {
    return empty;
  }
}

export function formatCoupangCategoryVisitCountsLine(
  label: string,
  counts: RoomVisitCounts,
): string {
  return `${label} :  전월 (${counts.lastMonth}회) · 금월 (${counts.thisMonth}회) · 전주 (${counts.lastWeek}회) · 금주 (${counts.thisWeek}회) · 금일 (${counts.today}회)`;
}
