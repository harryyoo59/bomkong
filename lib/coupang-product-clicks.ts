import { callMemberAdminRpc } from "@/lib/member-admin-rpc";
import {
  COUPANG_GOODS_PRODUCTS,
  type CoupangGoodsProduct,
} from "@/lib/coupang-goods";

const PRODUCT_ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function isCoupangGoodsProductId(value: string): boolean {
  if (!PRODUCT_ID_RE.test(value) || value.length > 80) return false;
  return COUPANG_GOODS_PRODUCTS.some((item) => item.id === value);
}

function toClickCounts(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== "object") return {};
  const counts: Record<string, number> = {};
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    const clicks = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(clicks) || clicks <= 0) continue;
    counts[id] = clicks;
  }
  return counts;
}

/** 전날 누른 횟수. 실패하면 빈 값이라 원래 순서를 유지한다. */
export async function fetchCoupangProductYesterdayClicks(): Promise<
  Record<string, number>
> {
  try {
    const raw = await callMemberAdminRpc<Record<string, unknown>>(
      "coupang_product_yesterday_clicks",
    );
    return toClickCounts(raw);
  } catch {
    return {};
  }
}

/**
 * 누적 누른 횟수. 관리자 표시용.
 * DB 함수 적용 전이거나 실패하면 null이라 어제 숫자만 표시한다.
 */
export async function fetchCoupangProductTotalClicks(): Promise<
  Record<string, number> | null
> {
  try {
    const raw = await callMemberAdminRpc<Record<string, unknown>>(
      "coupang_product_total_clicks",
    );
    if (!raw || typeof raw !== "object") return null;
    return toClickCounts(raw);
  } catch {
    return null;
  }
}

/** 전날 많이 눌린 상품이 위. 횟수가 같으면 원래 순서. */
export function sortCoupangProductsByYesterdayClicks(
  products: CoupangGoodsProduct[],
  counts: Record<string, number>,
): CoupangGoodsProduct[] {
  return products
    .map((item, index) => ({
      item,
      index,
      clicks: counts[item.id] ?? 0,
    }))
    .sort((a, b) => b.clicks - a.clicks || a.index - b.index)
    .map((row) => row.item);
}
