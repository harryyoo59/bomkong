import { requestMediaUploadTicket } from "@/lib/media-upload-ticket";
import { getMediaWriteSecret } from "@/lib/media-write-secret";
import { createSupabaseServerClient, SUPABASE_URL } from "@/lib/supabase-public";
import {
  VIDEO_ORIGINALS_BUCKET,
  VIDEO_ORIGINAL_SEQ_HINT,
  nextVideoOriginalSeqLabel,
  normalizeVideoOriginalSeq,
  sortVideoOriginals,
  videoOriginalPublicUrl,
  type VideoOriginalItem,
} from "@/lib/video-originals";

type VideoOriginalRow = {
  id: string;
  seq_no: string | number;
  title: string;
  name: string;
  note: string;
  added_at: string;
  storage_path: string | null;
  mime_type: string;
};

function rowToItem(row: VideoOriginalRow): VideoOriginalItem | null {
  if (!row?.id) return null;
  const title = typeof row.title === "string" ? row.title.trim() : "";
  if (!title) return null;
  const seqNo = normalizeVideoOriginalSeq(row.seq_no);
  if (!seqNo) return null;
  const storagePath =
    typeof row.storage_path === "string" && row.storage_path.trim()
      ? row.storage_path.trim()
      : undefined;
  return {
    id: row.id,
    seqNo,
    title,
    name: typeof row.name === "string" ? row.name : "",
    addedAt:
      typeof row.added_at === "string" && row.added_at
        ? row.added_at
        : new Date().toISOString(),
    publicUrl: storagePath
      ? videoOriginalPublicUrl(SUPABASE_URL, storagePath)
      : undefined,
    storagePath,
    mimeType: typeof row.mime_type === "string" ? row.mime_type : "video/mp4",
  };
}

export async function fetchVideoOriginalsFromServer(): Promise<
  VideoOriginalItem[]
> {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("video_originals")
    .select("id,seq_no,title,name,note,added_at,storage_path,mime_type");

  if (error) {
    throw new Error(error.message || "원본 목록을 불러오지 못했어요.");
  }

  return sortVideoOriginals(
    ((data as VideoOriginalRow[] | null) ?? [])
      .map(rowToItem)
      .filter((it): it is VideoOriginalItem => Boolean(it)),
  );
}

export async function nextVideoOriginalSeqNo(): Promise<string> {
  const items = await fetchVideoOriginalsFromServer();
  return nextVideoOriginalSeqLabel(items.map((it) => it.seqNo));
}

export async function upsertVideoOriginalOnServer(input: {
  id: string;
  seqNo: string;
  title: string;
  name: string;
  addedAt?: string;
  storagePath?: string | null;
  mimeType?: string;
}): Promise<VideoOriginalItem> {
  const supabase = createSupabaseServerClient();
  const title = input.title.trim();
  if (!title) {
    throw new Error("영상 제목이 없어요.");
  }
  const seqNo = normalizeVideoOriginalSeq(input.seqNo);
  if (!seqNo) {
    throw new Error(VIDEO_ORIGINAL_SEQ_HINT);
  }

  const addedAt =
    input.addedAt && input.addedAt.trim()
      ? input.addedAt
      : new Date().toISOString();
  const storagePath = input.storagePath?.trim() || null;
  const mimeType = input.mimeType || "video/mp4";

  const { error } = await supabase.rpc("upsert_video_original", {
    p_secret: getMediaWriteSecret(),
    p_id: input.id,
    p_seq_no: seqNo,
    p_title: title,
    p_name: input.name || "",
    p_added_at: addedAt,
    p_storage_path: storagePath,
    p_mime_type: mimeType,
  });

  if (error) {
    throw new Error(error.message || "원본 정보를 저장하지 못했어요.");
  }

  return {
    id: input.id,
    seqNo,
    title,
    name: input.name || "",
    addedAt,
    publicUrl: storagePath
      ? videoOriginalPublicUrl(SUPABASE_URL, storagePath)
      : undefined,
    storagePath: storagePath || undefined,
    mimeType,
  };
}

function originalEditError(err: unknown, fallback: string): Error {
  const message = err instanceof Error ? err.message : "";
  if (
    message.includes("seq_taken") ||
    message.includes("duplicate key") ||
    message.includes("video_originals_seq")
  ) {
    return new Error("이미 그 번호가 있어요. 다른 번호를 적어 주세요.");
  }
  if (message.includes("bad_seq")) {
    return new Error(VIDEO_ORIGINAL_SEQ_HINT);
  }
  if (message.includes("not_found")) {
    return new Error("원본을 찾지 못했어요.");
  }
  if (message) return new Error(message);
  return new Error(fallback);
}

export async function updateVideoOriginalOnServer(
  id: string,
  title: string,
  seqNo: string,
): Promise<VideoOriginalItem> {
  const trimmed = title.trim();
  if (!trimmed) {
    throw new Error("영상 제목을 적어 주세요.");
  }
  const nextSeq = normalizeVideoOriginalSeq(seqNo);
  if (!nextSeq) {
    throw new Error(VIDEO_ORIGINAL_SEQ_HINT);
  }
  const supabase = createSupabaseServerClient();
  const { error } = await supabase.rpc("update_video_original_meta", {
    p_secret: getMediaWriteSecret(),
    p_id: id,
    p_title: trimmed,
    p_seq_no: nextSeq,
  });

  if (error) {
    throw originalEditError(error, "번호와 제목을 고치지 못했어요.");
  }

  const { data, error: readError } = await supabase
    .from("video_originals")
    .select("id,seq_no,title,name,note,added_at,storage_path,mime_type")
    .eq("id", id)
    .maybeSingle();

  if (readError) {
    throw new Error(readError.message || "번호와 제목을 고치지 못했어요.");
  }
  const item = data ? rowToItem(data as VideoOriginalRow) : null;
  if (!item) {
    throw new Error("원본을 찾지 못했어요.");
  }
  return item;
}

export async function deleteVideoOriginalOnServer(
  id: string,
  storagePath?: string | null,
): Promise<void> {
  const supabase = createSupabaseServerClient();
  void storagePath;

  const { data, error } = await supabase.rpc("delete_video_original", {
    p_secret: getMediaWriteSecret(),
    p_id: id,
  });

  if (error) {
    throw new Error(error.message || "원본을 빼지 못했어요.");
  }

  const paths = (data ?? {}) as { main_path?: string };
  const path = typeof paths.main_path === "string" ? paths.main_path.trim() : "";
  if (!path) return;

  await requestMediaUploadTicket(VIDEO_ORIGINALS_BUCKET, path);
  await supabase.storage.from(VIDEO_ORIGINALS_BUCKET).remove([path]);
}
