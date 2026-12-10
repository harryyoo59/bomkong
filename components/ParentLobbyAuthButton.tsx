"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createParentAuthBrowserClient } from "@/lib/parent-auth-browser";

/**
 * 로비 맨 왼쪽 아래 — 부모 로그인 / 로그아웃.
 * 아이 전용 계정은 없음.
 * 로그인 확인이 느려도 「로그인」은 바로 누를 수 있게 둠.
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

    // 로컬 세션 먼저 (빠름) → 서버 확인은 이어서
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
    <Link
      href="/parent-login?next=/"
      className="btn btn-soft living-ctrl living-login"
    >
      로그인
    </Link>
  );
}
