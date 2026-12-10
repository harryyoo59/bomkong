/** 8번 영상 원본 보관실 — 유튜브와 별도, 보관·내려받기만 */

export type VideoOriginalItem = {
  id: string;
  /** 1번부터 순서 */
  seqNo: number;
  /** 영상 제목 */
  title: string;
  /** 원본 파일 이름 */
  name: string;
  addedAt: string;
  publicUrl?: string;
  storagePath?: string;
  mimeType?: string;
};

export const VIDEO_ORIGINALS_BUCKET = "video-originals";

export function makeVideoOriginalId(): string {
  return `vo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function videoOriginalExtFromMime(mimeType: string): string {
  const m = (mimeType || "").toLowerCase();
  if (m.includes("webm")) return "webm";
  if (m.includes("quicktime") || m.includes("mov")) return "mov";
  if (m.includes("m4v")) return "m4v";
  return "mp4";
}

export function videoOriginalStoragePath(
  id: string,
  mimeType: string,
): string {
  const safe = id.replace(/[^a-zA-Z0-9_-]/g, "_");
  return `${safe}.${videoOriginalExtFromMime(mimeType)}`;
}

export function videoOriginalPublicUrl(
  supabaseUrl: string,
  storagePath: string,
): string {
  const base = supabaseUrl.replace(/\/$/, "");
  return `${base}/storage/v1/object/public/${VIDEO_ORIGINALS_BUCKET}/${storagePath}`;
}

export function downloadFileName(item: VideoOriginalItem): string {
  const raw = (item.name || "").trim();
  if (raw) return raw;
  const title = item.title.trim() || `원본-${item.seqNo}`;
  const safe = title.replace(/[\\/:*?"<>|]+/g, "_").slice(0, 80);
  return `${item.seqNo}-${safe}.mp4`;
}
