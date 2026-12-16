# 부모 로그인 — 사장님 한 번만

소설가처럼 **같은 화면에서 바로** 가입·접속합니다.
**카카오·구글·전화(문자)** 로도 들어올 수 있어요. 메일 링크는 쓰지 않아요.

## 1) 이메일 확인 끄기 (이미 하셨으면 OK)

1. [이메일 로그인 설정](https://supabase.com/dashboard/project/gjqekmpapsqozahabytt/auth/providers) 열기
2. **Email** → **Confirm email** 끄기 → 저장

## 2) 구글 로그인 켜기 (이미 하셨으면 OK)

1. [구글 클라우드](https://console.cloud.google.com/apis/credentials) 웹용 열쇠
2. 돌아올 주소:

```text
https://gjqekmpapsqozahabytt.supabase.co/auth/v1/callback
```

3. [구글 로그인 설정](https://supabase.com/dashboard/project/gjqekmpapsqozahabytt/auth/providers) → Google 켜고 열쇠 넣기

## 2-1) 카카오 로그인 켜기 (한국 손님용 · 아직 꺼져 있음)

사이트 코드에는 카카오 버튼이 있지만, **아래를 사장님이 켜야** 실제로 들어옵니다.
(에이전트가 카카오·수파베이스 열쇠를 만들거나 바꾸지 않음)

1. [카카오 개발자](https://developers.kakao.com/) → 앱 만들기
2. **REST API 키** 확인 (이게 Client ID)
3. 카카오 로그인 켜기 + **Client Secret** 만들기·활성화
4. Redirect URI(돌아올 주소)에 아래만 넣기:

```text
https://gjqekmpapsqozahabytt.supabase.co/auth/v1/callback
```

5. 동의 항목: 닉네임·프로필 사진 (이메일이 필요하면 Biz 앱 + account_email)
6. [수파베이스 Kakao 설정](https://supabase.com/dashboard/project/gjqekmpapsqozahabytt/auth/providers) → **Kakao 켜기** → REST API 키·Client Secret 넣기 → 저장
7. 이메일을 안 받으면 수파베이스 Kakao에서 **Allow users without an email** 켜기

## 3) 전화 로그인 켜기 (한 번)

문자를 보내려면 **문자 보내는 회사** 열쇠가 필요해요. (예: Twilio)

1. 문자 보내는 회사에 가입해 계정·열쇠 받기
2. [전화 로그인 설정](https://supabase.com/dashboard/project/gjqekmpapsqozahabytt/auth/providers) 열기
3. **Phone** 켜기
4. 문자 회사(Twilio 등) 정보 넣기 → 저장

손님 화면:
- 나라만 고름 (한국 기본 · 호주 · 미국 · 캐나다 · 일본 · 뉴질랜드)
- **번호만** 넣음 (국가 번호는 안 넣음)
- 문자 6자리 확인 → 로그인

## 4) 사이트 주소 (이미 맞춰 두셨으면 OK)

[주소 설정](https://supabase.com/dashboard/project/gjqekmpapsqozahabytt/auth/url-configuration)

```text
Site URL: https://www.bom-kong.com
```

```text
https://www.bom-kong.com/**
http://localhost:3000/**
```

## 쓰는 방법

1. 거실 → **로그인**
2. 카카오 / 구글 / 전화 / 이메일·비밀번호

성공하면 거실 왼쪽이 **로그 아웃**으로 바뀝니다.

## 하지 않는 것

- 애플 로그인 (안 함)
