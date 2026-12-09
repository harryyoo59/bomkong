import {
  publishCharacterPhotoMetaAction,
  requestCharacterPhotoUploadTicketAction,
} from "@/app/admin/character-photos/actions";
import { getMediaPreview } from "@/lib/media-preview-store";
import { getSupabaseBrowserClient } from "@/lib/supabase-public";
import {
  CHARACTER_PHOTOS_BUCKET,
  characterMediaKind,
  characterPhotoStoragePath,
  type CharacterMediaKind,
  type CharacterPhotoItem,
  type CharacterShelf,
} from "@/lib/character-photos";

/**
 * 이 기기 미리보기 파일을 인터넷 보관함에 바로 올리고, 목록 정보만 맞춤.
 * (큰 사진도 막히지 않게 — 영상·로고와 같은 방식)
 */
export async function publishCharacterPhotoWithFile(
  shelf: CharacterShelf,
  item: CharacterPhotoItem,
  mediaKind: CharacterMediaKind = "photo",
): Promise<CharacterPhotoItem> {
  const preview = await getMediaPreview(item.id);
  let blob: Blob | null =
    preview?.blob && preview.blob.size > 0 ? preview.blob : null;

  if (!blob) {
    const remote = item.publicUrl?.trim();
    if (remote) {
      const res = await fetch(remote);
      if (!res.ok) {
        throw new Error(
          mediaKind === "video"
            ? "인터넷 동영상을 읽지 못했어요."
            : "인터넷 사진을 읽지 못했어요.",
        );
      }
      blob = await res.blob();
    }
  }

  if (!blob || blob.size < 1) {
    throw new Error(
      mediaKind === "video"
        ? "동영상이 없어요. 갤러리에 영상을 다시 넣어 주세요."
        : "사진이 없어요. 갤러리에 사진을 다시 넣어 주세요.",
    );
  }

  const mimeType =
    blob.type ||
    item.mimeType ||
    (mediaKind === "video" ? "video/mp4" : "image/jpeg");
  const detected = characterMediaKind({
    mimeType,
    name: item.name,
    storagePath: item.name,
  });
  if (detected !== mediaKind) {
    throw new Error(
      mediaKind === "video"
        ? "이 칸에는 동영상만 넣을 수 있어요."
        : "이 칸에는 사진만 넣을 수 있어요.",
    );
  }

  const storagePath = characterPhotoStoragePath(shelf, item.id, mimeType);
  const ticket = await requestCharacterPhotoUploadTicketAction({ storagePath });
  if (!ticket.ok) {
    throw new Error(ticket.message);
  }
  const supabase = getSupabaseBrowserClient();
  const { error: uploadError } = await supabase.storage
    .from(CHARACTER_PHOTOS_BUCKET)
    .upload(storagePath, blob, {
      contentType: mimeType,
      upsert: true,
    });
  if (uploadError) {
    throw new Error(uploadError.message || "파일을 인터넷에 올리지 못했어요.");
  }

  const result = await publishCharacterPhotoMetaAction({
    shelf,
    id: item.id,
    name: item.name || (mediaKind === "video" ? "video" : "photo"),
    note: item.note || "",
    addedAt: item.addedAt,
    mediaKind,
    storagePath,
    mimeType,
  });
  if (!result.ok) {
    throw new Error(result.message);
  }
  return {
    ...item,
    publicUrl: result.item.publicUrl,
    storagePath: result.item.storagePath,
    mimeType: result.item.mimeType || mimeType,
  };
}
