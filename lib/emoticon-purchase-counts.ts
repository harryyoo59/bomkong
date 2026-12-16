import { callMemberAdminRpc } from "@/lib/member-admin-rpc";

export type EmoticonPurchaseCounts = {
  lastMonth: number;
  thisMonth: number;
  lastWeek: number;
  thisWeek: number;
  today: number;
};

const EMPTY: EmoticonPurchaseCounts = {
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

export async function fetchEmoticonPurchaseCounts(): Promise<EmoticonPurchaseCounts> {
  try {
    const data = await callMemberAdminRpc<unknown>("emoticon_purchase_counts");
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

export function formatEmoticonPurchaseCountsLine(
  counts: EmoticonPurchaseCounts,
): string {
  return `이모티콘 구매 인원 :  전월 ${counts.lastMonth}명 · 금월 ${counts.thisMonth}명 · 전주 ${counts.lastWeek}명 · 금주 ${counts.thisWeek}명 · 오늘 ${counts.today}명`;
}

/** 이모티콘 결제가 끝난 뒤, 산 사람을 그 날짜에 한 번 적는다. */
export async function noteEmoticonPurchase(memberId: string): Promise<void> {
  const id = memberId.trim();
  if (!id) return;
  await callMemberAdminRpc("record_emoticon_purchase", { p_member_id: id });
}

/** 선물 결제가 끝난 뒤, 산 사람(보낸 사람)을 그 날짜에 한 번 적는다. */
export async function noteEmoticonGiftPurchase(input: {
  giftId?: string | null;
  subscriptionId?: string | null;
}): Promise<void> {
  const giftId = input.giftId?.trim() || "";
  const subscriptionId = input.subscriptionId?.trim() || "";
  if (!giftId && !subscriptionId) return;
  await callMemberAdminRpc("record_emoticon_purchase", {
    p_gift_id: giftId || null,
    p_subscription_id: subscriptionId || null,
  });
}
