import Link from "next/link";
import { SiteShell } from "@/components/SiteShell";
import { GoodsBuyPanel } from "@/components/GoodsBuyPanel";
import { MagneticLetterGoodsPanel } from "@/components/MagneticLetterGoodsPanel";
import { PeppaEnglishBooksPanel } from "@/components/PeppaEnglishBooksPanel";
import { TulipSoundBookPanel } from "@/components/TulipSoundBookPanel";
import { NapBlanketPanel } from "@/components/NapBlanketPanel";

export const dynamic = "force-dynamic";

/** 쿠팡 파트너스 소개 링크 (지인 계정) */
const COUPANG_PARTNERS_HOME_URL = "https://link.coupang.com/a/jn95WptSvI";

const GOODS = [
  { id: "doll", name: "봄이콩이 인형", note: "캐릭터 인형" },
  { id: "tee", name: "로고 티셔츠", note: "공식 로고 부착" },
  { id: "bag", name: "가방", note: "로고·캐릭터" },
  { id: "hat", name: "모자 / 비니", note: "로고 부착" },
  { id: "socks", name: "양말", note: "캐릭터 굿즈" },
  { id: "sticker", name: "스티커", note: "로고·얼굴" },
] as const;

/** 쿠팡 소개는 로그인 없이 열림 */
export default async function GoodsPage() {
  return (
    <SiteShell title="상품">
      <section className="panel stub-card">
        <a
          className="btn btn-primary btn-wide"
          href={COUPANG_PARTNERS_HOME_URL}
          target="_blank"
          rel="noopener noreferrer sponsored"
        >
          쿠팡 상품 보기
        </a>
        <p className="tiny muted center-text">
          쿠팡 파트너스 활동을 통해 일정액의 수수료를 제공받을 수 있습니다.
        </p>
      </section>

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

      <MagneticLetterGoodsPanel />
      <PeppaEnglishBooksPanel />
      <TulipSoundBookPanel />
      <NapBlanketPanel />

      <Link className="btn btn-soft btn-wide" href="/">
        거실로 돌아가기
      </Link>
    </SiteShell>
  );
}
