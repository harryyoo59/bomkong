import { callMemberAdminRpc } from "@/lib/member-admin-rpc";
import type { RoomVisitCounts } from "@/lib/room-visit-counts";

/** 상품 방 단추. 회원현황에 이 순서로 보여 준다. */
export const SHOP_BUTTONS = [
  { key: "bomkong", label: "봄이콩이 상품 구매하기" },
  { key: "naver", label: "네이버 쇼핑 커넥트" },
  { key: "olive", label: "올리브영 쇼핑 큐레이터" },
  { key: "zigzag", label: "지그재그" },
  { key: "ohouse", label: "오늘의집 큐레이터" },
  { key: "gmarket", label: "지마켓" },
  { key: "st11", label: "11번가" },
  { key: "ssg", label: "SSG" },
  { key: "cj", label: "CJ온스타일" },
  { key: "lotte", label: "롯데홈쇼핑" },
  { key: "gs", label: "GS샵" },
  { key: "himart", label: "하이마트" },
  { key: "clio", label: "클리오" },
  { key: "pulmuone", label: "풀무원" },
  { key: "linkprice", label: "링크프라이스" },
] as const;

export type ShopButtonKey = (typeof SHOP_BUTTONS)[number]["key"];

const SHOP_BUTTON_KEYS = new Set<string>(SHOP_BUTTONS.map((button) => button.key));

export function isShopButtonKey(value: string): value is ShopButtonKey {
  return SHOP_BUTTON_KEYS.has(value);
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

export async function fetchShopButtonVisitCounts(): Promise<
  Record<ShopButtonKey, RoomVisitCounts>
> {
  const empty = Object.fromEntries(
    SHOP_BUTTONS.map((button) => [button.key, EMPTY]),
  ) as Record<ShopButtonKey, RoomVisitCounts>;

  try {
    const data = await callMemberAdminRpc<unknown>("shop_button_visit_counts");
    if (data == null) return empty;
    const row =
      typeof data === "string"
        ? (JSON.parse(data) as Record<string, unknown>)
        : (data as Record<string, unknown>);
    const next = { ...empty };
    for (const button of SHOP_BUTTONS) {
      next[button.key] = asCounts(row[button.key]);
    }
    return next;
  } catch {
    return empty;
  }
}
