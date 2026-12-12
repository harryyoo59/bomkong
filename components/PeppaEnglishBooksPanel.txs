"use client";

import { useState } from "react";
import { GuardianGate } from "@/components/GuardianGate";

const PEPPA_PRODUCT = {
  ageLabel: "3~6세 · 엄마표 영어 입문",
  productName:
    "Peppa Pig Favourite Stories: 10 Books Boxed Set (페파피그 영어 그림책 10권 박스 세트, 동방북스)",
  coupangUrl: "https://link.coupang.com/a/jpv7w3Z0OO",
};

export function PeppaEnglishBooksPanel() {
  const [open, setOpen] = useState(false);

  return (
    <section
      className="panel magnetic-letter-section"
      aria-labelledby="peppa-english-books-title"
    >
      <p className="eyebrow">그림책 · 영어 입문</p>
      <h2 id="peppa-english-books-title" className="section-title">
        페파피그 영어 그림책 10권
      </h2>
      <p className="magnetic-letter-disclosure" role="note">
        이 게시물은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를
        제공받습니다.
      </p>

      <ul className="magnetic-letter-list">
        <li className="magnetic-letter-card">
          <p className="magnetic-letter-age">{PEPPA_PRODUCT.ageLabel}</p>
          <h3 className="magnetic-letter-product">
            {PEPPA_PRODUCT.productName}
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
        title="페파피그 영어 그림책 · 보호자 확인"
        onCancel={() => setOpen(false)}
        onConfirm={() => {
          setOpen(false);
          window.open(
            PEPPA_PRODUCT.coupangUrl,
            "_blank",
            "noopener,noreferrer",
          );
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
