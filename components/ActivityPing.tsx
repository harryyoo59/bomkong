"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const THROTTLE_MS = 3 * 60 * 1000;

function channelForPath(path: string): "site" | "shopping" | null {
  if (!path || path.startsWith("/admin") || path.startsWith("/api")) {
    return null;
  }
  if (
    path.startsWith("/shops") ||
    path.startsWith("/coupang") ||
    path === "/goods" ||
    path.startsWith("/goods/")
  ) {
    return "shopping";
  }
  return "site";
}

/** 화면에는 안 보이고, 최근 6시간 활동만 가볍게 적는다. */
export function ActivityPing() {
  const pathname = usePathname();

  useEffect(() => {
    const channel = channelForPath(pathname || "");
    if (!channel) return;

    const key = `bomkong_activity_ping_${channel}`;
    try {
      const last = Number(sessionStorage.getItem(key) || "0");
      if (Number.isFinite(last) && Date.now() - last < THROTTLE_MS) return;
      sessionStorage.setItem(key, String(Date.now()));
    } catch {
      /* 저장이 막혀도 한 번은 보냄 */
    }

    void fetch("/api/activity/ping", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel }),
      keepalive: true,
    }).catch(() => {
      /* 기록 실패해도 화면은 그대로 */
    });
  }, [pathname]);

  return null;
}
