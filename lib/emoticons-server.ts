import { createSupabaseServerClient, SUPABASE_URL } from "@/lib/supabase-public";
import type { EmoticonItem, EmoticonShelf } from "@/lib/emoticons";
import { requestMediaUploadTicket } from "@/lib/media-upload-ticket";
import { getMediaWriteSecret } from "@/lib/media-write-secret";

export const EMOTICON_FILES_BUCKET = "emoticon-files";

type EmoticonRow = {
  id: string;
  shelf: string;
  name: string;
  note: string;
  added_at: string;
  storage_path: string;
  mime_type: string;
  title?: string | null;
  copy_storage_path?: string | null;
  copy_count?: number | null;
  content_group?: string | null;
  group_order?: number | null;
};

const EMOTICON_SELECT =
  "id,shelf,name,note,added_at,storage_path,mime_type,title,copy_storage_path,copy_count,content_group,group_order";

function isShelf(value: string): value is EmoticonShelf {
  return (
    value === "bomi" ||
    value === "kongi" ||
    value === "bomkong" ||
    value === "etc"
  );
}

export function emoticonPublicUrl(storagePath: string): string {
  const base = SUPABASE_URL.replace(/\/$/, "");
  return `${base}/storage/v1/object/public/${EMOTICON_FILES_BUCKET}/${storagePath}`;
}

function rowToItem(row: EmoticonRow): EmoticonItem | null {
  if (!row?.id || !isShelf(row.shelf)) return null;
  const copyPath =
    typeof row.copy_storage_path === "string" && row.copy_storage_path.trim()
      ? row.copy_storage_path.trim()
      : undefined;
  const title =
    typeof row.title === "string" && row.title.trim()
      ? row.title.trim()
      : undefined;
  const contentGroup =
    typeof row.content_group === "string" && row.content_group.trim()
      ? row.content_group.trim()
      : undefined;
  const copyCount =
    typeof row.copy_count === "number" && Number.isFinite(row.copy_count)
      ? Math.max(0, Math.floor(row.copy_count))
      : 0;
  const groupOrder =
    typeof row.group_order === "number" && Number.isFinite(row.group_order)
      ? Math.floor(row.group_order)
      : undefined;
  return {
    id: row.id,
    name: typeof row.name === "string" ? row.name : "",
    note: typeof row.note === "string" ? row.note : "",
    addedAt:
      typeof row.added_at === "string" && row.added_at
        ? row.added_at
        : new Date().toISOString(),
    title,
    publicUrl: emoticonPublicUrl(row.storage_path),
    storagePath: row.storage_path,
    copyStoragePath: copyPath,
    copyPublicUrl: copyPath ? emoticonPublicUrl(copyPath) : undefined,
    mimeType:
      typeof row.mime_type === "string" && row.mime_type.trim()
        ? row.mime_type.trim()
        : undefined,
    copyCount,
    contentGroup,
    groupOrder,
  };
}

export function emoticonStoragePath(
  shelf: EmoticonShelf,
  id: string,
  mimeType: string,
): string {
  const safeId = id.replace(/[^a-zA-Z0-9._-]/g, "_");
  let ext = "png";
  const mime = (mimeType || "").toLowerCase();
  if (mime.includes("jpeg") || mime.includes("jpg")) ext = "jpg";
  else if (mime.includes("webp")) ext = "webp";
  else if (mime.includes("gif")) ext = "gif";
  else if (mime.includes("avif")) ext = "avif";
  else if (mime.includes("heic")) ext = "heic";
  else if (mime.includes("png")) ext = "png";
  return `${shelf}/${safeId}.${ext}`;
}

/** 로비 그림을 덮지 않는 복사용 경로 예: kongi/<id>-copy.png */
export function emoticonCopyStoragePath(
  shelf: EmoticonShelf,
  id: string,
): string {
  const safeId = id.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `${shelf}/${safeId}-copy.png`;
}

export async function fetchEmoticonsFromServer(
  shelf: EmoticonShelf,
): Promise<EmoticonItem[]> {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("emoticon_items")
    .select(EMOTICON_SELECT)
    .eq("shelf", shelf)
    .order("added_at", { ascending: false })
    // 기본 잘림 없이 보관함 전부를 읽기
    .limit(1000);

  if (error) {
    throw new Error(error.message || "이모티콘 목록을 불러오지 못했어요.");
  }

  return ((data as EmoticonRow[] | null) ?? [])
    .map(rowToItem)
    .filter((it): it is EmoticonItem => Boolean(it));
}

