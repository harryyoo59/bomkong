import { SiteShell } from "@/components/SiteShell";
import { CommentDesk } from "@/components/CommentDesk";
import { requireParentPage } from "@/lib/require-parent-page";

export const dynamic = "force-dynamic";

export default async function CommentsPage() {
  await requireParentPage("/comments");
  return (
    <SiteShell title="댓글쓰기">
      <CommentDesk />
    </SiteShell>
  );
}
