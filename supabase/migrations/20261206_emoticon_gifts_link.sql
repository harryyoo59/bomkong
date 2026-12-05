-- 이모티콘 선물 링크: 로그인 없이 기간 동안 이용
create table if not exists public.emoticon_gifts (
  id text primary key,
  token text not null unique,
  gifter_member_id text not null,
  plan text not null
    check (plan = any (array['monthly'::text, 'yearly'::text])),
  billing_status text not null default 'none'
    check (billing_status = any (array['none'::text, 'paid'::text, 'past_due'::text, 'canceled'::text])),
  stripe_customer_id text,
  stripe_subscription_id text,
  paid_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists emoticon_gifts_token_idx
  on public.emoticon_gifts (token);
create index if not exists emoticon_gifts_subscription_idx
  on public.emoticon_gifts (stripe_subscription_id);
create index if not exists emoticon_gifts_gifter_idx
  on public.emoticon_gifts (gifter_member_id);

alter table public.emoticon_gifts enable row level security;

revoke all on public.emoticon_gifts from anon, authenticated;
-- 읽기·쓰기는 아래 비밀 함수만

create or replace function public.create_emoticon_gift(
  p_secret text,
  p_id text,
  p_token text,
  p_gifter_member_id text,
  p_plan text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  expected text := coalesce(current_setting('app.billing_app_secret', true), '');
begin
  if p_secret is null or length(trim(p_secret)) < 8 then
    raise exception 'billing secret missing';
  end if;
  if expected <> '' and p_secret <> expected then
    raise exception 'billing secret mismatch';
  end if;
  if p_id is null or length(trim(p_id)) < 8 then
    raise exception 'gift id missing';
  end if;
  if p_token is null or length(trim(p_token)) < 16 then
    raise exception 'gift token missing';
  end if;
  if p_gifter_member_id is null or length(trim(p_gifter_member_id)) < 1 then
    raise exception 'gifter missing';
  end if;
  if p_plan is null or p_plan not in ('monthly', 'yearly') then
    raise exception 'bad plan';
  end if;

  insert into public.emoticon_gifts (
    id,
    token,
    gifter_member_id,
    plan,
    billing_status,
    created_at,
    updated_at
  )
  values (
    trim(p_id),
    trim(p_token),
    trim(p_gifter_member_id),
    p_plan,
    'none',
    now(),
    now()
  );
end;
$$;

create or replace function public.apply_emoticon_gift_billing(
  p_secret text,
  p_gift_id text,
  p_billing_status text,
  p_stripe_customer_id text default null,
  p_stripe_subscription_id text default null,
  p_paid_until timestamptz default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  expected text := coalesce(current_setting('app.billing_app_secret', true), '');
begin
  if p_secret is null or length(trim(p_secret)) < 8 then
    raise exception 'billing secret missing';
  end if;
  if expected <> '' and p_secret <> expected then
    raise exception 'billing secret mismatch';
  end if;
  if p_gift_id is null or length(trim(p_gift_id)) < 1 then
    raise exception 'gift id missing';
  end if;
  if p_billing_status is null
     or p_billing_status not in ('none', 'paid', 'past_due', 'canceled') then
    raise exception 'bad billing status';
  end if;

  update public.emoticon_gifts as g
  set
    billing_status = p_billing_status,
    stripe_customer_id = coalesce(
      nullif(trim(coalesce(p_stripe_customer_id, '')), ''),
      g.stripe_customer_id
    ),
    stripe_subscription_id = coalesce(
      nullif(trim(coalesce(p_stripe_subscription_id, '')), ''),
      g.stripe_subscription_id
    ),
    paid_until = case
      when p_billing_status = 'canceled' then null
      else coalesce(p_paid_until, g.paid_until)
    end,
    updated_at = now()
  where g.id = trim(p_gift_id);

  if not found then
    raise exception 'gift not found';
  end if;
end;
$$;

create or replace function public.apply_emoticon_gift_billing_by_subscription(
  p_secret text,
  p_stripe_subscription_id text,
  p_billing_status text,
  p_stripe_customer_id text default null,
  p_paid_until timestamptz default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  expected text := coalesce(current_setting('app.billing_app_secret', true), '');
  sub_id text := nullif(trim(coalesce(p_stripe_subscription_id, '')), '');
begin
  if p_secret is null or length(trim(p_secret)) < 8 then
    raise exception 'billing secret missing';
  end if;
  if expected <> '' and p_secret <> expected then
    raise exception 'billing secret mismatch';
  end if;
  if sub_id is null then
    raise exception 'subscription id missing';
  end if;
  if p_billing_status is null
     or p_billing_status not in ('none', 'paid', 'past_due', 'canceled') then
    raise exception 'bad billing status';
  end if;

  update public.emoticon_gifts as g
  set
    billing_status = p_billing_status,
    stripe_customer_id = coalesce(
      nullif(trim(coalesce(p_stripe_customer_id, '')), ''),
      g.stripe_customer_id
    ),
    stripe_subscription_id = sub_id,
    paid_until = case
      when p_billing_status = 'canceled' then null
      else coalesce(p_paid_until, g.paid_until)
    end,
    updated_at = now()
  where g.stripe_subscription_id = sub_id;
end;
$$;

create or replace function public.get_emoticon_gift_by_token(
  p_secret text,
  p_token text
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  expected text := coalesce(current_setting('app.billing_app_secret', true), '');
  row_data public.emoticon_gifts%rowtype;
  want text := trim(coalesce(p_token, ''));
begin
  if p_secret is null or length(trim(p_secret)) < 8 then
    raise exception 'billing secret missing';
  end if;
  if expected <> '' and p_secret <> expected then
    raise exception 'billing secret mismatch';
  end if;
  if length(want) < 16 then
    return null;
  end if;

  select * into row_data
  from public.emoticon_gifts g
  where g.token = want
  limit 1;

  if not found then
    return null;
  end if;

  return json_build_object(
    'id', row_data.id,
    'token', row_data.token,
    'gifter_member_id', row_data.gifter_member_id,
    'plan', row_data.plan,
    'billing_status', row_data.billing_status,
    'stripe_customer_id', row_data.stripe_customer_id,
    'stripe_subscription_id', row_data.stripe_subscription_id,
    'paid_until', row_data.paid_until,
    'created_at', row_data.created_at,
    'updated_at', row_data.updated_at
  );
end;
$$;

create or replace function public.get_emoticon_gift_by_id(
  p_secret text,
  p_id text
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  expected text := coalesce(current_setting('app.billing_app_secret', true), '');
  row_data public.emoticon_gifts%rowtype;
  want text := trim(coalesce(p_id, ''));
begin
  if p_secret is null or length(trim(p_secret)) < 8 then
    raise exception 'billing secret missing';
  end if;
  if expected <> '' and p_secret <> expected then
    raise exception 'billing secret mismatch';
  end if;
  if length(want) < 1 then
    return null;
  end if;

  select * into row_data
  from public.emoticon_gifts g
  where g.id = want
  limit 1;

  if not found then
    return null;
  end if;

  return json_build_object(
    'id', row_data.id,
    'token', row_data.token,
    'gifter_member_id', row_data.gifter_member_id,
    'plan', row_data.plan,
    'billing_status', row_data.billing_status,
    'stripe_customer_id', row_data.stripe_customer_id,
    'stripe_subscription_id', row_data.stripe_subscription_id,
    'paid_until', row_data.paid_until,
    'created_at', row_data.created_at,
    'updated_at', row_data.updated_at
  );
end;
$$;

revoke all on function public.create_emoticon_gift(text, text, text, text, text) from public;
grant execute on function public.create_emoticon_gift(text, text, text, text, text)
  to anon, authenticated, service_role;

revoke all on function public.apply_emoticon_gift_billing(text, text, text, text, text, timestamptz) from public;
grant execute on function public.apply_emoticon_gift_billing(text, text, text, text, text, timestamptz)
  to anon, authenticated, service_role;

revoke all on function public.apply_emoticon_gift_billing_by_subscription(text, text, text, text, timestamptz) from public;
grant execute on function public.apply_emoticon_gift_billing_by_subscription(text, text, text, text, timestamptz)
  to anon, authenticated, service_role;

revoke all on function public.get_emoticon_gift_by_token(text, text) from public;
grant execute on function public.get_emoticon_gift_by_token(text, text)
  to anon, authenticated, service_role;

revoke all on function public.get_emoticon_gift_by_id(text, text) from public;
grant execute on function public.get_emoticon_gift_by_id(text, text)
  to anon, authenticated, service_role;