export async function upsertEmoticonOnServer(input: {
  id: string;
  shelf: EmoticonShelf;
  name: string;
  note?: string;
  title?: string;
  addedAt?: string;
  mimeType: string;
  bytes: ArrayBuffer | Uint8Array | Buffer;
  /** 넣지 않으면 기존 제목·복사용 경로 유지 */
  keepMeta?: boolean;
}): Promise<EmoticonItem> {
  const supabase = createSupabaseServerClient();
  const mimeType = input.mimeType || "image/png";
  const storagePath = emoticonStoragePath(input.shelf, input.id, mimeType);
  const body =
    input.bytes instanceof Buffer
      ? input.bytes
      : Buffer.from(
          input.bytes instanceof ArrayBuffer
            ? new Uint8Array(input.bytes)
            : input.bytes,
        );

  await requestMediaUploadTicket(EMOTICON_FILES_BUCKET, storagePath);

  const { error: uploadError } = await supabase.storage
    .from(EMOTICON_FILES_BUCKET)
    .upload(storagePath, body, {
      contentType: mimeType,
      upsert: true,
    });

  if (uploadError) {
    throw new Error(
      uploadError.message || "이모티콘을 인터넷에 올리지 못했어요.",
    );
  }

  const addedAt =
    input.addedAt && input.addedAt.trim()
      ? input.addedAt
      : new Date().toISOString();

  const { error: upsertError } = await supabase.rpc("upsert_emoticon_item", {
    p_secret: getMediaWriteSecret(),
    p_id: input.id,
    p_shelf: input.shelf,
    p_name: input.name || "",
    p_note: input.note || "",
    p_added_at: addedAt,
    p_storage_path: storagePath,
    p_mime_type: mimeType,
    p_title: input.title !== undefined ? input.title.trim() || null : null,
    p_title_set: input.title !== undefined,
    p_keep_meta: input.keepMeta !== false,
  });

  if (upsertError) {
    throw new Error(
      upsertError.message || "이모티콘 정보를 저장하지 못했어요.",
    );
  }

  const { data: saved } = await supabase
    .from("emoticon_items")
    .select(EMOTICON_SELECT)
    .eq("id", input.id)
    .maybeSingle();
  const item = saved ? rowToItem(saved as EmoticonRow) : null;
  if (!item) {
    return {
      id: input.id,
      name: input.name || "",
      note: input.note || "",
      addedAt,
      title: input.title?.trim() || undefined,
      publicUrl: emoticonPublicUrl(storagePath),
      storagePath,
      mimeType,
      copyCount: 0,
    };
  }
  return item;
}

/** 손님 「복사」 시 사용 횟수만 1 올림 */
export async function incrementEmoticonCopyCountOnServer(
  id: string,
): Promise<number> {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase.rpc("increment_emoticon_copy_count", {
    p_id: id.trim(),
  });
  if (error) {
    throw new Error(error.message || "사용 횟수를 올리지 못했어요.");
  }
  const n = typeof data === "number" ? data : Number(data);
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}

/** 제목만 고침 (로비 그림은 그대로) */
export async function updateEmoticonTitleOnServer(input: {
  id: string;
  shelf: EmoticonShelf;
  title: string;
}): Promise<EmoticonItem> {
  const supabase = createSupabaseServerClient();
  const title = input.title.trim();
  const { error } = await supabase.rpc("update_emoticon_item_fields", {
    p_secret: getMediaWriteSecret(),
    p_id: input.id,
    p_shelf: input.shelf,
    p_title: title || null,
    p_set_title: true,
    p_copy_storage_path: null,
    p_set_copy: false,
  });

  if (error) {
    throw new Error(error.message || "제목을 저장하지 못했어요.");
  }
  const { data } = await supabase
    .from("emoticon_items")
    .select(EMOTICON_SELECT)
    .eq("id", input.id)
    .eq("shelf", input.shelf)
    .maybeSingle();
  const item = data ? rowToItem(data as EmoticonRow) : null;
  if (!item) throw new Error("제목을 저장하지 못했어요.");
  return item;
}

/** 복사용 작은 그림만 올림 (로비 storage_path 는 덮지 않음) */
export async function uploadEmoticonCopyOnServer(input: {
  id: string;
  shelf: EmoticonShelf;
  bytes: ArrayBuffer | Uint8Array | Buffer;
  mimeType?: string;
}): Promise<EmoticonItem> {
  const supabase = createSupabaseServerClient();
  const mimeType = input.mimeType || "image/png";
  const copyPath = emoticonCopyStoragePath(input.shelf, input.id);
  const body =
    input.bytes instanceof Buffer
      ? input.bytes
      : Buffer.from(
          input.bytes instanceof ArrayBuffer
            ? new Uint8Array(input.bytes)
            : input.bytes,
        );

  await requestMediaUploadTicket(EMOTICON_FILES_BUCKET, copyPath);

  const { error: uploadError } = await supabase.storage
    .from(EMOTICON_FILES_BUCKET)
    .upload(copyPath, body, {
      contentType: mimeType,
      upsert: true,
    });

  if (uploadError) {
    throw new Error(
      uploadError.message || "복사용 그림을 올리지 못했어요.",
    );
  }

  const { error } = await supabase.rpc("update_emoticon_item_fields", {
    p_secret: getMediaWriteSecret(),
    p_id: input.id,
    p_shelf: input.shelf,
    p_title: null,
    p_set_title: false,
    p_copy_storage_path: copyPath,
    p_set_copy: true,
  });

  if (error) {
    throw new Error(error.message || "복사용 그림 정보를 저장하지 못했어요.");
  }
  const { data } = await supabase
    .from("emoticon_items")
    .select(EMOTICON_SELECT)
    .eq("id", input.id)
    .eq("shelf", input.shelf)
    .maybeSingle();
  const item = data ? rowToItem(data as EmoticonRow) : null;
  if (!item) throw new Error("복사용 그림 정보를 저장하지 못했어요.");
  return item;
}

/** 한 장만 뺌. 목록 전체 삭제는 하지 않음. */
export async function deleteEmoticonOnServer(
  shelf: EmoticonShelf,
  id: string,
  storagePath?: string | null,
): Promise<void> {
  const supabase = createSupabaseServerClient();
  void storagePath;

  const { data, error } = await supabase.rpc("delete_emoticon_item", {
    p_secret: getMediaWriteSecret(),
    p_id: id,
    p_shelf: shelf,
  });

  if (error) {
    throw new Error(error.message || "이모티콘 정보를 빼지 못했어요.");
  }

  const paths = (data ?? {}) as { main_path?: string; copy_path?: string };
  const toRemove = [paths.main_path, paths.copy_path]
    .map((p) => (typeof p === "string" ? p.trim() : ""))
    .filter(Boolean);
  if (toRemove.length === 0) return;

  for (const path of toRemove) {
    await requestMediaUploadTicket(EMOTICON_FILES_BUCKET, path);
  }
  await supabase.storage.from(EMOTICON_FILES_BUCKET).remove(toRemove);
}
