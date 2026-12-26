-- 회원현황: 로그인 없이 봄콩에 방문한 손님 인원
-- 하루·한 손님당 한 줄. 시드니 날짜. 전월/금월/전주/금주/오늘.
-- 관리자·봇·탐침은 넣지 않음. 예전 쇼핑 손님·오늘 실시간 손님 기록은 옮겨 담음.

create table if not exists public.guest_site_visit_days (
  visitor_key text not null,
  visit_date date not null,
  constraint guest_site_visit_days_pkey primary key (visitor_key, visit_date),
  constraint guest_site_visit_days_visitor_check check (
    visitor_key ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  )
);

create index if not exists guest_site_visit_days_visit_date_idx
  on public.guest_site_visit_days (visit_date);

alter table public.guest_site_visit_days enable row level security;

revoke all on table public.guest_site_visit_days from public, anon, authenticated;

create or replace function public.record_guest_site_visit(
  p_secret text,
  p_visitor_key text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  visitor text;
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;

  visitor := lower(btrim(coalesce(p_visitor_key, '')));
  if visitor ~ '^guest:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    visitor := substring(visitor from 7);
  elsif visitor ~ '^anon:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    visitor := substring(visitor from 6);
  end if;

  if visitor !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return;
  end if;

  insert into public.guest_site_visit_days (visitor_key, visit_date)
  values (
    visitor,
    (timezone('Australia/Sydney', now()))::date
  )
  on conflict (visitor_key, visit_date) do nothing;
end;
$$;

revoke all on function public.record_guest_site_visit(text, text) from public, anon, authenticated;
grant execute on function public.record_guest_site_visit(text, text) to service_role;

create or replace function public.parent_guest_visit_counts()
returns json
language sql
stable
security definer
set search_path = public
as $$
  with bounds as (
    select
      (timezone('Australia/Sydney', now()))::date as today_start,
      date_trunc('week', timezone('Australia/Sydney', now()))::date as week_start,
      date_trunc('month', timezone('Australia/Sydney', now()))::date as month_start
  )
  select json_build_object(
    'lastMonth', (
      select count(distinct visitor_key)::int
      from public.guest_site_visit_days, bounds
      where visit_date >= (bounds.month_start - interval '1 month')::date
        and visit_date < bounds.month_start
    ),
    'thisMonth', (
      select count(distinct visitor_key)::int
      from public.guest_site_visit_days, bounds
      where visit_date >= bounds.month_start
        and visit_date < (bounds.month_start + interval '1 month')::date
    ),
    'lastWeek', (
      select count(distinct visitor_key)::int
      from public.guest_site_visit_days, bounds
      where visit_date >= (bounds.week_start - interval '1 week')::date
        and visit_date < bounds.week_start
    ),
    'thisWeek', (
      select count(distinct visitor_key)::int
      from public.guest_site_visit_days, bounds
      where visit_date >= bounds.week_start
        and visit_date < (bounds.week_start + interval '1 week')::date
    ),
    'today', (
      select count(distinct visitor_key)::int
      from public.guest_site_visit_days, bounds
      where visit_date = bounds.today_start
    )
  );
$$;

revoke all on function public.parent_guest_visit_counts() from public, anon, authenticated;
grant execute on function public.parent_guest_visit_counts() to service_role;

-- 예전 기록: 로그인 없이 쿠팡·상품 방에 온 손님
insert into public.guest_site_visit_days (visitor_key, visit_date)
select distinct
  lower(substring(person_key from 7)),
  visit_day
from public.room_visit_days
where person_key like 'guest:%'
  and room in ('coupang', 'shops')
on conflict (visitor_key, visit_date) do nothing;

-- 예전 기록: 실시간 활동에 남은 로그인 안 한 손님
insert into public.guest_site_visit_days (visitor_key, visit_date)
select distinct
  lower(substring(person_key from 6)),
  (bucket_start at time zone 'Australia/Sydney')::date
from public.realtime_activity_buckets
where person_key like 'anon:%'
on conflict (visitor_key, visit_date) do nothing;
