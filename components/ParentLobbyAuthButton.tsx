"use client";

import { useEffect, useState } from "react";
import { createParentAuthBrowserClient } from "@/lib/parent-auth-browser";

type Props = {
  /** 서버에서 이미 본 로그인 표시 (전화·이메일). 있으면 「부모 나가기」부터 시작 */
  initialLabel?: string | null;
};

/**
 * 로비 맨 왼쪽 아래 — 부모 로그인 / 로그아웃.
 * 아이 전용 계정은 없음.
 */
export function ParentLobbyAuthButton({ initialLabel = null }: Props) {
  const [email, setEmail] = useState<string | null>(initialLabel);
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

  // 일반 <a> — JS 없이도 들어가게 (preventDefault 쓰지 않음)
  return (
    <a
      href="/parent-login?next=/"
      className="btn btn-soft living-ctrl living-login"
    >
      로그인
    </a>
  );
}
