import { callMemberAdminRpc } from "@/lib/member-admin-rpc";

export type ParentRealtimeActivityBucket = {
  label: string;
  count: number;
};

export type ParentRealtimeActivity2h = {
  windowMinutes: number;
  activeNowCount: number;
  updatedAt: string;
  buckets: ParentRealtimeActivityBucket[];
};

function asCount(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

function sydneyHm(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Australia/Sydney",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function emptyParentRealtimeActivity2h(
  now = new Date(),
): ParentRealtimeActivity2h {
  const from = now.getTime() - 2 * 60 * 60 * 1000;
  const buckets: ParentRealtimeActivityBucket[] = [];
  for (let i = 0; i < 12; i += 1) {
    buckets.push({
      label: sydneyHm(new Date(from + i * 10 * 60 * 1000)),
      count: 0,
    });
  }
  return {
    windowMinutes: 120,
    activeNowCount: 0,
    updatedAt: now.toISOString(),
    buckets,
  };
}

function asBucket(value: unknown): ParentRealtimeActivityBucket | null {
  if (value == null || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const label = typeof row.label === "string" ? row.label.trim() : "";
  if (!label) return null;
  return { label, count: asCount(row.count) };
}

export function parseParentRealtimeActivity2h(
  data: unknown,
): ParentRealtimeActivity2h {
  const empty = emptyParentRealtimeActivity2h();
  if (data == null) return empty;
  const parsed =
    typeof data === "string" ? (JSON.parse(data) as unknown) : data;
  if (parsed == null || typeof parsed !== "object") return empty;
  const row = parsed as Record<string, unknown>;
  const buckets = Array.isArray(row.buckets)
    ? row.buckets
        .map(asBucket)
        .filter((item): item is ParentRealtimeActivityBucket => item != null)
    : [];
  const updatedAt =
    typeof row.updatedAt === "string" && row.updatedAt.trim()
      ? row.updatedAt.trim()
      : empty.updatedAt;
  return {
    windowMinutes: asCount(row.windowMinutes) || 120,
    activeNowCount: asCount(row.activeNowCount),
    updatedAt,
    buckets: buckets.length === 12 ? buckets : empty.buckets,
  };
}

export async function fetchParentRealtimeActivity2h(): Promise<ParentRealtimeActivity2h> {
  try {
    const data = await callMemberAdminRpc<unknown>(
      "parent_realtime_activity_2h",
    );
    return parseParentRealtimeActivity2h(data);
  } catch {
    return emptyParentRealtimeActivity2h();
  }
}
