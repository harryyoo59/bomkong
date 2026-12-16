import Link from "next/link";
import { SiteShell } from "@/components/SiteShell";

export const dynamic = "force-dynamic";

const OTHER_SHOPS = [
  "다른 쇼핑몰 1",
  "다른 쇼핑몰 2",
  "다른 쇼핑몰 3",
  "다른 쇼핑몰 4",
  "다른 쇼핑몰 5",
  "다른 쇼핑몰 6",
] as const;

/** 3번 방. 로그인 없이 들어옴. 봄이콩이 상품만 구독 확인 */
export default function ShopsPage() {
  return (
    <SiteShell title="상품">
      <section className="panel stub-card">
        <p className="eyebrow">쇼핑몰</p>
        <h1 className="section-title">상품 둘러보기</h1>
        <ul className="goods-group-list">
          <li>
            <Link className="btn btn-primary btn-wide" href="/shops/bomkong">
              봄이콩이 상품 구매하기
            </Link>
          </li>
          {OTHER_SHOPS.map((label) => (
            <li key={label}>
              <button type="button" className="btn btn-shop btn-wide" disabled>
                {label}
              </button>
            </li>
          ))}
        </ul>
        <p className="tiny muted center-text">
          다른 쇼핑몰 여섯 곳은 주소만 나중에 연결해요.
        </p>
      </section>
      <Link className="btn btn-soft btn-wide" href="/">
        거실로 돌아가기
      </Link>
    </SiteShell>
  );
}
