"use client";

import Link from "next/link";

/**
 * 예전 비밀글 폼 자리.
 * 입장 방법은 화면에 적지 않는다.
 */
export function AdminLoginForm() {
  return (
    <div className="admin-login-form">
      <Link className="btn btn-primary btn-wide" href="/">
        거실로 돌아가기
      </Link>
    </div>
  );
}
