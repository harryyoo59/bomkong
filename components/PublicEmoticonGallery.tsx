"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  listPublicCharacterVideosAction,
  listPublicEmoticonsAction,
} from "@/app/emoticons/actions";
import {
  openSmsWithVideoLink,
  prefetchEmoticonBlobs,
  shareEmoticonFile,
} from "@/lib/emoticon-share-client";
import {
  buildEmoticonSortRows,
  EMOTICON_SORT_OPTIONS,
  readEmoticonSortMode,
  writeEmoticonSortMode,
  type EmoticonSortMode,
} from "@/lib/emoticon-sort";
import {
  emoticonRoomPictureUrl,
  emoticonShelfLabel,
  isGifEmoticon,
  isMotionEmoticon,
  type EmoticonItem,
  type EmoticonShelf,
} from "@/lib/emoticons";

type GalleryTab = EmoticonShelf | "videos";

const TABS: { id: GalleryTab; label: string }[] = [
  { id: "bomi", label: "봄이" },
  { id: "kongi", label: "콩이" },
  { id: "bomkong", label: "봄이콩이" },
  { id: "videos", label: "동영상" },
  { id: "etc", label: "기타" },
];

const EMOTICON_TAB_STORAGE_KEY = "bomkong_emoticon_tab_v1";

function isGalleryTab(value: string): value is GalleryTab {
  return TABS.some((entry) => entry.id === value);
}

/** 손님이 마지막으로 누른 칸. 없으면 봄이 */
function readEmoticonGalleryTab(): GalleryTab {
  if (typeof window === "undefined") return "bomi";
  try {
    const raw = window.localStorage.getItem(EMOTICON_TAB_STORAGE_KEY);
    if (raw && isGalleryTab(raw)) return raw;
  } catch {
    /* ignore */
  }
  return "bomi";
}

function writeEmoticonGalleryTab(tab: GalleryTab): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(EMOTICON_TAB_STORAGE_KEY, tab);
  } catch {
    /* ignore */
  }
}

/** 그림 파일을 새로 바꿨을 때 옛 그림이 남지 않게 */
function emoticonDisplayUrl(src: string): string {
  const bare = src.split("?")[0];
  return `${bare}?v=20261212-gif4`;
}

/**
 * GIF 목록: 첫 컷만 멈춰 보여 글이 바로 보이게 함.
 * (크게 보기·공유에서는 GIF가 재생되며 글이 하나씩 나옴)
 */
function PublicEmoticonGifThumb({ src }: { src: string }) {
  const [poster, setPoster] = useState<string | null>(null);
  const url = emoticonDisplayUrl(src);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    void (async () => {
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) return;
        const blob = await res.blob();
        const bmp = await createImageBitmap(blob);
        if (cancelled) {
          bmp.close();
          return;
        }
        const canvas = document.createElement("canvas");
        canvas.width = bmp.width;
        canvas.height = bmp.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          bmp.close();
          return;
        }
        ctx.drawImage(bmp, 0, 0);
        bmp.close();
        const still = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), "image/png"),
        );
        if (!still || cancelled) return;
        objectUrl = URL.createObjectURL(still);
        setPoster(objectUrl);
      } catch {
        /* 포스터 실패 시 GIF 주소로 대체 */
      }
    })();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={poster || url}
      alt=""
      loading="lazy"
      decoding="async"
    />
  );
}

/** 동영상 목록이 까만 네모로만 보이지 않게, 한 컷을 잡아 보여 줌 */
function showVideoThumbFrame(video: HTMLVideoElement) {
  try {
    if (!Number.isFinite(video.duration) || video.duration <= 0) {
      if (video.currentTime < 0.01) video.currentTime = 0.05;
      return;
    }
    const t = Math.min(0.2, Math.max(0.05, video.duration * 0.08));
    if (video.currentTime < 0.02) video.currentTime = t;
  } catch {
    /* 일부 기기에서 시간 옮기기 실패해도 목록은 유지 */
  }
}

function PublicEmoticonVideoThumb({ src }: { src: string }) {
  return (
    <video
      src={src}
      muted
      playsInline
      preload="metadata"
      onLoadedMetadata={(e) => showVideoThumbFrame(e.currentTarget)}
      onLoadedData={(e) => showVideoThumbFrame(e.currentTarget)}
      aria-hidden
    />
  );
}

