"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createParentAuthBrowserClient } from "@/lib/parent-auth-browser";

/**
 * 메일 링크를 타고 온 뒤, 새 비밀번호를 정하는 화면.
 */
export function ParentResetPasswordForm() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const supabase = createParentAuthBrowserClient();
    let cancelled = false;

    void supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      setHasSession(Boolean(data.session?.user));
      setReady(true);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setHasSession(Boolean(session?.user));
      setReady(true);
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (password.length < 6) {
      setMessage("비밀번호는 6자 이상으로 해 주세요.");
      return;
    }
    if (password !== passwordConfirm) {
      setMessage("비밀번호 확인이 서로 달라요.");
      return;
    }

    setBusy(true);
    setMessage("");
    const supabase = createParentAuthBrowserClient();
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setMessage(
          error.message.includes("same")
            ? "지금과 같은 비밀번호예요. 다른 비밀번호로 해 주세요."
            : "비밀번호를 바꾸지 못했어요. 메일 링크를 다시 받아 주세요.",
        );
        setBusy(false);
        return;
      }
      setMessage("비밀번호를 바꿨어요. 거실로 이동해요.");
      router.replace("/");
      router.refresh();
    } catch {
      setMessage("처리하지 못했어요. 다시 해 주세요.");
      setBusy(false);
    }
  }

  if (!ready) {
    return <p className="muted">확인하는 중이에요…</p>;
  }

  if (!hasSession) {
    return (
      <div className="parent-login panel">
        <h1 className="section-title">비밀번호 바꾸기</h1>
        <p className="muted">
          메일 링크가 만료됐거나, 아직 링크를 열지 않았어요. 로그인 화면에서
          「비밀번호를 잊었어요」로 다시 메일을 받아 주세요.
        </p>
        <p>
          <Link className="btn btn-primary" href="/parent-login">
            로그인 화면으로
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="parent-login panel">
      <h1 className="section-title">새 비밀번호 정하기</h1>
      <p className="muted tiny">
        앞으로 쓸 비밀번호를 정해 주세요. 6자 이상으로 해 주세요.
      </p>
      <form className="admin-form" onSubmit={(e) => void onSubmit(e)}>
        <label>
          새 비밀번호
          <input
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(ev) => setPassword(ev.target.value)}
            placeholder="6자 이상"
            disabled={busy}
          />
        </label>
        <label>
          새 비밀번호 확인
          <input
            type="password"
            autoComplete="new-password"
            value={passwordConfirm}
            onChange={(ev) => setPasswordConfirm(ev.target.value)}
            placeholder="한 번 더"
            disabled={busy}
          />
        </label>
        <button
          type="submit"
          className="btn btn-primary btn-wide"
          disabled={busy}
        >
          {busy ? "바꾸는 중…" : "비밀번호 바꾸기"}
        </button>
      </form>
      {message ? (
        <p className="form-msg" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}
