# 봄콩 이모티콘 이용 (Stripe) 설정

정기 구독(영상)과 **같은 Stripe 계정**을 쓰되, 이모티콘용 **가격 2개**를 따로 만듭니다.  
키·가격 번호는 이 문서에 넣지 마세요. Vercel 환경변수에만 넣습니다.

## 이미 만든 상품·가격 (live)

- 상품: **봄콩 이모티콘 이용**
- 월: 매월 1,000 KRW (반복)
- 년: 매년 10,000 KRW (반복)

코드에 live 기본 가격 번호가 들어가 있어, 비밀키만 있으면 결제 창이 열립니다.  
환경변수에 넣으면 그 값을 우선합니다.

## Vercel에 넣을 이름

| 이름 | 설명 |
|------|------|
| `STRIPE_EMOTICON_MONTHLY_PRICE_ID` | 이모티콘 월 가격 ID (`price_…`) |
| `STRIPE_EMOTICON_YEARLY_PRICE_ID` | 이모티콘 년 가격 ID (`price_…`) |

이미 있는 것 (그대로 사용):

- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `BILLING_APP_SECRET`
- 웹훅 주소 `https://www.bom-kong.com/api/stripe/webhook` (이모티콘도 같은 주소)

웹훅 이벤트는 영상 구독과 같습니다. 코드가 `kind=emoticon`이면 이모티콘 칸에 저장합니다.

## Harry가 할 일

1. Stripe live에서 위 상품·가격 2개 만들기
2. Vercel → bomkong → 환경변수에 월·년 가격 ID 두 개 넣기 (Production)
3. 다시 올리기(Redeploy) 한 번
4. 부모 로그인 → 이모티콘 방 → 월/년 버튼으로 결제 창이 여는지 확인

가격 ID가 없으면 버튼은 보이지만 「아직 결제 준비 중」안내만 나옵니다.
