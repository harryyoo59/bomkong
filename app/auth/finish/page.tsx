"use client";

import { useEffect, useState } from "react";
import { createParentAuthBrowserClient } from "@/lib/parent-auth-browser";
import { safeNextPath } from "@/lib/parent-auth";

/**
 * 구글에서 돌아온 뒤, 이 폰·브라우저에서 로그인을 마무리합니다.
 * (서버만으로 하면 쿠키가 안 붙는 경우가 있어 여기서 처리)
 */
export default function AuthFinishPage() {
  const [message, setMessage] = useState("로그인 마무리 중…");

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const next = safeNextPath(params.get("next"));
    const oauthError = params.get("error");

    async function finish() {
      if (oauthError) {
        window.location.replace("/parent-login?error=login");
        return;
      }

      const supabase = createParentAuthBrowserClient();

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (cancelled) return;
        if (error) {
          setMessage("로그인 마무리를 못 했어요. 다시 시도해 주세요.");
          window.setTimeout(() => {
            window.location.replace("/parent-login?error=login");
          }, 700);
          return;
        }
        window.location.replace(next);
        return;
      }

      // 코드 없이 온 경우: 이미 세션이 붙었는지 확인
      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      if (data.session?.user) {
        window.location.replace(next);
        return;
      }
      window.location.replace("/parent-login?error=login");
    }

    void finish();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="phone-shell" style={{ padding: "2rem 1.25rem" }}>
      <p className="muted center-text" role="status">
        {message}
      </p>
    </main>
  );
}
