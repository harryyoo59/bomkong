/** 영상보기 보관실(관리자실 6번) — 거실 「영상보기」전용. 인터넷 저장 + 기기 임시 기억 */

export type WatchLang = "ko" | "en";

/** 화면용 이름. 저장 값(ko/en)은 그대로 두고 글자만 바꿈. */
export function watchLangLabel(lang: WatchLang): string {
  return lang === "en" ? "상품 안내" : "한국어";
}

export type WatchItem = {
  id: string;
  /** 파일 이름 (관리용 미리보기 · 자리만) */
  name: string;
  /** 아이들이 보는 제목 */
  title: string;
  /** 손님 클릭 시 열 유튜브 주소(또는 영상 아이디) */
  youtubeUrl: string;
  note: string;
  addedAt: string;
  /** 편 번호 (0, 1, 2…) — 나중에 넣은 편이 큰 번호 */
  episodeNumber: number;
  /** 같은 편의 한국어(ko) / 영어(en) — en은 화면에서 「상품 안내」 */
  lang: WatchLang;
  /** 관리용 미리보기 인터넷 보관 경로 */
  previewStoragePath?: string;
  /** 관리용 미리보기 파일 종류 */
  previewMimeType?: string;
};

export const WATCH_PREVIEWS_BUCKET = "watch-previews";

export function watchPreviewStoragePath(
  id: string,
  mimeType: string,
): string {
  const safeId = id.replace(/[^a-zA-Z0-9._-]/g, "_");
  const mime = (mimeType || "").toLowerCase();
  let ext = "mp4";
  if (mime.includes("webm")) ext = "webm";
  else if (mime.includes("quicktime") || mime.includes("mov")) ext = "mov";
  else if (mime.includes("m4v")) ext = "m4v";
  return `${safeId}.${ext}`;
}

