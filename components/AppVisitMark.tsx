"use client";

import { useEffect } from "react";
import { markAppVisit } from "@/app/room-visit-action";

/** 로그인한 회원이 앱을 열면 하루에 한 번 방문을 적는다. 화면에는 아무것도 안 보인다. */
export function AppVisitMark() {
  useEffect(() => {
    void markAppVisit();
  }, []);
  return null;
}
