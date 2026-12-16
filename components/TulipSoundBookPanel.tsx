"use client";

import { useState } from "react";
import { GuardianGate } from "@/components/GuardianGate";

const TULIP_PRODUCT = {
  ageLabel: "0~4세 · 국민 육아템 아기 동요",
  productName:
    "스마트베어 튤립 사운드북 분홍이 3종 + 실리콘 커버 세트 (예쁜아기동요·아기동요세상·아기똑똑동요)",
  coupangUrl: "https://link.coupang.com/a/jpFoaPoOjs",
};

export function TulipSoundBookPanel() {
  const [open, setOpen] = useState(false);

  return (
    <section
      className="panel magnetic-letter-section"
      aria-labelledby="tulip-sound-book-title"
    >
      <p className="eyebrow">사운드북 · 아기 동요</p>
      <h2 id="tulip-sound-book-title" className="section-title">
        튤립 사운드북 분홍이 3권 세트
      </h2>
      <p className="magnetic-letter-disclosure" role="note">
        이 게시물은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를
        제공받습니다.
      </p>

      <ul className="magnetic-letter-list">
        <li className="magnetic-letter-card">
          <p className="magnetic-letter-age">{TULIP_PRODUCT.ageLabel}</p>
          <h3 className="magnetic-letter-product">
            {TULIP_PRODUCT.productName}
          </h3>
          <button
            type="button"
            className="btn btn-primary btn-wide magnetic-letter-buy"
            onClick={() => setOpen(true)}
          >
            쿠팡에서 가격 확인하기
          </button>
        </li>
      </ul>

      <GuardianGate
        open={open}
        title="튤립 사운드북 · 보호자 확인"
        onCancel={() => setOpen(false)}
        onConfirm={() => {
          setOpen(false);
          window.open(TULIP_PRODUCT.coupangUrl, "_blank", "noopener,noreferrer");
        }}
        confirmLabel="보호자 확인 · 쿠팡으로"
      >
        <p>
          아이 혼자 외부 쇼핑몰로 나가지 않도록, 보호자가 확인한 뒤에만
          쿠팡 상품 페이지를 열어요.
        </p>
        <p className="muted tiny">
          확인하면 새 창에서 해당 상품 링크로 이동합니다. 쿠팡 홈이 아니라
          고른 상품 페이지예요.
        </p>
      </GuardianGate>
    </section>
  );
}
