import Link from "next/link";
import { notFound } from "next/navigation";
import { CoupangCategoryVisitMark } from "@/components/CoupangCategoryVisitMark";
import { CoupangProductCards } from "@/components/CoupangProductCards";
import { RoomVisitMark } from "@/components/RoomVisitMark";
import { SiteShell } from "@/components/SiteShell";
import {
  COUPANG_GENERAL_CORNERS,
  coupangGoodsGroupById,
  coupangGoodsProductsIn,
  isCoupangGeneralCorner,
  type CoupangGoodsGroupId,
} from "@/lib/coupang-goods";
import { getAdminAuthStatus } from "@/lib/admin-auth";
import {
  fetchCoupangProductTotalClicks,
  fetchCoupangProductYesterdayClicks,
  sortCoupangProductsByYesterdayClicks,
} from "@/lib/coupang-product-clicks";

export const dynamic = "force-dynamic";

export default async function GoodsGroupPage({
  params,
}: {
  params: Promise<{ group: string }>;
}) {
  const { group } = await params;
  const found = coupangGoodsGroupById(group);
  if (!found) notFound();
  const yesterdayClicks = await fetchCoupangProductYesterdayClicks();
  const products = sortCoupangProductsByYesterdayClicks(
    coupangGoodsProductsIn(found.id as CoupangGoodsGroupId),
    yesterdayClicks,
  );
  // 클릭수는 관리자에게만 내려보낸다. 손님 HTML·데이터에는 넣지 않는다.
  const admin = await getAdminAuthStatus();
  const isAdmin = admin.ready && admin.authenticated;
  const adminClickCounts = isAdmin
    ? {
        yesterday: yesterdayClicks,
        total: await fetchCoupangProductTotalClicks(),
      }
    : undefined;
  const backHref = isCoupangGeneralCorner(found.id) ? "/goods/general" : "/goods";
  const backLabel = isCoupangGeneralCorner(found.id)
    ? "일반 상품으로 돌아가기"
    : "상품 방으로 돌아가기";

  return (
    <SiteShell title={found.label}>
      <RoomVisitMark room="coupang" />
      <CoupangCategoryVisitMark category={found.id} />
      {found.id === "general" ? (
        <nav className="panel stub-card" aria-label="일반 상품 코너">
          <p className="eyebrow">상품</p>
          <h1 className="section-title">{found.label}</h1>
          <ul className="goods-group-list">
            {COUPANG_GENERAL_CORNERS.map((corner, index) => (
              <li key={corner.id}>
                <Link
                  className={`btn btn-room btn-wide ${
                    ["btn-room-yellow", "btn-room-green", "btn-room-blue", "btn-room-pink"][
                      index
                    ] ?? "btn-room-blue"
                  }`}
                  href={`/goods/${corner.id}`}
                >
                  {corner.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      {found.id !== "general" || products.length > 0 ? (
        <section className="panel stub-card">
          {found.id === "general" ? null : (
            <>
              <p className="eyebrow">상품</p>
              <h1 className="section-title">{found.label}</h1>
            </>
          )}
          <CoupangProductCards products={products} adminClickCounts={adminClickCounts} />
        </section>
      ) : null}
      <Link className="btn btn-soft btn-wide" href={backHref}>
        {backLabel}
      </Link>
    </SiteShell>
  );
}
