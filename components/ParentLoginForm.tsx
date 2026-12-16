"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createParentAuthBrowserClient,
  isInAppBrowser,
  readLastParentLoginEmail,
  rememberParentLoginEmail,
} from "@/lib/parent-auth-browser";
import {
  parentAuthFinishUrl,
  parentPasswordResetRedirectUrl,
  safeNextPath,
} from "@/lib/parent-auth";
import {
  PARENT_PHONE_COUNTRIES,
  toParentPhoneE164,
  type ParentPhoneCountry,
} from "@/lib/parent-phone";
import { ParentConsentBox } from "@/components/ParentConsentBox";

type Props = {
  nextPath?: string;
  initialError?: string | null;
};

type Method = "choose" | "phone" | "email";

/** 전화 인증은 다시 보여 줌. 한국 문자가 안 가서 버튼에 해외라고 적음. */
const SHOW_PHONE_LOGIN = true;
type EmailMode = "login" | "signup" | "forgot";
type PhoneStep = "phone" | "code";

/**
 * 첫 화면: 카카오·구글(바로 열림) / 전화 / 이메일
 * 전화·이메일은 고른 뒤 다음 단계로 진행
 * 신규 가입·카카오·구글·전화는 이용약관·개인정보 동의 체크 필수
 */
export function ParentLoginForm({ nextPath = "/", initialError }: Props) {
  const router = useRouter();
  const next = useMemo(() => safeNextPath(nextPath), [nextPath]);
  const [method, setMethod] = useState<Method>("choose");
  const [emailMode, setEmailMode] = useState<EmailMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [phoneCountry, setPhoneCountry] = useState<ParentPhoneCountry>("au");
  const [phoneLocal, setPhoneLocal] = useState("");
  const [phoneE164, setPhoneE164] = useState("");
  const [phoneStep, setPhoneStep] = useState<PhoneStep>("phone");
  const [smsCode, setSmsCode] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [oauthBusy, setOauthBusy] = useState<"kakao" | "google" | null>(null);
  const [inAppBrowser, setInAppBrowser] = useState(false);
  const [message, setMessage] = useState(
    initialError === "login"
      ? "로그인이 끝까지 안 됐어요. 위 동의에 체크한 뒤 카카오 또는 구글로 다시 눌러 주세요."
      : "",
  );

  useEffect(() => {
    setInAppBrowser(isInAppBrowser());
  }, []);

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
      return "카카오·구글 로그인이 아직 준비 중이에요. 사장님께 말씀해 주세요.";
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

  function requireConsent(): boolean {
    if (agreed) return true;
    setMessage("이용약관과 개인정보 안내에 동의해 주세요.");
    return false;
  }

  async function startKakaoLogin() {
    if (busy || oauthBusy) return;
    if (!requireConsent()) return;
    setBusy(true);
    setOauthBusy("kakao");
    setMessage("");
    try {
      const supabase = createParentAuthBrowserClient();
      // 구글과 같음 — 돌아올 주소는 /auth/finish (공개 사이트)
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "kakao",
        options: {
          redirectTo: parentAuthFinishUrl(next),
          skipBrowserRedirect: true,
        },
      });
      if (error) {
        setMessage(
          friendlyAuthError(error.message) ||
            "카카오 로그인을 시작하지 못했어요.",
        );
        setBusy(false);
        setOauthBusy(null);
        return;
      }
      if (data.url) {
        await new Promise((resolve) => window.setTimeout(resolve, 250));
        // 저장소 주소에는 이메일이 아직 없다. 카카오 주소로 바꾼 뒤에 이메일을 뺀다.
        const go = new URL("/auth/kakao/go", window.location.origin);
        go.searchParams.set("to", data.url);
        window.location.assign(go.toString());
        return;
      }
      setMessage("카카오 창을 열지 못했어요. 다시 해 주세요.");
      setBusy(false);
      setOauthBusy(null);
    } catch {
      setMessage("카카오 창을 열지 못했어요. 다시 해 주세요.");
      setBusy(false);
      setOauthBusy(null);
    }
  }

  async function startGoogleLogin() {
    if (busy || oauthBusy) return;
    if (!requireConsent()) return;
    if (inAppBrowser) {
      setMessage(
        "카톡·인스타 앱 안에서는 구글 로그인이 막혀요. Safari나 Chrome으로 연 뒤 다시 눌러 주세요. 카카오 로그인을 써 보셔도 돼요.",
      );
      return;
    }
    setBusy(true);
    setOauthBusy("google");
    setMessage("");
    try {
      const supabase = createParentAuthBrowserClient();
      const remembered = readLastParentLoginEmail();
      // 쿠키를 먼저 붙인 뒤 구글로 이동 (바로 보내면 폰에서 로그인이 끊길 수 있음)
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: parentAuthFinishUrl(next),
          skipBrowserRedirect: true,
          queryParams: remembered
            ? { login_hint: remembered }
            : undefined,
        },
      });
      if (error) {
        setMessage(
          friendlyAuthError(error.message) || "구글 로그인을 시작하지 못했어요.",
        );
        setBusy(false);
        setOauthBusy(null);
        return;
      }
      if (data.url) {
        // 코드 확인용 쿠키가 붙을 시간을 조금 줌
        await new Promise((resolve) => window.setTimeout(resolve, 250));
        window.location.assign(data.url);
        return;
      }
      setMessage("구글 창을 열지 못했어요. 다시 해 주세요.");
      setBusy(false);
      setOauthBusy(null);
    } catch {
      setMessage("구글 창을 열지 못했어요. 다시 해 주세요.");
      setBusy(false);
      setOauthBusy(null);
    }
  }

  async function sendPhoneCode(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!requireConsent()) return;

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
      const { data, error } = await supabase.auth.verifyOtp({
        phone: phoneE164,
        token,
        type: "sms",
      });
      if (error) {
        setMessage(friendlyAuthError(error.message));
        setBusy(false);
        return;
      }
      if (!data.session) {
        const again = await supabase.auth.getSession();
        if (!again.data.session) {
          setMessage(
            "번호는 맞는데 로그인이 안 남았어요. 잠시 뒤 다시 해 주세요.",
          );
          setBusy(false);
          return;
        }
      }
      setMessage("로그인됐어요. 거실로 이동해요.");
      // 쿠키가 확실히 반영되도록 거실로 새로 열기
      window.location.assign(next);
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
    if (emailMode === "signup" && !requireConsent()) {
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

      rememberParentLoginEmail(trimmedEmail);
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
          <ParentConsentBox
            id="consent-choose"
            checked={agreed}
            onChange={setAgreed}
            disabled={busy}
          />
          <p className="tiny muted" style={{ margin: "0 0 0.5rem" }}>
            카카오·구글을 누르면 그 화면이 열려요. 로그인이 끝나면 봄콩으로
            돌아옵니다. 한국에서는 카카오가 가장 편해요.
          </p>
          {inAppBrowser ? (
            <p
              className="tiny"
              role="alert"
              style={{
                margin: "0 0 0.75rem",
                padding: "0.65rem 0.75rem",
                borderRadius: "0.65rem",
                background: "rgba(180, 60, 40, 0.12)",
                color: "#7a2e22",
                lineHeight: 1.45,
              }}
            >
              카톡·인스타 같은 <strong>앱 안</strong>에서 열면 구글 로그인이
              자주 막혀요. 카카오 로그인을 쓰시거나, 오른쪽 위 ··· 에서{" "}
              <strong>Safari·Chrome으로 열기</strong> 한 뒤 다시 눌러 주세요.
            </p>
          ) : null}
          <button
            type="button"
            className="btn-kakao btn-wide"
            disabled={busy}
            onClick={() => void startKakaoLogin()}
          >
            <span className="btn-kakao-logo" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" focusable="false">
                <path
                  fill="#191919"
                  d="M12 3C6.48 3 2 6.58 2 11c0 2.84 1.86 5.33 4.66 6.74-.15.55-.96 3.5-1 3.66 0 0-.02.17.09.24.11.07.24.01.24.01.32-.04 3.68-2.42 4.25-2.82.57.08 1.16.12 1.76.12 5.52 0 10-3.58 10-8S17.52 3 12 3z"
                />
              </svg>
            </span>
            <span className="btn-kakao-label">
              {oauthBusy === "kakao" ? "카카오 여는 중…" : "카카오로 로그인하기"}
            </span>
          </button>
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
              {oauthBusy === "google" ? "구글 여는 중…" : "구글로 로그인하기"}
            </span>
          </button>
          <button
            type="button"
            className="btn-login-method btn-wide"
            disabled={busy}
            onClick={() => pickMethod("email")}
          >
            이메일로 로그인하기
          </button>
          <button
            type="button"
            className="btn-login-method btn-wide btn-login-pending"
            disabled
          >
            전화번호 연결(한국)
            <span className="btn-login-pending-note">연결 작업중</span>
          </button>
          {SHOW_PHONE_LOGIN ? (
            <button
              type="button"
              className="btn-login-method btn-wide"
              disabled={busy}
              onClick={() => pickMethod("phone")}
            >
              전화로 로그인하기 (해외)
            </button>
          ) : null}
        </div>
      ) : null}

      {SHOW_PHONE_LOGIN && method === "phone" ? (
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
              <ParentConsentBox
                id="consent-phone"
                checked={agreed}
                onChange={setAgreed}
                disabled={busy}
              />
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
              <ParentConsentBox
                id="consent-email-signup"
                checked={agreed}
                onChange={setAgreed}
                disabled={busy}
              />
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
