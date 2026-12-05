import Link from "next/link";
import { EmoticonCheckoutPanel } from "@/components/EmoticonCheckoutPanel";
import { EmoticonGiftPanel } from "@/components/EmoticonGiftPanel";
import { PublicEmoticonGallery } from "@/components/PublicEmoticonGallery";
import { SiteShell } from "@/components/SiteShell";
import {
  fetchMemberById,
  isEmoticonAccessActive,
  isEmoticonOnlyPaid,
  isMemberSubscriptionActive,
} from "@/lib/members-billing";
import { getParentSession } from "@/lib/parent-auth-server";
import { requireParentPage } from "@/lib/require-parent-page";
import {
  EMOTICON_MONTHLY_DISPLAY_KRW,
  EMOTICON_YEARLY_DISPLAY_KRW,
  isEmoticonCheckoutConfigured,
} from "@/lib/stripe-config";

export const dynamic = "force-dynamic";

type Props = {
  searchParams?: Promise<{ pay?: string; session_id?: string }>;
};

function formatUntilLabel(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return null;
  try {
    return new Date(ms).toLocaleDateString("ko-KR", {
      timeZone: "Australia/Sydney",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return null;
  }
}

export default async function EmoticonsPage({ searchParams }: Props) {
  await requireParentPage("/emoticons");
  const params = (await searchParams) ?? {};
  const pay = typeof params.pay === "string" ? params.pay : null;
  const parent = await getParentSession();
  const member = parent ? await fetchMemberById(parent.id) : null;
  const videoSubscribed = isMemberSubscriptionActive(member);
  const emoticonPaid = !videoSubscribed && isEmoticonOnlyPaid(member);
  const canUseEmoticons = isEmoticonAccessActive(member);
  const checkoutReady = isEmoticonCheckoutConfigured();
  const monthlyLabel = `${EMOTICON_MONTHLY_DISPLAY_KRW.toLocaleString("ko-KR")}원`;
  const yearlyLabel = `${EMOTICON_YEARLY_DISPLAY_KRW.toLocaleString("ko-KR")}원`;

  return (
    <SiteShell title="이모티콘">
      <section className="panel stub-card">
        <p className="eyebrow">부모용</p>
        <h1 className="section-title">이모티콘 이용</h1>
        <p>
          정기 구독(영상) 중이면 구독 기간 동안 이모티콘은{" "}
          <strong>무료</strong>예요. 구독 없이 이모티콘만 쓰려면 월{" "}
          {monthlyLabel} 또는 년 {yearlyLabel}이에요.
        </p>
        {pay === "success" ? (
          <p className="status-box status-box-info tiny" role="status">
            결제가 끝났어요. 이용 반영까지 잠시 걸릴 수 있어요.
          </p>
        ) : null}
        {pay === "cancel" ? (
          <p className="status-box status-box-warn tiny" role="status">
            결제를 취소했어요. 언제든 다시 시작할 수 있어요.
          </p>
        ) : null}
        <EmoticonCheckoutPanel
          checkoutReady={checkoutReady}
          parentLoggedIn={Boolean(parent)}
          videoSubscribed={videoSubscribed}
          emoticonPaid={Boolean(emoticonPaid)}
          monthlyLabel={monthlyLabel}
          yearlyLabel={yearlyLabel}
          emoticonUntilLabel={formatUntilLabel(member?.emoticon_paid_until)}
        />
      </section>

      <section className="panel stub-card">
        <EmoticonGiftPanel
          checkoutReady={checkoutReady}
          parentLoggedIn={Boolean(parent)}
          monthlyLabel={monthlyLabel}
          yearlyLabel={yearlyLabel}
        />
      </section>

      <PublicEmoticonGallery canUse={canUseEmoticons} />

      <Link className="btn btn-soft btn-wide" href="/">
        거실로 돌아가기
      </Link>
    </SiteShell>
  );
}
