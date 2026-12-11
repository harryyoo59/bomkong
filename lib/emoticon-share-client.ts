"use client";

import { isGifEmoticon, type EmoticonItem } from "@/lib/emoticons";

function mimeAndExt(
  item: EmoticonItem,
  blob: Blob,
): { mime: string; ext: string } {
  const hint = (blob.type || item.mimeType || "").toLowerCase();
  const path = `${item.storagePath || ""} ${item.name || ""} ${item.publicUrl || ""}`.toLowerCase();
  if (hint.startsWith("video/")) {
    const sub = hint.split("/")[1]?.split(";")[0] || "mp4";
    const ext =
      sub === "quicktime" ? "mov" : sub === "x-m4v" ? "m4v" : sub || "mp4";
    return { mime: hint.split(";")[0] || "video/mp4", ext };
  }
  if (/\.mp4(\?|$)/i.test(path)) return { mime: "video/mp4", ext: "mp4" };
  if (/\.webm(\?|$)/i.test(path)) return { mime: "video/webm", ext: "webm" };
  if (/\.mov(\?|$)/i.test(path)) return { mime: "video/quicktime", ext: "mov" };
  if (isGifEmoticon(item, blob) || hint === "image/gif" || /\.gif(\?|$)/i.test(path)) {
    return { mime: "image/gif", ext: "gif" };
  }
  if (hint === "image/png" || /\.png(\?|$)/i.test(path)) {
    return { mime: "image/png", ext: "png" };
  }
  if (
    hint === "image/jpeg" ||
    hint === "image/jpg" ||
    /\.jpe?g(\?|$)/i.test(path)
  ) {
    return { mime: "image/jpeg", ext: "jpg" };
  }
  if (hint === "image/webp" || /\.webp(\?|$)/i.test(path)) {
    return { mime: "image/webp", ext: "webp" };
  }
  if (hint.startsWith("image/")) {
    const sub = hint.split("/")[1]?.split(";")[0] || "png";
    return { mime: hint.split(";")[0] || "image/png", ext: sub || "png" };
  }
  return { mime: "image/png", ext: "png" };
}

async function fetchEmoticonBlob(item: EmoticonItem): Promise<Blob> {
  // 목록에 보이는 그림(로비)을 보냄 — 복사용만 쓰면 글·구성이 달라질 수 있음
  const remote = item.publicUrl?.trim() || item.copyPublicUrl?.trim() || "";
  if (!remote) {
    throw new Error("이모티콘이 없어요. 잠시 후 다시 해 주세요.");
  }
  // 캐시 옛 GIF(첫 컷에 글 없음)가 남지 않게
  const bust = remote.includes("?") ? "&" : "?";
  const res = await fetch(`${remote}${bust}v=20261212-gif3`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("이모티콘을 읽지 못했어요.");
  }
  const blob = await res.blob();
  if (!blob.size) {
    throw new Error("이모티콘이 비어 있어요.");
  }
  return blob;
}

function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob);
  return new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => {
      URL.revokeObjectURL(url);
      resolve(el);
    };
    el.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("이모티콘을 읽지 못했어요."));
    };
    el.src = url;
  });
}

/**
 * GIF 첫 컷(글이 있는 장면)을 멈춘 그림으로 만듦.
 * 카톡 등은 움직이는 중간 장면을 보여 글이 빠질 수 있음.
 */
async function stillPngFromGifFirstFrame(blob: Blob): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(blob);
    const canvas = document.createElement("canvas");
    canvas.width = bmp.width;
    canvas.height = bmp.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bmp.close();
      return blob;
    }
    ctx.drawImage(bmp, 0, 0);
    bmp.close();
    const png = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), "image/png");
    });
    return png && png.size > 0 ? png : blob;
  } catch {
    try {
      const img = await loadImageFromBlob(blob);
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      if (width < 1 || height < 1) return blob;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return blob;
      ctx.drawImage(img, 0, 0);
      const png = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((b) => resolve(b), "image/png");
      });
      return png && png.size > 0 ? png : blob;
    } catch {
      return blob;
    }
  }
}

/**
 * 멈춘 그림을 문자·채팅용 크기로 줄임.
 * 원본이 크면 문자에서 화면을 가득 채움.
 */
