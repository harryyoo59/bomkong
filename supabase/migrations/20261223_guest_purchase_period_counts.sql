-- 회원현황: 로그인 없이 물건구매로 간 손님을 전월·금월·전주·금주·오늘로 나눔
-- 시드니 날짜. 쿠팡 방과 상품 구매 방을 합쳐 한 사람으로 셈.

create or replace function public.parent_login_visit_counts()
returns json
language sql
stable
security definer
set search_path = public, auth
as $$
  with eligible as (
    select id
    from auth.users
    where email is not null
      and email <> ''
      and lower(email) <> 'harryyoo59@gmail.com'
      and email not ilike '%+bomkong-probe%'
      and email not ilike '%@example.com'
      and email not ilike '%bot%@%'
      and coalesce(raw_user_meta_data->>'is_bot', '') <> 'true'
  ),
  logged_in as (
    select distinct e.id
    from eligible e
    inner join auth.sessions s on s.user_id = e.id
    where s.not_after is null or s.not_after > now()
  ),
  visited as (
    select l.id
    from logged_in l
    where exists (
      select 1
      from public.room_visit_days v
      where v.person_key = 'user:' || l.id::text
        and v.room in ('app', 'coupang', 'shops')
    )
    or exists (
      select 1
      from auth.sessions s
      where s.user_id = l.id
        and (s.not_after is null or s.not_after > now())
        and coalesce(s.updated_at, s.created_at) > s.created_at + interval '1 minute'
    )
  ),
  bounds as (
    select
      (timezone('Australia/Sydney', now()))::date as today_start,
      date_trunc('week', timezone('Australia/Sydney', now()))::date as week_start,
      date_trunc('month', timezone('Australia/Sydney', now()))::date as month_start
  )
  select json_build_object(
    'loggedInNow', (select count(*)::int from logged_in),
    'loggedInVisited', (select count(*)::int from visited),
    'loggedInNotVisited', (
      select count(*)::int
      from logged_in l
      where not exists (select 1 from visited v where v.id = l.id)
    ),
    'guestPurchase', (
      select count(distinct person_key)::int
      from public.room_visit_days
      where person_key like 'guest:%'
        and room in ('coupang', 'shops')
    ),
    'guestPurchaseLastMonth', (
      select count(distinct person_key)::int
      from public.room_visit_days, bounds
      where person_key like 'guest:%'
        and room in ('coupang', 'shops')
        and visit_day >= (bounds.month_start - interval '1 month')::date
        and visit_day < bounds.month_start
    ),
    'guestPurchaseThisMonth', (
      select count(distinct person_key)::int
      from public.room_visit_days, bounds
      where person_key like 'guest:%'
        and room in ('coupang', 'shops')
        and visit_day >= bounds.month_start
        and visit_day < (bounds.month_start + interval '1 month')::date
    ),
    'guestPurchaseLastWeek', (
      select count(distinct person_key)::int
      from public.room_visit_days, bounds
      where person_key like 'guest:%'
        and room in ('coupang', 'shops')
        and visit_day >= (bounds.week_start - interval '1 week')::date
        and visit_day < bounds.week_start
    ),
    'guestPurchaseThisWeek', (
      select count(distinct person_key)::int
      from public.room_visit_days, bounds
      where person_key like 'guest:%'
        and room in ('coupang', 'shops')
        and visit_day >= bounds.week_start
        and visit_day < (bounds.week_start + interval '1 week')::date
    ),
    'guestPurchaseToday', (
      select count(distinct person_key)::int
      from public.room_visit_days, bounds
      where person_key like 'guest:%'
        and room in ('coupang', 'shops')
        and visit_day = bounds.today_start
    )
  );
$$;

revoke all on function public.parent_login_visit_counts() from public, anon, authenticated;
grant execute on function public.parent_login_visit_counts() to service_role;