export function watchPreviewPublicUrl(
  supabaseUrl: string,
  storagePath: string,
): string {
  const base = supabaseUrl.replace(/\/$/, "");
  const path = storagePath.replace(/^\//, "");
  return `${base}/storage/v1/object/public/${WATCH_PREVIEWS_BUCKET}/${path}`;
}

export type WatchMediaStore = {
  items: WatchItem[];
};

const STORAGE_KEY = "bomkong_watch_video_v1";
/** 덮어쓰기 사고 대비 백업 (비어 있지 않을 때만 갱신) */
const BACKUP_STORAGE_KEY = "bomkong_watch_video_backup_v1";

export const EMPTY_WATCH_STORE: WatchMediaStore = {
  items: [],
};

/** 43번 뒤에 번호 없이 고정하는 「정기 구독 안내」칸 · 다음 영상은 44부터 */
export const WATCH_SUBSCRIBE_GUIDE_AFTER_EPISODE = 43;

/**
 * 안내 칸이 실제 편 번호(29 등)를 차지하지 않도록 쓰는 안쪽 자리 번호.
 * 화면에는 「안내」만 보이고, 다음 편 추천에서도 빠짐.
 */
export const WATCH_SUBSCRIBE_GUIDE_SLOT_NUMBER = 9000;

export function isWatchSubscribeGuide(
  item: Pick<WatchItem, "id" | "title">,
): boolean {
  const title = item.title.trim();
  return (
    item.id === "wv-1795263828606-w78cdu" ||
    title === "정기 구독 안내" ||
    title === "구독 안내"
  );
}

/**
 * 로그인 없이 볼 수 있는 칸:
 * 1~43번 + 43번 뒤 「정기 구독 안내」. 44번부터는 부모 로그인 필요.
 */
export function isWatchGuestAllowed(
  item: Pick<WatchItem, "id" | "title" | "episodeNumber">,
): boolean {
  if (isWatchSubscribeGuide(item)) return true;
  const n = Number(item.episodeNumber);
  if (!Number.isFinite(n)) return false;
  return n <= WATCH_SUBSCRIBE_GUIDE_AFTER_EPISODE;
}

export type WatchPlayQueueOptions = {
  /** true면 44번 이후도 이어서. false/없음이면 손님(안내까지만) */
  loggedIn?: boolean;
};

/** 화면·목록에 쓸 자리 이름 예: 1-ko, 2-en · 구독 안내는 번호 없음 */
export function watchSlotLabel(
  item: Pick<WatchItem, "id" | "title" | "episodeNumber" | "lang">,
): string {
  if (isWatchSubscribeGuide(item)) return "안내";
  return `${item.episodeNumber}-${item.lang}`;
}

/** 재생 순서용 키: 일반 편은 번호·언어, 구독 안내는 43번 바로 뒤 */
function watchPlayOrderKey(item: WatchItem): [number, number, string] {
  if (isWatchSubscribeGuide(item)) {
    // 43-ko(0) → 43-en(1) → 안내(2) → 44-ko …
    return [WATCH_SUBSCRIBE_GUIDE_AFTER_EPISODE, 2, item.id];
  }
  return [item.episodeNumber, item.lang === "ko" ? 0 : 1, item.id];
}

export function compareWatchPlayOrder(a: WatchItem, b: WatchItem): number {
  const ka = watchPlayOrderKey(a);
  const kb = watchPlayOrderKey(b);
  if (ka[0] !== kb[0]) return ka[0] - kb[0];
  if (ka[1] !== kb[1]) return ka[1] - kb[1];
  return ka[2].localeCompare(kb[2]);
}

/** 재생·손님 목록 순서: 1-ko → 1-en → … → 43 뒤 구독 안내 → 44 … */
export function sortWatchItemsForPlay(items: WatchItem[]): WatchItem[] {
  return [...items].sort(compareWatchPlayOrder);
}

/** 관리자 목록용: 번호 큰 것이 위. 구독 안내는 43번 바로 위(44와 43 사이) */
export function sortWatchItemsNumberDesc(items: WatchItem[]): WatchItem[] {
  return [...items].sort((a, b) => {
    const ka = watchPlayOrderKey(a);
    const kb = watchPlayOrderKey(b);
    if (ka[0] !== kb[0]) return kb[0] - ka[0];
    if (ka[1] !== kb[1]) return ka[1] - kb[1];
    return ka[2].localeCompare(kb[2]);
  });
}

/** 관리자 목록용: 나중에 넣은 것이 위로 (스크롤 줄이기) */
export function sortWatchItemsNewestFirst(items: WatchItem[]): WatchItem[] {
  return [...items].sort((a, b) => {
    const byTime = b.addedAt.localeCompare(a.addedAt);
    if (byTime !== 0) return byTime;
    return b.id.localeCompare(a.id);
  });
}

export function findWatchSlot(
  items: WatchItem[],
  episodeNumber: number,
  lang: WatchLang,
): WatchItem | undefined {
  return items.find(
    (it) => it.episodeNumber === episodeNumber && it.lang === lang,
  );
}

/** 새로 넣을 때 쓸 다음 편 번호(한국어 기준 최대+1). 비어 있으면 0 */
export function suggestNextEpisodeNumber(items: WatchItem[]): number {
  const max = items.reduce((acc, it) => {
    if (isWatchSubscribeGuide(it)) return acc;
    return it.episodeNumber > acc ? it.episodeNumber : acc;
  }, -1);
  return max + 1;
}

/** 지정한 언어로 비어 있는 편 번호(구멍 채우기 → 없으면 새 번호) */
export function suggestNextEpisodeNumberForLang(
  items: WatchItem[],
  lang: WatchLang,
): number {
  const numbers = [
    ...new Set(items.map((it) => it.episodeNumber)),
  ].sort((a, b) => a - b);
  for (const n of numbers) {
    if (!findWatchSlot(items, n, lang)) return n;
  }
  return suggestNextEpisodeNumber(items);
}

/**
 * 다음에 넣을 자리 추천.
 * 1) 한국어만 있고 상품 안내(en)가 비어 있는 같은 번호가 있으면 그 상품 안내
 * 2) 없으면 마지막 다음 번호 · 한국어
 */
export function suggestNextWatchSlot(items: WatchItem[]): {
  episodeNumber: number;
  lang: WatchLang;
} {
  const ordered = sortWatchItemsForPlay(items);
  const numbers = [
    ...new Set(
      ordered
        .filter((it) => !isWatchSubscribeGuide(it))
        .map((it) => it.episodeNumber),
    ),
  ].sort((a, b) => a - b);
  for (const n of numbers) {
    if (findWatchSlot(ordered, n, "ko") && !findWatchSlot(ordered, n, "en")) {
      return { episodeNumber: n, lang: "en" };
    }
  }
  return {
    episodeNumber: suggestNextEpisodeNumber(ordered),
    lang: "ko",
  };
}

/**
 * 방금 넣은 뒤 다음 자리.
 * 한국어를 넣었고 같은 번호 상품 안내가 비면 → 같은 번호 · 상품 안내
 * 상품 안내까지 넣었으면 → 다음 번호 · 한국어 (또는 다른 빈 상품 안내 짝)
 */
export function suggestWatchSlotAfterAdd(
  items: WatchItem[],
  justAdded: Pick<WatchItem, "episodeNumber" | "lang">,
): { episodeNumber: number; lang: WatchLang } {
  if (
    justAdded.lang === "ko" &&
    !findWatchSlot(items, justAdded.episodeNumber, "en")
  ) {
    return { episodeNumber: justAdded.episodeNumber, lang: "en" };
  }
  return suggestNextWatchSlot(items);
}

/**
 * 영어만 있는 편 바로 다음 번호에 한국어만 있으면 같은 편으로 맞춤.
 * (영어를 먼저 넣으면 예전에 1-en · 2-ko로 갈라지던 것 → 1-ko · 1-en)
 * 그러면 로비·재생은 항상 한국어 → 영어 순이 됨.
 */
export function repairSplitLanguagePairs(items: WatchItem[]): WatchItem[] {
  let next = items.map((it) => ({ ...it }));
  let changed = true;

  while (changed) {
    changed = false;
    const ordered = sortWatchItemsForPlay(next);
    const numbers = [
      ...new Set(ordered.map((it) => it.episodeNumber)),
    ].sort((a, b) => a - b);

    for (const n of numbers) {
      const hasKo = Boolean(findWatchSlot(next, n, "ko"));
      const hasEn = Boolean(findWatchSlot(next, n, "en"));
      if (!(hasEn && !hasKo)) continue;

      const orphanKoNum = numbers.find((m) => {
        if (m <= n) return false;
        return (
          Boolean(findWatchSlot(next, m, "ko")) &&
          !Boolean(findWatchSlot(next, m, "en"))
        );
      });
      // 바로 다음 번호만 자동으로 붙임 (멀리 떨어진 편은 건드리지 않음)
      if (orphanKoNum !== n + 1) continue;

      next = next.map((it) =>
        it.episodeNumber === orphanKoNum && it.lang === "ko"
          ? { ...it, episodeNumber: n }
          : it,
      );
      changed = true;
      break;
    }
  }

  return sortWatchItemsForPlay(next);
}

function looksLikeYoutubeVideoId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{6,}$/.test(id);
}

