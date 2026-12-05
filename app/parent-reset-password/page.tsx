import Link from "next/link";
import { ParentResetPasswordForm } from "@/components/ParentResetPasswordForm";
import { SiteShell } from "@/components/SiteShell";

export const dynamic = "force-dynamic";

export default function ParentResetPasswordPage() {
  return (
    <SiteShell title="비밀번호 바꾸기">
      <ParentResetPasswordForm />
      <div className="vault-nav-row">
        <Link className="btn btn-soft" href="/parent-login">
          로그인 화면으로
        </Link>
        <Link className="btn btn-soft" href="/">
          거실로
        </Link>
      </div>
    </SiteShell>
  );
}
