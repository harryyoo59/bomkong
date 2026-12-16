/** 로고 관리 아래 · 봄이·콩이·봄이콩이·기타 이모티콘 보관 */

export type EmoticonShelf = "bomi" | "kongi" | "bomkong" | "etc";

export type EmoticonItem = {
  id: string;
  name: string;
  note: string;
  addedAt: string;
  /** 로비 칸·크게 보기용 번호 아래 제목 (비면 번호만) */
  title?: string;
  /** 인터넷에 올린 뒤 다른 기기에서 보는 주소 (로비 그림) */
  publicUrl?: string;
  storagePath?: string;
  /** 복사용 작은 그림 경로 (로비 그림과 별도) */
  copyStoragePath?: string;
  /** 복사용 그림 공개 주소 — 있으면 「복사」는 이걸 씀 */
  copyPublicUrl?: string;
  /** image/png · image/gif 등 — 움직이는 GIF 복사·표시에 씀 */
  mimeType?: string;
  /** 「복사」누른 횟수 (자주 쓰는 순) */
  copyCount?: number;
  /** 같은 내용 그룹 이름 */
  contentGroup?: string;
  /** 그룹 나열 순서 (작을수록 앞) */
  groupOrder?: number;
};

export type EmoticonStore = {
  items: EmoticonItem[];
};

const STORAGE_KEYS: Record<EmoticonShelf, string> = {
  bomi: "bomkong_emoticons_bomi_v1",
  kongi: "bomkong_emoticons_kongi_v1",
  bomkong: "bomkong_emoticons_bomkong_v1",
  etc: "bomkong_emoticons_etc_v1",
};

export const EMPTY_EMOTICON_STORE: EmoticonStore = {
  items: [],
};

export function emoticonShelfLabel(shelf: EmoticonShelf): string {
  if (shelf === "bomi") return "봄이";
  if (shelf === "kongi") return "콩이";
  if (shelf === "bomkong") return "봄이콩이";
  return "기타";
}

export function isEmoticonShelf(value: string): value is EmoticonShelf {
  return (
    value === "bomi" ||
    value === "kongi" ||
    value === "bomkong" ||
    value === "etc"
  );
}

export function isGifEmoticon(
  item: Pick<EmoticonItem, "mimeType" | "name" | "storagePath" | "publicUrl">,
  blob?: Blob | null,
): boolean {
  const mime = (blob?.type || item.mimeType || "").toLowerCase();
  if (mime.includes("gif")) return true;
  const path = `${item.storagePath || ""} ${item.name || ""} ${item.publicUrl || ""}`.toLowerCase();
  return /\.gif(\?|$)/i.test(path);
}

/** GIF·영상인지 (목록 미리보기·재생용). 공유는 멈춘 그림도 같이 씀 */
export function isMotionEmoticon(
  item: Pick<EmoticonItem, "mimeType" | "name" | "storagePath" | "publicUrl">,
  blob?: Blob | null,
): boolean {
  const mime = (blob?.type || item.mimeType || "").toLowerCase();
  if (mime === "image/gif" || mime.startsWith("video/")) return true;
  if (mime.includes("gif")) return true;
  const path = `${item.storagePath || ""} ${item.name || ""} ${item.publicUrl || ""}`.toLowerCase();
  return /\.(gif|mp4|webm|mov|m4v)(\?|$)/i.test(path);
}

/**
 * 방에 보이는 그림.
 * 멈춘 그림은 글 없는 얼굴만. 글은 그림 밑에 따로 둔다.
 * 움직이는 그림은 지금 파일을 그대로 둔다.
 */
export function emoticonRoomPictureUrl(
  item: Pick<
    EmoticonItem,
    "mimeType" | "name" | "storagePath" | "publicUrl" | "copyPublicUrl"
  >,
): string {
  if (isMotionEmoticon(item)) {
    return item.publicUrl?.trim() || "";
  }
  return item.publicUrl?.trim() || item.copyPublicUrl?.trim() || "";
}

/** 보낼 때 쓰는 그림. 멈춘 그림은 글이 들어간 넓은 그림 */
export function emoticonSharePictureUrl(
  item: Pick<
    EmoticonItem,
    "mimeType" | "name" | "storagePath" | "publicUrl" | "copyPublicUrl"
  >,
): string {
  if (isMotionEmoticon(item)) {
    return item.publicUrl?.trim() || "";
  }
  return item.copyPublicUrl?.trim() || item.publicUrl?.trim() || "";
}