/** 유튜브 영상 아이디만 뽑음. 못 찾으면 null */
export function extractYoutubeVideoId(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const withProto = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const u = new URL(withProto);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = u.pathname.split("/").filter(Boolean)[0];
      if (id && looksLikeYoutubeVideoId(id)) {
        return id;
      }
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com" ||
      host === "youtube-nocookie.com" ||
      host === "studio.youtube.com"
    ) {
      const v = u.searchParams.get("v");
      if (v && looksLikeYoutubeVideoId(v)) {
        return v;
      }
      // 시청·숏츠·스튜디오 편집 주소까지
      const pathMatch = u.pathname.match(
        /\/(?:shorts|embed|live|v|video)\/([a-zA-Z0-9_-]+)/,
      );
      if (pathMatch?.[1] && looksLikeYoutubeVideoId(pathMatch[1])) {
        return pathMatch[1];
      }
    }
  } catch {
    /* ignore */
  }

  return null;
}

/** 밖에서 「유튜브에서 보기」로 열 수 있는 주소인지 (채널만 있으면 안 됨) */
export function hasPlayableYoutubeUrl(raw: string): boolean {
  return Boolean(extractYoutubeVideoId(raw));
}

/** 로비·관리실 옆 작은 화면용 유튜브 캡쳐 주소 */
export function watchYoutubeThumbUrl(youtubeUrl: string): string | null {
  const ytId = extractYoutubeVideoId(youtubeUrl);
  if (!ytId) return null;
  return `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
}

/**
 * 지금 영상부터 재생 순서대로 유튜브 아이디 목록.
 * 1-ko → 1-en → 2-ko … → 43 뒤 「정기 구독 안내」→ 44 …
 * (주소 없는 칸은 건너뜀. 안내에 유튜브가 있으면 넣고 이어서 44번)
 * 안내 주소가 아직 없으면 그 앞에서 끊어서 44로 바로 넘어가지 않음.
 * 손님(loggedIn=false)은 안내까지만 넣고 44부터는 넣지 않음.
 */
export function collectPlayableYoutubeIdsFrom(
  items: WatchItem[],
  startId: string,
  options?: WatchPlayQueueOptions,
): string[] {
  const loggedIn = Boolean(options?.loggedIn);
  const ordered = sortWatchItemsForPlay(items);
  const start = ordered.findIndex((it) => it.id === startId);
  if (start < 0) return [];

  const startItem = ordered[start];
  if (!loggedIn && startItem && !isWatchGuestAllowed(startItem)) {
    return [];
  }

  const ids: string[] = [];
  const limit = loggedIn ? ordered.length : ordered.length - start;
  for (let offset = 0; offset < limit; offset += 1) {
    const index = loggedIn
      ? (start + offset) % ordered.length
      : start + offset;
    if (index >= ordered.length) break;
    const it = ordered[index];
    if (!loggedIn && !isWatchGuestAllowed(it)) {
      break;
    }
    if (isWatchSubscribeGuide(it)) {
      const guideId = extractYoutubeVideoId(it.youtubeUrl);
      if (guideId) {
        ids.push(guideId);
        if (!loggedIn) break;
        continue;
      }
      // 안내 유튜브가 없으면 43 다음 44로 바로 넘기지 않음
      if (offset === 0) continue;
      break;
    }
    const videoId = extractYoutubeVideoId(it.youtubeUrl);
    if (videoId) ids.push(videoId);
  }
  return ids;
}

/**
 * 유튜브에서 지금 편부터 순서대로 이어서 보는 주소.
 * 조회수·큰 화면용으로 유튜브를 열 때 씀.
 * (유튜브 「다음 동영상 자동재생」이 켜져 있어야 다음 편이 이어짐)
 * 손님은 안내 영상까지만 이어짐.
 */
export function buildYoutubePlayQueueUrl(
  items: WatchItem[],
  startId: string,
  options?: WatchPlayQueueOptions,
): string | null {
  const ids = collectPlayableYoutubeIdsFrom(items, startId, options);
  if (ids.length === 0) return null;
  if (ids.length === 1) {
    return `https://www.youtube.com/watch?v=${ids[0]}`;
  }
  // 임시 재생 목록 → 같은 화면으로 열어야 목록이 유지됨
  return `https://www.youtube.com/watch_videos?video_ids=${ids.join(",")}`;
}

