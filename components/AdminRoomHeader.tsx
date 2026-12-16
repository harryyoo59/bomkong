"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  getRoomCopy,
  readAdminCopyStore,
  type RoomCopy,
  type RoomKey,
} from "@/lib/admin-copy";

type Props = {
  roomKey: RoomKey;
  /** panel = 방 맨 위 카드 · plain = 우편함처럼 헤더 안 */
  variant?: "panel" | "plain";
  /** 방 이름 바로 옆. 영상보기·원본 보관실의 관리자 버튼 */
  titleAside?: ReactNode;
};

export function AdminRoomHeader({
  roomKey,
  variant = "panel",
  titleAside = null,
}: Props) {
  const [copy, setCopy] = useState<RoomCopy>(() =>
    getRoomCopy(readAdminCopyStore(), roomKey),
  );

  useEffect(() => {
    setCopy(getRoomCopy(readAdminCopyStore(), roomKey));
  }, [roomKey]);

  const body = (
    <>
      <p className="eyebrow">{copy.eyebrow}</p>
      {titleAside ? (
        <div className="admin-room-title-row">
          <h1 className="section-title">{copy.title}</h1>
          {titleAside}
        </div>
      ) : (
        <h1 className="section-title">{copy.title}</h1>
      )}
      {copy.intro.trim() ? <p className="muted">{copy.intro}</p> : null}
    </>
  );

  if (variant === "plain") {
    return <div>{body}</div>;
  }

  return <section className="panel">{body}</section>;
}