function normalizeItem(raw: Partial<EmoticonItem>): EmoticonItem | null {
  if (!raw || typeof raw.id !== "string" || !raw.id.trim()) return null;
  const title =
    typeof raw.title === "string" && raw.title.trim()
      ? raw.title.trim()
      : undefined;
  const copyStoragePath =
    typeof raw.copyStoragePath === "string" && raw.copyStoragePath.trim()
      ? raw.copyStoragePath.trim()
      : undefined;
  const copyPublicUrl =
    typeof raw.copyPublicUrl === "string" && raw.copyPublicUrl.trim()
      ? raw.copyPublicUrl.trim()
      : undefined;
  const copyCountRaw = raw.copyCount;
  const copyCount =
    typeof copyCountRaw === "number" && Number.isFinite(copyCountRaw)
      ? Math.max(0, Math.floor(copyCountRaw))
      : undefined;
  const contentGroup =
    typeof raw.contentGroup === "string" && raw.contentGroup.trim()
      ? raw.contentGroup.trim()
      : undefined;
  const groupOrderRaw = raw.groupOrder;
  const groupOrder =
    typeof groupOrderRaw === "number" && Number.isFinite(groupOrderRaw)
      ? Math.floor(groupOrderRaw)
      : undefined;
  return {
    id: raw.id.trim(),
    name: typeof raw.name === "string" ? raw.name : "",
    note: typeof raw.note === "string" ? raw.note : "",
    addedAt:
      typeof raw.addedAt === "string" && raw.addedAt
        ? raw.addedAt
        : new Date().toISOString(),
    title,
    publicUrl:
      typeof raw.publicUrl === "string" && raw.publicUrl.trim()
        ? raw.publicUrl.trim()
        : undefined,
    storagePath:
      typeof raw.storagePath === "string" && raw.storagePath.trim()
        ? raw.storagePath.trim()
        : undefined,
    copyStoragePath,
    copyPublicUrl,
    mimeType:
      typeof raw.mimeType === "string" && raw.mimeType.trim()
        ? raw.mimeType.trim()
        : undefined,
    copyCount,
    contentGroup,
    groupOrder,
  };
}

export function readEmoticonStore(shelf: EmoticonShelf): EmoticonStore {
  if (typeof window === "undefined") return EMPTY_EMOTICON_STORE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS[shelf]);
    if (!raw) return EMPTY_EMOTICON_STORE;
    const parsed = JSON.parse(raw) as Partial<EmoticonStore>;
    const items = Array.isArray(parsed.items)
      ? parsed.items
          .map((row) => normalizeItem(row as Partial<EmoticonItem>))
          .filter((it): it is EmoticonItem => Boolean(it))
      : [];
    return { items };
  } catch {
    return EMPTY_EMOTICON_STORE;
  }
}

export function writeEmoticonStore(
  shelf: EmoticonShelf,
  store: EmoticonStore,
): void {
  if (typeof window === "undefined") return;
  // 빈 목록으로 덮어쓰지 않음 — 실수로 갤러리가 사라지는 일 방지
  if (!store.items || store.items.length === 0) {
    const current = readEmoticonStore(shelf);
    if (current.items.length > 0) return;
  }
  window.localStorage.setItem(STORAGE_KEYS[shelf], JSON.stringify(store));
}

/** 사장님이 직접 비울 때만 빈 목록 저장 */
export function writeEmoticonStoreAllowEmpty(
  shelf: EmoticonShelf,
  store: EmoticonStore,
): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS[shelf], JSON.stringify(store));
}

export function makeEmoticonId(shelf: EmoticonShelf): string {
  return `emo-${shelf}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function emoticonRoomKey(
  shelf: EmoticonShelf,
):
  | "bomi-emoticons"
  | "kongi-emoticons"
  | "bomkong-emoticons"
  | "etc-emoticons" {
  if (shelf === "bomi") return "bomi-emoticons";
  if (shelf === "kongi") return "kongi-emoticons";
  if (shelf === "bomkong") return "bomkong-emoticons";
  return "etc-emoticons";
}

/**
 * 이 기기 + 인터넷 목록을 합침.
 * 이름·제목·복사용 경로는 서버(remote) 값을 우선 — 기기 옛 값이 덮지 않음.
 */
export function mergeEmoticonLists(
  local: EmoticonItem[],
  remote: EmoticonItem[],
): EmoticonItem[] {
  const map = new Map<string, EmoticonItem>();
  for (const row of local) {
    const item = normalizeItem(row);
    if (item) map.set(item.id, item);
  }
  for (const row of remote) {
    const item = normalizeItem(row);
    if (!item) continue;
    const prev = map.get(item.id);
    if (!prev) {
      map.set(item.id, item);
      continue;
    }
    map.set(item.id, {
      id: item.id,
      name: item.name || prev.name,
      note: item.note || prev.note,
      addedAt: prev.addedAt || item.addedAt,
      // 제목·복사용 경로·정렬 값은 서버(remote) 그대로 — 비어도 기기 옛 값으로 채우지 않음
      title: item.title,
      publicUrl: item.publicUrl || prev.publicUrl,
      storagePath: item.storagePath || prev.storagePath,
      copyStoragePath: item.copyStoragePath,
      copyPublicUrl: item.copyPublicUrl,
      mimeType: item.mimeType || prev.mimeType,
      copyCount: item.copyCount ?? prev.copyCount,
      contentGroup: item.contentGroup,
      groupOrder: item.groupOrder,
    });
  }
  return Array.from(map.values()).sort((a, b) => {
    const at = Date.parse(a.addedAt) || 0;
    const bt = Date.parse(b.addedAt) || 0;
    return bt - at;
  });
}
