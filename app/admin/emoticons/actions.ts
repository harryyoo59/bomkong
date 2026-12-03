"use server";

import { requireAdminSession } from "@/lib/admin-auth";
import type { EmoticonItem, EmoticonShelf } from "@/lib/emoticons";
import {
  deleteEmoticonOnServer,
  fetchEmoticonsFromServer,
  updateEmoticonTitleOnServer,
  uploadEmoticonCopyOnServer,
  upsertEmoticonOnServer,
} from "@/lib/emoticons-server";

function asShelf(value: FormDataEntryValue | null): EmoticonShelf | null {
  if (
    value === "bomi" ||
    value === "kongi" ||
    value === "bomkong" ||
    value === "etc"
  ) {
    return value;
  }
  return null;
}

/**
 * 관리자실 이모티콘 보관: 한 장을 인터넷에 올려 다른 기기에서도 봄.
 * 원본 영상·다른 목록은 건드리지 않음. 빈 파일이면 거부.
 */
export async function publishOneEmoticonAction(
  formData: FormData,
): Promise<
  | { ok: true; item: EmoticonItem }
  | { ok: false; message: string }
> {
  const gate = await requireAdminSession();
  if (!gate.ok) {
    return {
      ok: false,
      message:
        "관리자 문이 풀렸어요. 거실 문을 다섯 번 눌러 다시 들어간 뒤, 한 번 더 올려 주세요.",
    };
  }

  const shelf = asShelf(formData.get("shelf"));
  const id = String(formData.get("id") || "").trim();
  const name = String(formData.get("name") || "").trim();
  const note = String(formData.get("note") || "");
  const addedAt = String(formData.get("addedAt") || "").trim();
  const file = formData.get("file");

  if (!shelf || !id) {
    return { ok: false, message: "이모티콘 정보가 부족해요. 다시 해 주세요." };
  }
  if (!(file instanceof File) || file.size < 1) {
    return {
      ok: false,
      message:
        "올릴 그림 파일이 없어요. 이 기기 갤러리에 파일이 있는지 확인해 주세요.",
    };
  }

  try {
    const bytes = await file.arrayBuffer();
    if (bytes.byteLength < 1) {
      return { ok: false, message: "그림 파일이 비어 있어요." };
    }
    const item = await upsertEmoticonOnServer({
      id,
      shelf,
      name: name || file.name || "emoticon",
      note,
      addedAt: addedAt || undefined,
      mimeType: file.type || "image/png",
      bytes,
    });
    return { ok: true, item };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : "이모티콘을 인터넷에 올리지 못했어요. 다시 해 주세요.",
    };
  }
}

/**
 * 목록 읽기 — 공개 읽기 열쇠로 전부 가져옴.
 * (관리자 문이 잠깐 풀려도, 이미 올린 이모티콘은 갤러리에 다 보이게)
 */
export async function listEmoticonsAction(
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
          : "인터넷 이모티콘 목록을 불러오지 못했어요.",
    };
  }
}

/** 사장님이 갤러리에서 「빼기」할 때만 한 장 제거. 전체 삭제는 없음. */
export async function removeEmoticonAction(
  shelf: EmoticonShelf,
  id: string,
  storagePath?: string | null,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const gate = await requireAdminSession();
  if (!gate.ok) {
    return {
      ok: false,
      message: "관리자 문이 풀렸어요. 다시 들어간 뒤 빼 주세요.",
    };
  }
  if (!id.trim()) {
    return { ok: false, message: "뺄 이모티콘을 찾지 못했어요." };
  }
  try {
    await deleteEmoticonOnServer(shelf, id.trim(), storagePath);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : "인터넷에서 이모티콘을 빼지 못했어요.",
    };
  }
}

/** 번호 아래 제목만 고침 (로비 그림은 그대로) */
export async function updateEmoticonTitleAction(
  shelf: EmoticonShelf,
  id: string,
  title: string,
): Promise<
  | { ok: true; item: EmoticonItem }
  | { ok: false; message: string }
> {
  const gate = await requireAdminSession();
  if (!gate.ok) {
    return {
      ok: false,
      message: "관리자 문이 풀렸어요. 다시 들어간 뒤 저장해 주세요.",
    };
  }
  if (!id.trim()) {
    return { ok: false, message: "이모티콘을 찾지 못했어요." };
  }
  try {
    const item = await updateEmoticonTitleOnServer({
      id: id.trim(),
      shelf,
      title,
    });
    return { ok: true, item };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : "제목을 저장하지 못했어요.",
    };
  }
}

/**
 * 복사용 작은 그림만 올림.
 * 로비에 보이는 storage_path 그림은 덮지 않음.
 */
export async function uploadEmoticonCopyAction(
  formData: FormData,
): Promise<
  | { ok: true; item: EmoticonItem }
  | { ok: false; message: string }
> {
  const gate = await requireAdminSession();
  if (!gate.ok) {
    return {
      ok: false,
      message:
        "관리자 문이 풀렸어요. 다시 들어간 뒤 복사용 그림을 올려 주세요.",
    };
  }

  const shelf = asShelf(formData.get("shelf"));
  const id = String(formData.get("id") || "").trim();
  const file = formData.get("file");

  if (!shelf || !id) {
    return { ok: false, message: "이모티콘 정보가 부족해요. 다시 해 주세요." };
  }
  if (!(file instanceof File) || file.size < 1) {
    return { ok: false, message: "올릴 복사용 그림 파일이 없어요." };
  }

  try {
    const bytes = await file.arrayBuffer();
    if (bytes.byteLength < 1) {
      return { ok: false, message: "복사용 그림 파일이 비어 있어요." };
    }
    const item = await uploadEmoticonCopyOnServer({
      id,
      shelf,
      bytes,
      mimeType: file.type || "image/png",
    });
    return { ok: true, item };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : "복사용 그림을 올리지 못했어요. 다시 해 주세요.",
    };
  }
}
