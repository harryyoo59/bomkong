import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/admin-auth";
import { requireMembersRoomSession } from "@/lib/members-room-auth";
import {
  fetchParentLoggedInUsers,
  formatVisitDaysLine,
  sumParentVisitDays,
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
  const loggedInCount = users.filter((user) => user.isLoggedIn).length;
  const totalVisitDays = sumParentVisitDays(users);

  return (
    <div className="study-room members-logged-in-page">
      <section className="panel">
        <p className="eyebrow">회원현황</p>
        <h1 className="section-title">로그인 아이디</h1>
        <p className="members-logged-in-summary">
          전체 가입 회원 : {users.length}명 (현재 로그인 {loggedInCount}명)
        </p>
        <p className="members-logged-in-summary">
          {formatVisitDaysLine("전체 방문 일수", totalVisitDays)}
        </p>
      </section>

      {users.length === 0 ? (
        <section className="panel">
          <p className="muted">가입 회원이 없어요.</p>
        </section>
      ) : (
        <ul className="mailbox-list" aria-label="가입 회원 아이디 목록">
          {users.map((user) => (
            <li key={user.email} className="mailbox-card">
              <div className="mailbox-card-head">
                <strong>{user.email}</strong>
                <span className="members-logged-in-status">
                  {user.isLoggedIn ? "로그인 중" : "로그아웃"}
                </span>
                <time
                  className="members-logged-in-time"
                  dateTime={user.loggedInAt ?? undefined}
                >
                  {formatSydneyWhen(user.loggedInAt)}
                </time>
              </div>
              <p className="mailbox-card-body members-logged-in-visits">
                {formatVisitDaysLine("방문 일수", user.visitDays)}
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
