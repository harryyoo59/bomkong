# 부모 로그인 — 사장님 한 번만

소설가처럼 **같은 화면에서 바로** 가입·접속합니다.
**구글·애플**로도 들어올 수 있어요. 메일 링크는 쓰지 않아요.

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

## 3) 애플 로그인 켜기 (한 번)

애플은 구글보다 칸이 조금 더 있어요. **애플 개발자 계정**이 필요합니다.

### 가. 애플 쪽에서 준비

1. [애플 개발자](https://developer.apple.com/account) 로그인
2. **Identifiers** 에서
   - **App ID** 하나 만들고 **Sign In with Apple** 켜기
   - **Services ID** 하나 만들기 (이게 웹용 아이디)
3. Services ID 설정에서
   - **Sign In with Apple** 켜기 → Configure
   - Domains: `gjqekmpapsqozahabytt.supabase.co`
   - Return URLs:

```text
https://gjqekmpapsqozahabytt.supabase.co/auth/v1/callback
```

4. **Keys** 에서 **Sign In with Apple** 용 열쇠(.p8) 만들기 → **Key ID** 적어두기
5. 화면 오른쪽 위 **Team ID** (10자리) 적어두기

### 나. 저장소(로그인)에 붙이기

1. [애플 로그인 설정](https://supabase.com/dashboard/project/gjqekmpapsqozahabytt/auth/providers) 열기
2. **Apple** 누르기 → 켜기
3. 화면에 나오는 칸에 맞춰 넣기
   - **Client ID** = Services ID
   - **Secret Key** = 애플에서 만든 비밀(대시보드 안내에 따라 .p8·Team ID·Key ID로 만들거나 붙여 넣기)
4. 저장

참고: 애플 비밀 열쇠는 **약 6개월마다** 새로 만들어야 할 수 있어요. 그때 달력에 한 줄 표시해 두세요.

## 4) 사이트 주소 (이미 맞춰 두셨으면 OK)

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
2. **구글로 들어가기** 또는 **애플로 들어가기**
3. 또는 **가입하기** / **접속하기**: 이메일 + 비밀번호

성공하면 거실 왼쪽이 **부모 나가기**로 바뀝니다.

## 아직 안 하는 것

- 전화 로그인
