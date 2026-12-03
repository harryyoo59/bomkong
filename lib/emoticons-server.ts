import { createSupabaseServerClient, SUPABASE_URL } from "@/lib/supabase-public";
import type { EmoticonItem, EmoticonShelf } from "@/lib/emoticons";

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

  let existingTitle: string | null = null;
  let existingCopy: string | null = null;
  let existingCopyCount = 0;
  let existingGroup: string | null = null;
  let existingGroupOrder: number | null = null;
  if (input.keepMeta !== false) {
    const { data: prev } = await supabase
      .from("emoticon_items")
      .select("title,copy_storage_path,copy_count,content_group,group_order")
      .eq("id", input.id)
      .maybeSingle();
    if (prev) {
      existingTitle =
        typeof prev.title === "string" && prev.title.trim()
          ? prev.title.trim()
          : null;
      existingCopy =
        typeof prev.copy_storage_path === "string" &&
        prev.copy_storage_path.trim()
          ? prev.copy_storage_path.trim()
          : null;
      if (typeof prev.copy_count === "number" && Number.isFinite(prev.copy_count)) {
        existingCopyCount = Math.max(0, Math.floor(prev.copy_count));
      }
      existingGroup =
        typeof prev.content_group === "string" && prev.content_group.trim()
          ? prev.content_group.trim()
          : null;
      if (
        typeof prev.group_order === "number" &&
        Number.isFinite(prev.group_order)
      ) {
        existingGroupOrder = Math.floor(prev.group_order);
      }
    }
  }

  const title =
    input.title !== undefined
      ? input.title.trim() || null
      : existingTitle;

  const { error: upsertError } = await supabase.from("emoticon_items").upsert(
    {
      id: input.id,
      shelf: input.shelf,
      name: input.name || "",
      note: input.note || "",
      added_at: addedAt,
      storage_path: storagePath,
      mime_type: mimeType,
      title,
      copy_storage_path: existingCopy,
      copy_count: existingCopyCount,
      content_group: existingGroup,
      group_order: existingGroupOrder,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );

  if (upsertError) {
    throw new Error(
      upsertError.message || "이모티콘 정보를 저장하지 못했어요.",
    );
  }

  return {
    id: input.id,
    name: input.name || "",
    note: input.note || "",
    addedAt,
    title: title || undefined,
    publicUrl: emoticonPublicUrl(storagePath),
    storagePath,
    copyStoragePath: existingCopy || undefined,
    copyPublicUrl: existingCopy ? emoticonPublicUrl(existingCopy) : undefined,
    mimeType,
    copyCount: existingCopyCount,
    contentGroup: existingGroup || undefined,
    groupOrder: existingGroupOrder ?? undefined,
  };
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
  const { data, error } = await supabase
    .from("emoticon_items")
    .update({
      title: title || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.id)
    .eq("shelf", input.shelf)
    .select(EMOTICON_SELECT)
    .maybeSingle();

  if (error || !data) {
    throw new Error(error?.message || "제목을 저장하지 못했어요.");
  }
  const item = rowToItem(data as EmoticonRow);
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

  const { data, error } = await supabase
    .from("emoticon_items")
    .update({
      copy_storage_path: copyPath,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.id)
    .eq("shelf", input.shelf)
    .select(EMOTICON_SELECT)
    .maybeSingle();

  if (error || !data) {
    throw new Error(error?.message || "복사용 그림 정보를 저장하지 못했어요.");
  }
  const item = rowToItem(data as EmoticonRow);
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

  let path = storagePath?.trim() || "";
  let copyPath = "";
  const { data } = await supabase
    .from("emoticon_items")
    .select("storage_path,copy_storage_path,shelf")
    .eq("id", id)
    .maybeSingle();
  if (data && data.shelf === shelf) {
    if (!path && typeof data.storage_path === "string") {
      path = data.storage_path;
    }
    if (typeof data.copy_storage_path === "string") {
      copyPath = data.copy_storage_path.trim();
    }
  }

  const { error } = await supabase
    .from("emoticon_items")
    .delete()
    .eq("id", id)
    .eq("shelf", shelf);

  if (error) {
    throw new Error(error.message || "이모티콘 정보를 빼지 못했어요.");
  }

  const toRemove = [path, copyPath].filter(Boolean);
  if (toRemove.length > 0) {
    await supabase.storage.from(EMOTICON_FILES_BUCKET).remove(toRemove);
  }
}
