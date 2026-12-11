"use client";

import { isGifEmoticon, type EmoticonItem } from "@/lib/emoticons";

function safeBaseName(fileName: string): string {
  const raw = (fileName || "emoticon").trim() || "emoticon";
  return raw.replace(/\.[^.]+$/, "").replace(/[\\/:*?"<>|]+/g, "_") || "emoticon";
}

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
  // 멈춘 그림: 공유 창에 넣을 때 실제 형식 유지 (예전 기본값이 GIF라 붙여넣기·공유가 깨질 수 있었음)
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
  // 멈춘 그림은 복사용(보내기용)이 있으면 그걸 씀 — 로비 큰 그림만 보내면 문자에서 커짐
  const remote =
    item.copyPublicUrl?.trim() || item.publicUrl?.trim() || "";
  if (!remote) {
    throw new Error("이모티콘이 없어요. 잠시 후 다시 해 주세요.");
  }
  const res = await fetch(remote, { cache: "force-cache" });
  if (!res.ok) {
    throw new Error("이모티콘을 읽지 못했어요.");
  }
  const blob = await res.blob();
  if (!blob.size) {
    throw new Error("이모티콘이 비어 있어요.");
  }
  return blob;
}

/** 문자·카톡에 넣을 짧은 글 (제목·이름) */
export function buildEmoticonShareText(
  item: EmoticonItem,
  fileName?: string,
): string {
  const title = (item.title || "").split(/\r?\n/)[0]?.trim() || "";
  const name =
    (fileName || item.name || "").trim() || "봄이콩이 이모티콘";
  if (title && title !== name) return `${title}\n${name}`;
  return title || name;
}

/**
 * 멈춘 그림을 문자·채팅용 크기로 줄임.
 * 원본이 크면 문자에서 화면을 가득 채워 「글씨가 안 보이는」 느낌이 남.
 */
async function shrinkStillImageForChat(
  blob: Blob,
  maxEdge = 360,
): Promise<Blob> {
  const type = (blob.type || "").toLowerCase();
  if (type === "image/gif" || type.startsWith("video/")) return blob;

  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("이모티콘을 읽지 못했어요."));
      el.src = url;
    });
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
  } finally {
    URL.revokeObjectURL(url);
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
  // GIF·영상이 아닌 멈춘 그림만 채팅용 크기로 줄임
  if (!isGifEmoticon(item, blob) && !(blob.type || "").toLowerCase().startsWith("video/")) {
    blob = await shrinkStillImageForChat(blob);
  }
  const { mime, ext } = mimeAndExt(item, blob);
  const body =
    blob.type === mime ? blob : new Blob([await blob.arrayBuffer()], { type: mime });
  const name = `${safeBaseName(fileName)}.${ext}`;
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
 * 이모티콘 파일(멈춘 그림·GIF·영상)을 휴대폰 공유 창으로 보내기.
 * 파일 공유가 안 되면 다운로드로 대신함.
 * 사용자 클릭 안에서 호출해야 함.
 */
export async function shareEmoticonFile(
  item: EmoticonItem,
  fileName: string,
  options?: { blobPromise?: Promise<Blob> | null },
): Promise<"shared" | "downloaded" | "cancelled"> {
  let cached: Blob | null = null;
  if (options?.blobPromise) {
    try {
      cached = await options.blobPromise;
    } catch {
      cached = null;
    }
  }

  const file = await buildEmoticonShareFile(item, fileName, cached);
  const text = buildEmoticonShareText(item, fileName);
  const title = (fileName || "이모티콘").trim() || "이모티콘";

  if (canShareFiles(file)) {
    try {
      // 글(text)을 꼭 넣음 — 문자 앱이 파일만 받으면 본문 글이 비어 보임
      await navigator.share({
        files: [file],
        title,
        text,
      });
      return "shared";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return "cancelled";
      }
      // 일부 기기는 파일+글을 같이 거부함 → 파일이라도 보냄
      try {
        await navigator.share({
          files: [file],
          title,
        });
        return "shared";
      } catch (err2) {
        if (err2 instanceof DOMException && err2.name === "AbortError") {
          return "cancelled";
        }
      }
      // share 실패 → 아래로 다운로드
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
