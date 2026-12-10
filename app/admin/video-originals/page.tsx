import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminRoomHeader } from "@/components/AdminRoomHeader";
import { VideoOriginalVaultRoom } from "@/components/VideoOriginalVaultRoom";
import { requireAdminSession } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminVideoOriginalsPage() {
  const gate = await requireAdminSession();
  if (!gate.ok) {
    redirect(
      gate.reason === "missing_secret"
        ? "/admin/login?need=setup"
        : "/admin/login?next=/admin/video-originals",
    );
  }

  return (
    <div className="study-room">
      <AdminRoomHeader roomKey="video-originals" />
      <section className="panel">
        <VideoOriginalVaultRoom />
      </section>
      <div className="vault-nav-row">
        <Link className="btn btn-soft" href="/admin">
          관리자실로
        </Link>
      </div>
    </div>
  );
}
