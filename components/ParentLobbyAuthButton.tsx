"use client";

import { useEffect, useState } from "react";
import { createParentAuthBrowserClient } from "@/lib/parent-auth-browser";

type Props = {
  /** 서버가 로그인으로 본 경우 true — 라벨이 비어도 「부모 나가기」 */
  initialLoggedIn?: boolean;
  /** 서버에서 본 표시용 (이메일·전화) */
  initialLabel?: string | null;
};

type AuthUser = { email?: string | null; phone?: string | null } | null | undefined;

function labelFrom(user: AuthUser): string | null {
  const email = user?.email?.trim();
  const phone = user?.phone?.trim();
  if (email) return email;
  if (phone) return phone;
  return null;
}

/**
 * 로비 맨 왼쪽 아래 — 부모 로그인 / 로그아웃.
 * 서버가 로그인으로 보면 무조건 「부모 나가기」부터 시작.
 */
export function ParentLobbyAuthButton({
  initialLoggedIn = false,
  initialLabel = null,
}: Props) {
  const [loggedIn, setLoggedIn] = useState(initialLoggedIn);
  const [email, setEmail] = useState<string | null>(
    initialLabel?.trim() || null,
  );
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = createParentAuthBrowserClient();
    let cancelled = false;

    function applyUser(user: AuthUser, allowClear: boolean) {
      if (cancelled) return;
      const next = labelFrom(user);
      if (next) {
        setEmail(next);
        setLoggedIn(true);
        return;
      }
      if (user) {
        // 유저는 있는데 표시 글이 없으면 로그인만 유지
        setLoggedIn(true);
        return;
      }
      if (allowClear) {
        setEmail(null);
        setLoggedIn(false);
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
      setLoggedIn(false);
    } finally {
      setBusy(false);
    }
  }

  if (loggedIn) {
    return (
      <button
        type="button"
        className="btn btn-soft living-ctrl living-login"
        onClick={() => void onLogout()}
        disabled={busy}
        title={email ?? "부모"}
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
