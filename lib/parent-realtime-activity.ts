import { callMemberAdminRpc } from "@/lib/member-admin-rpc";

export const REALTIME_ACTIVITY_BUCKET_COUNT = 36;
export const REALTIME_ACTIVITY_WINDOW_MINUTES = 360;

export type ParentRealtimeActivityBucket = {
  label: string;
  count: number;
};

export type ParentRealtimeActivityChannel = {
  activeNowCount: number;
  buckets: ParentRealtimeActivityBucket[];
};

export type ParentRealtimeActivity2h = {
  windowMinutes: number;
  updatedAt: string;
  site: ParentRealtimeActivityChannel;
  shopping: ParentRealtimeActivityChannel;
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

function alignedBucketStart(now: Date): Date {
  const d = new Date(now);
  d.setUTCSeconds(0, 0);
  const minutes = d.getUTCMinutes();
  d.setUTCMinutes(minutes - (minutes % 10));
  return d;
}

function emptyChannel(now: Date): ParentRealtimeActivityChannel {
  const current = alignedBucketStart(now).getTime();
  const buckets: ParentRealtimeActivityBucket[] = [];
  for (let i = REALTIME_ACTIVITY_BUCKET_COUNT - 1; i >= 0; i -= 1) {
    buckets.push({
      label: sydneyHm(new Date(current - i * 10 * 60 * 1000)),
      count: 0,
    });
  }
  return { activeNowCount: 0, buckets };
}

export function emptyParentRealtimeActivity2h(
  now = new Date(),
): ParentRealtimeActivity2h {
  return {
    windowMinutes: REALTIME_ACTIVITY_WINDOW_MINUTES,
    updatedAt: now.toISOString(),
    site: emptyChannel(now),
    shopping: emptyChannel(now),
  };
}

function asBucket(value: unknown): ParentRealtimeActivityBucket | null {
  if (value == null || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const label = typeof row.label === "string" ? row.label.trim() : "";
  if (!label) return null;
  return { label, count: asCount(row.count) };
}

function asChannel(
  value: unknown,
  fallback: ParentRealtimeActivityChannel,
): ParentRealtimeActivityChannel {
  if (value == null || typeof value !== "object") return fallback;
  const row = value as Record<string, unknown>;
  const buckets = Array.isArray(row.buckets)
    ? row.buckets
        .map(asBucket)
        .filter((item): item is ParentRealtimeActivityBucket => item != null)
    : [];
  return {
    activeNowCount: asCount(row.activeNowCount),
    buckets:
      buckets.length === REALTIME_ACTIVITY_BUCKET_COUNT
        ? buckets
        : fallback.buckets,
  };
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
  const updatedAt =
    typeof row.updatedAt === "string" && row.updatedAt.trim()
      ? row.updatedAt.trim()
      : empty.updatedAt;
  return {
    windowMinutes:
      asCount(row.windowMinutes) || REALTIME_ACTIVITY_WINDOW_MINUTES,
    updatedAt,
    site: asChannel(row.site, empty.site),
    shopping: asChannel(row.shopping, empty.shopping),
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
