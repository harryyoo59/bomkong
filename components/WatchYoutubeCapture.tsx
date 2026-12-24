"use client";

import { useEffect, useState } from "react";
import {
  extractYoutubeVideoId,
  watchYoutubeFirstFrameUrl,
  watchYoutubeThumbUrl,
} from "@/lib/watch-media";

type Props = {
  youtubeUrl: string;
  /** 영상보기 칸 아이디. 유튜브 캡쳐가 없는 칸만 로컬 스크린샷에 씀 */
  itemId?: string;
  /** 관리실에서 조금 더 크게 */
  size?: "lobby" | "admin";
};

/** 유튜브 썸네일이 없는 칸만, 사이트에 둔 세로 스크린샷 */
function watchLocalShotUrl(
  youtubeUrl: string,
  itemId?: string,
): string | null {
  const ytId = extractYoutubeVideoId(youtubeUrl);
  if (itemId === "wv-1795263828606-w78cdu" || ytId === "XZ9l9ZsBzVo") {
    return "/watch-shots/shot_guide.jpg";
  }
  if (itemId === "wv-1798020625467-na4qvv" || ytId === "UIe_S17AGU8") {
    return "/watch-shots/shot_ep66.jpg";
  }
  if (itemId === "wv-1794790933117-njk91p" || ytId === "soMAVbzOJh4") {
    return "/watch-shots/shot_ep7_ko.jpg";
  }
  if (itemId === "wv-1794808135769-8vahli" || ytId === "eAiFvvpY8R8") {
    return "/watch-shots/shot_ep7_en.jpg";
  }
  if (itemId === "wv-1794791078765-qxneuh" || ytId === "q7yBPgcm9tA") {
    return "/watch-shots/shot_ep8_ko.jpg";
  }
  if (itemId === "wv-1794791332854-w39w2d" || ytId === "TM3CzETKKEs") {
    return "/watch-shots/shot_ep9_ko.jpg";
  }
  if (itemId === "wv-1797942221487-6zqxjr" || ytId === "c44mLLYTzQE") {
    return "/watch-shots/shot_ep10_en.jpg";
  }
  if (itemId === "wv-1794801254974-ce64st" || ytId === "WQi-rzOQ5cc") {
    return "/watch-shots/shot_ep14_ko.jpg";
  }
  if (itemId === "wv-1794803498741-1kvy5p" || ytId === "0YkhV2iNev8") {
    return "/watch-shots/shot_ep21_ko.jpg";
  }
  if (itemId === "wv-1795252640444-bwj2kk" || ytId === "Xd-nmobI2gA") {
    return "/watch-shots/shot_ep28_en.jpg";
  }
  if (itemId === "wv-1795514953226-8zf039" || ytId === "W9Jk6cgc00Y") {
    return "/watch-shots/shot_ep33_en.jpg";
  }
  if (itemId === "wv-1795520307493-yu12km" || ytId === "GBeqfa3oMKA") {
    return "/watch-shots/shot_ep34_en.jpg";
  }
  if (itemId === "wv-1795581210792-32x3h5" || ytId === "FveBBiJ6mw4") {
    return "/watch-shots/shot_ep36_ko.jpg";
  }
  if (itemId === "wv-1796171401395-vf5kx8" || ytId === "lWKMX1RjXfw") {
    return "/watch-shots/shot_ep43_ko.jpg";
  }
  return null;
}

/** 유튜브 주소로 옆 작은 화면 — 섬네일이 있으면 섬네일, 없으면 첫 화면 */
export function WatchYoutubeCapture({
  youtubeUrl,
  itemId,
  size = "lobby",
}: Props) {
  const localShot = watchLocalShotUrl(youtubeUrl, itemId);
  const thumb = localShot ?? watchYoutubeThumbUrl(youtubeUrl);
  const firstFrame = localShot ? null : watchYoutubeFirstFrameUrl(youtubeUrl);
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
