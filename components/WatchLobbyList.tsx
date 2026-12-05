"use client";

import { useEffect, useRef, useState } from "react";
import { WatchYoutubeCapture } from "@/components/WatchYoutubeCapture";
import {
  buildYoutubePlayQueueUrl,
  hasPlayableYoutubeUrl,
  isWatchGuestAllowed,
  isWatchSubscribeGuide,
  openYoutubePlayQueue,
  syncWatchMediaWithServer,
  watchSlotLabel,
  type WatchItem,
} from "@/lib/watch-media";
import { useParentLoggedIn } from "@/lib/parent-auth-browser";
import Link from "next/link";
import {
  orderWatchItemsForResume,
  readWatchResume,
  writeWatchResume,
} from "@/lib/watch-resume";

export function WatchLobbyList() {
  const [items, setItems] = useState<WatchItem[]>([]);
  const [resumeId, setResumeId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const resumeRowRef = useRef<HTMLLIElement | null>(null);
  const { ready: authReady, loggedIn } = useParentLoggedIn();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await syncWatchMediaWithServer();
        if (!cancelled) setItems(list);
      } catch {
        if (!cancelled) setItems([]);
      } finally {
        if (!cancelled) {
          setResumeId(readWatchResume()?.lastOpenedId ?? null);
          setReady(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const ordered = orderWatchItemsForResume(items, resumeId);

  useEffect(() => {
    if (!ready || !resumeId || ordered.length === 0) return;
    resumeRowRef.current?.scrollIntoView({
      block: "nearest",
      behavior: "smooth",
    });
  }, [ready, resumeId, ordered.length]);

  if (!ready) {
    return <p className="muted">영상을 불러오는 중이에요…</p>;
  }

  if (items.length === 0) {
    return (
      <section className="panel watch-empty-panel" aria-live="polite">
        <h2 className="section-title">아직 볼 영상이 없어요</h2>
        <p className="muted">
          사장님이 영상보기 방에 넣어 주시면, 여기에 나와요.
        </p>
        <p className="muted tiny">다른 방에 있는 영상은 여기 안 보여요.</p>
      </section>
    );
  }

  const markOpened = (id: string) => {
    writeWatchResume(id);
    setResumeId(id);
  };

  return (
    <>
      <ul className="ep-list" aria-label="영상 목록">
        {ordered.map(({ item, isResume }) => {
          const isGuide = isWatchSubscribeGuide(item);
          const guestOk = isWatchGuestAllowed(item);
          const needsLogin = authReady && !loggedIn && !guestOk;
          const queueUrl = needsLogin
            ? null
            : buildYoutubePlayQueueUrl(items, item.id, { loggedIn });
          const canPlay = Boolean(
            queueUrl && hasPlayableYoutubeUrl(item.youtubeUrl),
          );
          const slot = watchSlotLabel(item);
          const loginNext = `/parent-login?next=${encodeURIComponent(
            `/watch/${encodeURIComponent(item.id)}`,
          )}`;
          return (
            <li
              key={item.id}
              className={`ep-row${isResume ? " is-resume" : ""}${isGuide ? " is-subscribe-guide" : ""}${needsLogin ? " is-login-locked" : ""}`}
              ref={isResume ? resumeRowRef : undefined}
            >
              <div className="ep-meta">
                <div className="ep-head">
                  <span className="ep-num">{slot}</span>
                  {isResume ? (
                    <span className="resume-mark" aria-label="이어볼 영상">
                      <span className="resume-signal" aria-hidden="true" />
                      <span className="badge badge-resume">이어볼 영상</span>
                    </span>
                  ) : (
                    <span
                      className={`badge ${needsLogin ? "badge-locked" : "badge-free"}`}
                    >
                      {needsLogin
                        ? "로그인"
                        : isGuide
                          ? "고정"
                          : item.lang === "en"
                            ? "영어"
                            : "한국어"}
                    </span>
                  )}
                </div>
                <strong className="ep-title" title={item.title}>
                  {item.title}
                </strong>
                {needsLogin ? (
                  <p className="muted tiny" role="status">
                    43번·안내 영상까지는 로그인 없이 볼 수 있어요. 이 편부터는
                    로그인이 필요해요.
                  </p>
                ) : !canPlay && !isGuide ? (
                  <p className="muted tiny" role="status">
                    유튜브 주소 없음
                  </p>
                ) : null}
              </div>
              <div className="ep-actions">
                {needsLogin ? (
                  <Link className="btn btn-primary" href={loginNext}>
                    로그인 후 보기
                  </Link>
                ) : canPlay && queueUrl ? (
                  <a
                    className="btn btn-primary"
                    href={queueUrl}
                    onClick={(e) => {
                      e.preventDefault();
                      markOpened(item.id);
                      openYoutubePlayQueue(queueUrl);
                    }}
                  >
                    유튜브에서 보기
                  </a>
                ) : isGuide ? (
                  <Link
                    className="btn btn-primary"
                    href={`/watch/${encodeURIComponent(item.id)}`}
                    onClick={() => markOpened(item.id)}
                  >
                    안에서 보기
                  </Link>
                ) : (
                  <span
                    className="btn btn-soft is-disabled"
                    aria-disabled="true"
                    title="유튜브 주소가 아직 없어요"
                  >
                    유튜브 주소 없음
                  </span>
                )}
                {!needsLogin ? (
                  <WatchYoutubeCapture youtubeUrl={item.youtubeUrl} />
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="muted tiny" role="note">
        유튜브에서 「다음 동영상 자동재생」을 켜 두면 다음 편도 이어서 나와요.
        로그인 없이 볼 때는 43번과 안내 영상까지만 이어져요.
      </p>
    </>
  );
}
