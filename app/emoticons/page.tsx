import Link from "next/link";
import { EmoticonCheckoutPanel } from "@/components/EmoticonCheckoutPanel";
import { EmoticonGiftAccessGate } from "@/components/EmoticonGiftAccessGate";
import { EmoticonGiftKeepAlive } from "@/components/EmoticonGiftKeepAlive";
import { EmoticonGiftLinkCard } from "@/components/EmoticonGiftLinkCard";
import { EmoticonGiftLoggedInReclaim } from "@/components/EmoticonGiftLoggedInReclaim";
import { EmoticonGiftPanel } from "@/components/EmoticonGiftPanel";
import { PublicEmoticonGallery } from "@/components/PublicEmoticonGallery";
import { SiteShell } from "@/components/SiteShell";
import {
  applyEmoticonGiftBilling,
  emoticonGiftShareUrl,
  fetchEmoticonGiftById,
  fetchEmoticonGiftByToken,
  getActiveEmoticonGiftAccess,
  isEmoticonGiftActive,
} from "@/lib/emoticon-gifts";
import {
  fetchMemberById,
  isEmoticonAccessActive,
  isEmoticonOnlyPaid,
  isMemberSubscriptionActive,
} from "@/lib/members-billing";
import { getParentSession } from "@/lib/parent-auth-server";
import { isOperatorParentEmail } from "@/lib/parent-signup-counts";
import {
  EMOTICON_MONTHLY_DISPLAY_KRW,
  EMOTICON_YEARLY_DISPLAY_KRW,
  isEmoticonCheckoutConfigured,
} from "@/lib/stripe-config";
import { getStripe } from "@/lib/stripe-server";

export const dynamic = "force-dynamic";

type Props = {
  searchParams?: Promise<{
    pay?: string;
    session_id?: string;
    gift?: string;
    gt?: string;
  }>;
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

async function resolveGiftShareFromSession(
  sessionId: string,
): Promise<{ url: string; untilLabel: string | null } | null> {
  const stripe = getStripe();
  if (!stripe || !sessionId.trim()) return null;
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId.trim());
    if (String(session.metadata?.kind || "") !== "emoticon_gift") return null;
    const giftId =
      String(session.metadata?.gift_id || "").trim() ||
      String(session.client_reference_id || "").trim();
    if (!giftId) return null;

    // 웹훅이 늦을 때: 결제 성공 화면에서 선물 이용을 바로 열어 둠
    if (session.status === "complete" && session.subscription) {
      try {
        const sub = await stripe.subscriptions.retrieve(
          String(session.subscription),
        );
        const paidUntil = sub.current_period_end
          ? new Date(sub.current_period_end * 1000).toISOString()
          : null;
        await applyEmoticonGiftBilling({
          giftId,
          billingStatus: "paid",
          customerId: session.customer ? String(session.customer) : null,
          subscriptionId: String(sub.id),
          paidUntil,
        });
      } catch (syncErr) {
        console.error("resolveGiftShareFromSession sync", syncErr);
      }
    }

    const gift = await fetchEmoticonGiftById(giftId);
    if (!gift?.token) return null;
    return {
      url: emoticonGiftShareUrl(gift.token),
      untilLabel: formatUntilLabel(gift.paid_until),
    };
  } catch (err) {
    console.error("resolveGiftShareFromSession", err);
    return null;
  }
}

