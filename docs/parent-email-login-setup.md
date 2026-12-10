# 부모 로그인 — 사장님 한 번만

소설가처럼 **같은 화면에서 바로** 가입·접속합니다.
**구글**로도 들어올 수 있어요. 메일 링크는 쓰지 않아요.

## 1) 이메일 확인 끄기 (이미 하셨으면 OK)

메일 확인을 끄지 않으면, 이메일 가입 후에도 바로 안 들어올 수 있어요.

1. [이메일 로그인 설정](https://supabase.com/dashboard/project/gjqekmpapsqozahabytt/auth/providers) 열기
2. **Email** 누르기
3. **Confirm email** (메일로 확인받기) 를 **끄기**
4. 저장

## 2) 구글 로그인 켜기 (이미 하셨으면 OK)

1. [구글 클라우드 콘솔](https://console.cloud.google.com/apis/credentials) 에서 웹용 열쇠 만들기
2. **승인된 리디렉션 URI**:

```text
https://gjqekmpapsqozahabytt.supabase.co/auth/v1/callback
```

3. [구글 로그인 설정](https://supabase.com/dashboard/project/gjqekmpapsqozahabytt/auth/providers) → **Google** 켜고 Client ID·Secret 넣기 → 저장

## 3) 사이트 주소 (이미 맞춰 두셨으면 OK)

[주소 설정](https://supabase.com/dashboard/project/gjqekmpapsqozahabytt/auth/url-configuration)

```text
Site URL: https://www.bom-kong.com
```

Redirect URLs:

```text
https://www.bom-kong.com/**
http://localhost:3000/**
```

## 쓰는 방법

1. 거실 → **로그인**
2. **구글로 들어가기** → 구글 계정 선택
3. 또는 **가입하기** / **접속하기**: 이메일 + 비밀번호

성공하면 거실 왼쪽이 **부모 나가기**로 바뀝니다.

## 하지 않는 것

- 애플 로그인 (안 함)
- 전화 로그인
