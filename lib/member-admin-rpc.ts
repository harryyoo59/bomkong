import { getBillingAppSecret } from "@/lib/stripe-config";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase-public";

/**
 * 결제·회원 잠금 함수 호출 통로.
 * 손님 REST 로는 막혀 있어서, 앱 서버가 비밀글과 함께 여기를 부름.
 */
export async function callMemberAdminRpc<T = unknown>(
  name: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  const secret = getBillingAppSecret();
  if (!secret) {
    throw new Error("billing secret missing");
  }

  const res = await fetch(`${SUPABASE_URL}/functions/v1/member-admin-rpc`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name,
      args: { ...args, p_secret: secret },
      secret,
    }),
  });

  const text = await res.text();
  let parsed: { data?: T; error?: string } = {};
  try {
    parsed = text ? (JSON.parse(text) as { data?: T; error?: string }) : {};
  } catch {
    throw new Error(`${name} failed: ${text || res.statusText}`);
  }

  if (!res.ok) {
    throw new Error(parsed.error || `${name} failed: ${text || res.status}`);
  }

  return parsed.data as T;
}
