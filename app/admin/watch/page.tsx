import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminRoomHeader } from "@/components/AdminRoomHeader";
import { WatchVideoRoom } from "@/components/WatchVideoRoom";
import { requireAdminSession } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminWatchPage() {
  const gate = await requireAdminSession();
  if (!gate.ok) {
    redirect(
      gate.reason === "missing_secret"
        ? "/admin/login?need=setup"
        : "/admin/login?next=/admin/watch",
    );
  }

  return (
    <div className="study-room">
      <AdminRoomHeader
        roomKey="watch"
        titleAside={
          <Link className="btn btn-soft" href="/admin">
            관리자실
          </Link>
        }
      />
      <section className="panel">
        <WatchVideoRoom />
      </section>
    </div>
  );
}
