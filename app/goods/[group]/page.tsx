import Link from "next/link";
import { notFound } from "next/navigation";
import { CoupangProductCards } from "@/components/CoupangProductCards";
import { RoomVisitMark } from "@/components/RoomVisitMark";
import { SiteShell } from "@/components/SiteShell";
import {
  coupangGoodsGroupById,
  coupangGoodsProductsIn,
  type CoupangGoodsGroupId,
} from "@/lib/coupang-goods";

export const dynamic = "force-dynamic";

export default async function GoodsGroupPage({
  params,
}: {
  params: Promise<{ group: string }>;
}) {
  const { group } = await params;
  const found = coupangGoodsGroupById(group);
  if (!found) notFound();
  const products = coupangGoodsProductsIn(found.id as CoupangGoodsGroupId);

  return (
    <SiteShell title={found.label}>
      <RoomVisitMark room="coupang" />
      <section className="panel stub-card">
        <p className="eyebrow">상품</p>
        <h1 className="section-title">{found.label}</h1>
        <CoupangProductCards products={products} />
      </section>
      <Link className="btn btn-soft btn-wide" href="/goods">
        상품 방으로 돌아가기
      </Link>
    </SiteShell>
  );
}
