"use client";

import { useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase-public";

/** 구글 다시 로그인할 때 이메일 다시 치기 줄이려고 기억 */
const LAST_PARENT_LOGIN_EMAIL_KEY = "bomkong_last_parent_login_email";

/** 부모 로그인 전용. 사진·로고 올리기용 공용 클라와 따로 둠. */
export function createParentAuthBrowserClient() {
  return createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookieOptions: {
      path: "/",
      sameSite: "lax",
      secure:
        typeof window !== "undefined"
          ? window.location.protocol === "https:"
          : true,
    },
    auth: {
      // /auth/finish 에서 우리가 직접 코드를 바꾸므로 자동 처리와 겹치지 않게
      detectSessionInUrl: false,
      flowType: "pkce",
      persistSession: true,
      autoRefreshToken: true,
    },
  });
}

/** 카톡·인스타 등 앱 안 브라우저 — 구글 로그인이 자주 막힘 */
export function isInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /KAKAOTALK|Instagram|FBAN|FBAV|Line\/|NAVER\(inapp|SamsungBrowser\/.*CrossApp/i.test(
    ua,
  );
}

export function readLastParentLoginEmail(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(LAST_PARENT_LOGIN_EMAIL_KEY)?.trim() || "";
  } catch {
    return "";
  }
}

export function rememberParentLoginEmail(email: string | null | undefined) {
  if (typeof window === "undefined") return;
  const next = email?.trim() || "";
  if (!next) return;
  try {
    window.localStorage.setItem(LAST_PARENT_LOGIN_EMAIL_KEY, next);
  } catch {
    /* ignore */
  }
}

/** 부모 로그인 여부 (영상보기 44번부터 등). ready 전에는 아직 모름. */
export function useParentLoggedIn(initialLoggedIn = false): {
  ready: boolean;
  loggedIn: boolean;
} {
  const [ready, setReady] = useState(initialLoggedIn);
  const [loggedIn, setLoggedIn] = useState(initialLoggedIn);

  useEffect(() => {
    const supabase = createParentAuthBrowserClient();
    let cancelled = false;

    function finish(next: boolean, allowClear: boolean) {
      if (cancelled) return;
      if (next) {
        setLoggedIn(true);
        setReady(true);
        return;
      }
      if (allowClear) {
        setLoggedIn(false);
        setReady(true);
      } else {
        setReady(true);
      }
    }

    void supabase.auth.getSession().then(({ data }) => {
      finish(Boolean(data.session?.user), false);
    });
    void supabase.auth.getUser().then(({ data }) => {
      finish(Boolean(data.user), false);
    });

    const timer = window.setTimeout(() => {
      // 시간 지나도 서버 초기값이 있으면 로그인으로 유지
      if (!cancelled) setReady(true);
    }, 2000);

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        finish(false, true);
        return;
      }
      finish(Boolean(session?.user), false);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      sub.subscription.unsubscribe();
    };
  }, []);

  return { ready, loggedIn };
}
