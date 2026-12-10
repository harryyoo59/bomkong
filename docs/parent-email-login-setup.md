# 부모 로그인 — 사장님 한 번만

소설가처럼 **같은 화면에서 바로** 가입·접속합니다.
**구글**로도 들어올 수 있어요. 메일 링크는 쓰지 않아요. 애플은 당분간 안 켭니다.

## 1) 이메일 확인 끄기 (이미 하셨으면 OK)

메일 확인을 끄지 않으면, 이메일 가입 후에도 바로 안 들어올 수 있어요.

1. [이메일 로그인 설정](https://supabase.com/dashboard/project/gjqekmpapsqozahabytt/auth/providers) 열기
2. **Email** 누르기
3. **Confirm email** (메일로 확인받기) 를 **끄기**
4. 저장

## 2) 구글 로그인 켜기 (한 번)

구글 버튼이 실제로 열리려면, 아래를 **한 번** 맞춰 주세요.

### 가. 구글 쪽에서 열쇠 만들기

1. [구글 클라우드 콘솔](https://console.cloud.google.com/apis/credentials) 열기
2. **사용자 인증 정보 만들기** → **OAuth 클라이언트 ID**
3. 애플리케이션 유형: **웹 애플리케이션**
4. **승인된 리디렉션 URI**에 이것만 넣기:

```text
https://gjqekmpapsqozahabytt.supabase.co/auth/v1/callback
```

5. 만들고 나서 **클라이언트 ID** · **클라이언트 보안 비밀** 을 복사

(유튜브 숏츠용 열쇠와 **따로** 두는 게 안전해요. 같은 걸 써도 되지만 섞이면 나중에 헷갈려요.)

### 나. 저장소(로그인)에 붙이기

1. [구글 로그인 설정](https://supabase.com/dashboard/project/gjqekmpapsqozahabytt/auth/providers) 열기
2. **Google** 누르기 → **Enable Sign in with Google** 켜기
3. 위에서 복사한 **Client ID** · **Client Secret** 넣기
4. 저장

## 3) 사이트 주소 (이미 맞춰 두셨으면 OK)

[주소 설정](https://supabase.com/dashboard/project/gjqekmpapsqozahabytt/auth/url-configuration)

```text
Site URL: https://www.bom-kong.com
```

Redirect URLs에 아래가 있으면 됩니다.

```text
https://www.bom-kong.com/**
http://localhost:3000/**
```

## 쓰는 방법

1. 거실 → **로그인**
2. **구글로 들어가기** → 구글 계정 선택
3. 또는 **가입하기** / **접속하기**: 이메일 + 비밀번호

성공하면 거실 왼쪽이 **부모 나가기**로 바뀝니다.

## 아직 안 하는 것

- 애플 로그인
- 전화 로그인
