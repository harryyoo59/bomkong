"use server";

import type { EmoticonItem, EmoticonShelf } from "@/lib/emoticons";
import {
  fetchEmoticonsFromServer,
  incrementEmoticonCopyCountOnServer,
} from "@/lib/emoticons-server";
import { fetchAllCharacterVideosFromServer } from "@/lib/character-photos-server";
import {
  fetchMemberById,
  isEmoticonAccessActive,
} from "@/lib/members-billing";
import {
  getActiveEmoticonGiftAccess,
  restoreEmoticonGiftAccessFromToken,
} from "@/lib/emoticon-gifts";
import { getParentSession } from "@/lib/parent-auth-server";

const NEED_PAY_MESSAGE =
  "이모티콘을 쓰려면 정기 구독하거나 이모티콘 이용 결제가 필요해요.";

async function assertEmoticonUseAllowed(): Promise<
  { ok: true } | { ok: false; message: string }
> {
  const user = await getParentSession();
  const gift = await getActiveEmoticonGiftAccess(user?.id ?? null);
  if (gift) return { ok: true };

  if (!user) {
    return { ok: false, message: "부모 로그인 후 이용할 수 있어요." };
  }
  const member = await fetchMemberById(user.id);
  if (!isEmoticonAccessActive(member)) {
    return { ok: false, message: NEED_PAY_MESSAGE };
  }
  return { ok: true };
}

/** 빠진 선물 쿠키를 다시 붙이고, 로그인이면 계정에도 묶음 */
export async function restoreEmoticonGiftCookieAction(
  token: string,
): Promise<{ ok: true } | { ok: false }> {
  try {
    const user = await getParentSession();
    const gift = await restoreEmoticonGiftAccessFromToken(
      token,
      user?.id ?? null,
    );
    return gift ? { ok: true } : { ok: false };
  } catch {
    return { ok: false };
  }
}

/** 이용 결제 전에는 그림·영상 주소를 폰으로 내려보내지 않음 */
function withoutMediaUrls(item: EmoticonItem): EmoticonItem {
  return {
    ...item,
    publicUrl: undefined,
    storagePath: undefined,
    copyStoragePath: undefined,
    copyPublicUrl: undefined,
  };
}

function forPublicGallery(items: EmoticonItem[], canUse: boolean): EmoticonItem[] {
  if (canUse) return items;
  return items.map(withoutMediaUrls);
}

/** 손님용: 관리자실에 올린 이모티콘 목록 (부모 로그인 방 · 또는 선물 링크) */
export async function listPublicEmoticonsAction(
  shelf: EmoticonShelf,
): Promise<
  | { ok: true; items: EmoticonItem[]; count: number; canUse: boolean }
  | { ok: false; message: string }
> {
  if (
    shelf !== "bomi" &&
    shelf !== "kongi" &&
    shelf !== "bomkong" &&
    shelf !== "etc"
  ) {
    return { ok: false, message: "이모티콘 방을 찾지 못했어요." };
  }
  const access = await assertEmoticonUseAllowed();
  const canUse = access.ok;
  try {
    const items = forPublicGallery(
      await fetchEmoticonsFromServer(shelf),
      canUse,
    );
    return { ok: true, items, count: items.length, canUse };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : "이모티콘 목록을 불러오지 못했어요.",
    };
  }
}

/**
 * 손님용: 관리자실 봄이·콩이·둘이 동영상 전부
 * (로비 이모티콘방 「동영상」 칸 · 이름은 나중에 맞춤)
 */
export async function listPublicCharacterVideosAction(): Promise<
  | { ok: true; items: EmoticonItem[]; count: number; canUse: boolean }
  | { ok: false; message: string }
> {
  const access = await assertEmoticonUseAllowed();
  const canUse = access.ok;
  try {
    const videos = await fetchAllCharacterVideosFromServer();
    const items: EmoticonItem[] = forPublicGallery(
      videos.map((row) => ({
        id: row.id,
        name: row.name || "",
        note: row.note || "",
        addedAt: row.addedAt,
        publicUrl: row.publicUrl,
        storagePath: row.storagePath,
        mimeType: row.mimeType || "video/mp4",
      })),
      canUse,
    );
    return { ok: true, items, count: items.length, canUse };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : "동영상 목록을 불러오지 못했어요.",
    };
  }
}

/** 손님 「복사」 후 사용 횟수 +1 — 이용 권한 있을 때만 */
export async function recordEmoticonCopyAction(
  id: string,
): Promise<{ ok: true; copyCount: number } | { ok: false; message: string }> {
  const access = await assertEmoticonUseAllowed();
  if (!access.ok) {
    return { ok: false, message: access.message };
  }
  const trimmed = String(id || "").trim();
  if (!trimmed) {
    return { ok: false, message: "이모티콘을 찾지 못했어요." };
  }
  try {
    const copyCount = await incrementEmoticonCopyCountOnServer(trimmed);
    return { ok: true, copyCount };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : "사용 횟수를 저장하지 못했어요.",
    };
  }
}
