import {
  publishVideoOriginalMetaAction,
  requestVideoOriginalUploadTicketAction,
} from "@/app/admin/video-originals/actions";
import { getSupabaseBrowserClient, SUPABASE_URL } from "@/lib/supabase-public";
import {
  VIDEO_ORIGINALS_BUCKET,
  videoOriginalPublicUrl,
  videoOriginalStoragePath,
  type VideoOriginalItem,
} from "@/lib/video-originals";

/**
 * 원본 파일을 인터넷 창고에 올리고, 번호·제목 정보를 맞춤.
 */
export async function publishVideoOriginalWithFile(input: {
  id: string;
  seqNo: number;
  title: string;
  name: string;
  addedAt: string;
  file: File;
}): Promise<VideoOriginalItem> {
  const mimeType = input.file.type || "video/mp4";
  const storagePath = videoOriginalStoragePath(input.id, mimeType);
  const ticket = await requestVideoOriginalUploadTicketAction({ storagePath });
  if (!ticket.ok) {
    throw new Error(ticket.message);
  }
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase.storage
    .from(VIDEO_ORIGINALS_BUCKET)
    .upload(storagePath, input.file, {
      contentType: mimeType,
      upsert: true,
    });
  if (error) {
    throw new Error(error.message || "원본 영상을 올리지 못했어요.");
  }

  const result = await publishVideoOriginalMetaAction({
    id: input.id,
    seqNo: input.seqNo,
    title: input.title,
    name: input.name,
    addedAt: input.addedAt,
    storagePath,
    mimeType,
  });

  if (!result.ok) {
    throw new Error(result.message);
  }

  return {
    ...result.item,
    publicUrl:
      result.item.publicUrl ||
      videoOriginalPublicUrl(SUPABASE_URL, storagePath),
  };
}
