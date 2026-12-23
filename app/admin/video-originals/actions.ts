"use server";

import { requireAdminSession } from "@/lib/admin-auth";
import { requestMediaUploadTicket } from "@/lib/media-upload-ticket";
import {
  VIDEO_ORIGINALS_BUCKET,
  VIDEO_ORIGINAL_SEQ_HINT,
  normalizeVideoOriginalSeq,
  type VideoOriginalItem,
} from "@/lib/video-originals";
import {
  deleteVideoOriginalOnServer,
  fetchVideoOriginalsFromServer,
  nextVideoOriginalSeqNo,
  updateVideoOriginalOnServer,
  upsertVideoOriginalOnServer,
} from "@/lib/video-originals-server";

export async function listVideoOriginalsAction(): Promise<
  | { ok: true; items: VideoOriginalItem[]; nextSeqNo: string }
  | { ok: false; message: string }
> {
  const gate = await requireAdminSession();
  if (!gate.ok) {
    return {
      ok: false,
      message: "관리자 문이 풀렸어요. 다시 들어간 뒤 확인해 주세요.",
    };
  }
  try {
    const [items, nextSeqNo] = await Promise.all([
      fetchVideoOriginalsFromServer(),
      nextVideoOriginalSeqNo(),
    ]);
    return { ok: true, items, nextSeqNo };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : "원본 목록을 불러오지 못했어요.",
    };
  }
}

export async function peekNextVideoOriginalSeqAction(): Promise<
  { ok: true; nextSeqNo: string } | { ok: false; message: string }
> {
  const gate = await requireAdminSession();
  if (!gate.ok) {
    return {
      ok: false,
      message: "관리자 문이 풀렸어요. 다시 들어간 뒤 확인해 주세요.",
    };
  }
  try {
    return { ok: true, nextSeqNo: await nextVideoOriginalSeqNo() };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : "다음 번호를 정하지 못했어요.",
    };
  }
}

/**
 * 큰 원본은 기기에서 바로 올리기 전에, 관리자만 임시 표를 받음.
 */
export async function requestVideoOriginalUploadTicketAction(input: {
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
    await requestMediaUploadTicket(VIDEO_ORIGINALS_BUCKET, storagePath);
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

export async function publishVideoOriginalMetaAction(input: {
  id: string;
  seqNo: string;
  title: string;
  name: string;
  addedAt?: string;
  storagePath?: string | null;
  mimeType?: string;
}): Promise<
  { ok: true; item: VideoOriginalItem } | { ok: false; message: string }
> {
  const gate = await requireAdminSession();
  if (!gate.ok) {
    return {
      ok: false,
      message:
        "관리자 문이 풀렸어요. 거실 문을 다섯 번 눌러 다시 들어간 뒤, 한 번 더 해 주세요.",
    };
  }

  const id = String(input?.id || "").trim();
  const title = String(input?.title || "").trim();
  const seqNo = normalizeVideoOriginalSeq(input?.seqNo);
  if (!id || !title || !seqNo) {
    return { ok: false, message: "원본 정보가 부족해요. 다시 해 주세요." };
  }

  try {
    const item = await upsertVideoOriginalOnServer({
      id,
      seqNo,
      title,
      name: String(input?.name || ""),
      addedAt: input?.addedAt,
      storagePath: input?.storagePath,
      mimeType: input?.mimeType,
    });
    return { ok: true, item };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : "원본 정보를 인터넷에 올리지 못했어요.",
    };
  }
}

export async function renameVideoOriginalAction(
  id: string,
  title: string,
  seqNo: string,
): Promise<
  { ok: true; item: VideoOriginalItem } | { ok: false; message: string }
> {
  const gate = await requireAdminSession();
  if (!gate.ok) {
    return {
      ok: false,
      message: "관리자 문이 풀렸어요. 다시 들어간 뒤 저장해 주세요.",
    };
  }
  const safeId = String(id || "").trim();
  const nextSeq = normalizeVideoOriginalSeq(seqNo);
  if (!safeId) {
    return { ok: false, message: "원본을 찾지 못했어요." };
  }
  if (!nextSeq) {
    return { ok: false, message: VIDEO_ORIGINAL_SEQ_HINT };
  }
  try {
    const item = await updateVideoOriginalOnServer(safeId, title, nextSeq);
    return { ok: true, item };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : "번호와 제목을 고치지 못했어요.",
    };
  }
}

export async function removeVideoOriginalAction(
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
  const safeId = String(id || "").trim();
  if (!safeId) {
    return { ok: false, message: "원본을 찾지 못했어요." };
  }
  try {
    await deleteVideoOriginalOnServer(safeId, storagePath);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : "원본을 빼지 못했어요.",
    };
  }
}
