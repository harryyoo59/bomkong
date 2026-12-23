/** 8번 영상 원본 보관실 — 유튜브와 별도, 보관·내려받기만 */

export type VideoOriginalItem = {
  id: string;
  /** 보관 번호: 0, 1, 1-1, 2, 2-1 … */
  seqNo: string;
  /** 영상 제목 */
  title: string;
  /** 원본 파일 이름 */
  name: string;
  addedAt: string;
  publicUrl?: string;
  storagePath?: string;
  mimeType?: string;
};

/** 0 또는 1, 1-1, 2, 2-1 … 만 허용. 앞자리 0·빈칸은 정리 */
export function normalizeVideoOriginalSeq(raw: unknown): string | null {
  const text = String(raw ?? "")
    .trim()
    .replace(/\s+/g, "");
  if (!text) return null;
  if (text === "0") return "0";
  const match = text.match(/^0*([1-9]\d*)(?:-1)?$/);
  if (!match) return null;
  const main = match[1];
  return text.endsWith("-1") ? `${main}-1` : main;
}

export function isVideoOriginalSeq(raw: unknown): boolean {
  return normalizeVideoOriginalSeq(raw) !== null;
}

function videoOriginalSeqParts(
  seqNo: string,
): { main: number; sub: number } | null {
  const normalized = normalizeVideoOriginalSeq(seqNo);
  if (!normalized) return null;
  if (normalized === "0") return { main: 0, sub: 0 };
  if (normalized.endsWith("-1")) {
    return { main: Number(normalized.slice(0, -2)), sub: 1 };
  }
  return { main: Number(normalized), sub: 0 };
}

/** 큰 번호가 앞. 같은 편이면 1-1이 1보다 앞 */
export function compareVideoOriginalSeqDesc(a: string, b: string): number {
  const pa = videoOriginalSeqParts(a);
  const pb = videoOriginalSeqParts(b);
  if (!pa && !pb) return b.localeCompare(a);
  if (!pa) return 1;
  if (!pb) return -1;
  if (pa.main !== pb.main) return pb.main - pa.main;
  return pb.sub - pa.sub;
}

export function sortVideoOriginals(
  list: VideoOriginalItem[],
): VideoOriginalItem[] {
  return [...list].sort((a, b) => compareVideoOriginalSeqDesc(a.seqNo, b.seqNo));
}

/** 비어 있으면 0. 아니면 가장 큰 본번호 다음 */
export function nextVideoOriginalSeqLabel(seqNos: string[]): string {
  let maxMain = -1;
  for (const seqNo of seqNos) {
    const parts = videoOriginalSeqParts(seqNo);
    if (!parts) continue;
    if (parts.main > maxMain) maxMain = parts.main;
  }
  if (maxMain < 0) return "0";
  return String(maxMain + 1);
}

export const VIDEO_ORIGINAL_SEQ_HINT =
  "보관 번호는 0, 1, 1-1, 2, 2-1처럼 적어 주세요.";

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
