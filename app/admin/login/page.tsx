import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminAuthConfig, getAdminAuthStatus } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

/**
 * 관리자 세션이 없을 때 오는 화면.
 * 입장 방법은 여기에 적지 않는다. (손님에게 공개되면 안 됨)
 */
export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; need?: string }>;
}) {
  const params = await searchParams;
  const status = await getAdminAuthStatus();
  if (status.ready && status.authenticated) {
    const next = params.next ?? "/admin";
    redirect(next.startsWith("/admin") ? next : "/admin");
  }

  const { configured } = getAdminAuthConfig();
  const needSetup = !configured || params.need === "setup";

  return (
    <div className="admin-gate">
      <section className="panel admin-gate-card">
        <p className="eyebrow">안내</p>
        <h1 className="section-title">들어갈 수 없어요</h1>
        <p className="muted">
          이 방은 사장님만 쓰는 곳이에요. 손님 화면에서는 들어가지 않아요.
        </p>

        {needSetup ? (
          <div className="status-box status-box-warn" role="status">
            <p className="status-title">아직 관리자 방이 준비되지 않았어요</p>
            <p className="muted tiny">
              사장님이 인터넷 설정에서 준비값을 넣은 뒤에만 열립니다.
            </p>
          </div>
        ) : null}

        <Link className="btn btn-primary btn-wide" href="/">
          거실로 돌아가기
        </Link>
      </section>
    </div>
  );
}
