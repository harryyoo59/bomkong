/** 봄이·콩이·둘이 함께 칸 아래 · 영상규칙용 사진·동영상 보관. 뭉치는 2번 칸 아래 가이드 그림 */

export type CharacterShelf = "bomi" | "kongi" | "duo" | "mungchi";

export function isCharacterShelf(value: string): value is CharacterShelf {
  return (
    value === "bomi" ||
    value === "kongi" ||
    value === "duo" ||
    value === "mungchi"
  );
}

/** 같은 캐릭터 안에서 사진 칸 / 동영상 칸 */
export type CharacterMediaKind = "photo" | "video";

export type CharacterPhotoItem = {
  id: string;
  name: string;
  note: string;
  addedAt: string;
  /** 인터넷에 올린 뒤 다른 기기에서 보는 주소 */
  publicUrl?: string;
  storagePath?: string;
  /** image/* 또는 video/* — 없으면 예전 데이터라 사진으로 봄 */
  mimeType?: string;
};

export type CharacterPhotoStore = {
  items: CharacterPhotoItem[];
};

const STORAGE_KEYS: Record<CharacterShelf, string> = {
  bomi: "bomkong_character_photos_bomi_v1",
  kongi: "bomkong_character_photos_kongi_v1",
  duo: "bomkong_character_photos_duo_v1",
  mungchi: "bomkong_character_photos_mungchi_v1",
};

export const EMPTY_CHARACTER_PHOTO_STORE: CharacterPhotoStore = {
  items: [],
};

/** 인터넷 파일 보관함 이름 */
export const CHARACTER_PHOTOS_BUCKET = "character-photos";

/** 보관함 안 파일 경로 (확장자는 종류에 맞춤) */
export function characterPhotoStoragePath(
  shelf: CharacterShelf,
  id: string,
  mimeType: string,
): string {
  const safeId = id.replace(/[^a-zA-Z0-9._-]/g, "_");
  let ext = "jpg";
  const mime = (mimeType || "").toLowerCase();
  if (mime.includes("png")) ext = "png";
  else if (mime.includes("webp")) ext = "webp";
  else if (mime.includes("gif")) ext = "gif";
  else if (mime.includes("avif")) ext = "avif";
  else if (mime.includes("heic")) ext = "heic";
  else if (mime.includes("mp4") || mime === "video/mp4") ext = "mp4";
  else if (mime.includes("webm")) ext = "webm";
  else if (mime.includes("quicktime") || mime.includes("mov")) ext = "mov";
  else if (mime.includes("m4v")) ext = "m4v";
  else if (mime.startsWith("video/")) ext = "mp4";
  return `${shelf}/${safeId}.${ext}`;
}

export function characterShelfLabel(shelf: CharacterShelf): string {
  if (shelf === "bomi") return "봄이";
  if (shelf === "kongi") return "콩이";
  if (shelf === "mungchi") return "뭉치";
  return "봄이·콩이";
}

export function characterMediaKindLabel(kind: CharacterMediaKind): string {
  return kind === "video" ? "동영상" : "사진";
}

/** mime 또는 예전 데이터(없음)로 사진/동영상 구분 */
export function characterMediaKind(
  item: Pick<CharacterPhotoItem, "mimeType" | "name" | "storagePath">,
): CharacterMediaKind {
  const mime = (item.mimeType || "").trim().toLowerCase();
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("image/")) return "photo";
  const path = `${item.storagePath || ""} ${item.name || ""}`.toLowerCase();
  if (/\.(mp4|mov|m4v|webm|avi|mkv)(\?|$)/i.test(path)) return "video";
  return "photo";
}

export function filterCharacterItemsByMediaKind(
  items: CharacterPhotoItem[],
  kind: CharacterMediaKind,
): CharacterPhotoItem[] {
  return items.filter((it) => characterMediaKind(it) === kind);
}

