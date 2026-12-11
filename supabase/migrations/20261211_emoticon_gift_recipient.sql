-- 선물 받은 사람(로그인 계정)에 선물을 묶어, 쿠키가 없어도 무료 이용 유지

alter table public.emoticon_gifts
  add column if not exists recipient_member_id text;

create index if not exists emoticon_gifts_recipient_idx
  on public.emoticon_gifts (recipient_member_id);

create or replace function public.gift_row_json(p_row public.emoticon_gifts)
returns json
language sql
stable
as $$
  select json_build_object(
    'id', p_row.id,
    'token', p_row.token,
    'gifter_member_id', p_row.gifter_member_id,
    'recipient_member_id', p_row.recipient_member_id,
    'plan', p_row.plan,
    'billing_status', p_row.billing_status,
    'stripe_customer_id', p_row.stripe_customer_id,
    'stripe_subscription_id', p_row.stripe_subscription_id,
    'paid_until', p_row.paid_until,
    'created_at', p_row.created_at,
    'updated_at', p_row.updated_at
  );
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
  gift_row public.emoticon_gifts%rowtype;
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;
  if p_token is null or length(trim(p_token)) < 16 then
    return null;
  end if;

  select * into gift_row
  from public.emoticon_gifts
  where token = trim(p_token)
  limit 1;

  if not found then
    return null;
  end if;

  return public.gift_row_json(gift_row);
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
  gift_row public.emoticon_gifts%rowtype;
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;
  if p_id is null or length(trim(p_id)) < 1 then
    return null;
  end if;

  select * into gift_row
  from public.emoticon_gifts
  where id = trim(p_id)
  limit 1;

  if not found then
    return null;
  end if;

  return public.gift_row_json(gift_row);
end;
$$;

-- 선물 링크/쿠키로 들어온 선물을 로그인 계정에 붙임
create or replace function public.claim_emoticon_gift_recipient(
  p_secret text,
  p_token text,
  p_member_id text
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  gift_row public.emoticon_gifts%rowtype;
  want_token text := trim(coalesce(p_token, ''));
  want_member text := trim(coalesce(p_member_id, ''));
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;
  if length(want_token) < 16 or length(want_member) < 1 then
    return null;
  end if;

  select * into gift_row
  from public.emoticon_gifts
  where token = want_token
  limit 1;

  if not found then
    return null;
  end if;

  -- 이미 다른 계정에 묶였으면 그대로 두고 실패(null)
  if gift_row.recipient_member_id is not null
     and length(trim(gift_row.recipient_member_id)) > 0
     and trim(gift_row.recipient_member_id) <> want_member then
    return null;
  end if;

  update public.emoticon_gifts
  set
    recipient_member_id = want_member,
    updated_at = now()
  where id = gift_row.id
  returning * into gift_row;

  return public.gift_row_json(gift_row);
end;
$$;

-- 로그인 계정에 묶인 살아 있는 선물 1개
create or replace function public.get_emoticon_gift_for_member(
  p_secret text,
  p_member_id text
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  gift_row public.emoticon_gifts%rowtype;
  want_member text := trim(coalesce(p_member_id, ''));
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;
  if length(want_member) < 1 then
    return null;
  end if;

  select * into gift_row
  from public.emoticon_gifts
  where recipient_member_id = want_member
    and billing_status in ('paid', 'past_due')
    and (
      paid_until is null
      or paid_until > (now() - interval '1 day')
    )
  order by paid_until desc nulls last, updated_at desc
  limit 1;

  if not found then
    return null;
  end if;

  return public.gift_row_json(gift_row);
end;
$$;

revoke all on function public.gift_row_json(public.emoticon_gifts) from public, anon, authenticated;
grant execute on function public.gift_row_json(public.emoticon_gifts) to service_role;

revoke all on function public.get_emoticon_gift_by_token(text, text) from public, anon, authenticated;
grant execute on function public.get_emoticon_gift_by_token(text, text) to service_role;

revoke all on function public.get_emoticon_gift_by_id(text, text) from public, anon, authenticated;
grant execute on function public.get_emoticon_gift_by_id(text, text) to service_role;

revoke all on function public.claim_emoticon_gift_recipient(text, text, text) from public, anon, authenticated;
grant execute on function public.claim_emoticon_gift_recipient(text, text, text) to service_role;

revoke all on function public.get_emoticon_gift_for_member(text, text) from public, anon, authenticated;
grant execute on function public.get_emoticon_gift_for_member(text, text) to service_role;
