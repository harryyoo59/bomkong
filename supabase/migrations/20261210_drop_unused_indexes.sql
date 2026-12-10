-- 한 번도 쓰이지 않은 일반 색인만 정리 (유일·기본키 색인은 건드리지 않음)

drop index if exists public.emoticon_gifts_gifter_idx;
drop index if exists public.emoticon_gifts_subscription_idx;
drop index if exists public.emoticon_gifts_token_idx; -- token 유일 색인(emoticon_gifts_token_key)은 유지

drop index if exists public.emoticon_items_shelf_copy_count_idx;

drop index if exists public.members_email_idx;
drop index if exists public.members_emoticon_subscription_idx;
drop index if exists public.members_stripe_customer_idx;
drop index if exists public.members_stripe_subscription_idx;
