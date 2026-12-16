"use client";

import { useEffect } from "react";
import { markRoomVisit } from "@/app/room-visit-action";
import type { RoomVisitRoom } from "@/lib/room-visit-counts";

/** 방이 열리면 들어온 사람을 한 번 적는다. 화면에는 아무것도 안 보인다. */
export function RoomVisitMark({ room }: { room: RoomVisitRoom }) {
  useEffect(() => {
    void markRoomVisit(room);
  }, [room]);
  return null;
}
