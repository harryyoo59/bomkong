"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  REALTIME_ACTIVITY_BUCKET_COUNT,
  type ParentRealtimeActivity2h,
  type ParentRealtimeActivityChannel,
} from "@/lib/parent-realtime-activity";

type Props = {
  initial: ParentRealtimeActivity2h;
};

const INK = "#1f2a2e";
const GRID = "rgba(31, 42, 46, 0.18)";
const AXIS = "#1f2a2e";
const SITE_LINE = "#e84e1b";
const SITE_FILL = "rgba(255, 107, 61, 0.22)";
const SHOP_LINE = "#0f766e";
const SHOP_FILL = "rgba(15, 118, 110, 0.2)";

function formatSydneyWhen(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Australia/Sydney",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

function niceYMax(maxCount: number): number {
  const floor = Math.max(5, maxCount);
  const exp = Math.floor(Math.log10(floor));
  const mag = 10 ** Math.max(0, exp);
  const residual = floor / mag;
  let nice = 10;
  if (residual <= 1) nice = 1;
  else if (residual <= 2) nice = 2;
  else if (residual <= 5) nice = 5;
  return Math.max(5, nice * mag);
}

function yTicks(yMax: number): number[] {
  if (yMax <= 5) return [0, 1, 2, 3, 4, 5];
  if (yMax <= 10) return [0, 2, 4, 6, 8, 10].filter((n) => n <= yMax);
  const step = yMax / 4;
  return [0, step, step * 2, step * 3, yMax].map((n) =>
    Number.isInteger(n) ? n : Math.round(n),
  );
}

function formatTick(n: number): string {
  return new Intl.NumberFormat("ko-KR").format(n);
}

/** 36칸(6시간)에서도 시작·끝과 시간 간격만 보여 글자가 겹치지 않게 한다. */
function showXLabel(index: number, last: number, hourEvery: number): boolean {
  if (index === 0 || index === last) return true;
  if (index % hourEvery !== 0) return false;
  // 시작·끝 글자와 1시간(6칸)보다 가까우면 가운데 시간 글자를 숨긴다.
  if (index < 6 || last - index < 6) return false;
  return true;
}

function ActivityChartBlock({
  title,
  summary,
  channel,
  fallback,
  line,
  fill,
}: {
  title: string;
  summary: string;
  channel: ParentRealtimeActivityChannel;
  fallback: ParentRealtimeActivityChannel;
  line: string;
  fill: string;
}) {
  const [hourEvery, setHourEvery] = useState(6);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 520px)");
    const apply = () => setHourEvery(mq.matches ? 12 : 6);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  const chart = useMemo(() => {
    const buckets =
      channel.buckets.length === REALTIME_ACTIVITY_BUCKET_COUNT
        ? channel.buckets
        : fallback.buckets;
    const maxCount = buckets.reduce((m, b) => Math.max(m, b.count), 0);
    const yMax = niceYMax(maxCount);
    const ticks = yTicks(yMax);
    const width = 360;
    const height = 210;
    const padL = 42;
    const padR = 16;
    const padT = 12;
    const padB = 36;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const n = Math.max(1, buckets.length - 1);
    const points = buckets.map((bucket, i) => {
      const x = padL + (plotW * i) / n;
      const y = padT + plotH * (1 - bucket.count / yMax);
      return { ...bucket, x, y };
    });
    const path = points
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(" ");
    const area =
      points.length > 0
        ? `${path} L ${points[points.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
        : "";
    return { yMax, ticks, width, height, padL, padT, plotH, points, path, area };
  }, [channel.buckets, fallback.buckets]);

  return (
    <div style={{ marginTop: 14 }}>
      <h3
        style={{
          margin: "0 0 6px",
          color: INK,
          fontWeight: 800,
          fontSize: "1.02rem",
          lineHeight: 1.35,
        }}
      >
        {title}
      </h3>
      <p
        style={{
          margin: "0 0 8px",
          color: INK,
          fontWeight: 800,
          fontSize: "1.1rem",
          lineHeight: 1.35,
        }}
      >
        {summary} {channel.activeNowCount}명
      </p>
      <div style={{ width: "100%", overflow: "hidden" }}>
        <svg
          viewBox={`0 0 ${chart.width} ${chart.height}`}
          width="100%"
          role="img"
          aria-label={`${title} ${channel.activeNowCount}명 그래프`}
          style={{ display: "block", maxWidth: "100%", height: "auto" }}
        >
          {chart.ticks.map((tick) => {
            const y = chart.padT + chart.plotH * (1 - tick / chart.yMax);
            return (
              <g key={`${title}-y-${tick}`}>
                <line
                  x1={chart.padL}
                  x2={chart.width - 12}
                  y1={y}
                  y2={y}
                  stroke={GRID}
                  strokeWidth={1}
                />
                <text
                  x={chart.padL - 6}
                  y={y + 4}
                  textAnchor="end"
                  fill={AXIS}
                  fontSize={11}
                  fontWeight={700}
                >
                  {formatTick(tick)}
                </text>
              </g>
            );
          })}
          {chart.area ? <path d={chart.area} fill={fill} stroke="none" /> : null}
          {chart.path ? (
            <path
              d={chart.path}
              fill="none"
              stroke={line}
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ) : null}
          {chart.points.map((point) => (
            <circle
              key={`${title}-pt-${point.label}-${point.x}`}
              cx={point.x}
              cy={point.y}
              r={2.4}
              fill="#fff"
              stroke={line}
              strokeWidth={1.6}
            />
          ))}
          {chart.points.map((point, index) => {
            const last = chart.points.length - 1;
            if (!showXLabel(index, last, hourEvery)) return null;
            const anchor =
              index === 0 ? "start" : index === last ? "end" : "middle";
            return (
              <text
                key={`${title}-x-${point.label}-${index}`}
                x={point.x}
                y={chart.height - 10}
                textAnchor={anchor}
                fill={AXIS}
                fontSize={11}
                fontWeight={700}
              >
                {point.label}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function MembersRealtimeActivityChart({ initial }: Props) {
  const [data, setData] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/members/realtime-activity", {
        cache: "no-store",
      });
      const json = (await res.json()) as ParentRealtimeActivity2h & {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || json.ok === false) {
        setError(json.error || "실시간 회원 활동을 불러오지 못했어요.");
        return;
      }
      setData({
        windowMinutes: json.windowMinutes,
        updatedAt: json.updatedAt,
        site: json.site,
        shopping: json.shopping,
      });
      setError("");
    } catch {
      setError("실시간 회원 활동을 불러오지 못했어요.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void load();
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [load]);

  return (
    <section className="panel" aria-label="실시간 회원 활동 (최근 6시간)">
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 10,
          marginBottom: 8,
        }}
      >
        <h2
          className="section-title"
          style={{
            color: INK,
            fontWeight: 800,
            margin: 0,
            flex: "1 1 auto",
            minWidth: 0,
          }}
        >
          실시간 회원 활동
          <br />
          (최근 6시간)
        </h2>
        <button
          type="button"
          className="btn btn-soft"
          onClick={() => void load()}
          disabled={busy}
          style={{ flex: "0 0 auto" }}
        >
          {busy ? "불러오는 중" : "새로고침"}
        </button>
      </div>
      <p
        style={{
          margin: "0 0 4px",
          color: INK,
          fontWeight: 700,
          fontSize: "0.92rem",
        }}
      >
        마지막 갱신 {formatSydneyWhen(data.updatedAt)} (시드니)
      </p>

      {error ? (
        <p
          role="status"
          style={{ margin: "0 0 8px", color: INK, fontWeight: 700 }}
        >
          {error}
        </p>
      ) : null}

      <ActivityChartBlock
        title="봄콩 사이트 보는 사람 (최근 6시간)"
        summary="최근 6시간 접속 인원 :"
        channel={data.site}
        fallback={initial.site}
        line={SITE_LINE}
        fill={SITE_FILL}
      />
      <ActivityChartBlock
        title="쇼핑하는 사람 (최근 6시간)"
        summary="최근 6시간 접속 인원 :"
        channel={data.shopping}
        fallback={initial.shopping}
        line={SHOP_LINE}
        fill={SHOP_FILL}
      />
    </section>
  );
}
