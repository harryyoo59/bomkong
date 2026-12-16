import { getAdminAuthStatus } from "@/lib/admin-auth";
import { getParentSession } from "@/lib/parent-auth-server";
import { isOperatorParentEmail } from "@/lib/parent-signup-counts";
import { SHOPS_ROOM_OPEN } from "@/lib/shops-room";

/** 손님에게는 닫혀 있고, 사장님 로그인만 들어갈 수 있다 */
export async function shopsRoomAccess(): Promise<{
  open: boolean;
  boss: boolean;
}> {
  const user = await getParentSession();
  const operator = isOperatorParentEmail(user?.email);
  const adminStatus = await getAdminAuthStatus();
  const admin = adminStatus.ready && adminStatus.authenticated;
  const boss = operator || admin;
  if (SHOPS_ROOM_OPEN) return { open: true, boss };
  return { open: boss, boss };
}
