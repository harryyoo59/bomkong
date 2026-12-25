import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/admin-auth";
import { requireMembersRoomSession } from "@/lib/members-room-auth";
import {
  fetchParentLoggedInUsers,
  formatLoggedInVisitWindows,
} from "@/lib/parent-signup-counts";

export const dynamic = "force-dynamic";

function formatSydneyWhen(iso: string | null): string {
  if (!iso) return "시각 없음";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Australia/Sydney",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

export default async function AdminMembersLoggedInPage() {
  const adminGate = await requireAdminSession();
  if (!adminGate.ok) {
    redirect(
      adminGate.reason === "missing_secret"
        ? "/admin/login?need=setup"
        : "/admin/login?next=/admin/members/logged-in",
    );
  }

  const roomGate = await requireMembersRoomSession();
  if (!roomGate.ok) {
    redirect("/admin/members");
  }

  const users = await fetchParentLoggedInUsers();

  return (
    <div className="study-room">
      <section className="panel">
        <p className="eyebrow">회원현황</p>
        <h1 className="section-title">로그인 아이디</h1>
        <p className="muted">현재 로그인한 회원 : {users.length}명</p>
      </section>

      {users.length === 0 ? (
        <section className="panel">
          <p className="muted">현재 로그인한 회원이 없어요.</p>
        </section>
      ) : (
        <ul className="mailbox-list" aria-label="로그인한 회원 아이디 목록">
          {users.map((user) => (
            <li key={user.email} className="mailbox-card">
              <div className="mailbox-card-head">
                <strong>{user.email}</strong>
                <time dateTime={user.loggedInAt ?? undefined}>
                  {formatSydneyWhen(user.loggedInAt)}
                </time>
              </div>
              <p className="mailbox-card-body">
                {formatLoggedInVisitWindows(user)}
              </p>
            </li>
          ))}
        </ul>
      )}

      <div className="vault-nav-row">
        <Link className="btn btn-primary" href="/admin/members">
          회원현황으로 돌아가기
        </Link>
        <Link className="btn btn-soft" href="/admin">
          관리자실
        </Link>
      </div>
    </div>
  );
}
