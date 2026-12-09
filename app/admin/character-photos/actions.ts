"use server";

import { requireAdminSession } from "@/lib/admin-auth";
import type {
  CharacterMediaKind,
  CharacterPhotoItem,
  CharacterShelf,
} from "@/lib/character-photos";
import { characterMediaKind } from "@/lib/character-photos";
import {
  CHARACTER_PHOTOS_BUCKET,
  deleteCharacterPhotoOnServer,
  fetchCharacterPhotosFromServer,
  renameCharacterPhotoOnServer,
  upsertCharacterPhotoMetaOnServer,
  upsertCharacterPhotoOnServer,
} from "@/lib/character-photos-server";
import { requestMediaUploadTicket } from "@/lib/media-upload-ticket";

function asShelf(value: FormDataEntryValue | null): CharacterShelf | null {
  if (value === "bomi" || value === "kongi" || value === "duo") return value;
  return null;
}

function asMediaKind(
  value: FormDataEntryValue | null | undefined,
): CharacterMediaKind | null {
  if (value === "photo" || value === "video") return value;
  return null;
}

/**
 * 관리자실 사진·동영상 보관: 한 파일을 인터넷에 올려 다른 기기에서도 봄.
 * 원본 영상보기·다른 목록은 건드리지 않음. 빈 파일이면 거부.
 */
export async function publishOneCharacterPhotoAction(
  formData: FormData,
): Promise<
  | { ok: true; item: CharacterPhotoItem }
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
  const expectedKind = asMediaKind(formData.get("mediaKind")) || "photo";
  const id = String(formData.get("id") || "").trim();
  const name = String(formData.get("name") || "").trim();
  const note = String(formData.get("note") || "");
  const addedAt = String(formData.get("addedAt") || "").trim();
  const file = formData.get("file");

  if (!shelf || !id) {
    return { ok: false, message: "보관함 정보가 부족해요. 다시 해 주세요." };
  }
  if (!(file instanceof File) || file.size < 1) {
    return {
      ok: false,
      message:
        expectedKind === "video"
          ? "올릴 동영상 파일이 없어요. 이 기기 갤러리에 영상이 있는지 확인해 주세요."
          : "올릴 사진 파일이 없어요. 이 기기 갤러리에 사진이 있는지 확인해 주세요.",
    };
  }

  const mimeType =
    file.type ||
    (expectedKind === "video" ? "video/mp4" : "image/jpeg");
  const detected = characterMediaKind({
    mimeType,
    name: file.name,
    storagePath: file.name,
  });
  if (detected !== expectedKind) {
    return {
      ok: false,
      message:
        expectedKind === "video"
          ? "이 칸에는 동영상만 넣을 수 있어요."
          : "이 칸에는 사진만 넣을 수 있어요.",
    };
  }

  try {
    const bytes = await file.arrayBuffer();
    if (bytes.byteLength < 1) {
      return {
        ok: false,
        message:
          expectedKind === "video"
            ? "동영상 파일이 비어 있어요."
            : "사진 파일이 비어 있어요.",
      };
    }
    const item = await upsertCharacterPhotoOnServer({
      id,
      shelf,
      name: name || file.name || (expectedKind === "video" ? "video" : "photo"),
      note,
      addedAt: addedAt || undefined,
      mimeType,
      bytes,
    });
    return { ok: true, item };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : "인터넷에 올리지 못했어요. 다시 해 주세요.",
    };
  }
}

/**
 * 목록 읽기 — 공개 읽기 열쇠로 전부 가져옴.
 * (관리자 문이 잠깐 풀려도, 이미 올린 사진은 갤러리에 다 보이게)
 */
export async function listCharacterPhotosAction(
  shelf: CharacterShelf,
  mediaKind: CharacterMediaKind = "photo",
): Promise<
  | { ok: true; items: CharacterPhotoItem[]; count: number }
  | { ok: false; message: string }
> {
  if (shelf !== "bomi" && shelf !== "kongi" && shelf !== "duo") {
    return { ok: false, message: "보관함 방을 찾지 못했어요." };
  }
  try {
    const items = await fetchCharacterPhotosFromServer(shelf, mediaKind);
    return { ok: true, items, count: items.length };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : "인터넷 보관함 목록을 불러오지 못했어요.",
    };
  }
}

