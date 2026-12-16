"use client";

import { useEffect, useState } from "react";
import { restoreEmoticonGiftCookieAction } from "@/app/emoticons/actions";
import {
  readStoredEmoticonGiftToken,
  rememberEmoticonGiftToken,
} from "@/lib/emoticon-gift-client";
import {
  createParentAuthBrowserClient,
  rememberParentLoginEmail,
} from "@/lib/parent-auth-browser";
import { safeNextPath } from "@/lib/parent-auth";

/**
 * 카카오·구글에서 돌아온 뒤, 이 폰·브라우저에서 로그인을 마무리합니다.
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

    async function goHome(email?: string | null) {
      if (cancelled) return;
      rememberParentLoginEmail(email);
      // 로그인 직후 선물 이용을 계정에 다시 붙임 (로그아웃·다른 창에서도 유지)
      try {
        const giftToken = readStoredEmoticonGiftToken();
        if (giftToken) {
          rememberEmoticonGiftToken(giftToken);
          await restoreEmoticonGiftCookieAction(giftToken);
        }
      } catch {
        /* 선물은 이모티콘 방에서 다시 붙일 수 있음 */
      }
      // 주소창의 code 를 지운 뒤 홈으로 — 두 번 처리되지 않게
      window.history.replaceState(null, "", "/auth/finish");
      window.location.replace(next);
    }

    async function goFail(detail?: string) {
      if (cancelled) return;
      // 이미 로그인이 된 상태면 실패로 보내지 않음
      try {
        const supabase = createParentAuthBrowserClient();
        const { data } = await supabase.auth.getUser();
        if (data.user) {
          await goHome(data.user.email);
          return;
        }
      } catch {
        /* ignore */
      }
      setMessage(
        detail?.trim()
          ? `로그인 마무리를 못 했어요. (${detail})`
          : "로그인 마무리를 못 했어요. 다시 시도해 주세요.",
      );
      window.setTimeout(() => {
        window.location.replace("/parent-login?error=login");
      }, 1200);
    }

    async function finish() {
      if (oauthError) {
        await goFail(oauthError);
        return;
      }

      const supabase = createParentAuthBrowserClient();

      // 이미 세션이 있으면(자동 처리됐으면) 바로 입장
      {
        const { data: existing } = await supabase.auth.getUser();
        if (cancelled) return;
        if (existing.user) {
          await goHome(existing.user.email);
          return;
        }
      }

      if (code) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(code);
        if (cancelled) return;
        if (error) {
          // 코드가 이미 쓰였어도 세션이 붙었을 수 있음
          const { data: again } = await supabase.auth.getUser();
          if (again.user) {
            await goHome(again.user.email);
            return;
          }
          await goFail(error.message);
          return;
        }
        const user = data.session?.user ?? null;
        if (!user) {
          const { data: again } = await supabase.auth.getUser();
          if (again.user) {
            await goHome(again.user.email);
            return;
          }
          await goFail("세션이 안 붙었어요");
          return;
        }
        await goHome(user.email);
        return;
      }

      await goFail("로그인 코드가 없어요");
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
