-- 결제·회원 잠금 함수: 손님(anon)·로그인 유저 실행 막기
-- service_role(앱 관리 통로)만 실행. 비밀글 검사도 표로 고정.

create table if not exists public.billing_write_guard (
  id integer primary key check (id = 1),
  write_secret text not null
);

insert into public.billing_write_guard (id, write_secret)
values (1, 'm7l2T9OxW8W23ZbRhl3YlWVKp3woHuANojCYxjyDw42O2V')
on conflict (id) do update set write_secret = excluded.write_secret;

revoke all on public.billing_write_guard from anon, authenticated;
grant select on public.billing_write_guard to service_role;

create or replace function public.billing_secret_ok(p_secret text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  expected text;
begin
  if p_secret is null or length(trim(p_secret)) < 16 then
    return false;
  end if;
  select write_secret into expected from public.billing_write_guard where id = 1;
  if expected is null or expected = '' then
    return false;
  end if;
  return p_secret is not distinct from expected;
end;
$$;

revoke all on function public.billing_secret_ok(text) from public, anon, authenticated;
grant execute on function public.billing_secret_ok(text) to service_role;

-- 기존 결제 함수들의 느슨한 비밀 검사를 billing_secret_ok 로 교체
create or replace function public.apply_member_billing(
  p_secret text,
  p_member_id text,
  p_billing_status text,
  p_stripe_customer_id text default null,
  p_stripe_subscription_id text default null,
  p_paid_until timestamptz default null,
  p_email text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;
  if p_member_id is null or length(trim(p_member_id)) < 1 then
    raise exception 'member id missing';
  end if;
  if p_billing_status is null
     or p_billing_status not in ('none', 'paid', 'past_due', 'canceled') then
    raise exception 'bad billing status';
  end if;

  insert into public.members as m (
    id, email, billing_status, stripe_customer_id, stripe_subscription_id, paid_until, updated_at
  )
  values (
    trim(p_member_id),
    coalesce(nullif(trim(p_email), ''), ''),
    p_billing_status,
    nullif(trim(coalesce(p_stripe_customer_id, '')), ''),
    nullif(trim(coalesce(p_stripe_subscription_id, '')), ''),
    p_paid_until,
    now()
  )
  on conflict (id) do update set
    email = case
      when nullif(trim(coalesce(excluded.email, '')), '') is not null then excluded.email
      else m.email
    end,
    billing_status = excluded.billing_status,
    stripe_customer_id = coalesce(excluded.stripe_customer_id, m.stripe_customer_id),
    stripe_subscription_id = coalesce(excluded.stripe_subscription_id, m.stripe_subscription_id),
    paid_until = excluded.paid_until,
    updated_at = now();
end;
$$;

create or replace function public.apply_emoticon_billing(
  p_secret text,
  p_member_id text,
  p_billing_status text,
  p_stripe_customer_id text default null,
  p_stripe_subscription_id text default null,
  p_paid_until timestamptz default null,
  p_email text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;
  if p_member_id is null or length(trim(p_member_id)) < 1 then
    raise exception 'member id missing';
  end if;
  if p_billing_status is null
     or p_billing_status not in ('none', 'paid', 'past_due', 'canceled') then
    raise exception 'bad billing status';
  end if;

  insert into public.members as m (
    id, email, billing_status, stripe_customer_id,
    emoticon_billing_status, emoticon_stripe_subscription_id, emoticon_paid_until, updated_at
  )
  values (
    trim(p_member_id),
    coalesce(nullif(trim(p_email), ''), ''),
    'none',
    nullif(trim(coalesce(p_stripe_customer_id, '')), ''),
    p_billing_status,
    nullif(trim(coalesce(p_stripe_subscription_id, '')), ''),
    p_paid_until,
    now()
  )
  on conflict (id) do update set
    email = case
      when nullif(trim(coalesce(excluded.email, '')), '') is not null then excluded.email
      else m.email
    end,
    stripe_customer_id = coalesce(excluded.stripe_customer_id, m.stripe_customer_id),
    emoticon_billing_status = excluded.emoticon_billing_status,
    emoticon_stripe_subscription_id = coalesce(
      excluded.emoticon_stripe_subscription_id,
      m.emoticon_stripe_subscription_id
    ),
    emoticon_paid_until = excluded.emoticon_paid_until,
    updated_at = now();
end;
$$;

create or replace function public.find_member_id_by_email(
  p_secret text,
  p_email text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  found_id text;
  want text := lower(trim(coalesce(p_email, '')));
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;
  if want is null or length(want) < 3 or position('@' in want) < 2 then
    return null;
  end if;

  select m.id into found_id
  from public.members m
  where lower(trim(m.email)) = want
  order by m.updated_at desc nulls last
  limit 1;

  return found_id;
end;
$$;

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
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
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
    id, token, gifter_member_id, plan, billing_status, created_at, updated_at
  )
  values (
    trim(p_id), trim(p_token), trim(p_gifter_member_id), p_plan, 'none', now(), now()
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
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;
  if p_gift_id is null or length(trim(p_gift_id)) < 1 then
    raise exception 'gift id missing';
  end if;
  if p_billing_status is null
     or p_billing_status not in ('none', 'paid', 'past_due', 'canceled') then
    raise exception 'bad billing status';
  end if;

  update public.emoticon_gifts
  set
    billing_status = p_billing_status,
    stripe_customer_id = coalesce(
      nullif(trim(coalesce(p_stripe_customer_id, '')), ''),
      stripe_customer_id
    ),
    stripe_subscription_id = coalesce(
      nullif(trim(coalesce(p_stripe_subscription_id, '')), ''),
      stripe_subscription_id
    ),
    paid_until = p_paid_until,
    updated_at = now()
  where id = trim(p_gift_id);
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
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;
  if p_stripe_subscription_id is null or length(trim(p_stripe_subscription_id)) < 1 then
    raise exception 'subscription missing';
  end if;
  if p_billing_status is null
     or p_billing_status not in ('none', 'paid', 'past_due', 'canceled') then
    raise exception 'bad billing status';
  end if;

  update public.emoticon_gifts
  set
    billing_status = p_billing_status,
    stripe_customer_id = coalesce(
      nullif(trim(coalesce(p_stripe_customer_id, '')), ''),
      stripe_customer_id
    ),
    paid_until = p_paid_until,
    updated_at = now()
  where stripe_subscription_id = trim(p_stripe_subscription_id);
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
  row public.emoticon_gifts%rowtype;
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;
  if p_token is null or length(trim(p_token)) < 16 then
    return null;
  end if;

  select * into row
  from public.emoticon_gifts
  where token = trim(p_token)
  limit 1;

  if not found then
    return null;
  end if;

  return json_build_object(
    'id', row.id,
    'token', row.token,
    'gifter_member_id', row.gifter_member_id,
    'plan', row.plan,
    'billing_status', row.billing_status,
    'stripe_customer_id', row.stripe_customer_id,
    'stripe_subscription_id', row.stripe_subscription_id,
    'paid_until', row.paid_until,
    'created_at', row.created_at,
    'updated_at', row.updated_at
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
  row public.emoticon_gifts%rowtype;
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;
  if p_id is null or length(trim(p_id)) < 1 then
    return null;
  end if;

  select * into row
  from public.emoticon_gifts
  where id = trim(p_id)
  limit 1;

  if not found then
    return null;
  end if;

  return json_build_object(
    'id', row.id,
    'token', row.token,
    'gifter_member_id', row.gifter_member_id,
    'plan', row.plan,
    'billing_status', row.billing_status,
    'stripe_customer_id', row.stripe_customer_id,
    'stripe_subscription_id', row.stripe_subscription_id,
    'paid_until', row.paid_until,
    'created_at', row.created_at,
    'updated_at', row.updated_at
  );
end;
$$;

-- 손님·로그인 유저 실행 권한 제거 (관리 통로 service_role 만)
revoke all on function public.apply_member_billing(text, text, text, text, text, timestamptz, text) from public, anon, authenticated;
grant execute on function public.apply_member_billing(text, text, text, text, text, timestamptz, text) to service_role;

revoke all on function public.apply_emoticon_billing(text, text, text, text, text, timestamptz, text) from public, anon, authenticated;
grant execute on function public.apply_emoticon_billing(text, text, text, text, text, timestamptz, text) to service_role;

revoke all on function public.find_member_id_by_email(text, text) from public, anon, authenticated;
grant execute on function public.find_member_id_by_email(text, text) to service_role;

revoke all on function public.create_emoticon_gift(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.create_emoticon_gift(text, text, text, text, text) to service_role;

revoke all on function public.apply_emoticon_gift_billing(text, text, text, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.apply_emoticon_gift_billing(text, text, text, text, text, timestamptz) to service_role;

revoke all on function public.apply_emoticon_gift_billing_by_subscription(text, text, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.apply_emoticon_gift_billing_by_subscription(text, text, text, text, timestamptz) to service_role;

revoke all on function public.get_emoticon_gift_by_token(text, text) from public, anon, authenticated;
grant execute on function public.get_emoticon_gift_by_token(text, text) to service_role;

revoke all on function public.get_emoticon_gift_by_id(text, text) from public, anon, authenticated;
grant execute on function public.get_emoticon_gift_by_id(text, text) to service_role;

revoke all on function public.parent_signup_counts() from public, anon, authenticated;
grant execute on function public.parent_signup_counts() to service_role;

revoke all on function public.parent_active_counts() from public, anon, authenticated;
grant execute on function public.parent_active_counts() to service_role;
