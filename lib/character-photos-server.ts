import { createSupabaseServerClient, SUPABASE_URL } from "@/lib/supabase-public";
import {
  CHARACTER_PHOTOS_BUCKET,
  characterPhotoStoragePath,
  filterCharacterItemsByMediaKind,
  type CharacterMediaKind,
  type CharacterPhotoItem,
  type CharacterShelf,
} from "@/lib/character-photos";

export { CHARACTER_PHOTOS_BUCKET, characterPhotoStoragePath };

type CharacterPhotoRow = {
  id: string;
  shelf: string;
  name: string;
  note: string;
  added_at: string;
  storage_path: string;
  mime_type: string;
};

function isShelf(value: string): value is CharacterShelf {
  return value === "bomi" || value === "kongi" || value === "duo";
}

export function characterPhotoPublicUrl(storagePath: string): string {
  const base = SUPABASE_URL.replace(/\/$/, "");
  return `${base}/storage/v1/object/public/${CHARACTER_PHOTOS_BUCKET}/${storagePath}`;
}

function rowToItem(row: CharacterPhotoRow): CharacterPhotoItem | null {
  if (!row?.id || !isShelf(row.shelf)) return null;
  return {
    id: row.id,
    name: typeof row.name === "string" ? row.name : "",
    note: typeof row.note === "string" ? row.note : "",
    addedAt:
      typeof row.added_at === "string" && row.added_at
        ? row.added_at
        : new Date().toISOString(),
    publicUrl: characterPhotoPublicUrl(row.storage_path),
    storagePath: row.storage_path,
    mimeType:
      typeof row.mime_type === "string" && row.mime_type.trim()
        ? row.mime_type.trim()
        : "image/jpeg",
  };
}

export async function fetchCharacterPhotosFromServer(
  shelf: CharacterShelf,
  mediaKind?: CharacterMediaKind,
): Promise<CharacterPhotoItem[]> {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("character_photos")
    .select("id,shelf,name,note,added_at,storage_path,mime_type")
    .eq("shelf", shelf)
    .order("added_at", { ascending: false })
    // 기본 잘림 없이 보관함 전부 읽기
    .limit(1000);

  if (error) {
    throw new Error(error.message || "보관함 목록을 불러오지 못했어요.");
  }

  const items = ((data as CharacterPhotoRow[] | null) ?? [])
    .map(rowToItem)
    .filter((it): it is CharacterPhotoItem => Boolean(it));

  if (!mediaKind) return items;
  return filterCharacterItemsByMediaKind(items, mediaKind);
}

/** 로비 동영상 방: 봄이·콩이·둘이 동영상 전부 (구분 없이) */
export async function fetchAllCharacterVideosFromServer(): Promise<
  CharacterPhotoItem[]
> {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("character_photos")
    .select("id,shelf,name,note,added_at,storage_path,mime_type")
    .in("shelf", ["bomi", "kongi", "duo"])
    .order("added_at", { ascending: false })
    .limit(1000);

  if (error) {
    throw new Error(error.message || "동영상 목록을 불러오지 못했어요.");
  }

  const items = ((data as CharacterPhotoRow[] | null) ?? [])
    .map(rowToItem)
    .filter((it): it is CharacterPhotoItem => Boolean(it));

  return filterCharacterItemsByMediaKind(items, "video");
}