/** 유튜브 이어보기는 새 창이 아니라 같은 화면으로 열어야 다음 편이 붙음 */
export function openYoutubePlayQueue(url: string): void {
  if (typeof window === "undefined") return;
  window.location.assign(url);
}

/** 한국어·영어 채널 — 영상보기 방 언어에 따라 자동으로 넣음 */
export const YOUTUBE_CHANNEL_BY_LANG: Record<WatchLang, string> = {
  ko: "https://www.youtube.com/@%EB%B4%84%EC%9D%B4%EC%BD%A9%EC%9D%B4BomKong",
  en: "https://www.youtube.com/@bomkong-En",
};

export function youtubeChannelUrlForLang(lang: WatchLang): string {
  return YOUTUBE_CHANNEL_BY_LANG[lang];
}

/** 우리가 아는 채널 주소인지 (한글로 풀어 쓴 주소도 포함) */
export function isKnownYoutubeChannelUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (
    trimmed === YOUTUBE_CHANNEL_BY_LANG.ko ||
    trimmed === YOUTUBE_CHANNEL_BY_LANG.en
  ) {
    return true;
  }
  try {
    const decoded = decodeURIComponent(trimmed);
    return (
      decoded === "https://www.youtube.com/@봄이콩이BomKong" ||
      decoded === YOUTUBE_CHANNEL_BY_LANG.en
    );
  } catch {
    return false;
  }
}

