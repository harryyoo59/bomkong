"use client";

import { useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase-public";

/** 부모 로그인 전용. 사진·로고 올리기용 공용 클라와 따로 둠. */
export function createParentAuthBrowserClient() {
  return createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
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
