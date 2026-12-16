import { NextResponse, type NextRequest } from "next/server";
import { kakaoAuthorizeUrlWithoutEmail } from "@/lib/parent-auth";
import { SUPABASE_URL } from "@/lib/supabase-public";

function fail(request: NextRequest) {
  const back = request.nextUrl.clone();
  back.pathname = "/parent-login";
  back.search = "";
  back.searchParams.set("error", "login");
  return NextResponse.redirect(back);
}

/**
 * 로그인 저장소가 카카오 주소를 만들 때 이메일을 꼭 넣습니다.
 * 그 주소로 가기 직전에 이메일만 빼고, 닉네임·사진만 남깁니다.
 */
export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("to") || "";
  let authorize: URL;
  try {
    authorize = new URL(raw);
  } catch {
    return fail(request);
  }

  let allowed: URL;
  try {
    allowed = new URL(SUPABASE_URL);
  } catch {
    return fail(request);
  }
  if (authorize.origin === "https://kauth.kakao.com") {
    const direct = new URL(kakaoAuthorizeUrlWithoutEmail(authorize.toString()));
    if (direct.searchParams.get("scope")?.split(/[\s,]+/).includes("account_email")) {
      return fail(request);
    }
    return NextResponse.redirect(direct);
  }

  if (
    authorize.origin !== allowed.origin ||
    authorize.pathname !== "/auth/v1/authorize" ||
    authorize.searchParams.get("provider") !== "kakao"
  ) {
    return fail(request);
  }

  let location = "";
  try {
    const res = await fetch(authorize.toString(), {
      redirect: "manual",
      cache: "no-store",
    });
    location = res.headers.get("location") || "";
  } catch {
    return fail(request);
  }
  if (!location) return fail(request);

  let kakao: URL;
  try {
    kakao = new URL(kakaoAuthorizeUrlWithoutEmail(location));
  } catch {
    return fail(request);
  }
  if (kakao.origin !== "https://kauth.kakao.com") return fail(request);
  if (kakao.searchParams.get("scope")?.split(/[\s,]+/).includes("account_email")) {
    return fail(request);
  }

  return NextResponse.redirect(kakao);
}