/**
 * 큰 파일은 기기에서 바로 올리기 전에, 관리자만 임시 표를 받음.
 */
export async function requestCharacterPhotoUploadTicketAction(input: {
  storagePath: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const gate = await requireAdminSession();
  if (!gate.ok) {
    return {
      ok: false,
      message:
        "관리자 문이 풀렸어요. 거실 문을 다섯 번 눌러 다시 들어간 뒤, 한 번 더 올려 주세요.",
    };
  }
  const storagePath = String(input.storagePath || "").trim();
  if (!storagePath || storagePath.includes("..")) {
    return { ok: false, message: "파일 위치가 올바르지 않아요." };
  }
  try {
    await requestMediaUploadTicket(CHARACTER_PHOTOS_BUCKET, storagePath);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : "올리기 준비를 못 했어요. 다시 해 주세요.",
    };
  }
}

/**
 * 파일은 기기에서 이미 올렸고, 목록 정보만 맞춤.
 * (큰 사진이 막히지 않게)
 */
export async function publishCharacterPhotoMetaAction(input: {
  shelf: CharacterShelf;
  id: string;
  name: string;
  note?: string;
  addedAt?: string;
  mediaKind?: CharacterMediaKind;
  storagePath: string;
  mimeType?: string;
}): Promise<
  | { ok: true; item: CharacterPhotoItem }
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

  const shelf = input.shelf;
  const expectedKind = input.mediaKind || "photo";
  const id = String(input.id || "").trim();
  const name = String(input.name || "").trim();
  const storagePath = String(input.storagePath || "").trim();
  const mimeType =
    String(input.mimeType || "").trim() ||
    (expectedKind === "video" ? "video/mp4" : "image/jpeg");

  if (!shelf || (shelf !== "bomi" && shelf !== "kongi" && shelf !== "duo")) {
    return { ok: false, message: "보관함 정보가 부족해요. 다시 해 주세요." };
  }
  if (!id || !storagePath) {
    return { ok: false, message: "보관함 정보가 부족해요. 다시 해 주세요." };
  }

  const detected = characterMediaKind({
    mimeType,
    name: name || storagePath,
    storagePath,
  });
  if (detected !== expectedKind) {
    return {
      ok: false,
      message:
        expectedKind === "video"
          ? "이 칸에는 동영상만 넣을 수 있어요."
          : "이 칸에는 사진만 넣을 수 있어요.",
    };
  }

  try {
    const item = await upsertCharacterPhotoMetaOnServer({
      id,
      shelf,
      name: name || (expectedKind === "video" ? "video" : "photo"),
      note: input.note || "",
      addedAt: input.addedAt,
      mimeType,
      storagePath,
    });
    return { ok: true, item };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : "인터넷에 올리지 못했어요. 다시 해 주세요.",
    };
  }
}

/** 긴 숫자 파일 이름을 봄23처럼 바꾼 뒤 인터넷 이름만 맞춤. */
export async function renameCharacterPhotoAction(
  shelf: CharacterShelf,
  id: string,
  name: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const gate = await requireAdminSession();
  if (!gate.ok) {
    return {
      ok: false,
      message: "관리자 문이 풀렸어요. 다시 들어간 뒤 이름을 바꿔 주세요.",
    };
  }
  const nextName = name.trim();
  if (!id.trim() || !nextName) {
    return { ok: false, message: "바꿀 이름을 찾지 못했어요." };
  }
  try {
    await renameCharacterPhotoOnServer({
      shelf,
      id: id.trim(),
      name: nextName,
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : "인터넷 이름을 바꾸지 못했어요.",
    };
  }
}

/** 사장님이 갤러리에서 「빼기」할 때만 한 장 제거. 전체 삭제는 없음. */
export async function removeCharacterPhotoAction(
  shelf: CharacterShelf,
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
    return { ok: false, message: "뺄 항목을 찾지 못했어요." };
  }
  try {
    await deleteCharacterPhotoOnServer(shelf, id.trim(), storagePath);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : "인터넷에서 빼지 못했어요.",
    };
  }
}
