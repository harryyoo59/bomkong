"use client";

import { useEffect } from "react";
import { markCoupangCategoryVisit } from "@/app/room-visit-action";

/** 쿠팡 상품 카테고리·하위 코너가 열리면 들어온 사람을 한 번 적는다. 화면에는 아무것도 안 보인다. */
export function CoupangCategoryVisitMark({ category }: { category: string }) {
  useEffect(() => {
    void markCoupangCategoryVisit(category);
  }, [category]);
  return null;
}
