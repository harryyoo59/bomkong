import { createSupabaseServerClient } from "@/lib/supabase-public";
import {
  getMediaWriteSecret,
  type MediaWriteBucket,
} from "@/lib/media-write-secret";

/** 관리자 서버만: 파일 한 개 올릴 임시 표를 발급 */
export async function requestMediaUploadTicket(
  bucket: MediaWriteBucket,
  objectPath: string,
): Promise<void> {
  const path = objectPath.trim();
  if (!path) {
    throw new Error("파일 위치가 없어요.");
  }
  const supabase = createSupabaseServerClient();
  const { error } = await supabase.rpc("request_media_upload_ticket", {
    p_secret: getMediaWriteSecret(),
    p_bucket: bucket,
    p_path: path,
  });
  if (error) {
    throw new Error(error.message || "올리기 준비를 못 했어요.");
  }
}