type Props = {
  /** 정기 구독 또는 이모티콘 결제 중이면 true */
  canUse?: boolean;
  /** 선물 링크로 들어온 손님 — 안내 글만 다르게 */
  giftGuest?: boolean;
};

export function PublicEmoticonGallery({
  canUse = false,
  giftGuest = false,
}: Props) {
  const [tab, setTab] = useState<GalleryTab>("bomi");
  const [tabReady, setTabReady] = useState(false);
  const [items, setItems] = useState<EmoticonItem[]>([]);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyKind, setBusyKind] = useState<"share" | "kakao" | "sms" | null>(
    null,
  );
  const [preview, setPreview] = useState<EmoticonItem | null>(null);
  const [sortMode, setSortMode] = useState<EmoticonSortMode>("number");
  const [useAllowed, setUseAllowed] = useState(canUse);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const dialogId = useId();
  const prefetchRef = useRef<Map<string, Promise<Blob>>>(new Map());

  useEffect(() => {
    setUseAllowed(canUse);
  }, [canUse]);

  useEffect(() => {
    setTab(readEmoticonGalleryTab());
    setSortMode(readEmoticonSortMode());
    setTabReady(true);
  }, []);

  useEffect(() => {
    if (!tabReady) return;
    let cancelled = false;
    setReady(false);
    setMessage("");
    setPreview(null);
    prefetchRef.current = new Map();
    (async () => {
      const result =
        tab === "videos"
          ? await listPublicCharacterVideosAction()
          : await listPublicEmoticonsAction(tab);
      if (cancelled) return;
      if (!result.ok) {
        setItems([]);
        setMessage(result.message);
        setReady(true);
        return;
      }
      setUseAllowed(result.canUse);
      setItems(result.items);
      // 동영상은 파일이 커서 미리 받지 않음
      if (result.canUse && tab !== "videos") {
        prefetchRef.current = prefetchEmoticonBlobs(result.items);
      } else {
        prefetchRef.current = new Map();
      }
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [tab, tabReady]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (preview) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [preview]);

  const sortRows = useMemo(
    () => buildEmoticonSortRows(items, sortMode),
    [items, sortMode],
  );

  function onPickSort(mode: EmoticonSortMode) {
    setSortMode(mode);
    writeEmoticonSortMode(mode);
  }

  async function onShare(item: EmoticonItem) {
    if (busyId) return;
    if (!useAllowed) {
      setMessage(
        "이모티콘을 쓰려면 정기 구독하거나 이모티콘 이용 결제가 필요해요.",
      );
      return;
    }
    setBusyId(item.id);
    setBusyKind("share");
    setMessage("");
    try {
      const outcome = await shareEmoticonFile(
        item,
        item.name || "emoticon",
        { blobPromise: prefetchRef.current.get(item.id) ?? null },
      );
      if (outcome === "shared") {
        setMessage("공유 창을 열었어요. 카톡·메시지를 골라 보내면 돼요.");
      } else if (outcome === "downloaded") {
        setMessage(
          "이 기기에서는 공유 창이 안 열려서 파일로 받아 두었어요. 그 파일을 카톡·메시지에 넣어 주세요.",
        );
      }
    } catch (err) {
      setMessage(
        err instanceof Error
          ? err.message
          : "공유하지 못했어요. 다시 해 주세요.",
      );
    } finally {
      setBusyId(null);
      setBusyKind(null);
    }
  }

  /** 동영상: 카톡으로 영상 파일 보내기 */
  async function onShareKakao(item: EmoticonItem) {
    if (busyId) return;
    if (!useAllowed) {
      setMessage(
        "이모티콘을 쓰려면 정기 구독하거나 이모티콘 이용 결제가 필요해요.",
      );
      return;
    }
    setBusyId(item.id);
    setBusyKind("kakao");
    setMessage("");
    try {
      const outcome = await shareEmoticonFile(
        item,
        item.name || "동영상",
        { blobPromise: prefetchRef.current.get(item.id) ?? null },
      );
      if (outcome === "shared") {
        setMessage("공유 창을 열었어요. 카톡을 골라 보내면 돼요.");
      } else if (outcome === "downloaded") {
        setMessage(
          "이 기기에서는 공유 창이 안 열려서 파일로 받아 두었어요. 그 파일을 카톡에 넣어 주세요.",
        );
      }
    } catch (err) {
      setMessage(
        err instanceof Error
          ? err.message
          : "카톡으로 보내지 못했어요. 다시 해 주세요.",
      );
    } finally {
      setBusyId(null);
      setBusyKind(null);
    }
  }

  /** 동영상: 문자 앱에 영상 주소 넣기 (폰이 영상 파일용 문자를 빼는 경우 대비) */
  function onShareSms(item: EmoticonItem) {
    if (busyId) return;
    if (!useAllowed) {
      setMessage(
        "이모티콘을 쓰려면 정기 구독하거나 이모티콘 이용 결제가 필요해요.",
      );
      return;
    }
    const src = item.publicUrl?.trim();
    if (!src) {
      setMessage("동영상이 없어요. 잠시 후 다시 해 주세요.");
      return;
    }
    setBusyId(item.id);
    setBusyKind("sms");
    setMessage("");
    try {
      openSmsWithVideoLink(src, item.name || item.title || "봄이콩이 동영상");
      setMessage("문자 앱을 열었어요. 받는 사람을 고르면 돼요.");
    } catch (err) {
      setMessage(
        err instanceof Error
          ? err.message
          : "문자로 보내지 못했어요. 다시 해 주세요.",
      );
    } finally {
      setBusyId(null);
      setBusyKind(null);
    }
  }

  const who =
    tab === "videos"
      ? "동영상"
      : emoticonShelfLabel(tab);
  const isVideosTab = tab === "videos";
  const previewSrc = preview ? emoticonRoomPictureUrl(preview) : "";

  return (
    <section className="panel public-emoticon-panel" aria-label="이모티콘 목록">
      <p className="eyebrow">{giftGuest ? "쓰기" : "공유"}</p>
      <h1 className="section-title">
        {giftGuest ? "이모티콘 쓰기" : "이모티콘 구매및 선물하기"}
      </h1>
      <p className="muted">
        {giftGuest ? (
          <>
            그림을 누르면 크게 볼 수 있어요. 「공유」를 누르면 공유 창이
            열려요. 거기서 카톡을 고르면 돼요. 동영상은 「카톡으로」 또는
            「문자로」를 누르면 돼요.
          </>
        ) : (
          <>
            그림을 누르면 크게 볼 수 있어요. 「공유」를 누르면 공유 창이
            열려요. 거기서 카톡·메시지를 고르면 돼요. 동영상은
            「카톡으로」·「문자로」를 골라 보내면 돼요.
          </>
        )}
      </p>
      {!useAllowed && !giftGuest ? (
        <p className="status-box status-box-warn tiny" role="status">
          지금은 이름만 볼 수 있어요. 그림·영상·공유는 정기 구독 중이거나
          이모티콘 이용 결제를 한 뒤에 열려요. 위쪽에서 이용을 시작해 주세요.
        </p>
      ) : null}

      <div className="public-emoticon-tabs" role="tablist" aria-label="누구 이모티콘">
        {TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            role="tab"
            aria-selected={tab === entry.id}
            className={`btn${tab === entry.id ? " btn-primary" : " btn-soft"}`}
            onClick={() => {
              writeEmoticonGalleryTab(entry.id);
              setTab(entry.id);
            }}
          >
            {entry.label}
          </button>
        ))}
      </div>

      <div
        className="public-emoticon-sort"
        role="group"
        aria-label="정렬 방식"
      >
        <p className="public-emoticon-sort-label">정렬</p>
        <div className="public-emoticon-sort-buttons">
          {EMOTICON_SORT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`btn public-emoticon-sort-btn${
                sortMode === opt.id ? " btn-primary" : " btn-soft"
              }`}
              aria-pressed={sortMode === opt.id}
              onClick={() => onPickSort(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {!ready ? (
        <p className="muted">
          {isVideosTab ? "동영상을 불러오는 중이에요…" : `${who} 이모티콘을 불러오는 중이에요…`}
        </p>
      ) : items.length === 0 ? (
        <p className="muted">
          {isVideosTab
            ? "아직 동영상이 없어요. 사장님이 관리자실에 넣으면 여기에 나와요."
            : `아직 ${who} 이모티콘이 없어요. 사장님이 관리자실에 넣으면 여기에 나와요.`}
        </p>
      ) : (
        <ul
          className="public-emoticon-grid"
          aria-label={isVideosTab ? "동영상" : `${who} 이모티콘`}
        >
          {sortRows.map((row) => {
            if (row.kind === "group") {
              return (
                <li
                  key={row.key}
                  className="public-emoticon-group-heading"
                >
                  <span>{row.label}</span>
                </li>
              );
            }
            const item = row.item;
            const src = emoticonRoomPictureUrl(item);
            const motion = isMotionEmoticon(item);
            const nameLabel = item.name || who;
            // 목록에는 제목 첫 줄만 (줄바꿈이 있으면 겹쳐 보이므로)
            const listTitle =
              (item.title || "").split(/\r?\n/)[0]?.trim() || "";
            return (
              <li key={item.id} className="public-emoticon-tile">
                {src && useAllowed ? (
                  <button
                    type="button"
                    className="public-emoticon-thumb public-emoticon-thumb-btn"
                    onClick={() => setPreview(item)}
                    aria-haspopup="dialog"
                    aria-controls={dialogId}
                    aria-label={`${nameLabel}${listTitle ? ` ${listTitle}` : ""} 크게 보기`}
                  >
                    {isVideosTab || (motion && !isGifEmoticon(item)) ? (
                      <PublicEmoticonVideoThumb src={src} />
                    ) : isGifEmoticon(item) ? (
                      <PublicEmoticonGifThumb src={src} />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={emoticonDisplayUrl(src)}
                        alt=""
                        loading="lazy"
                        decoding="async"
                      />
                    )}
                  </button>
                ) : (
                  <div className="public-emoticon-thumb" aria-hidden>
                    <span className="public-emoticon-empty">
                      {useAllowed ? "없음" : "잠김"}
                    </span>
                  </div>
                )}
                <div className="public-emoticon-labels">
                  <p
                    className="tiny muted public-emoticon-name"
                    title={item.name}
                  >
                    {nameLabel}
                  </p>
                  {listTitle ? (
                    <p
                      className="tiny public-emoticon-title"
                      title={listTitle}
                    >
                      {listTitle}
                    </p>
                  ) : null}
                </div>
                {isVideosTab ? (
                  <div className="guardian-actions lobby-share-actions">
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={Boolean(busyId) || !src || !useAllowed}
                      onClick={() => void onShareKakao(item)}
                    >
                      {busyId === item.id && busyKind === "kakao"
                        ? "카톡 중…"
                        : useAllowed
                          ? "카톡으로"
                          : "이용 결제 후"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-soft"
                      disabled={Boolean(busyId) || !src || !useAllowed}
                      onClick={() => onShareSms(item)}
                    >
                      {busyId === item.id && busyKind === "sms"
                        ? "문자 중…"
                        : useAllowed
                          ? "문자로"
                          : "이용 결제 후"}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary btn-wide"
                    disabled={Boolean(busyId) || !src || !useAllowed}
                    onClick={() => void onShare(item)}
                  >
                    {busyId === item.id
                      ? "공유 중…"
                      : useAllowed
                        ? "공유"
                        : "이용 결제 후 공유"}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {message ? (
        <p className="form-msg" role="status">
          {message}
        </p>
      ) : null}

      <dialog
        id={dialogId}
        ref={dialogRef}
        className="admin-media-preview-dialog"
        onClose={() => setPreview(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setPreview(null);
        }}
      >
        {preview ? (
          <div className="admin-media-preview-dialog-inner">
            <p className="admin-media-preview-dialog-title">
              {preview.name || who}
            </p>
            {preview.title?.trim() ? (
              <p className="tiny public-emoticon-dialog-subtitle">
                {preview.title.trim()}
              </p>
            ) : null}
            {previewSrc ? (
              isMotionEmoticon(preview) && !isGifEmoticon(preview) ? (
                <video
                  src={previewSrc}
                  controls
                  playsInline
                  className="admin-media-preview-dialog-media public-emoticon-dialog-media"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={emoticonDisplayUrl(previewSrc)}
                  alt={preview.name || who}
                  className="admin-media-preview-dialog-media public-emoticon-dialog-media"
                />
              )
            ) : null}
            <button
              type="button"
              className="btn btn-soft"
              onClick={() => setPreview(null)}
            >
              닫기
            </button>
          </div>
        ) : null}
      </dialog>
    </section>
  );
}
