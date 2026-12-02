import type { EmoticonItem } from "@/lib/emoticons";

export type EmoticonSortMode = "number" | "frequent" | "content";

export const EMOTICON_SORT_STORAGE_KEY = "bomkong_emoticon_sort_v1";

export const EMOTICON_SORT_OPTIONS: {
  id: EmoticonSortMode;
  label: string;
}[] = [
  { id: "number", label: "번호순" },
  { id: "frequent", label: "자주 쓰는 순" },
  { id: "content", label: "같은 내용 순" },
];

export function isEmoticonSortMode(value: string): value is EmoticonSortMode {
  return value === "number" || value === "frequent" || value === "content";
}

export function readEmoticonSortMode(): EmoticonSortMode {
  if (typeof window === "undefined") return "number";
  try {
    const raw = window.localStorage.getItem(EMOTICON_SORT_STORAGE_KEY);
    if (raw && isEmoticonSortMode(raw)) return raw;
  } catch {
    /* ignore */
  }
  return "number";
}

export function writeEmoticonSortMode(mode: EmoticonSortMode): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(EMOTICON_SORT_STORAGE_KEY, mode);
  } catch {
    /* ignore */
  }
}

/** 이름에서 번호 뽑기 (콩17 → 17). 없으면 큰 수. */
export function emoticonNumberKey(item: Pick<EmoticonItem, "name" | "id">): number {
  const fromName = item.name?.match(/(\d+)/);
  if (fromName) return Number.parseInt(fromName[1], 10);
  const fromId = item.id?.match(/(\d+)/);
  if (fromId) return Number.parseInt(fromId[1], 10);
  return Number.MAX_SAFE_INTEGER;
}

function compareByNumber(a: EmoticonItem, b: EmoticonItem): number {
  const na = emoticonNumberKey(a);
  const nb = emoticonNumberKey(b);
  if (na !== nb) return na - nb;
  return (a.name || "").localeCompare(b.name || "", "ko");
}

export function sortEmoticonItems(
  items: EmoticonItem[],
  mode: EmoticonSortMode,
): EmoticonItem[] {
  const list = [...items];
  if (mode === "frequent") {
    return list.sort((a, b) => {
      const ca = a.copyCount ?? 0;
      const cb = b.copyCount ?? 0;
      if (cb !== ca) return cb - ca;
      return compareByNumber(a, b);
    });
  }
  if (mode === "content") {
    return list.sort((a, b) => {
      const oa = a.groupOrder ?? 900;
      const ob = b.groupOrder ?? 900;
      if (oa !== ob) return oa - ob;
      const ga = a.contentGroup || "기타";
      const gb = b.contentGroup || "기타";
      if (ga !== gb) return ga.localeCompare(gb, "ko");
      return compareByNumber(a, b);
    });
  }
  // 번호순 (기본)
  return list.sort(compareByNumber);
}

export type EmoticonSortRow =
  | { kind: "group"; key: string; label: string }
  | { kind: "item"; item: EmoticonItem };

/** 같은 내용 순일 때 그룹 머리글 + 칸 목록 */
export function buildEmoticonSortRows(
  items: EmoticonItem[],
  mode: EmoticonSortMode,
): EmoticonSortRow[] {
  const sorted = sortEmoticonItems(items, mode);
  if (mode !== "content") {
    return sorted.map((item) => ({ kind: "item" as const, item }));
  }
  const rows: EmoticonSortRow[] = [];
  let lastGroup = "";
  for (const item of sorted) {
    const label = item.contentGroup?.trim() || "기타";
    if (label !== lastGroup) {
      rows.push({ kind: "group", key: `g-${label}`, label });
      lastGroup = label;
    }
    rows.push({ kind: "item", item });
  }
  return rows;
}
