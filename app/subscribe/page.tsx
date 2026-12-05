import Link from "next/link";
import { loadSubscriptionManageInfoAction } from "@/app/subscribe/actions";
import { SiteShell } from "@/components/SiteShell";
import { SubscribeCheckoutPanel } from "@/components/SubscribeCheckoutPanel";
import {
  fetchMemberById,
  isMemberSubscriptionActive,
} from "@/lib/members-billing";
import { getParentSession } from "@/lib/parent-auth-server";
import { requireParentPage } from "@/lib/require-parent-page";
import {
  isStripeCheckoutConfigured,
  STRIPE_MONTHLY_DISPLAY_KRW,
} from "@/lib/stripe-config";
import { fetchWatchItemsFromServer } from "@/lib/watch-server";
import { isWatchSubscribeGuide } from "@/lib/watch-media";

export const dynamic = "force-dynamic";

type Props = {
  searchParams?: Promise<{ pay?: string; session_id?: string }>;
};

/** 영상보기 0번(안내·오픈) 칸 — 맛보기는 여기서부터 */
async function findWatchZeroGuideId(): Promise<string | null> {
  try {
    const items = await fetchWatchItemsFromServer();
    const zeroKo = items.find(
      (it) =>
        it.episodeNumber === 0 &&
        it.lang === "ko" &&
        !isWatchSubscribeGuide(it),
    );
    if (zeroKo) return zeroKo.id;
    const zeroAny = items.find(
      (it) => it.episodeNumber === 0 && !isWatchSubscribeGuide(it),
    );
    return zeroAny?.id ?? null;
  } catch {
    return null;
  }
}

export default async function SubscribePage({ searchParams }: Props) {
  await requireParentPage("/subscribe");
  const params = (await searchParams) ?? {};
  const pay = typeof params.pay === "string" ? params.pay : null;
  const tasteWatchId = await findWatchZeroGuideId();
  const checkoutReady = isStripeCheckoutConfigured();
  const parent = await getParentSession();
  const member = parent ? await fetchMemberById(parent.id) : null;
  const alreadySubscribed = isMemberSubscriptionActive(member);
  const priceLabel = `${STRIPE_MONTHLY_DISPLAY_KRW.toLocaleString("ko-KR")}원`;
  const manageInfo = alreadySubscribed
    ? await loadSubscriptionManageInfoAction()
    : null;

  return (
    <SiteShell title="정기 구독">
      <section className="panel stub-card">
        <p className="eyebrow">부모용</p>
        <h1 className="section-title">왜 사이트에서 구독하나요?</h1>
        <p>
          유튜브는 관심은 끌지만, 알고리즘 때문에 봄이콩이만 이어서 보기
          어려워요. 사이트에서는 1~43편은 맛보기로 볼 수 있고, 구독하면{" "}
          <strong>44편부터 한국어 영상</strong>을 이어서 보며{" "}
          <strong>그 편의 영어 단어</strong>도 배워요. (영어 전체 편은 43편까지예요.)
        </p>
      </section>

      <section className="panel">
        <h2 className="section-title">유튜브와 사이트</h2>
        <div className="compare-grid">
          <div className="compare-card">
            <p className="compare-label">유튜브</p>
            <ul className="mini-list tight">
              <li>관심 끌기 · 숏츠</li>
              <li>다음에 다른 영상이 섞여요</li>
            </ul>
          </div>
          <div className="compare-card compare-card-on">
            <p className="compare-label">이 사이트</p>
            <ul className="mini-list tight">
              <li>한국어 영상 + 영어 단어</li>
              <li>봄이콩이만 이어서</li>
            </ul>
          </div>
        </div>
        <p className="muted tiny compare-foot">
          44편부터는 한국어 버전만 나와요. 한 편마다 영어 단어 하나를 배워요.
        </p>
      </section>

      <section className="panel stub-card">
        <h2 className="section-title">요금</h2>
        <div className="price-box">
          <p className="eyebrow">봄콩 월 정기구독</p>
          <p className="price-big">
            {checkoutReady ? `월 ${priceLabel}` : "준비 중"}
          </p>
          <p className="muted">
            {checkoutReady
              ? "매월 자동으로 이어져요. 결제는 부모(보호자)만 할 수 있어요."
              : "결제 연결 설정이 끝나면 여기서 구독할 수 있어요."}
          </p>
        </div>
        <ul className="benefit-list">
          <li>44편부터 한국어 영상 + 영어 단어 배우기</li>
          <li>유튜브보다 봄이콩이만 이어서 보기</li>
          <li>구독하면 44편부터 계속 볼 수 있어요</li>
        </ul>

        {pay === "success" ? (
          <p className="status-box status-box-info tiny" role="status">
            결제가 끝났어요. 구독 반영까지 잠시 걸릴 수 있어요.
          </p>
        ) : null}
        {pay === "cancel" ? (
          <p className="status-box status-box-warn tiny" role="status">
            결제를 취소했어요. 언제든 다시 시작할 수 있어요.
          </p>
        ) : null}

        <SubscribeCheckoutPanel
          checkoutReady={checkoutReady}
          parentLoggedIn={Boolean(parent)}
          alreadySubscribed={alreadySubscribed}
          priceLabel={priceLabel}
          cancelAtPeriodEnd={manageInfo?.cancelAtPeriodEnd ?? false}
          paidUntilLabel={manageInfo?.paidUntilLabel ?? null}
        />

        {tasteWatchId ? (
          <Link
            className="btn btn-soft btn-wide"
            href={`/watch/${encodeURIComponent(tasteWatchId)}`}
          >
            먼저 맛보기 · 0 안내
          </Link>
        ) : (
          <Link className="btn btn-soft btn-wide" href="/episodes">
            먼저 맛보기 · 편 목록
          </Link>
        )}
      </section>
    </SiteShell>
  );
}
