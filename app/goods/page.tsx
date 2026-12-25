import Link from "next/link";
import { RoomVisitMark } from "@/components/RoomVisitMark";
import { SiteShell } from "@/components/SiteShell";
import {
  COUPANG_GOODS_GROUPS,
  COUPANG_OVERSEAS_NOTICE,
  COUPANG_PARTNERS_DISCLOSURE,
  COUPANG_PARTNERS_HOME_URL,
} from "@/lib/coupang-goods";

export const dynamic = "force-dynamic";

const GROUP_TONES = [
  "btn-room-yellow",
  "btn-room-green",
  "btn-room-blue",
  "btn-room-pink",
  "btn-room-lilac",
  "btn-room-yellow",
] as const;

/** 쿠팡 소개는 로그인 없이 열림 */
export default async function GoodsPage() {
  return (
    <SiteShell title="상품">
      <RoomVisitMark room="coupang" />
      <section className="panel stub-card">
        <a
          className="btn btn-room btn-room-main btn-wide"
          href={COUPANG_PARTNERS_HOME_URL}
          target="_blank"
          rel="noopener noreferrer sponsored"
        >
          쿠팡 상품 보기
        </a>
        <p className="muted center-text coupang-overseas-notice">
          {COUPANG_OVERSEAS_NOTICE}
        </p>
        <p className="tiny muted center-text">{COUPANG_PARTNERS_DISCLOSURE}</p>
      </section>

      <nav className="panel stub-card" aria-label="나이별 상품">
        <ul className="goods-group-list">
          {COUPANG_GOODS_GROUPS.map((group, index) => (
            <li key={group.id}>
              <Link
                className={`btn btn-room btn-wide ${GROUP_TONES[index] ?? "btn-room-blue"}`}
                href={`/goods/${group.id}`}
              >
                {group.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <Link className="btn btn-soft btn-wide" href="/">
        거실로 돌아가기
      </Link>
    </SiteShell>
  );
}