/**
 * 비어 있거나 채널 주소만 있으면 언어에 맞는 채널로 맞춤.
 * 이미 특정 영상 주소가 있으면 그대로 둠.
 */
export function youtubeUrlForWatchLang(
  lang: WatchLang,
  currentUrl = "",
): string {
  const trimmed = currentUrl.trim();
  if (!trimmed || isKnownYoutubeChannelUrl(trimmed)) {
    return youtubeChannelUrlForLang(lang);
  }
  return trimmed;
}

/**
 * 붙여 넣은 주소·아이디를 「재생 가능한」 유튜브 시청 주소로 바꿈.
 * 채널 주소만 있으면 null (밖 목록과 같은 기준).
 */
export function resolveYoutubeWatchUrl(raw: string): string | null {
  const id = extractYoutubeVideoId(raw);
  if (!id) return null;
  return `https://www.youtube.com/watch?v=${id}`;
}

function parseLang(raw: unknown): WatchLang | null {
  if (raw === "ko" || raw === "en") return raw;
  return null;
}

/** 유효하면 0 이상 정수, 없으면 -1 (아직 번호 없음) */
function parseEpisodeNumber(raw: unknown): number {
  if (typeof raw === "number" && Number.isFinite(raw) && raw >= 0) {
    return Math.floor(raw);
  }
  if (typeof raw === "string" && raw.trim()) {
    const n = Number(raw.trim());
    if (Number.isFinite(n) && n >= 0) return Math.floor(n);
  }
  return -1;
}

function normalizeItem(raw: Partial<WatchItem> & Record<string, unknown>): WatchItem | null {
  if (!raw || typeof raw.id !== "string" || typeof raw.name !== "string") {
    return null;
  }
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  if (!title) return null;
  const lang = parseLang(raw.lang) ?? "ko";
  const previewStoragePathRaw =
    typeof raw.previewStoragePath === "string"
      ? raw.previewStoragePath.trim()
      : typeof raw.preview_storage_path === "string"
        ? raw.preview_storage_path.trim()
        : "";
  const previewMimeTypeRaw =
    typeof raw.previewMimeType === "string"
      ? raw.previewMimeType.trim()
      : typeof raw.preview_mime_type === "string"
        ? raw.preview_mime_type.trim()
        : "";
  return {
    id: raw.id,
    name: raw.name,
    title,
    youtubeUrl:
      typeof raw.youtubeUrl === "string" ? raw.youtubeUrl.trim() : "",
    note: typeof raw.note === "string" ? raw.note : "",
    addedAt:
      typeof raw.addedAt === "string" ? raw.addedAt : new Date().toISOString(),
    episodeNumber: parseEpisodeNumber(raw.episodeNumber),
    lang,
    ...(previewStoragePathRaw
      ? { previewStoragePath: previewStoragePathRaw }
      : {}),
    ...(previewMimeTypeRaw ? { previewMimeType: previewMimeTypeRaw } : {}),
  };
}

/**
 * 예전 목록(번호 없음 · 최근 것이 앞) → 먼저 넣은 것부터 0-ko, 1-ko…
 * 이미 번호가 있는 항목은 그대로 두고, 없는 것만 뒤에 번호를 붙임.
 */
