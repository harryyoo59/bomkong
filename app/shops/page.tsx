import Link from "next/link";
import { RoomVisitMark } from "@/components/RoomVisitMark";
import { ShopButtonLink } from "@/components/ShopButtonLink";
import { SiteShell } from "@/components/SiteShell";
import type { ShopButtonKey } from "@/lib/shop-button-visits";
import { shopsRoomAccess } from "@/lib/shops-room-access";

export const dynamic = "force-dynamic";

/** 큰 가게는 사장님 구매 주소. 단추 이름에는 중간 업체 이름을 적지 않음 */
const OTHER_SHOPS: {
  key: ShopButtonKey;
  label: string;
  href?: string;
  tone: string;
  /** 있으면 연결 안 하고 안내만 보여 줌 */
  pendingNote?: string;
}[] = [
  {
    key: "naver",
    label: "네이버 쇼핑 커넥트",
    tone: "btn-mall-naver",
    pendingNote: "지금 연결 작업 중이에요",
  },
  {
    key: "olive",
    label: "올리브영 쇼핑 큐레이터",
    tone: "btn-mall-olive",
    pendingNote: "지금 연결 작업 중이에요",
  },
  {
    key: "zigzag",
    label: "지그재그",
    href: "https://s.zigzag.kr/abr/9d2RCpGwHw",
    tone: "btn-mall-zigzag",
  },
  {
    key: "ohouse",
    label: "오늘의집 큐레이터",
    tone: "btn-mall-ohouse",
    pendingNote: "지금 연결 작업 중이에요",
  },
  {
    key: "gmarket",
    label: "지마켓",
    href: "https://bitl.bz/Z7xjS2",
    tone: "btn-mall-adpick",
  },
  {
    key: "st11",
    label: "11번가",
    href: "https://bitl.bz/64Rda9",
    tone: "btn-mall-adpick",
  },
  {
    key: "ssg",
    label: "SSG",
    href: "https://bitl.bz/aESuW8",
    tone: "btn-mall-adpick",
  },
  {
    key: "cj",
    label: "CJ온스타일",
    href: "https://bitl.bz/IsUkWo",
    tone: "btn-mall-adpick",
  },
  {
    key: "lotte",
    label: "롯데홈쇼핑",
    href: "https://bitl.bz/vr7nPz",
    tone: "btn-mall-adpick",
  },
  {
    key: "gs",
    label: "GS샵",
    href: "https://bitl.bz/ODJiJU",
    tone: "btn-mall-adpick",
  },
  {
    key: "himart",
    label: "하이마트",
    href: "https://bitl.bz/Oh5WFB",
    tone: "btn-mall-adpick",
  },
  {
    key: "clio",
    label: "클리오",
    href: "https://bitl.bz/lTzW7B",
    tone: "btn-mall-adpick",
  },
  {
    key: "pulmuone",
    label: "풀무원",
    href: "https://bitl.bz/Xbn7jz",
    tone: "btn-mall-adpick",
  },
  {
    key: "linkprice",
    label: "링크프라이스",
    href: "https://www.linkprice.com",
    tone: "btn-mall-linkprice",
  },
];

/** 3번 방. 손님은 닫아 두고, 사장님만 들어감 */
export default async function ShopsPage() {
  const access = await shopsRoomAccess();
  if (!access.open) {
    return (
      <SiteShell title="상품">
        <section className="panel stub-card">
          <p className="eyebrow">준비 중</p>
          <h1 className="section-title">아직 열리지 않았어요</h1>
          <p className="muted">
            상품 구매 방은 준비가 끝나면 열어요. 지금은 들어갈 수 없어요.
          </p>
        </section>
        <Link className="btn btn-soft btn-wide" href="/">
          거실로 돌아가기
        </Link>
      </SiteShell>
    );
  }

  return (
    <SiteShell title="상품">
      <RoomVisitMark room="shops" />
      <section className="panel stub-card">
        <p className="eyebrow">쇼핑몰</p>
        <h1 className="section-title">상품 둘러보기</h1>
        <p className="muted">
          외국에서는 지마켓, 11번가, SSG, CJ온스타일, 롯데홈쇼핑, GS샵,
          하이마트, 클리오, 풀무원, 올리브영, 지그재그, 오늘의집에서 구매할 수
          없어요. 한국에서만 살 수 있습니다.
        </p>
        <ul className="goods-group-list">
          <li>
            <ShopButtonLink
              button="bomkong"
              className="btn btn-primary btn-wide"
              href="/shops/bomkong"
            >
              봄이콩이 상품 구매하기
            </ShopButtonLink>
          </li>
          {OTHER_SHOPS.map((shop) => (
            <li key={shop.label}>
              {shop.pendingNote ? (
                <span
                  className={`btn btn-wide btn-mall-pending ${shop.tone}`}
                  role="status"
                  aria-disabled="true"
                >
                  {shop.label}
                  <span className="btn-mall-pending-note">
                    {shop.pendingNote}
                  </span>
                </span>
              ) : shop.href ? (
                <ShopButtonLink
                  button={shop.key}
                  className={`btn btn-wide ${shop.tone}`}
                  href={shop.href}
                  external
                >
                  {shop.label}
                </ShopButtonLink>
              ) : (
                <span className={`btn btn-wide is-disabled ${shop.tone}`}>
                  {shop.label}
                </span>
              )}
            </li>
          ))}
        </ul>
        <p className="tiny muted center-text">
          지마켓, 11번가, SSG, CJ온스타일, 롯데홈쇼핑, GS샵, 하이마트, 클리오,
          풀무원으로 들어가면, 그 가게에서 팔린 상품의 일정 금액을 받을 수
          있어요. 다른 가게는 아직 가게 첫 화면으로 들어가요.
        </p>
      </section>
      <Link className="btn btn-soft btn-wide" href="/">
        거실로 돌아가기
      </Link>
    </SiteShell>
  );
}
