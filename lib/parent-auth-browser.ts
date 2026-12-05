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

    void supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      setLoggedIn(Boolean(data.session?.user));
      setReady(true);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setLoggedIn(Boolean(session?.user));
      setReady(true);
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  return { ready, loggedIn };
}
