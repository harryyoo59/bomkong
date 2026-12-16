-- 회원현황: 이모티콘을 산 사람 수. 하루·한 사람당 한 줄. 시드니 날짜.
-- 사장님·봇은 넣지 않음. 선물도 산 사람(보낸 사람)으로 센다.

create table if not exists public.emoticon_purchase_days (
  member_id text not null,
  purchase_day date not null,
  constraint emoticon_purchase_days_pkey primary key (member_id, purchase_day),
  constraint emoticon_purchase_days_member_check check (
    length(btrim(member_id)) >= 1 and length(member_id) <= 80
  )
);

create index if not exists emoticon_purchase_days_day_idx
  on public.emoticon_purchase_days (purchase_day);

alter table public.emoticon_purchase_days enable row level security;

revoke all on table public.emoticon_purchase_days from public, anon, authenticated;

create or replace function public.emoticon_buyer_allowed(p_member_id text)
returns boolean
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  em text;
  meta jsonb;
begin
  if p_member_id is null or btrim(p_member_id) = '' then
    return false;
  end if;

  select m.email into em
  from public.members m
  where m.id = btrim(p_member_id);

  if em is null then
    select u.email, u.raw_user_meta_data
      into em, meta
    from auth.users u
    where u.id::text = btrim(p_member_id);
  end if;

  if em is null or btrim(em) = '' then
    return false;
  end if;
  if lower(em) = 'harryyoo59@gmail.com' then
    return false;
  end if;
  if em ilike '%+bomkong-probe%'
     or em ilike '%@example.com'
     or em ilike '%bot%@%'
     or coalesce(meta->>'is_bot', '') = 'true' then
    return false;
  end if;
  return true;
end;
$$;

revoke all on function public.emoticon_buyer_allowed(text) from public, anon, authenticated;
grant execute on function public.emoticon_buyer_allowed(text) to service_role;

create or replace function public.record_emoticon_purchase(
  p_secret text,
  p_member_id text default null,
  p_gift_id text default null,
  p_subscription_id text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  buyer text;
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;

  buyer := nullif(btrim(coalesce(p_member_id, '')), '');
  if buyer is null and nullif(btrim(coalesce(p_gift_id, '')), '') is not null then
    select g.gifter_member_id into buyer
    from public.emoticon_gifts g
    where g.id = btrim(p_gift_id);
  end if;
  if buyer is null and nullif(btrim(coalesce(p_subscription_id, '')), '') is not null then
    select g.gifter_member_id into buyer
    from public.emoticon_gifts g
    where g.stripe_subscription_id = btrim(p_subscription_id)
    limit 1;
  end if;

  if buyer is null or not public.emoticon_buyer_allowed(buyer) then
    return;
  end if;

  insert into public.emoticon_purchase_days (member_id, purchase_day)
  values (buyer, (timezone('Australia/Sydney', now()))::date)
  on conflict (member_id, purchase_day) do nothing;
end;
$$;

revoke all on function public.record_emoticon_purchase(text, text, text, text) from public, anon, authenticated;
grant execute on function public.record_emoticon_purchase(text, text, text, text) to service_role;

create or replace function public.emoticon_purchase_counts(p_secret text)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  today_start date;
  week_start date;
  month_start date;
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;

  today_start := (timezone('Australia/Sydney', now()))::date;
  week_start := date_trunc('week', timezone('Australia/Sydney', now()))::date;
  month_start := date_trunc('month', timezone('Australia/Sydney', now()))::date;

  return json_build_object(
    'lastMonth', (
      select count(distinct member_id)::int
      from public.emoticon_purchase_days
      where purchase_day >= (month_start - interval '1 month')::date
        and purchase_day < month_start
    ),
    'thisMonth', (
      select count(distinct member_id)::int
      from public.emoticon_purchase_days
      where purchase_day >= month_start
        and purchase_day < (month_start + interval '1 month')::date
    ),
    'lastWeek', (
      select count(distinct member_id)::int
      from public.emoticon_purchase_days
      where purchase_day >= (week_start - interval '1 week')::date
        and purchase_day < week_start
    ),
    'thisWeek', (
      select count(distinct member_id)::int
      from public.emoticon_purchase_days
      where purchase_day >= week_start
        and purchase_day < (week_start + interval '1 week')::date
    ),
    'today', (
      select count(distinct member_id)::int
      from public.emoticon_purchase_days
      where purchase_day = today_start
    )
  );
end;
$$;

revoke all on function public.emoticon_purchase_counts(text) from public, anon, authenticated;
grant execute on function public.emoticon_purchase_counts(text) to service_role;

-- 이미 결제 중인 사람은 마지막으로 저장된 날로 한 번 넣는다.
insert into public.emoticon_purchase_days (member_id, purchase_day)
select m.id, (m.updated_at at time zone 'Australia/Sydney')::date
from public.members m
where m.emoticon_billing_status in ('paid', 'past_due')
  and coalesce(m.emoticon_stripe_subscription_id, '') <> ''
  and public.emoticon_buyer_allowed(m.id)
on conflict (member_id, purchase_day) do nothing;

insert into public.emoticon_purchase_days (member_id, purchase_day)
select g.gifter_member_id, (g.updated_at at time zone 'Australia/Sydney')::date
from public.emoticon_gifts g
where g.billing_status in ('paid', 'past_due')
  and public.emoticon_buyer_allowed(g.gifter_member_id)
on conflict (member_id, purchase_day) do nothing;