function normalizeItem(raw: Partial<CharacterPhotoItem>): CharacterPhotoItem | null {
  if (!raw || typeof raw.id !== "string" || !raw.id.trim()) return null;
  const mimeType =
    typeof raw.mimeType === "string" && raw.mimeType.trim()
      ? raw.mimeType.trim()
      : undefined;
  return {
    id: raw.id.trim(),
    name: typeof raw.name === "string" ? raw.name : "",
    note: typeof raw.note === "string" ? raw.note : "",
    addedAt:
      typeof raw.addedAt === "string" && raw.addedAt
        ? raw.addedAt
        : new Date().toISOString(),
    publicUrl:
      typeof raw.publicUrl === "string" && raw.publicUrl.trim()
        ? raw.publicUrl.trim()
        : undefined,
    storagePath:
      typeof raw.storagePath === "string" && raw.storagePath.trim()
        ? raw.storagePath.trim()
        : undefined,
    mimeType,
  };
}

export function readCharacterPhotoStore(
  shelf: CharacterShelf,
): CharacterPhotoStore {
  if (typeof window === "undefined") return EMPTY_CHARACTER_PHOTO_STORE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS[shelf]);
    if (!raw) return EMPTY_CHARACTER_PHOTO_STORE;
    const parsed = JSON.parse(raw) as Partial<CharacterPhotoStore>;
    const items = Array.isArray(parsed.items)
      ? parsed.items
          .map((row) => normalizeItem(row as Partial<CharacterPhotoItem>))
          .filter((it): it is CharacterPhotoItem => Boolean(it))
      : [];
    return { items };
  } catch {
    return EMPTY_CHARACTER_PHOTO_STORE;
  }
}

export function writeCharacterPhotoStore(
  shelf: CharacterShelf,
  store: CharacterPhotoStore,
): void {
  if (typeof window === "undefined") return;
  // 빈 목록으로 덮어쓰지 않음 — 실수로 갤러리가 사라지는 일 방지
  if (!store.items || store.items.length === 0) {
    const current = readCharacterPhotoStore(shelf);
    if (current.items.length > 0) return;
  }
  window.localStorage.setItem(STORAGE_KEYS[shelf], JSON.stringify(store));
}

/** 사장님이 직접 비울 때만 빈 목록 저장 */
export function writeCharacterPhotoStoreAllowEmpty(
  shelf: CharacterShelf,
  store: CharacterPhotoStore,
): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS[shelf], JSON.stringify(store));
}

/**
 * 사진 칸·동영상 칸이 같은 보관함을 나눠 쓸 때,
 * 지금 칸 목록만 바꾸고 다른 칸 항목은 그대로 둠.
 */
export function replaceCharacterItemsForMediaKind(
  shelf: CharacterShelf,
  mediaKind: CharacterMediaKind,
  nextKindItems: CharacterPhotoItem[],
  allowEmptyKind = false,
): CharacterPhotoItem[] {
  const current = readCharacterPhotoStore(shelf).items;
  const others = filterCharacterItemsByMediaKind(
    current,
    mediaKind === "photo" ? "video" : "photo",
  );
  const kindItems = nextKindItems
    .map((row) => normalizeItem(row))
    .filter((it): it is CharacterPhotoItem => Boolean(it))
    .map((it) => ({
      ...it,
      mimeType:
        it.mimeType ||
        (mediaKind === "video" ? "video/mp4" : "image/jpeg"),
    }));
  const combined = [...kindItems, ...others].sort((a, b) => {
    const at = Date.parse(a.addedAt) || 0;
    const bt = Date.parse(b.addedAt) || 0;
    return bt - at;
  });
  if (allowEmptyKind || combined.length > 0) {
    writeCharacterPhotoStoreAllowEmpty(shelf, { items: combined });
  } else {
    writeCharacterPhotoStore(shelf, { items: combined });
  }
  return combined;
}

