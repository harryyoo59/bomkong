import { redirect } from "next/navigation";
import { getParentSession } from "@/lib/parent-auth-server";

/** 로그인 필요한 방: 없으면 부모 로그인으로 보냄 */
export async function requireParentPage(nextPath: string): Promise<void> {
  const user = await getParentSession();
  if (user) return;
  const next = nextPath.startsWith("/") ? nextPath : `/${nextPath}`;
  redirect(`/parent-login?next=${encodeURIComponent(next)}`);
}
