import Link from "next/link";
import { GoodsBuyPanel } from "@/components/GoodsBuyPanel";
import { RoomVisitMark } from "@/components/RoomVisitMark";
import { SiteShell } from "@/components/SiteShell";
import {
  fetchMemberById,
  isMemberSubscriptionActive,
} from "@/lib/members-billing";
import { getParentSession } from "@/lib/parent-auth-server";
import { shopsRoomAccess } from "@/lib/shops-room-access";

export const dynamic = "force-dynamic";

const GOODS = [
  { id: "doll", name: "봄이콩이 인형", note: "캐릭터 인형" },
  { id: "tee", name: "로고 티셔츠", note: "공식 로고 부착" },
  { id: "bag", name: "가방", note: "로고·캐릭터" },
  { id: "hat", name: "모자 / 비니", note: "로고 부착" },
  { id: "socks", name: "양말", note: "캐릭터 굿즈" },
  { id: "sticker", name: "스티커", note: "로고·얼굴" },
] as const;

/** 구독한 사람만 기존 굿즈를 봄. 아니면 구독하기로 안내 */
export default async function BomkongGoodsPage() {
  const access = await shopsRoomAccess();
  if (!access.open) {
    return (
      <SiteShell title="봄이콩이 상품">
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

  const parent = await getParentSession();
  const member = parent ? await fetchMemberById(parent.id) : null;
  const subscribed = access.boss || isMemberSubscriptionActive(member);

  if (!subscribed) {
    return (
      <SiteShell title="봄이콩이 상품">
        <RoomVisitMark room="shops" />
        <section className="panel stub-card">
          <p className="eyebrow">구독</p>
          <h1 className="section-title">구독하시면 상품을 볼 수 있어요</h1>
          <p className="muted">
            인형, 옷, 가방 같은 봄이콩이 상품은 구독 중인 분만 볼 수 있어요.
          </p>
          <Link className="btn btn-primary btn-wide" href="/subscribe">
            구독하기
          </Link>
        </section>
        <Link className="btn btn-soft btn-wide" href="/shops">
          상품 방으로 돌아가기
        </Link>
      </SiteShell>
    );
  }

  return (
    <SiteShell title="봄이콩이 상품">
      <RoomVisitMark room="shops" />
      <section className="panel stub-card">
        <p className="eyebrow">캐릭터 상품</p>
        <h1 className="section-title">봄이콩이 굿즈</h1>
        <p className="muted">
          인형·옷·가방 등 캐릭터 상품 자리예요. 결제·재고·계정은 아직 없어서
          지금은 상태만 보여 줘요. 가짜로 「결제 완료」라고 하지 않아요.
        </p>
      </section>

      <ul className="goods-list">
        {GOODS.map((item) => (
          <li key={item.id} className="panel goods-item">
            <div>
              <h2 className="goods-name">{item.name}</h2>
              <p className="muted tiny">{item.note}</p>
            </div>
            <GoodsBuyPanel goodsName={item.name} />
          </li>
        ))}
      </ul>

      <Link className="btn btn-soft btn-wide" href="/shops">
        상품 방으로 돌아가기
      </Link>
    </SiteShell>
  );
}
