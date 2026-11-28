# 봄콩 월 정기구독 (Stripe) 설정

Harry가 Stripe에 만든 **봄콩 월 정기구독**을 사이트에 연결할 때 쓰는 안내입니다.  
키 값은 이 문서·코드에 넣지 마세요. Vercel(호스팅) 환경변수에만 넣습니다.

## 이미 만들어 둔 Stripe 쪽

- 계정: Cham Zone Interactive (live)
- 상품: 봄콩 월 정기구독
- 가격: 매월 3,000 KRW (소수점 없는 통화)

## Vercel에 넣을 환경변수 이름

| 이름 | 설명 |
|------|------|
| `STRIPE_SECRET_KEY` | Stripe 비밀키 (live `sk_live_…`) |
| `STRIPE_PUBLISHABLE_KEY` | Stripe 공개키 (live `pk_live_…`) — 호스팅 Checkout만 쓰면 필수는 아님 |
| `STRIPE_PRICE_ID` | 월 정기구독 가격 ID (`price_…`) |
| `STRIPE_WEBHOOK_SECRET` | 웹훅 서명 비밀 (`whsec_…`) |
| `BILLING_APP_SECRET` | 웹훅이 회원 상태를 저장할 때 쓰는 앱 비밀 (직접 긴 글 만들기) |
| `NEXT_PUBLIC_SITE_URL` | `https://www.bom-kong.com` (이미 있으면 그대로) |

키가 없으면 구독 버튼은 **「준비 중」**만 보이고, 사이트는 그대로 동작합니다.

## 웹훅 주소

```
https://www.bom-kong.com/api/stripe/webhook
```

Stripe 대시보드 → Developers → Webhooks → Add endpoint (live)에 위 주소를 넣습니다.

## 들어야 할 이벤트

- `checkout.session.completed`
- `invoice.paid`
- `invoice.payment_failed`
- `customer.subscription.updated`
- `customer.subscription.deleted`

웹훅을 만든 뒤 **Signing secret**을 `STRIPE_WEBHOOK_SECRET`에 넣습니다.

## 결제 흐름 (코드)

1. 로비 → 구독 → **보호자 확인**
2. 부모 로그인 (안 되어 있으면 로그인 화면)
3. Stripe Checkout (subscription 모드)
4. 웹훅이 Supabase `members` 테이블에 구독 상태 저장

## Harry가 할 일 요약

1. Vercel에 위 환경변수 넣기 (값 포함)
2. Stripe live 웹훅 만들고 이벤트·서명 비밀 연결
3. (선택) Customer Portal을 Stripe 대시보드에서 켜 두면 해지·카드 변경이 쉬움