export function ensureWatchPlaySlots(items: WatchItem[]): WatchItem[] {
  const stamped = items.map((it) => {
    const lang = it.lang === "en" ? ("en" as const) : ("ko" as const);
    if (isWatchSubscribeGuide(it)) {
      return {
        ...it,
        lang,
        episodeNumber: WATCH_SUBSCRIBE_GUIDE_SLOT_NUMBER,
      };
    }
    return {
      ...it,
      lang,
      episodeNumber:
        Number.isFinite(it.episodeNumber) && it.episodeNumber >= 0
          ? Math.floor(it.episodeNumber)
          : -1,
    };
  });

  const missing = stamped.filter((it) => it.episodeNumber < 0);
  if (missing.length === 0) {
    return repairSplitLanguagePairs(stamped);
  }

  if (missing.length === stamped.length) {
    const chronological = [...stamped].sort((a, b) => {
      const byTime = a.addedAt.localeCompare(b.addedAt);
      return byTime !== 0 ? byTime : a.id.localeCompare(b.id);
    });
    return sortWatchItemsForPlay(
      chronological.map((it, index) =>
        isWatchSubscribeGuide(it)
          ? {
              ...it,
              episodeNumber: WATCH_SUBSCRIBE_GUIDE_SLOT_NUMBER,
              lang: "ko" as const,
            }
          : {
              ...it,
              episodeNumber: index,
              lang: "ko" as const,
            },
      ),
    );
  }

  let next =
    stamped.reduce((acc, it) => {
      if (isWatchSubscribeGuide(it)) return acc;
      return it.episodeNumber > acc ? it.episodeNumber : acc;
    }, -1) + 1;
  const assigned = new Map<string, number>();
  const missingChrono = [...missing].sort((a, b) => {
    const byTime = a.addedAt.localeCompare(b.addedAt);
    return byTime !== 0 ? byTime : a.id.localeCompare(b.id);
  });
  for (const it of missingChrono) {
    assigned.set(it.id, next);
    next += 1;
  }

  return repairSplitLanguagePairs(
    stamped.map((it) =>
      it.episodeNumber >= 0
        ? it
        : {
            ...it,
            episodeNumber: assigned.get(it.id) ?? 0,
            lang: "ko" as const,
          },
    ),
  );
}

function slotsChanged(before: WatchItem[], after: WatchItem[]): boolean {
  if (before.length !== after.length) return true;
  const afterById = new Map(after.map((it) => [it.id, it]));
  for (const it of before) {
    const next = afterById.get(it.id);
    if (!next) return true;
    if (next.episodeNumber !== it.episodeNumber || next.lang !== it.lang) {
      return true;
    }
  }
  return false;
}

export function readWatchMediaStore(): WatchMediaStore {
  if (typeof window === "undefined") return EMPTY_WATCH_STORE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_WATCH_STORE;
    const parsed = JSON.parse(raw) as Partial<WatchMediaStore>;
    const items = Array.isArray(parsed.items)
      ? parsed.items
          .map((it) =>
            normalizeItem(it as Partial<WatchItem> & Record<string, unknown>),
          )
          .filter((it): it is WatchItem => Boolean(it))
      : [];
    const slotted = ensureWatchPlaySlots(items);
    const notesCleared = slotted.some((it) => Boolean(it.note));
    // 짧은 메모는 더 이상 쓰지 않음 · 예전 값도 비움
    const ensured = notesCleared
      ? slotted.map((it) => (it.note ? { ...it, note: "" } : it))
      : slotted;
    if (slotsChanged(items, ensured) || notesCleared) {
      writeWatchMediaStore({ items: ensured });
    }
    return { items: ensured };
  } catch {
    return EMPTY_WATCH_STORE;
  }
}

function readRawWatchItems(key: string): WatchItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Partial<WatchMediaStore>;
    const items = Array.isArray(parsed.items)
      ? parsed.items
          .map((it) =>
            normalizeItem(it as Partial<WatchItem> & Record<string, unknown>),
          )
          .filter((it): it is WatchItem => Boolean(it))
      : [];
    return ensureWatchPlaySlots(items);
  } catch {
    return [];
  }
}