async function shrinkStillImageForChat(
  blob: Blob,
  maxEdge = 360,
): Promise<Blob> {
  const type = (blob.type || "").toLowerCase();
  if (type === "image/gif" || type.startsWith("video/")) return blob;

  try {
    const img = await loadImageFromBlob(blob);
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (srcW < 1 || srcH < 1) return blob;

    const scale = Math.min(1, maxEdge / Math.max(srcW, srcH));
    if (scale >= 0.999 && type === "image/png") return blob;

    const width = Math.max(1, Math.round(srcW * scale));
    const height = Math.max(1, Math.round(srcH * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return blob;
    ctx.drawImage(img, 0, 0, width, height);
    const png = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), "image/png");
    });
    return png && png.size > 0 ? png : blob;
  } catch {
    return blob;
  }
}

function downloadFile(file: File): void {
  const url = URL.createObjectURL(file);
  try {
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
}

export async function buildEmoticonShareFile(
  item: EmoticonItem,
  fileName: string,
  cached?: Blob | null,
): Promise<File> {
  let blob = cached && cached.size > 0 ? cached : await fetchEmoticonBlob(item);
  // GIF는 카톡에서 글 없는 중간 장면이 잡히지 않게, 글 있는 첫 컷만 멈춘 그림으로 보냄.
  // 앱 안 크게 보기·목록에서는 그대로 움직이며 글이 하나씩 나옴.
  if (isGifEmoticon(item, blob)) {
    blob = await stillPngFromGifFirstFrame(blob);
    blob = await shrinkStillImageForChat(blob);
    const png =
      blob.type === "image/png"
        ? blob
        : new Blob([await blob.arrayBuffer()], { type: "image/png" });
    void fileName;
    return new File([png], "emoticon.png", {
      type: "image/png",
      lastModified: Date.now(),
    });
  }
  if (!(blob.type || "").toLowerCase().startsWith("video/")) {
    // 멈춘 그림만 채팅용 크기로 줄임. 아래에 제목·이름을 그려 넣지 않음.
    blob = await shrinkStillImageForChat(blob);
  }
  const { mime, ext } = mimeAndExt(item, blob);
  const body =
    blob.type === mime ? blob : new Blob([await blob.arrayBuffer()], { type: mime });
  // 파일명에 내부 이름(콩49 등)을 쓰지 않음
  void fileName;
  const name = `emoticon.${ext}`;
  return new File([body], name, { type: mime, lastModified: Date.now() });
}

function canShareFiles(file: File): boolean {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
    return false;
  }
  const data = { files: [file] };
  if (typeof navigator.canShare === "function") {
    try {
      return navigator.canShare(data);
    } catch {
      return false;
    }
  }
  return true;
}

/** 동영상 주소를 문자(메시지) 앱 본문에 넣어 열기 */
export function openSmsWithVideoLink(videoUrl: string, name: string): void {
  const url = videoUrl.trim();
  if (!url) {
    throw new Error("동영상이 없어요. 잠시 후 다시 해 주세요.");
  }
  const label = (name || "봄이콩이 동영상").trim() || "봄이콩이 동영상";
  const body = encodeURIComponent(`${label}\n${url}`);
  const ua = typeof navigator !== "undefined" ? navigator.userAgent || "" : "";
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  const href = isIos ? `sms:&body=${body}` : `sms:?body=${body}`;
  window.location.href = href;
}

/**
 * 이모티콘 그림만 공유 창으로 보냄.
 * 제목·내부 이름을 덧붙이지 않음.
 */
export async function shareEmoticonFile(
  item: EmoticonItem,
  fileName: string,
  options?: { blobPromise?: Promise<Blob> | null },
): Promise<"shared" | "downloaded" | "cancelled"> {
  // 미리받기는 복사용일 수 있어, 공유는 목록에 보이는 그림으로 맞춤
  void options?.blobPromise;
  const file = await buildEmoticonShareFile(item, fileName, null);

  if (canShareFiles(file)) {
    try {
      await navigator.share({
        files: [file],
      });
      return "shared";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return "cancelled";
      }
    }
  }

  downloadFile(file);
  return "downloaded";
}

/** 목록에 있는 그림을 미리 받아 두면, 공유 클릭 직후 창을 띄우기 쉬움 */
export function prefetchEmoticonBlobs(
  items: EmoticonItem[],
): Map<string, Promise<Blob>> {
  const map = new Map<string, Promise<Blob>>();
  for (const item of items) {
    if (!item.publicUrl?.trim()) continue;
    map.set(
      item.id,
      fetchEmoticonBlob(item).catch((err) => {
        throw err;
      }),
    );
  }
  return map;
}
