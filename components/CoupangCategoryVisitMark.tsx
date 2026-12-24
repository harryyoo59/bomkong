"use client";

import { useEffect } from "react";
import { markCoupangCategoryVisit } from "@/app/room-visit-action";

/** 쿠팡 상품 카테고리·하위 코너가 열릴 때마다 입장 횟수를 한 번 더한다. 화면에는 아무것도 안 보인다. */
export function CoupangCategoryVisitMark({ category }: { category: string }) {
  useEffect(() => {
    void markCoupangCategoryVisit(category);
  }, [category]);
  return null;
}
