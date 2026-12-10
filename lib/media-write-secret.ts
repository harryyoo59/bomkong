/**
 * 이모티콘·캐릭터 사진/동영상 저장소 쓰기 비밀.
 * DB media_write_guard 와 같아야 함. 호스팅에 BOMKONG_MEDIA_WRITE_SECRET 이 있으면 그걸 씀.
 */
export function getMediaWriteSecret(): string {
  return (
    process.env.BOMKONG_MEDIA_WRITE_SECRET?.trim() ||
    "6VLS6ZlVWcSQUgnpg8tFprZPdWi7yvrc3Fsdn0coV5Zu9JJU"
  );
}

export type MediaWriteBucket =
  | "emoticon-files"
  | "character-photos"
  | "video-originals"
  | "unreleased-videos"
  | "logo-files";
