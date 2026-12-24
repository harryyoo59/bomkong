"use server";

import { cookies } from "next/headers";
import { getAdminAuthStatus } from "@/lib/admin-auth";
import { callMemberAdminRpc } from "@/lib/member-admin-rpc";
import { getParentSession } from "@/lib/parent-auth-server";
import { isOperatorParentEmail } from "@/lib/parent-signup-counts";
import type { RoomVisitRoom } from "@/lib/room-visit-counts";
import { isCoupangGoodsProductId } from "@/lib/coupang-product-clicks";
import { isCoupangCategoryVisitKey } from "@/lib/coupang-category-visits";
import { isShopButtonKey } from "@/lib/shop-button-visits";

const VISIT_COOKIE = "bomkong_visit_person";
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isExcludedMember(email: string, isBot: unknown): boolean {
  const trimmed = email.trim();
  if (!trimmed) return true;
  if (isOperatorParentEmail(trimmed)) return true;
  const lower = trimmed.toLowerCase();
  if (lower.includes("+bomkong-probe")) return true;
  if (lower.endsWith("@example.com")) return true;
  if (/bot.*@/i.test(trimmed)) return true;
  return String(isBot) === "true";
}

/** 쿠팡 방·상품 구매 방에 들어온 사람을 하루에 한 번 적는다. 사장님은 빼 둔다. */
export async function markRoomVisit(room: RoomVisitRoom): Promise<void> {
  if (room !== "coupang" && room !== "shops") return;

  const admin = await getAdminAuthStatus();
  if (admin.ready && admin.authenticated) return;

  const user = await getParentSession();
  if (
    user &&
    isExcludedMember(user.email ?? "", user.user_metadata?.is_bot)
  ) {
    return;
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
    personKey = `guest:${id}`;
  } else {
    return;
  }

  try {
    await callMemberAdminRpc("record_room_visit", {
      p_person_key: personKey,
      p_room: room,
    });
  } catch {
    /* 방 열기는 기록 실패와 상관없이 그대로 */
  }
}

/** 쿠팡 상품 카테고리·하위 코너에 들어온 사람을 하루에 한 번 적는다. 사장님은 빼 둔다. */
export async function markCoupangCategoryVisit(category: string): Promise<void> {
  if (!isCoupangCategoryVisitKey(category)) return;

  const admin = await getAdminAuthStatus();
  if (admin.ready && admin.authenticated) return;

  const user = await getParentSession();
  if (
    user &&
    isExcludedMember(user.email ?? "", user.user_metadata?.is_bot)
  ) {
    return;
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
    personKey = `guest:${id}`;
  } else {
    return;
  }

  try {
    await callMemberAdminRpc("record_coupang_category_visit", {
      p_person_key: personKey,
      p_category: category,
    });
  } catch {
    /* 카테고리 열기는 기록 실패와 상관없이 그대로 */
  }
}

/** 상품 방 단추를 누른 사람을 하루에 한 번 적는다. 사장님은 빼 둔다. */
export async function markShopButtonVisit(button: string): Promise<void> {
  if (!isShopButtonKey(button)) return;

  const admin = await getAdminAuthStatus();
  if (admin.ready && admin.authenticated) return;

  const user = await getParentSession();
  if (
    user &&
    isExcludedMember(user.email ?? "", user.user_metadata?.is_bot)
  ) {
    return;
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
    personKey = `guest:${id}`;
  } else {
    return;
  }

  try {
    await callMemberAdminRpc("record_shop_button_visit", {
      p_person_key: personKey,
      p_button: button,
    });
  } catch {
    /* 단추 이동은 기록 실패와 상관없이 그대로 */
  }
}

/** 쿠팡 상품을 누르면 한 번 적는다. 사장님은 빼 둔다. */
export async function markCoupangProductClick(productId: string): Promise<void> {
  if (!isCoupangGoodsProductId(productId)) return;

  const admin = await getAdminAuthStatus();
  if (admin.ready && admin.authenticated) return;

  const user = await getParentSession();
  if (
    user &&
    isExcludedMember(user.email ?? "", user.user_metadata?.is_bot)
  ) {
    return;
  }

  try {
    await callMemberAdminRpc("record_coupang_product_click", {
      p_product_id: productId,
    });
  } catch {
    /* 상품 열기는 기록 실패와 상관없이 그대로 */
  }
}

/** 로그인한 회원이 앱에 들어온 것을 하루에 한 번 적는다. 손님·사장님은 빼 둔다. */
export async function markAppVisit(): Promise<void> {
  const admin = await getAdminAuthStatus();
  if (admin.ready && admin.authenticated) return;

  const user = await getParentSession();
  if (!user?.id || !UUID_RE.test(user.id)) return;
  if (isExcludedMember(user.email ?? "", user.user_metadata?.is_bot)) return;

  try {
    await callMemberAdminRpc("record_room_visit", {
      p_person_key: `user:${user.id}`,
      p_room: "app",
    });
  } catch {
    /* 앱 열기는 기록 실패와 상관없이 그대로 */
  }
}
