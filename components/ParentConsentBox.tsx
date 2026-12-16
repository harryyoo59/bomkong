"use client";

import Link from "next/link";

type Props = {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  id?: string;
};

/** 가입·신규 로그인 전 동의 체크 (약관·개인정보 링크 포함) */
export function ParentConsentBox({
  checked,
  onChange,
  disabled = false,
  id = "parent-consent",
}: Props) {
  return (
    <label
      className={`parent-consent${checked ? " is-checked" : ""}`}
      htmlFor={id}
    >
      <input
        id={id}
        className="parent-consent-box"
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(ev) => onChange(ev.target.checked)}
      />
      <span className="parent-consent-mark" aria-hidden="true" />
      <span className="parent-consent-text">
        <Link href="/terms" target="_blank" rel="noopener noreferrer">
          이용약관
        </Link>
        과{" "}
        <Link href="/privacy" target="_blank" rel="noopener noreferrer">
          개인정보 안내
        </Link>
        에 동의합니다. (필수)
      </span>
    </label>
  );
}
