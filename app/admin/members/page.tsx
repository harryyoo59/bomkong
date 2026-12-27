import Link from "next/link";
import { redirect } from "next/navigation";
import {
  enterMembersRoom,
  leaveMembersRoom,
} from "@/app/admin/members/actions";
import { AdminRoomHeader } from "@/components/AdminRoomHeader";
import { MembersRoomGate } from "@/components/MembersRoomGate";
import { MembersRoomHome } from "@/components/MembersRoomHome";
import { MembersRealtimeActivityChart } from "@/components/MembersRealtimeActivityChart";
import { requireAdminSession } from "@/lib/admin-auth";
import { requireMembersRoomSession } from "@/lib/members-room-auth";
import { fetchParentRealtimeActivity2h } from "@/lib/parent-realtime-activity";
import {
  MEMBERS_EXTRA_STAT_PLACEHOLDER_LINES,
  SUBSCRIBER_COUNTS_PLACEHOLDER_LINE,
  SUBSCRIBER_WATCH_AVG_PLACEHOLDER_LINE,
  fetchParentActiveCounts,
  fetchParentGuestVisitCounts,
  fetchParentLoginVisitCounts,
  fetchParentSignupCounts,
  formatGuestPurchaseLine,
  formatParentActiveCountsLine,
  formatParentGuestVisitCountsLine,
  formatParentLoggedInNowLine,
  formatParentSignupCountsLine,
} from "@/lib/parent-signup-counts";
import {
  fetchEmoticonPurchaseCounts,
  formatEmoticonPurchaseCountsLine,
} from "@/lib/emoticon-purchase-counts";
import {
  fetchRoomVisitCounts,
  formatRoomVisitCountsLine,
} from "@/lib/room-visit-counts";
import {
  COUPANG_CATEGORY_VISIT_GROUPS,
  fetchCoupangCategoryVisitCounts,
  formatCoupangCategoryVisitCountsLine,
} from "@/lib/coupang-category-visits";
import {
  SHOP_BUTTONS,
  fetchShopButtonVisitCounts,
} from "@/lib/shop-button-visits";
import {
  fetchLobbyButtonClickCounts,
  formatLobbyCompanyClickLine,
  formatLobbyShareClickLine,
} from "@/lib/lobby-click-counts";

export const dynamic = "force-dynamic";

export default async function AdminMembersPage() {
  const adminGate = await requireAdminSession();
  if (!adminGate.ok) {
    redirect(
      adminGate.reason === "missing_secret"
        ? "/admin/login?need=setup"
        : "/admin/login?next=/admin/members",
    );
  }

  const roomGate = await requireMembersRoomSession();

  if (!roomGate.ok) {
    return (
      <div className="study-room">
        <MembersRoomGate enterAction={enterMembersRoom} />
        <div className="vault-nav-row">
          <Link className="btn btn-soft" href="/admin">
            관리자실
          </Link>
        </div>
      </div>
    );
  }

  const [
    signupCounts,
    loginVisitCounts,
    guestVisitCounts,
    activeCounts,
    coupangVisits,
    coupangCategoryVisits,
    shopVisits,
    shopButtonVisits,
    emoticonBuys,
    lobbyClicks,
    realtimeActivity,
  ] = await Promise.all([
    fetchParentSignupCounts(),
    fetchParentLoginVisitCounts(),
    fetchParentGuestVisitCounts(),
    fetchParentActiveCounts(),
    fetchRoomVisitCounts("coupang"),
    fetchCoupangCategoryVisitCounts(),
    fetchRoomVisitCounts("shops"),
    fetchShopButtonVisitCounts(),
    fetchEmoticonPurchaseCounts(),
    fetchLobbyButtonClickCounts(),
    fetchParentRealtimeActivity2h(),
  ]);
  const signupCountsLine = formatParentSignupCountsLine(signupCounts);
  const loggedInNowLine = formatParentLoggedInNowLine(loginVisitCounts);
  const guestVisitLine = formatParentGuestVisitCountsLine(guestVisitCounts);
  const guestPurchaseLine = formatGuestPurchaseLine(loginVisitCounts);
  const activeCountsLine = formatParentActiveCountsLine(activeCounts);

  return (
    <div className="study-room">
      <AdminRoomHeader roomKey="members" />
      <MembersRoomHome
        signupCountsLine={signupCountsLine}
        loggedInNowLine={loggedInNowLine}
        guestVisitLine={guestVisitLine}
        guestPurchaseLine={guestPurchaseLine}
        activeCountsLine={activeCountsLine}
        subscriberCountsLine={SUBSCRIBER_COUNTS_PLACEHOLDER_LINE}
        emoticonPurchaseLine={formatEmoticonPurchaseCountsLine(emoticonBuys)}
        subscriberWatchAvgLine={SUBSCRIBER_WATCH_AVG_PLACEHOLDER_LINE}
        extraStatLines={MEMBERS_EXTRA_STAT_PLACEHOLDER_LINES}
        coupangVisitLine={formatRoomVisitCountsLine("쿠팡 접속 인원", coupangVisits)}
        coupangCategoryLines={COUPANG_CATEGORY_VISIT_GROUPS.map((group) =>
          formatCoupangCategoryVisitCountsLine(
            `${group.label} 입장 횟수`,
            coupangCategoryVisits[group.id],
          ),
        )}
        shopVisitLine={formatRoomVisitCountsLine("상품 구매 사이트 인원", shopVisits)}
        shopButtonLines={SHOP_BUTTONS.filter(
          (button) => button.key !== "linkprice",
        ).map((button) =>
          formatRoomVisitCountsLine(
            `${button.label} 누른 인원`,
            shopButtonVisits[button.key],
          ),
        )}
      />
      <div className="members-stat-group" aria-label="로비 단추 누른 사람">
        <p
          className="members-stat-line"
          aria-label="지인에게 이 사이트 알리기 누른 사람"
        >
          {formatLobbyShareClickLine(lobbyClicks.share)}
        </p>
        <p className="members-stat-line" aria-label="회사 사이트 누른 사람">
          {formatLobbyCompanyClickLine(lobbyClicks.company)}
        </p>
      </div>
      <MembersRealtimeActivityChart initial={realtimeActivity} />
      <div className="vault-nav-row">
        <form action={leaveMembersRoom}>
          <button type="submit" className="btn btn-soft">
            방 잠그고 나가기
          </button>
        </form>
        <Link className="btn btn-soft" href="/admin">
          관리자실
        </Link>
      </div>
    </div>
  );
}
