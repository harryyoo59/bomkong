import { extractYoutubeVideoId } from "@/lib/watch-media";

/**
 * 유튜브 썸네일이 없는 칸만, 사이트에 둔 세로 스크린샷.
 * 영상보기 칸과 거실 TV가 같은 그림을 쓰도록 여기 한곳에서만 관리한다.
 */
export function watchLocalShotUrl(
  itemId?: string | null,
  ytId?: string | null,
): string | null {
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

/** 유튜브 주소에서 아이디를 뽑아 같은 로컬 스크린샷을 찾는다 */
export function watchLocalShotUrlFromYoutube(
  youtubeUrl: string,
  itemId?: string | null,
): string | null {
  return watchLocalShotUrl(itemId, extractYoutubeVideoId(youtubeUrl));
}
