import Link from "next/link";
import { ParentLoginForm } from "@/components/ParentLoginForm";
import { SiteShell } from "@/components/SiteShell";
import { safeNextPath } from "@/lib/parent-auth";
import { getParentSession } from "@/lib/parent-auth-server";

export const dynamic = "force-dynamic";

type Props = {
  searchParams?: Promise<{ next?: string; error?: string }>;
};

export default async function ParentLoginPage({ searchParams }: Props) {
  const params = (await searchParams) ?? {};
  const next = safeNextPath(params.next);
  const error = typeof params.error === "string" ? params.error : null;

  const user = await getParentSession();
  if (user && !error) {
    const who = user.email ?? user.phone ?? "부모";
    return (
      <SiteShell title="부모 로그인">
        <div className="panel parent-login">
          <p className="tiny" style={{ margin: 0 }}>
            이미 로그인되어 있어요.
          </p>
          <p className="muted tiny" style={{ margin: 0 }}>
            {who}
          </p>
          <Link className="btn btn-primary" href={next}>
            거실로 가기
          </Link>
          <p className="tiny muted" style={{ margin: 0 }}>
            다른 계정으로 하려면 거실에서 「부모 나가기」를 누른 뒤 다시 들어와
            주세요.
          </p>
        </div>
        <div className="vault-nav-row">
          <Link className="btn btn-soft" href="/">
            거실로
          </Link>
        </div>
      </SiteShell>
    );
  }

  return (
    <SiteShell title="부모 로그인">
      <ParentLoginForm nextPath={next} initialError={error} />
      <div className="vault-nav-row">
        <Link className="btn btn-soft" href="/">
          거실로
        </Link>
      </div>
    </SiteShell>
  );
}
