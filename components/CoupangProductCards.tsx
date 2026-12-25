"use client";

import { markCoupangProductClick } from "@/app/room-visit-action";
import {
  COUPANG_GROUP_FIND_NOTICE,
  COUPANG_PARTNERS_DISCLOSURE,
  type CoupangGoodsProduct,
} from "@/lib/coupang-goods";

export function CoupangProductCards({
  products,
  adminClickCounts,
}: {
  products: CoupangGoodsProduct[];
  /** 관리자일 때만 서버에서 내려오는 클릭수. 손님에게는 undefined. */
  adminClickCounts?: {
    yesterday: Record<string, number>;
    /** 누적 조회가 아직 안 되면 null이라 어제 숫자만 표시한다. */
    total: Record<string, number> | null;
  };
}) {
  if (products.length === 0) {
    return <p className="muted">아직 이 칸에 올린 상품이 없어요.</p>;
  }

  return (
    <>
      <p className="muted coupang-overseas-notice" role="note">
        {COUPANG_GROUP_FIND_NOTICE}
      </p>
      <p className="magnetic-letter-disclosure" role="note">
        {COUPANG_PARTNERS_DISCLOSURE}
      </p>
      <ul className="magnetic-letter-list">
        {products.map((item) => (
          <li key={item.id} className="magnetic-letter-card">
            {item.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className="magnetic-letter-image"
                src={item.imageUrl}
                alt={item.productName}
                loading="lazy"
              />
            ) : (
              <div className="magnetic-letter-image magnetic-letter-image-empty" aria-hidden="true">
                상품 그림 준비 중
              </div>
            )}
            <p className="magnetic-letter-age">{item.ageLabel}</p>
            <h3 className="magnetic-letter-product">{item.productName}</h3>
            <button
              type="button"
              className="btn btn-room btn-room-main btn-wide"
              onClick={() => {
                void markCoupangProductClick(item.id);
                const url = item.coupangUrl?.trim() || "";
                if (!url) return;
                window.open(url, "_blank", "noopener,noreferrer");
              }}
            >
              이 상품
              <br />
              보러가기
            </button>
            {adminClickCounts ? (
              <p className="muted tiny center-text">
                {adminClickCounts.total
                  ? `관리자 · 누적 ${adminClickCounts.total[item.id] ?? 0} / 어제 ${adminClickCounts.yesterday[item.id] ?? 0}`
                  : `관리자 · 어제 클릭 ${adminClickCounts.yesterday[item.id] ?? 0}`}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </>
  );
}