export function writeWatchMediaStore(
  store: WatchMediaStore,
  options?: { allowEmpty?: boolean },
): void {
  if (typeof window === "undefined") return;
  const ordered = sortWatchItemsForPlay(store.items);
  // 비어 있지 않은 목록만 백업 — 빈 값으로 백업을 지우지 않음
  if (ordered.length > 0) {
    try {
      window.localStorage.setItem(
        BACKUP_STORAGE_KEY,
        JSON.stringify({ items: ordered }),
      );
    } catch {
      /* quota — 본문 저장은 계속 */
    }
  } else if (!options?.allowEmpty) {
    // 빈 목록으로 덮어쓰지 않음 — 실수로 거실 목록이 사라지는 것을 막음
    const existing = readRawWatchItems(STORAGE_KEY);
    if (existing.length > 0) return;
    const backup = readRawWatchItems(BACKUP_STORAGE_KEY);
    if (backup.length > 0) return;
  }
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ items: ordered }),
  );
}

/** 백업에서 목록 살리기 (지금 목록이 비었을 때만) */
export function restoreWatchMediaFromBackup(): WatchItem[] {
  const current = readWatchMediaStore().items;
  if (current.length > 0) return sortWatchItemsForPlay(current);
  const backup = readRawWatchItems(BACKUP_STORAGE_KEY);
  if (backup.length === 0) return [];
  writeWatchMediaStore({ items: backup });
  return sortWatchItemsForPlay(backup);
}

