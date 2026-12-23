"use client";

import { useEffect, useState } from "react";
import {
  watchYoutubeFirstFrameUrl,
  watchYoutubeThumbUrl,
} from "@/lib/watch-media";

type Props = {
  youtubeUrl: string;
  /** 관리실에서 조금 더 크게 */
  size?: "lobby" | "admin";
};

/** 유튜브 주소로 옆 작은 화면 — 섬네일이 있으면 섬네일, 없으면 첫 화면 */
export function WatchYoutubeCapture({
  youtubeUrl,
  size = "lobby",
}: Props) {
  const thumb = watchYoutubeThumbUrl(youtubeUrl);
  const firstFrame = watchYoutubeFirstFrameUrl(youtubeUrl);
  const [src, setSrc] = useState<string | null>(thumb);

  useEffect(() => {
    setSrc(thumb);
  }, [thumb]);

  return (
    <span
      className={`ep-thumb${size === "admin" ? " admin-watch-yt-thumb" : ""}`}
      aria-hidden={src ? undefined : true}
      title={thumb || src ? undefined : "유튜브 주소 없음"}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="ep-thumb-image"
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => {
            if (firstFrame && src !== firstFrame) {
              setSrc(firstFrame);
              return;
            }
            setSrc(null);
          }}
          onLoad={(e) => {
            // 유튜브가 그림 없음을 120x90 회색 칸으로 주는 경우가 있음
            if (e.currentTarget.naturalWidth > 120) return;
            if (firstFrame && src !== firstFrame) {
              setSrc(firstFrame);
              return;
            }
            setSrc(null);
          }}
        />
      ) : (
        <span className="ep-thumb-empty" />
      )}
    </span>
  );
}
