import { redirect } from "next/navigation";
import { SiteShell } from "@/components/SiteShell";
import { WatchVaultPlayer } from "@/components/WatchVaultPlayer";
import { getParentSession } from "@/lib/parent-auth-server";
import { isWatchGuestAllowed } from "@/lib/watch-media";
import { fetchWatchItemsFromServer } from "@/lib/watch-server";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ t?: string }>;
};

export default async function WatchPage({ params, searchParams }: PageProps) {
  const { id: rawId } = await params;
  const { t } = await searchParams;
  const id = decodeURIComponent(rawId);
  const resumeSeconds = Number(t);
  const safeResume =
    Number.isFinite(resumeSeconds) && resumeSeconds > 0 ? resumeSeconds : 0;

  try {
    const items = await fetchWatchItemsFromServer();
    const item = items.find((it) => it.id === id) ?? null;
    if (item && !isWatchGuestAllowed(item)) {
      const user = await getParentSession();
      if (!user) {
        redirect(
          `/parent-login?next=${encodeURIComponent(
            `/watch/${encodeURIComponent(id)}`,
          )}`,
        );
      }
    }
  } catch {
    /* 목록을 못 읽으면 화면에서 다시 맞춤 */
  }

  return (
    <SiteShell title="재생">
      <WatchVaultPlayer id={id} resumeSeconds={safeResume} />
    </SiteShell>
  );
}