export function makeWatchId(): string {
  return `wv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getWatchItemById(id: string): WatchItem | undefined {
  return readWatchMediaStore().items.find((it) => it.id === id);
}

type WatchApiResponse = {
  ok?: boolean;
  items?: WatchItem[];
  error?: string;
};

function parseApiItems(raw: unknown): WatchItem[] {
  if (!Array.isArray(raw)) return [];
  return ensureWatchPlaySlots(
    raw
      .map((it) =>
        normalizeItem(it as Partial<WatchItem> & Record<string, unknown>),
      )
      .filter((it): it is WatchItem => Boolean(it)),
  );
}

/** 인터넷 목록만 읽음. 기기 기억을 함부로 비우지 않음 */
export async function fetchWatchMediaFromServer(): Promise<WatchItem[]> {
  const res = await fetch("/api/watch", { cache: "no-store" });
  const data = (await res.json()) as WatchApiResponse;
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "영상 목록을 불러오지 못했어요.");
  }
  return sortWatchItemsForPlay(parseApiItems(data.items));
}

/** 인터넷 목록을 기준으로 기기에 맞춤 */
export async function pullWatchMediaFromServer(): Promise<WatchItem[]> {
  return syncWatchMediaWithServer();
}

function clearWatchMediaBackup(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(BACKUP_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/** 인터넷 목록을 기기에 그대로 맞춤 (옛 기기 목록·백업이 다시 붙지 않게) */
function adoptRemoteWatchCatalog(remote: WatchItem[]): WatchItem[] {
  const ordered = sortWatchItemsForPlay(ensureWatchPlaySlots(remote));
  writeWatchMediaStore({ items: ordered }, { allowEmpty: true });
  if (ordered.length === 0) {
    clearWatchMediaBackup();
  }
  return ordered;
}

/** 관리자: 목록을 인터넷에 올려 다른 사람도 보게 함. 빈 목록으로는 올리지 않음. */
export async function pushWatchMediaToServer(
  items: WatchItem[],
): Promise<WatchItem[]> {
  const ordered = sortWatchItemsForPlay(ensureWatchPlaySlots(items));
  if (ordered.length === 0) {
    throw new Error(
      "빈 목록은 인터넷에 올리지 않아요. 지우는 일은 사장님이 직접 시킬 때만 해요.",
    );
  }
  const res = await fetch("/api/admin/watch", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items: ordered }),
  });
  const data = (await res.json()) as WatchApiResponse;
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "영상 목록을 인터넷에 올리지 못했어요.");
  }
  const saved = sortWatchItemsForPlay(parseApiItems(data.items ?? ordered));
  // 올린 뒤 빈 응답이면 기기 목록을 지우지 않음
  if (saved.length === 0) {
    throw new Error("인터넷에 올렸는데 목록이 비어 돌아왔어요. 다시 해 주세요.");
  }
  if (saved.length < ordered.length) {
    throw new Error(
      "인터넷에 일부만 저장됐어요. 기기 목록은 그대로 두고 다시 올려 주세요.",
    );
  }
  writeWatchMediaStore({ items: saved });
  return saved;
}

/**
 * 미리보기 파일(이 기기)에서 영상보기 칸을 다시 만듦.
 * 제목·유튜브는 비어 있을 수 있어, 나중에 고치면 됨.
 */
export async function rebuildWatchMediaFromPreviews(): Promise<WatchItem[]> {
  if (typeof window === "undefined") return [];
  const { listAllMediaPreviews } = await import("@/lib/media-preview-store");
  const previews = await listAllMediaPreviews();
  const watchPreviews = previews
    .filter((row) => row.id.startsWith("wv-") && row.kind === "video")
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
  if (watchPreviews.length === 0) return [];

  const items: WatchItem[] = watchPreviews.map((row, index) => {
    const mime = (row.mimeType || "").toLowerCase();
    const ext = mime.includes("webm")
      ? "webm"
      : mime.includes("quicktime")
        ? "mov"
        : "mp4";
    return {
      id: row.id,
      name: `restored-${index + 1}.${ext}`,
      title: `복구한 영상 ${index + 1}`,
      youtubeUrl: "",
      note: "",
      addedAt: row.updatedAt || new Date().toISOString(),
      episodeNumber: index,
      lang: "ko" as const,
    };
  });
  const ordered = sortWatchItemsForPlay(ensureWatchPlaySlots(items));
  writeWatchMediaStore({ items: ordered });
  return ordered;
}

async function askConfirm(
  ask: ((message: string) => boolean | Promise<boolean>) | undefined,
  message: string,
): Promise<boolean> {
  if (!ask) return false;
  return Boolean(await ask(message));
}

/**
 * 손님·관리자 공통: 영상보기 목록은 인터넷이 유일한 기준.
 * - 인터넷에 닿으면 그 목록만 씀 (기기 옛 칸이 다시 붙지 않음)
 * - 인터넷이 비어 있고 관리자 기기에만 있으면 → 올려서 맞춤
 * - 인터넷을 못 볼 때만 이 기기 목록을 잠깐 씀
 */
export async function syncWatchMediaWithServer(options?: {
  allowUploadLocal?: boolean;
  /** 미리보기 복구처럼 큰 변경만 확인 */
  confirmChange?: (message: string) => boolean | Promise<boolean>;
}): Promise<WatchItem[]> {
  const allowUploadLocal = options?.allowUploadLocal === true;
  const confirmChange = options?.confirmChange;

  let remote: WatchItem[] = [];
  try {
    remote = await fetchWatchMediaFromServer();
  } catch {
    // 인터넷을 못 보면 이 기기 목록만이라도 보여 줌
    let local = readWatchMediaStore().items;
    if (local.length === 0) {
      local = restoreWatchMediaFromBackup();
    }
    return sortWatchItemsForPlay(local);
  }

  // 인터넷에 목록이 있으면 그게 전부. 기기·백업 옛 칸은 버림.
  if (remote.length > 0) {
    return adoptRemoteWatchCatalog(remote);
  }

  // 인터넷이 비어 있음 → 관리자만 기기에 남은 목록을 올릴 수 있음
  let local = readWatchMediaStore().items;
  if (local.length === 0) {
    local = restoreWatchMediaFromBackup();
  }

  if (local.length === 0 && allowUploadLocal) {
    const ok = await askConfirm(
      confirmChange,
      "목록이 비어 있어요. 이 기기에 남은 미리보기 파일로 칸을 다시 만들까요? (제목은 「복구한 영상」으로 시작할 수 있어요)",
    );
    if (ok) {
      try {
        local = await rebuildWatchMediaFromPreviews();
      } catch {
        /* ignore */
      }
    }
  }

  if (local.length > 0 && allowUploadLocal) {
    try {
      return await pushWatchMediaToServer(local);
    } catch {
      writeWatchMediaStore({ items: local });
      return sortWatchItemsForPlay(local);
    }
  }

  // 손님·일반: 인터넷이 비었으면 기기도 비움 (옛 목록이 다시 안 붙게)
  return adoptRemoteWatchCatalog([]);
}
