import { LivingRoomHome } from "@/components/LivingRoomHome";
import { getParentSession } from "@/lib/parent-auth-server";
import { shopsRoomAccess } from "@/lib/shops-room-access";

/** 로그인 상태에 따라 로비 버튼이 달라져야 해서 매번 서버에서 봄 */
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const youtubeChannelUrl =
    process.env.NEXT_PUBLIC_YOUTUBE_CHANNEL_URL?.trim() ||
    "https://www.youtube.com/@%EB%B4%84%EC%9D%B4%EC%BD%A9%EC%9D%B4BomKong";

  const user = await getParentSession();
  const initialParentLabel =
    user?.email?.trim() || user?.phone?.trim() || null;
  const shopsAccess = await shopsRoomAccess();

  return (
    <LivingRoomHome
      firstWatchHref="/episodes"
      youtubeChannelUrl={youtubeChannelUrl}
      initialParentLoggedIn={Boolean(user)}
      initialParentLabel={initialParentLabel}
      shopsOpenForMe={shopsAccess.open}
    />
  );
}