export default async function EmoticonsPage({ searchParams }: Props) {
  const params = (await searchParams) ?? {};
  const pay = typeof params.pay === "string" ? params.pay : null;
  const giftParam = typeof params.gift === "string" ? params.gift : null;
  const sessionId =
    typeof params.session_id === "string" ? params.session_id : null;
  const giftTokenParam =
    typeof params.gt === "string" ? params.gt.trim() : "";

  const parent = await getParentSession();
  const canSendFreeGift = isOperatorParentEmail(parent?.email);
  // 쿠키 + 로그인 계정에 묶인 선물 모두 확인
  const giftAccess = await getActiveEmoticonGiftAccess(parent?.id ?? null);
  const giftNoticeOnly =
    giftParam === "expired" || giftParam === "invalid";

  // 서버 기억이 없어도 폰에 선물 토큰이 있으면 다시 붙일 기회를 줌
  if (!parent && !giftAccess && !giftNoticeOnly) {
    return (
      <SiteShell title="이모티콘">
        <EmoticonGiftKeepAlive />
        <EmoticonGiftAccessGate
          loginHref={`/parent-login?next=${encodeURIComponent("/emoticons")}`}
        />
      </SiteShell>
    );
  }

  const member = parent ? await fetchMemberById(parent.id) : null;
  const videoSubscribed = isMemberSubscriptionActive(member);
  const emoticonPaid = !videoSubscribed && isEmoticonOnlyPaid(member);
  const memberCanUse = isEmoticonAccessActive(member);
  const giftActive =
    Boolean(giftAccess) && isEmoticonGiftActive(giftAccess);
  const canUseEmoticons = memberCanUse || giftActive;
  const checkoutReady = isEmoticonCheckoutConfigured();
  const monthlyLabel = `${EMOTICON_MONTHLY_DISPLAY_KRW.toLocaleString("ko-KR")}원`;
  const yearlyLabel = `${EMOTICON_YEARLY_DISPLAY_KRW.toLocaleString("ko-KR")}원`;
  // 선물로 쓰는 중이면 로그인해도 선물 받은 사람 화면 유지 (구매 화면으로 바꾸지 않음)
  const isGiftGuest = giftActive && !memberCanUse;

  // 선물 보내기 칸: 토큰으로 바로 띄우고, 있으면 기간도 맞춤 (결제 없이 보낸 경우 포함)
  let giftShare: { url: string; untilLabel: string | null } | null = null;
  if (pay === "gift_success" && parent) {
    if (giftTokenParam.length >= 16) {
      let untilLabel: string | null = null;
      try {
        const gift = await fetchEmoticonGiftByToken(giftTokenParam);
        untilLabel = formatUntilLabel(gift?.paid_until);
      } catch {
        untilLabel = null;
      }
      giftShare = {
        url: emoticonGiftShareUrl(giftTokenParam),
        untilLabel,
      };
    }
    if (sessionId) {
      const resolved = await resolveGiftShareFromSession(sessionId);
      if (resolved) giftShare = resolved;
    }
  }

  return (
    <SiteShell title="이모티콘">
      <EmoticonGiftKeepAlive
        token={giftAccess?.token ?? null}
        refreshIfRestored={Boolean(parent) && !canUseEmoticons}
      />
      {parent && !canUseEmoticons ? <EmoticonGiftLoggedInReclaim /> : null}
      {isGiftGuest ? (
        <section className="panel stub-card">
          <p className="eyebrow">선물로 이용 중</p>
          <h1 className="section-title">이모티콘</h1>
          <p>
            지인이 보내 준 선물이에요.{" "}
            {parent
              ? "로그인·로그아웃해도 선물은 그대로 쓸 수 있어요."
              : "로그인 없이 바로 쓸 수 있어요. 로그아웃해도 유지돼요."}
          </p>
          {giftAccess ? (
            <p className="status-box status-box-info tiny" role="status">
              {formatUntilLabel(giftAccess.paid_until)
                ? `이용은 ${formatUntilLabel(giftAccess.paid_until)}까지예요.`
                : "지금 바로 쓸 수 있어요."}
            </p>
          ) : null}
          {giftParam === "ok" ? (
            <p className="tiny muted">
              선물이 열렸어요. 아래 그림을 골라 카톡·문자로 보내면 돼요.
            </p>
          ) : null}
        </section>
      ) : (
        <>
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
            {pay === "gift_success" ? (
              giftShare ? (
                <EmoticonGiftLinkCard
                  shareUrl={giftShare.url}
                  untilLabel={giftShare.untilLabel}
                />
              ) : (
                <p className="status-box status-box-info tiny" role="status">
                  선물 보내기 준비까지 잠시 걸릴 수 있어요. 이 화면을 새로고침해
                  보세요.
                </p>
              )
            ) : null}
            {pay === "cancel" ? (
              <p className="status-box status-box-warn tiny" role="status">
                결제를 취소했어요. 언제든 다시 시작할 수 있어요.
              </p>
            ) : null}
            {giftAccess && !memberCanUse ? (
              <p className="status-box status-box-info tiny" role="status">
                {formatUntilLabel(giftAccess.paid_until)
                  ? `이 기기에서 선물로도 이용 중이에요. (이용 ~ ${formatUntilLabel(giftAccess.paid_until)})`
                  : "이 기기에서 선물로도 이용 중이에요."}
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
              freeSend={canSendFreeGift}
              monthlyLabel={monthlyLabel}
              yearlyLabel={yearlyLabel}
            />
          </section>
        </>
      )}

      {giftParam === "expired" ? (
        <p className="status-box status-box-warn tiny" role="status">
          이 선물 링크는 끝났거나 아직 쓸 수 없어요.
        </p>
      ) : null}
      {giftParam === "invalid" ? (
        <p className="status-box status-box-warn tiny" role="status">
          선물 링크를 찾지 못했어요. 링크를 다시 확인해 주세요.
        </p>
      ) : null}

      <PublicEmoticonGallery
        canUse={canUseEmoticons}
        giftGuest={isGiftGuest}
      />

      <Link className="btn btn-soft btn-wide" href="/">
        거실로 돌아가기
      </Link>
    </SiteShell>
  );
}
