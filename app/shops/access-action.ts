"use server";

import { shopsRoomAccess } from "@/lib/shops-room-access";

/** 로비에서 3번을 누를 때, 사장님인지 서버가 확인 */
export async function shopsOpenForMeAction(): Promise<boolean> {
  const access = await shopsRoomAccess();
  return access.open;
}
