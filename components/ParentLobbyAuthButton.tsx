"use client";

import { useEffect, useState } from "react";
import { createParentAuthBrowserClient } from "@/lib/parent-auth-browser";

type Props = {
  /** 서버에서 이미 본 로그인 표시 (전화·이메일). 있으면 「부모 나가기」부터 시작 */
  initialLabel?: string | null;
};

type AuthUser = { email?: string | null; phone?: string | null } | null | undefined;

/**
 * 로비 맨 왼쪽 아래 — 부모 로그인 / 로그아웃.
 * 아이 전용 계정은 없음.
 *
 * 서버가 「로그인됨」인데 브라우저 확인이 비어 있으면,
 * 「로그인」으로 다시 덮지 않고 「부모 나가기」를 유지한다.
 */
export function ParentLobbyAuthButton({ initialLabel = null }: Props) {
  const [email, setEmail] = useState<string | null>(initialLabel);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = createParentAuthBrowserClient();
    let cancelled = false;

    function labelFrom(user: AuthUser): string | null {
      return user?.email ?? user?.phone ?? null;
    }

    function applyUser(user: AuthUser, allowClear: boolean) {
      if (cancelled) return;
      const next = labelFrom(user);
      if (next) {
        setEmail(next);
        return;
      }
      // 비어 있어도 서버에서 이미 로그인으로 본 경우는 지우지 않음
      if (allowClear) {
        setEmail(null);
      }
    }

    void supabase.auth.getSession().then(({ data }) => {
      applyUser(data.session?.user, false);
    });
    void supabase.auth.getUser().then(({ data }) => {
      applyUser(data.user, false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        applyUser(null, true);
        return;
      }
      applyUser(session?.user, false);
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
    <a
      href="/parent-login?next=/"
      className="btn btn-soft living-ctrl living-login"
    >
      로그인
    </a>
  );
}
