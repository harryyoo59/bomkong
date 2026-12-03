"use server";

import type { EmoticonItem, EmoticonShelf } from "@/lib/emoticons";
import {
  fetchEmoticonsFromServer,
  incrementEmoticonCopyCountOnServer,
} from "@/lib/emoticons-server";

/** 손님용: 관리자실에 올린 이모티콘 목록 (로그인 없이 읽기) */
export async function listPublicEmoticonsAction(
  shelf: EmoticonShelf,
): Promise<
  | { ok: true; items: EmoticonItem[]; count: number }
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
  try {
    const items = await fetchEmoticonsFromServer(shelf);
    return { ok: true, items, count: items.length };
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

/** 손님 「복사」 후 사용 횟수 +1 (실패해도 복사는 이미 된 상태) */
export async function recordEmoticonCopyAction(
  id: string,
): Promise<{ ok: true; copyCount: number } | { ok: false; message: string }> {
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
