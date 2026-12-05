import Link from "next/link";
import { PublicEmoticonGallery } from "@/components/PublicEmoticonGallery";
import { SiteShell } from "@/components/SiteShell";
import { requireParentPage } from "@/lib/require-parent-page";

export const dynamic = "force-dynamic";

export default async function EmoticonsPage() {
  await requireParentPage("/emoticons");
  return (
    <SiteShell title="이모티콘">
      <PublicEmoticonGallery />

      <Link className="btn btn-soft btn-wide" href="/">
        거실로 돌아가기
      </Link>
    </SiteShell>
  );
}
