"use client";

import { useEffect, useState } from "react";
import { createParentAuthBrowserClient } from "@/lib/parent-auth-browser";

/**
 * 로비 맨 왼쪽 아래 — 부모 로그인 / 로그아웃.
 * 아이 전용 계정은 없음.
 * Next 링크 대신 일반 링크로 열어, 폰에서 화면 전환이 멈추는 일을 줄임.
 */
export function ParentLobbyAuthButton() {
  const [email, setEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = createParentAuthBrowserClient();
    let cancelled = false;

    function applyUser(
      user: { email?: string | null; phone?: string | null } | null | undefined,
    ) {
      if (cancelled) return;
      setEmail(user?.email ?? user?.phone ?? null);
    }

    void supabase.auth.getSession().then(({ data }) => {
      applyUser(data.session?.user);
    });
    void supabase.auth.getUser().then(({ data }) => {
      applyUser(data.user);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      applyUser(session?.user);
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  async function onLogout() {
    if (busy) return;
    setBusy(true);
    try {
      const supabase = createParentAuthBrowserClient();
      await supabase.auth.signOut();
      setEmail(null);
    } finally {
      setBusy(false);
    }
  }

  function goLogin(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    window.location.assign("/parent-login?next=/");
  }

  if (email) {
    return (
      <button
        type="button"
        className="btn btn-soft living-ctrl living-login"
        onClick={() => void onLogout()}
        disabled={busy}
        title={email}
      >
        {busy ? "나가는 중…" : "부모 나가기"}
      </button>
    );
  }

  return (
    <a
      href="/parent-login?next=/"
      className="btn btn-soft living-ctrl living-login"
      onClick={goLogin}
    >
      로그인
    </a>
  );
}
