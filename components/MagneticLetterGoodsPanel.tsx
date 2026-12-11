"use client";

import { useState } from "react";
import { GuardianGate } from "@/components/GuardianGate";

type MagneticLetterProduct = {
  id: string;
  ageLabel: string;
  productName: string;
  coupangUrl: string;
};

const MAGNETIC_LETTER_PRODUCTS: MagneticLetterProduct[] = [
  {
    id: "age-3-4",
    ageLabel: "3~4세 · 숫자 감각 익히기",
    productName: "마이리틀타이거 한글 숫자 자석 놀이 가방, 혼합색상, 1개",
    coupangUrl: "https://link.coupang.com/a/jpkBOAuTw4",
  },
  {
    id: "age-4-5",
    ageLabel: "4~5세 · 한글 자음·모음과 친해지기",
    productName: "자석글자 세종 한글, 1개, 78피스",
    coupangUrl: "https://link.coupang.com/a/jpkFsxGvBY",
  },
  {
    id: "age-5-6",
    ageLabel: "5~6세 · 한글 글자 조합하기",
    productName:
      "리드앤플레이 한글떼기 5세 6세 7세 가르치기 자석글자 한글교구 빨간색 자음 + 파란색 모음 세트, 1세트, 154피스",
    coupangUrl: "https://link.coupang.com/a/jpkJVkQ7yu",
  },
  {
    id: "age-6-7",
    ageLabel: "6~7세 · 영어 알파벳 익히기",
    productName:
      "리틀빈 자석글자 한글교구 세이펜호환 4세 5세 6세 7세 유아 한글공부 입학전 학습 EVA KC인증, 4개, 145피스",
    coupangUrl: "https://link.coupang.com/a/jpkOpMirRs",
  },
];

export function MagneticLetterGoodsPanel() {
  const [openId, setOpenId] = useState<string | null>(null);
  const openItem =
    MAGNETIC_LETTER_PRODUCTS.find((item) => item.id === openId) ?? null;

  return (
    <section className="panel magnetic-letter-section" aria-labelledby="magnetic-letter-title">
      <p className="eyebrow">교구 · 자석 글자</p>
      <h2 id="magnetic-letter-title" className="section-title">
        연령별 자석 글자 교구
      </h2>
      <p className="magnetic-letter-disclosure" role="note">
        이 게시물은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를
        제공받습니다.
      </p>

      <ul className="magnetic-letter-list">
        {MAGNETIC_LETTER_PRODUCTS.map((item) => (
          <li key={item.id} className="magnetic-letter-card">
            <p className="magnetic-letter-age">{item.ageLabel}</p>
            <h3 className="magnetic-letter-product">{item.productName}</h3>
            <button
              type="button"
              className="btn btn-primary btn-wide magnetic-letter-buy"
              onClick={() => setOpenId(item.id)}
            >
              쿠팡에서 가격 확인하기
            </button>
          </li>
        ))}
      </ul>

      <GuardianGate
        open={Boolean(openItem)}
        title={
          openItem
            ? `${openItem.ageLabel} · 보호자 확인`
            : "보호자 확인"
        }
        onCancel={() => setOpenId(null)}
        onConfirm={() => {
          const url = openItem?.coupangUrl?.trim() || "";
          setOpenId(null);
          if (!url) return;
          window.open(url, "_blank", "noopener,noreferrer");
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