export function makeCharacterPhotoId(shelf: CharacterShelf): string {
  return `${shelf}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function characterPhotoRoomKey(
  shelf: CharacterShelf,
  mediaKind: CharacterMediaKind = "photo",
):
  | "bomi-photos"
  | "kongi-photos"
  | "duo-photos"
  | "mungchi-photos"
  | "bomi-videos"
  | "kongi-videos"
  | "duo-videos" {
  if (mediaKind === "video") {
    if (shelf === "bomi") return "bomi-videos";
    if (shelf === "kongi") return "kongi-videos";
    if (shelf === "mungchi") return "mungchi-photos";
    return "duo-videos";
  }
  if (shelf === "bomi") return "bomi-photos";
  if (shelf === "kongi") return "kongi-photos";
  if (shelf === "mungchi") return "mungchi-photos";
  return "duo-photos";
}

export function characterIntroPath(shelf: CharacterShelf): string {
  if (shelf === "bomi") return "/characters/bomi";
  if (shelf === "kongi") return "/characters/kongi";
  if (shelf === "mungchi") return "/admin";
  return "/characters/duo";
}

/**
 * 이 기기 + 인터넷 목록을 합침.
 * 같은 id면 이름·주소는 가능한 한 채우고, 어느 쪽도 버리지 않음.
 */
export function mergeCharacterPhotoLists(
  local: CharacterPhotoItem[],
  remote: CharacterPhotoItem[],
): CharacterPhotoItem[] {
  const map = new Map<string, CharacterPhotoItem>();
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
      note: prev.note || item.note,
      addedAt: prev.addedAt || item.addedAt,
      publicUrl: item.publicUrl || prev.publicUrl,
      storagePath: item.storagePath || prev.storagePath,
      mimeType: item.mimeType || prev.mimeType,
    });
  }
  return Array.from(map.values()).sort((a, b) => {
    const at = Date.parse(a.addedAt) || 0;
    const bt = Date.parse(b.addedAt) || 0;
    return bt - at;
  });
}

/** 폰에서 온 긴 숫자 파일 이름 (예: 1000006300.png) */
export function isPhoneDumpFileName(name: string): boolean {
  const bare = (name || "").trim().split(/[?#]/)[0] || "";
  const stem = bare.replace(/\.[a-z0-9.…]+$/i, "");
  // 이미 봄23 · 콩12 · 봄콩01 · 봄동01처럼 붙인 이름은 제외
  if (/^(봄콩|봄동|[봄콩])\s*0*\d+$/.test(stem)) return false;
  // 1000006300 / 1000006300.png / 잘린 표시 1000006300.p…
  return /^\d{7,}(\.[a-z0-9.…]*)?$/i.test(bare);
}

/** 보관함·종류별 일련번호 앞글자 (봄01 · 봄동01 · 콩01 · 봄콩01) */
export function characterSequencePrefix(
  shelf: CharacterShelf,
  mediaKind: CharacterMediaKind = "photo",
): string | null {
  if (shelf === "bomi") return mediaKind === "video" ? "봄동" : "봄";
  if (shelf === "kongi") return "콩";
  if (shelf === "duo") return "봄콩";
  if (shelf === "mungchi") return "뭉";
  return null;
}

/** 자동 번호 붙이기·정렬에 쓰는 앞글자인지 */
export function isAutoSequencePrefix(prefix: string | null): boolean {
  return prefix === "봄" || prefix === "봄동" || prefix === "봄콩";
}

/** 이미 쓰인 봄/콩 번호 모음 */
export function usedCharacterSequenceNumbers(
  items: CharacterPhotoItem[],
  prefix: string,
): Set<number> {
  const used = new Set<number>();
  for (const it of items) {
    const n = characterSequenceNumber(it.name, prefix);
    if (n != null) used.add(n);
  }
  return used;
}

/** 비어 있는 번호부터 순서대로 count개 (예: 26~35 빈자리 채움) */
export function nextAvailableSequenceNumbers(
  used: Set<number>,
  count: number,
): number[] {
  const out: number[] = [];
  let n = 1;
  while (out.length < count) {
    if (!used.has(n)) out.push(n);
    n += 1;
    if (n > 100000) break;
  }
  return out;
}

/** 봄01 · 봄23 처럼 붙인 번호 중 가장 큰 값. 없으면 0 */
export function maxCharacterSequenceNumber(
  items: CharacterPhotoItem[],
  prefix: string,
): number {
  const re = new RegExp(`^${prefix}\\s*0*(\\d+)$`);
  let max = 0;
  for (const it of items) {
    const match = (it.name || "").trim().match(re);
    if (!match) continue;
    const n = Number.parseInt(match[1] || "", 10);
    if (Number.isFinite(n) && n > max) max = n;
  }
  return max;
}

export function formatCharacterSequenceName(
  prefix: string,
  n: number,
): string {
  if (!Number.isFinite(n) || n < 1) return `${prefix}01`;
  return n < 10 ? `${prefix}0${n}` : `${prefix}${n}`;
}

/** 봄01 → 1. 번호 없으면 null */
export function characterSequenceNumber(
  name: string,
  prefix: string,
): number | null {
  const match = (name || "").trim().match(new RegExp(`^${prefix}\\s*0*(\\d+)$`));
  if (!match) return null;
  const n = Number.parseInt(match[1] || "", 10);
  return Number.isFinite(n) ? n : null;
}

/**
 * 큰 번호가 위 · 1번이 아래 (콩이 칸과 같음).
 * 번호 없는 이름은 맨 아래, 같은 번호면 나중에 넣은 것이 위.
 */
export function sortCharacterItemsBySequence(
  items: CharacterPhotoItem[],
  prefix: string,
): CharacterPhotoItem[] {
  return items.slice().sort((a, b) => {
    const an = characterSequenceNumber(a.name, prefix);
    const bn = characterSequenceNumber(b.name, prefix);
    if (an != null && bn != null && an !== bn) return bn - an;
    if (an != null && bn == null) return -1;
    if (an == null && bn != null) return 1;
    const at = Date.parse(a.addedAt) || 0;
    const bt = Date.parse(b.addedAt) || 0;
    return bt - at;
  });
}

/**
 * 긴 숫자 파일 이름만 골라 접두+번호로 바꿈.
 * 이미 봄23처럼 번호 있는 것은 그대로 두고,
 * 비어 있는 번호(예: 26~35)부터 채워 붙임.
 */
export function renamePhoneDumpNames(
  items: CharacterPhotoItem[],
  prefix: string,
): { items: CharacterPhotoItem[]; renamed: CharacterPhotoItem[] } {
  const phoneItems = items
    .filter((it) => isPhoneDumpFileName(it.name))
    .slice()
    .sort((a, b) => {
      const an = Number.parseInt(a.name, 10) || 0;
      const bn = Number.parseInt(b.name, 10) || 0;
      if (an !== bn) return an - bn;
      return (Date.parse(a.addedAt) || 0) - (Date.parse(b.addedAt) || 0);
    });
  if (phoneItems.length === 0) {
    return { items, renamed: [] };
  }

  const used = usedCharacterSequenceNumbers(items, prefix);
  const slots = nextAvailableSequenceNumbers(used, phoneItems.length);
  const renameMap = new Map<string, string>();
  phoneItems.forEach((it, idx) => {
    const n = slots[idx];
    if (n == null) return;
    renameMap.set(it.id, formatCharacterSequenceName(prefix, n));
    used.add(n);
  });

  const renamed: CharacterPhotoItem[] = [];
  const nextItems = items.map((it) => {
    const name = renameMap.get(it.id);
    if (!name) return it;
    const updated = { ...it, name };
    renamed.push(updated);
    return updated;
  });
  return { items: nextItems, renamed };
}