export async function upsertCharacterPhotoOnServer(input: {
  id: string;
  shelf: CharacterShelf;
  name: string;
  note?: string;
  addedAt?: string;
  mimeType: string;
  bytes: ArrayBuffer | Uint8Array | Buffer;
}): Promise<CharacterPhotoItem> {
  const supabase = createSupabaseServerClient();
  const mimeType = input.mimeType || "image/jpeg";
  const storagePath = characterPhotoStoragePath(
    input.shelf,
    input.id,
    mimeType,
  );
  const body =
    input.bytes instanceof Buffer
      ? input.bytes
      : Buffer.from(
          input.bytes instanceof ArrayBuffer
            ? new Uint8Array(input.bytes)
            : input.bytes,
        );

  const { error: uploadError } = await supabase.storage
    .from(CHARACTER_PHOTOS_BUCKET)
    .upload(storagePath, body, {
      contentType: mimeType,
      upsert: true,
    });

  if (uploadError) {
    throw new Error(uploadError.message || "파일을 인터넷에 올리지 못했어요.");
  }

  const addedAt =
    input.addedAt && input.addedAt.trim()
      ? input.addedAt
      : new Date().toISOString();

  const { error: upsertError } = await supabase.from("character_photos").upsert(
    {
      id: input.id,
      shelf: input.shelf,
      name: input.name || "",
      note: input.note || "",
      added_at: addedAt,
      storage_path: storagePath,
      mime_type: mimeType,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );

  if (upsertError) {
    throw new Error(upsertError.message || "보관함 정보를 저장하지 못했어요.");
  }

  return {
    id: input.id,
    name: input.name || "",
    note: input.note || "",
    addedAt,
    publicUrl: characterPhotoPublicUrl(storagePath),
    storagePath,
    mimeType,
  };
}

/**
 * 파일은 이미 인터넷에 올린 뒤, 목록 정보만 맞춤.
 * (기기에서 바로 올린 큰 사진·영상용)
 */
export async function upsertCharacterPhotoMetaOnServer(input: {
  id: string;
  shelf: CharacterShelf;
  name: string;
  note?: string;
  addedAt?: string;
  mimeType: string;
  storagePath: string;
}): Promise<CharacterPhotoItem> {
  const supabase = createSupabaseServerClient();
  const mimeType = input.mimeType || "image/jpeg";
  const storagePath = input.storagePath.trim();
  if (!storagePath) {
    throw new Error("파일 위치가 없어요.");
  }
  const addedAt =
    input.addedAt && input.addedAt.trim()
      ? input.addedAt
      : new Date().toISOString();

  const { error: upsertError } = await supabase.from("character_photos").upsert(
    {
      id: input.id,
      shelf: input.shelf,
      name: input.name || "",
      note: input.note || "",
      added_at: addedAt,
      storage_path: storagePath,
      mime_type: mimeType,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );

  if (upsertError) {
    throw new Error(upsertError.message || "보관함 정보를 저장하지 못했어요.");
  }

  return {
    id: input.id,
    name: input.name || "",
    note: input.note || "",
    addedAt,
    publicUrl: characterPhotoPublicUrl(storagePath),
    storagePath,
    mimeType,
  };
}

/** 이름만 바꿈. 파일·주소는 그대로. */
export async function renameCharacterPhotoOnServer(input: {
  shelf: CharacterShelf;
  id: string;
  name: string;
}): Promise<void> {
  const supabase = createSupabaseServerClient();
  const name = (input.name || "").trim();
  const { error } = await supabase
    .from("character_photos")
    .update({
      name,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.id)
    .eq("shelf", input.shelf);

  if (error) {
    throw new Error(error.message || "이름을 바꾸지 못했어요.");
  }
}

/** 한 장만 뺌. 목록 전체 삭제는 하지 않음. */
export async function deleteCharacterPhotoOnServer(
  shelf: CharacterShelf,
  id: string,
  storagePath?: string | null,
): Promise<void> {
  const supabase = createSupabaseServerClient();

  let path = storagePath?.trim() || "";
  if (!path) {
    const { data } = await supabase
      .from("character_photos")
      .select("storage_path,shelf")
      .eq("id", id)
      .maybeSingle();
    if (data && data.shelf === shelf && typeof data.storage_path === "string") {
      path = data.storage_path;
    }
  }

  const { error } = await supabase
    .from("character_photos")
    .delete()
    .eq("id", id)
    .eq("shelf", shelf);

  if (error) {
    throw new Error(error.message || "보관함 정보를 빼지 못했어요.");
  }

  if (path) {
    await supabase.storage.from(CHARACTER_PHOTOS_BUCKET).remove([path]);
  }
}
