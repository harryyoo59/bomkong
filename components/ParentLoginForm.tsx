"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createParentAuthBrowserClient } from "@/lib/parent-auth-browser";
import {
  parentAuthCallbackUrl,
  parentPasswordResetRedirectUrl,
  safeNextPath,
} from "@/lib/parent-auth";
import {
  PARENT_PHONE_COUNTRIES,
  toParentPhoneE164,
  type ParentPhoneCountry,
} from "@/lib/parent-phone";

type Props = {
  nextPath?: string;
  initialError?: string | null;
};

type Method = "choose" | "google" | "phone" | "email";
type EmailMode = "login" | "signup" | "forgot";
type PhoneStep = "phone" | "code";

/**
 * 1단계: 구글 / 전화 / 이메일 큰 버튼 3개
 * 2단계: 고른 방식으로 진행
 */
export function ParentLoginForm({ nextPath = "/", initialError }: Props) {
  const router = useRouter();
  const next = useMemo(() => safeNextPath(nextPath), [nextPath]);
  const [method, setMethod] = useState<Method>("choose");
  const [emailMode, setEmailMode] = useState<EmailMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [phoneCountry, setPhoneCountry] = useState<ParentPhoneCountry>("kr");
  const [phoneLocal, setPhoneLocal] = useState("");
  const [phoneE164, setPhoneE164] = useState("");
  const [phoneStep, setPhoneStep] = useState<PhoneStep>("phone");
  const [smsCode, setSmsCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(
    initialError === "login"
      ? "로그인에 실패했어요. 다시 해 주세요."
      : "",
  );

  const phonePlaceholder =
    PARENT_PHONE_COUNTRIES.find((c) => c.id === phoneCountry)?.placeholder ??
    "전화번호";

  function friendlyAuthError(raw: string): string {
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
      return "구글 로그인이 아직 준비 중이에요. 사장님께 말씀해 주세요.";
    }
    if (
      text.includes("phone_provider") ||
      text.includes("unsupported phone") ||
      (text.includes("sms") && text.includes("provider"))
    ) {
      return "전화 로그인이 아직 준비 중이에요. 사장님께 말씀해 주세요.";
    }
    if (text.includes("invalid") && text.includes("phone")) {
      return "전화번호를 확인해 주세요.";
    }
    if (
      text.includes("token") &&
      (text.includes("invalid") || text.includes("expired"))
    ) {
      return "문자 번호가 맞지 않거나 시간이 지났어요. 다시 받아 주세요.";
    }
    if (text.includes("rate limit") || text.includes("too many")) {
      return "요청이 너무 많아요. 잠시 뒤에 다시 해 주세요.";
    }
    return raw || "처리하지 못했어요. 다시 해 주세요.";
  }

  function goChoose() {
    setMethod("choose");
    setMessage("");
    setBusy(false);
    setPhoneStep("phone");
    setSmsCode("");
  }

  function pickMethod(nextMethod: Exclude<Method, "choose">) {
    setMethod(nextMethod);
    setMessage("");
    if (nextMethod === "phone") {
      setPhoneStep("phone");
      setSmsCode("");
    }
    if (nextMethod === "email") {
      setEmailMode("login");
    }
  }

  async function startGoogleLogin() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const supabase = createParentAuthBrowserClient();
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: parentAuthCallbackUrl(next),
          skipBrowserRedirect: false,
        },
      });
      if (error) {
        setMessage(
          friendlyAuthError(error.message) || "구글 로그인을 시작하지 못했어요.",
        );
        setBusy(false);
        return;
      }
      if (data.url) {
        window.location.assign(data.url);
        return;
      }
      setMessage("구글 창을 열지 못했어요. 다시 해 주세요.");
      setBusy(false);
    } catch {
      setMessage("구글 창을 열지 못했어요. 다시 해 주세요.");
      setBusy(false);
    }
  }

  async function sendPhoneCode(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;

    const e164 = toParentPhoneE164(phoneCountry, phoneLocal);
    if (!e164) {
      setMessage("전화번호를 확인해 주세요.");
      return;
    }

    setBusy(true);
    setMessage("");
    const supabase = createParentAuthBrowserClient();
    try {
      const { error } = await supabase.auth.signInWithOtp({
        phone: e164,
        options: { shouldCreateUser: true },
      });
      if (error) {
        setMessage(friendlyAuthError(error.message));
        setBusy(false);
        return;
      }
      setPhoneE164(e164);
      setPhoneStep("code");
      setSmsCode("");
      setMessage(
        "문자로 번호를 보냈어요. 받은 번호를 아래에 적고 「확인」을 눌러 주세요.",
      );
      setBusy(false);
    } catch {
      setMessage("문자를 보내지 못했어요. 다시 해 주세요.");
      setBusy(false);
    }
  }

  async function confirmPhoneCode(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;

    const token = smsCode.trim();
    if (!token) {
      setMessage("문자로 받은 번호를 적어 주세요.");
      return;
    }
    if (!phoneE164) {
      setMessage("전화번호를 다시 확인해 주세요.");
      setPhoneStep("phone");
      return;
    }

    setBusy(true);
    setMessage("");
    const supabase = createParentAuthBrowserClient();
    try {
      const { error } = await supabase.auth.verifyOtp({
        phone: phoneE164,
        token,
        type: "sms",
      });
      if (error) {
        setMessage(friendlyAuthError(error.message));
        setBusy(false);
        return;
      }
      setMessage("로그인됐어요. 거실로 이동해요.");
      router.replace(next);
      router.refresh();
    } catch {
      setMessage("확인하지 못했어요. 다시 해 주세요.");
      setBusy(false);
    }
  }

  async function onEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail.includes("@")) {
      setMessage("이메일 주소를 확인해 주세요.");
      return;
    }

    if (emailMode === "forgot") {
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
    if (emailMode === "signup" && password !== passwordConfirm) {
      setMessage("비밀번호 확인이 서로 달라요.");
      return;
    }

    setBusy(true);
    setMessage("");
    const supabase = createParentAuthBrowserClient();

    try {
      if (emailMode === "login") {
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

      {method === "choose" ? (
        <div className="parent-login-methods" aria-label="로그인 방식 고르기">
          <p className="tiny muted" style={{ margin: "0 0 0.35rem" }}>
            아래 중에서 하나를 눌러 주세요.
          </p>
          <button
            type="button"
            className="btn-google btn-wide"
            disabled={busy}
            onClick={() => pickMethod("google")}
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
            <span className="btn-google-label">구글로 로그인하기</span>
          </button>
          <button
            type="button"
            className="btn-login-method btn-wide"
            disabled={busy}
            onClick={() => pickMethod("phone")}
          >
            전화로 로그인하기
          </button>
          <button
            type="button"
            className="btn-login-method btn-wide"
            disabled={busy}
            onClick={() => pickMethod("email")}
          >
            이메일로 로그인하기
          </button>
        </div>
      ) : null}

      {method === "google" ? (
        <div className="parent-login-step">
          <p className="tiny muted" style={{ margin: "0 0 0.75rem" }}>
            구글 계정으로 바로 들어와요.
          </p>
          <button
            type="button"
            className="btn-google btn-wide"
            disabled={busy}
            onClick={() => void startGoogleLogin()}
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
              {busy ? "구글 여는 중…" : "구글로 들어가기"}
            </span>
          </button>
          <button
            type="button"
            className="btn btn-soft btn-wide"
            style={{ marginTop: "0.65rem" }}
            disabled={busy}
            onClick={goChoose}
          >
            뒤로
          </button>
        </div>
      ) : null}

      {method === "phone" ? (
        <div className="parent-login-step">
          <p className="tiny muted" style={{ margin: "0 0 0.75rem" }}>
            나라만 고르고, 평소 쓰는 번호만 넣으면 돼요.
          </p>
          {phoneStep === "phone" ? (
            <form className="admin-form" onSubmit={(e) => void sendPhoneCode(e)}>
              <label>
                나라
                <select
                  className="parent-phone-country"
                  value={phoneCountry}
                  onChange={(ev) =>
                    setPhoneCountry(ev.target.value as ParentPhoneCountry)
                  }
                  disabled={busy}
                >
                  {PARENT_PHONE_COUNTRIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                전화번호
                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  value={phoneLocal}
                  onChange={(ev) => setPhoneLocal(ev.target.value)}
                  placeholder={phonePlaceholder}
                  disabled={busy}
                />
              </label>
              <button
                type="submit"
                className="btn btn-primary btn-wide"
                disabled={busy}
              >
                {busy ? "보내는 중…" : "문자 번호 받기"}
              </button>
            </form>
          ) : (
            <form
              className="admin-form"
              onSubmit={(e) => void confirmPhoneCode(e)}
            >
              <p className="tiny muted" style={{ margin: "0 0 0.5rem" }}>
                문자로 받은 6자리 번호를 넣어 주세요.
              </p>
              <label>
                문자 번호
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={smsCode}
                  onChange={(ev) => setSmsCode(ev.target.value)}
                  placeholder="6자리"
                  disabled={busy}
                />
              </label>
              <button
                type="submit"
                className="btn btn-primary btn-wide"
                disabled={busy}
              >
                {busy ? "확인 중…" : "확인"}
              </button>
              <button
                type="button"
                className="btn btn-soft btn-wide"
                style={{ marginTop: "0.5rem" }}
                disabled={busy}
                onClick={() => {
                  setPhoneStep("phone");
                  setSmsCode("");
                  setMessage("");
                }}
              >
                번호 다시 넣기
              </button>
            </form>
          )}
          <button
            type="button"
            className="btn btn-soft btn-wide"
            style={{ marginTop: "0.65rem" }}
            disabled={busy}
            onClick={goChoose}
          >
            뒤로
          </button>
        </div>
      ) : null}

      {method === "email" ? (
        <div className="parent-login-step">
          <div
            className="vault-nav-row parent-auth-mode"
            style={{ marginBottom: "0.75rem" }}
          >
            <button
              type="button"
              className={`btn btn-soft${emailMode === "login" ? " is-active" : ""}`}
              onClick={() => {
                setEmailMode("login");
                setMessage("");
              }}
              disabled={busy}
            >
              접속하기
            </button>
            <button
              type="button"
              className={`btn btn-soft${emailMode === "signup" ? " is-active" : ""}`}
              onClick={() => {
                setEmailMode("signup");
                setMessage("");
              }}
              disabled={busy}
            >
              가입하기
            </button>
            <button
              type="button"
              className={`btn btn-soft${emailMode === "forgot" ? " is-active" : ""}`}
              onClick={() => {
                setEmailMode("forgot");
                setMessage("");
              }}
              disabled={busy}
            >
              비밀번호 찾기
            </button>
          </div>

          <form className="admin-form" onSubmit={(e) => void onEmailSubmit(e)}>
            <label>
              이메일
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(ev) => setEmail(ev.target.value)}
                placeholder="부모 이메일"
                disabled={busy}
              />
            </label>
            {emailMode !== "forgot" ? (
              <label>
                비밀번호
                <input
                  type="password"
                  autoComplete={
                    emailMode === "signup" ? "new-password" : "current-password"
                  }
                  value={password}
                  onChange={(ev) => setPassword(ev.target.value)}
                  placeholder="6자 이상"
                  disabled={busy}
                />
              </label>
            ) : (
              <p className="tiny muted" style={{ margin: "0.25rem 0 0.75rem" }}>
                가입한 이메일을 넣으면, 비밀번호 바꾸는 메일을 보내 드려요.
              </p>
            )}
            {emailMode === "signup" ? (
              <label>
                비밀번호 확인
                <input
                  type="password"
                  autoComplete="new-password"
                  value={passwordConfirm}
                  onChange={(ev) => setPasswordConfirm(ev.target.value)}
                  placeholder="한 번 더"
                  disabled={busy}
                />
              </label>
            ) : null}
            {emailMode === "signup" ? (
              <p className="tiny muted" style={{ margin: "0.25rem 0 0.5rem" }}>
                가입하면 이용약관·개인정보 안내에 동의한 것으로 봅니다. 부모
                계정으로 시청·구독·결제에 쓸 수 있어요.
              </p>
            ) : null}
            <button
              type="submit"
              className="btn btn-primary btn-wide"
              disabled={busy}
            >
              {busy
                ? "처리 중…"
                : emailMode === "signup"
                  ? "가입하기"
                  : emailMode === "forgot"
                    ? "바꾸는 메일 받기"
                    : "접속하기"}
            </button>
          </form>
          <button
            type="button"
            className="btn btn-soft btn-wide"
            style={{ marginTop: "0.65rem" }}
            disabled={busy}
            onClick={goChoose}
          >
            뒤로
          </button>
        </div>
      ) : null}

      {message ? (
        <p className="form-msg" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}
