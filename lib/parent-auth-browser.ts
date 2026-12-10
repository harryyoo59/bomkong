"use client";

import { useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase-public";

/** 부모 로그인 전용. 사진·로고 올리기용 공용 클라와 따로 둠. */
export function createParentAuthBrowserClient() {
  return createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

/** 부모 로그인 여부 (영상보기 44번부터 등). ready 전에는 아직 모름. */
export function useParentLoggedIn(): {
  ready: boolean;
  loggedIn: boolean;
} {
  const [ready, setReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    const supabase = createParentAuthBrowserClient();
    let cancelled = false;

    function finish(next: boolean) {
      if (cancelled) return;
      setLoggedIn(next);
      setReady(true);
    }

    void supabase.auth.getSession().then(({ data }) => {
      finish(Boolean(data.session?.user));
    });
    void supabase.auth.getUser().then(({ data }) => {
      finish(Boolean(data.user));
    });

    // 네트워크가 느려도 화면이 멈추지 않게
    const timer = window.setTimeout(() => finish(false), 2000);

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      finish(Boolean(session?.user));
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      sub.subscription.unsubscribe();
    };
  }, []);

  return { ready, loggedIn };
}
