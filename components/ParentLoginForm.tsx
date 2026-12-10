"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createParentAuthBrowserClient } from "@/lib/parent-auth-browser";
import {
  parentAuthCallbackUrl,
  parentPasswordResetRedirectUrl,
  safeNextPath,
} from "@/lib/parent-auth";

type Props = {
  nextPath?: string;
  initialError?: string | null;
};

type Mode = "login" | "signup" | "forgot";

/**
 * 소설가와 같이: 이메일+비밀번호로 같은 화면에서 바로 가입/로그인.
 * 구글·애플 로그인도 여기. 비밀번호 찾기 포함.
 */
export function ParentLoginForm({ nextPath = "/", initialError }: Props) {
  const router = useRouter();
  const next = useMemo(() => safeNextPath(nextPath), [nextPath]);
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [oauthBusy, setOauthBusy] = useState<"google" | "apple" | null>(null);
  const [message, setMessage] = useState(
    initialError === "login"
      ? "로그인에 실패했어요. 다시 해 주세요."
      : "",
  );

  function friendlyAuthError(
    raw: string,
    provider?: "google" | "apple",
  ): string {
    const text = (raw || "").toLowerCase();
    if (text.includes("invalid login credentials")) {
      return "이메일 또는 비밀번호가 맞지 않아요.";
    }
    if (text.includes("user already registered")) {
      return "이미 가입된 이메일이에요. 「접속하기」로 들어와 주세요.";
    }
    if (text.includes("password") && text.includes("least")) {
      return "비밀번호는 6자 이상으로 해 주세요.";
    }
    if (text.includes("email") && text.includes("invalid")) {
      return "이메일 주소를 확인해 주세요.";
    }
    if (text.includes("email not confirmed")) {
      return "메일 확인이 아직 켜져 있어요. 사장님께 말씀해 주시면 바로 풀어 드릴게요.";
    }
    if (
      text.includes("provider is not enabled") ||
      text.includes("unsupported provider") ||
      text.includes("missing oauth secret")
    ) {
      return provider === "apple"
        ? "애플 로그인이 아직 준비 중이에요. 사장님께 말씀해 주세요."
        : "구글 로그인이 아직 준비 중이에요. 사장님께 말씀해 주세요.";
    }
    if (text.includes("rate limit") || text.includes("too many")) {
      return "요청이 너무 많아요. 잠시 뒤에 다시 해 주세요.";
    }
    return raw || "처리하지 못했어요. 다시 해 주세요.";
  }

  async function startOAuth(provider: "google" | "apple") {
    if (busy || oauthBusy) return;
    setOauthBusy(provider);
    setMessage("");
    const label = provider === "google" ? "구글" : "애플";
    try {
      const supabase = createParentAuthBrowserClient();
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: parentAuthCallbackUrl(next),
          skipBrowserRedirect: false,
        },
      });
      if (error) {
        setMessage(
          friendlyAuthError(error.message, provider) ||
            `${label} 로그인을 시작하지 못했어요.`,
        );
        setOauthBusy(null);
        return;
      }
      if (data.url) {
        window.location.assign(data.url);
        return;
      }
      setMessage(`${label} 창을 열지 못했어요. 다시 해 주세요.`);
      setOauthBusy(null);
    } catch {
      setMessage(`${label} 창을 열지 못했어요. 다시 해 주세요.`);
      setOauthBusy(null);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || oauthBusy) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail.includes("@")) {
      setMessage("이메일 주소를 확인해 주세요.");
      return;
    }

    if (mode === "forgot") {
      setBusy(true);
      setMessage("");
      const supabase = createParentAuthBrowserClient();
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(
          trimmedEmail,
          { redirectTo: parentPasswordResetRedirectUrl() },
        );
        if (error) {
          setMessage(friendlyAuthError(error.message));
          setBusy(false);
          return;
        }
        setMessage(
          "비밀번호 바꾸는 메일을 보냈어요. 메일함을 확인해 주세요. (스팸함도 봐 주세요.)",
        );
        setBusy(false);
      } catch {
        setMessage("메일을 보내지 못했어요. 다시 해 주세요.");
        setBusy(false);
      }
      return;
    }

    if (password.length < 6) {
      setMessage("비밀번호는 6자 이상으로 해 주세요.");
      return;
    }
    if (mode === "signup" && password !== passwordConfirm) {
      setMessage("비밀번호 확인이 서로 달라요.");
      return;
    }

    setBusy(true);
    setMessage("");
    const supabase = createParentAuthBrowserClient();

    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setMessage(friendlyAuthError(error.message));
          setBusy(false);
          return;
        }
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setMessage(friendlyAuthError(error.message));
          setBusy(false);
          return;
        }
        if (!data.session) {
          // 메일 확인이 켜져 있으면 세션이 없음 → 바로 로그인 시도로 한 번 더
          const again = await supabase.auth.signInWithPassword({
            email: trimmedEmail,
            password,
          });
          if (again.error || !again.data.session) {
            setMessage(
              "가입은 됐는데 바로 들어오지 못했어요. 「접속하기」로 다시 눌러 보거나, 사장님께 말씀해 주세요.",
            );
            setBusy(false);
            return;
          }
        }
      }

      setMessage("로그인됐어요. 거실로 이동해요.");
      router.replace(next);
      router.refresh();
    } catch {
      setMessage("처리하지 못했어요. 다시 해 주세요.");
      setBusy(false);
    }
  }

  return (
    <div className="parent-login panel">
      <p className="muted">
        아이용이 아니에요. <strong>부모(보호자)</strong>만 로그인해 주세요.
        구독·상품 결제도 부모 계정으로 해요.
      </p>

      <div className="parent-login-primary" aria-label="빠른 로그인">
        <button
          type="button"
          className="btn-google btn-wide"
          disabled={busy || Boolean(oauthBusy)}
          onClick={() => void startOAuth("google")}
        >
          <span className="btn-google-logo" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 48 48" focusable="false">
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
              />
            </svg>
          </span>
          <span className="btn-google-label">
            {oauthBusy === "google" ? "구글 여는 중…" : "구글로 들어가기"}
          </span>
        </button>
        <button
          type="button"
          className="btn-apple btn-wide"
          disabled={busy || Boolean(oauthBusy)}
          onClick={() => void startOAuth("apple")}
        >
          <span className="btn-apple-logo" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" focusable="false">
              <path
                fill="currentColor"
                d="M16.365 1.43c0 1.14-.418 2.2-1.176 3.01-.79.85-2.09 1.5-3.24 1.41-.14-1.1.42-2.28 1.15-3.05.8-.85 2.2-1.48 3.266-1.37zM20.5 17.2c-.6 1.38-.89 1.99-1.67 3.21-1.08 1.66-2.61 3.73-4.51 3.75-1.69.02-2.13-1.1-4.43-1.09-2.3.01-2.79 1.12-4.48 1.1-1.9-.03-3.35-1.88-4.44-3.54C-.69 17.12-.1 12.3 1.86 9.66c1.26-1.7 2.91-2.7 4.58-2.7 1.71 0 2.78 1.12 4.19 1.12 1.37 0 2.2-1.12 4.2-1.12 1.5 0 3.09.82 4.22 2.23-3.71 2.04-3.11 7.35.45 8.01z"
              />
            </svg>
          </span>
          <span className="btn-apple-label">
            {oauthBusy === "apple" ? "애플 여는 중…" : "애플로 들어가기"}
          </span>
        </button>
      </div>

      <hr className="parent-login-rule" />

      <p className="tiny muted">
        또는 이메일과 비밀번호로 바로 들어와요.
      </p>

      <div
        className="vault-nav-row parent-auth-mode"
        style={{ marginBottom: "0.75rem" }}
      >
        <button
          type="button"
          className={`btn btn-soft${mode === "login" ? " is-active" : ""}`}
          onClick={() => {
            setMode("login");
            setMessage("");
          }}
          disabled={busy || Boolean(oauthBusy)}
        >
          접속하기
        </button>
        <button
          type="button"
          className={`btn btn-soft${mode === "signup" ? " is-active" : ""}`}
          onClick={() => {
            setMode("signup");
            setMessage("");
          }}
          disabled={busy || Boolean(oauthBusy)}
        >
          가입하기
        </button>
        <button
          type="button"
          className={`btn btn-soft${mode === "forgot" ? " is-active" : ""}`}
          onClick={() => {
            setMode("forgot");
            setMessage("");
          }}
          disabled={busy || Boolean(oauthBusy)}
        >
          비밀번호 찾기
        </button>
      </div>

      <form className="admin-form" onSubmit={(e) => void onSubmit(e)}>
        <label>
          이메일
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(ev) => setEmail(ev.target.value)}
            placeholder="부모 이메일"
            disabled={busy || Boolean(oauthBusy)}
          />
        </label>
        {mode !== "forgot" ? (
          <label>
            비밀번호
            <input
              type="password"
              autoComplete={
                mode === "signup" ? "new-password" : "current-password"
              }
              value={password}
              onChange={(ev) => setPassword(ev.target.value)}
              placeholder="6자 이상"
              disabled={busy || Boolean(oauthBusy)}
            />
          </label>
        ) : (
          <p className="tiny muted" style={{ margin: "0.25rem 0 0.75rem" }}>
            가입한 이메일을 넣으면, 비밀번호 바꾸는 메일을 보내 드려요.
          </p>
        )}
        {mode === "signup" ? (
          <label>
            비밀번호 확인
            <input
              type="password"
              autoComplete="new-password"
              value={passwordConfirm}
              onChange={(ev) => setPasswordConfirm(ev.target.value)}
              placeholder="한 번 더"
              disabled={busy || Boolean(oauthBusy)}
            />
          </label>
        ) : null}
        {mode === "signup" ? (
          <p className="tiny muted" style={{ margin: "0.25rem 0 0.5rem" }}>
            가입하면 이용약관·개인정보 안내에 동의한 것으로 봅니다. 부모
            계정으로 시청·구독·결제에 쓸 수 있어요.
          </p>
        ) : null}
        <button
          type="submit"
          className="btn btn-primary btn-wide"
          disabled={busy || Boolean(oauthBusy)}
        >
          {busy
            ? "처리 중…"
            : mode === "signup"
              ? "가입하기"
              : mode === "forgot"
                ? "바꾸는 메일 받기"
                : "접속하기"}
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
