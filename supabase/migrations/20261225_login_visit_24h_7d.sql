-- 회원현황: 지금 로그인한 회원의 앱 방문을 최근 24시간·최근 7일로 나눔
-- 기존 loggedInVisited / visited 누적값은 그대로 두고, 새 칸만 더함.
-- 사장님·봇은 넣지 않음. 방문 시각이 없는 예전 줄은 시드니 날짜로 봄.

alter table public.room_visit_days
  add column if not exists last_visited_at timestamptz;

create or replace function public.record_room_visit(
  p_secret text,
  p_person_key text,
  p_room text
)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid;
  em text;
  meta jsonb;
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;
  if p_room is null or p_room not in ('coupang', 'shops', 'app') then
    return;
  end if;
  if p_person_key is null
     or p_person_key !~ '^(user|guest):[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
    return;
  end if;

  -- 앱 방문은 로그인한 회원만 적는다
  if p_room = 'app' and left(p_person_key, 5) <> 'user:' then
    return;
  end if;

  if left(p_person_key, 5) = 'user:' then
    uid := substring(p_person_key from 6)::uuid;
    select u.email, u.raw_user_meta_data
      into em, meta
    from auth.users u
    where u.id = uid;

    if em is null or btrim(em) = '' then
      return;
    end if;
    if lower(em) = 'harryyoo59@gmail.com' then
      return;
    end if;
    if em ilike '%+bomkong-probe%'
       or em ilike '%@example.com'
       or em ilike '%bot%@%'
       or coalesce(meta->>'is_bot', '') = 'true' then
      return;
    end if;
  end if;

  insert into public.room_visit_days (person_key, room, visit_day, last_visited_at)
  values (
    p_person_key,
    p_room,
    (timezone('Australia/Sydney', now()))::date,
    now()
  )
  on conflict (person_key, room, visit_day) do update
    set last_visited_at = now();
end;
$$;

revoke all on function public.record_room_visit(text, text, text) from public, anon, authenticated;
grant execute on function public.record_room_visit(text, text, text) to service_role;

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
  visited_24h as (
    select l.id
    from logged_in l
    where exists (
      select 1
      from public.room_visit_days v
      where v.person_key = 'user:' || l.id::text
        and v.room in ('app', 'coupang', 'shops')
        and (
          (
            v.last_visited_at is not null
            and v.last_visited_at >= now() - interval '24 hours'
          )
          or (
            v.last_visited_at is null
            and v.visit_day >= (timezone('Australia/Sydney', now()))::date
          )
        )
    )
    or exists (
      select 1
      from auth.sessions s
      where s.user_id = l.id
        and (s.not_after is null or s.not_after > now())
        and coalesce(s.updated_at, s.created_at) >= now() - interval '24 hours'
        and coalesce(s.updated_at, s.created_at) > s.created_at + interval '1 minute'
    )
  ),
  visited_7d as (
    select l.id
    from logged_in l
    where exists (
      select 1
      from public.room_visit_days v
      where v.person_key = 'user:' || l.id::text
        and v.room in ('app', 'coupang', 'shops')
        and (
          v.last_visited_at >= now() - interval '7 days'
          or v.visit_day >= (timezone('Australia/Sydney', now()))::date - 6
        )
    )
    or exists (
      select 1
      from auth.sessions s
      where s.user_id = l.id
        and (s.not_after is null or s.not_after > now())
        and coalesce(s.updated_at, s.created_at) >= now() - interval '7 days'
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
    'loggedInVisited24h', (select count(*)::int from visited_24h),
    'loggedInNotVisited24h', (
      select count(*)::int
      from logged_in l
      where not exists (select 1 from visited_24h v where v.id = l.id)
    ),
    'loggedInVisited7d', (select count(*)::int from visited_7d),
    'loggedInNotVisited7d', (
      select count(*)::int
      from logged_in l
      where not exists (select 1 from visited_7d v where v.id = l.id)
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

create or replace function public.parent_logged_in_users(p_secret text)
returns json
language plpgsql
stable
security definer
set search_path to 'public', 'auth'
as $$
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;

  return (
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
    visited_24h as (
      select l.id
      from logged_in l
      where exists (
        select 1
        from public.room_visit_days v
        where v.person_key = 'user:' || l.id::text
          and v.room in ('app', 'coupang', 'shops')
          and (
            (
              v.last_visited_at is not null
              and v.last_visited_at >= now() - interval '24 hours'
            )
            or (
              v.last_visited_at is null
              and v.visit_day >= (timezone('Australia/Sydney', now()))::date
            )
          )
      )
      or exists (
        select 1
        from auth.sessions s
        where s.user_id = l.id
          and (s.not_after is null or s.not_after > now())
          and coalesce(s.updated_at, s.created_at) >= now() - interval '24 hours'
          and coalesce(s.updated_at, s.created_at) > s.created_at + interval '1 minute'
      )
    ),
    visited_7d as (
      select l.id
      from logged_in l
      where exists (
        select 1
        from public.room_visit_days v
        where v.person_key = 'user:' || l.id::text
          and v.room in ('app', 'coupang', 'shops')
          and (
            v.last_visited_at >= now() - interval '7 days'
            or v.visit_day >= (timezone('Australia/Sydney', now()))::date - 6
          )
      )
      or exists (
        select 1
        from auth.sessions s
        where s.user_id = l.id
          and (s.not_after is null or s.not_after > now())
          and coalesce(s.updated_at, s.created_at) >= now() - interval '7 days'
          and coalesce(s.updated_at, s.created_at) > s.created_at + interval '1 minute'
      )
    ),
    rows as (
      select
        u.email as email,
        coalesce(
          (
            select max(s.created_at)
            from auth.sessions s
            where s.user_id = l.id
              and (s.not_after is null or s.not_after > now())
          ),
          u.last_sign_in_at
        ) as logged_in_at,
        (
          select max(coalesce(s.updated_at, s.created_at))
          from auth.sessions s
          where s.user_id = l.id
            and (s.not_after is null or s.not_after > now())
        ) as last_active_at,
        exists (select 1 from visited v where v.id = l.id) as visited,
        exists (select 1 from visited_24h v where v.id = l.id) as visited_24h,
        exists (select 1 from visited_7d v where v.id = l.id) as visited_7d
      from logged_in l
      inner join auth.users u on u.id = l.id
    )
    select coalesce(
      json_agg(
        json_build_object(
          'email', r.email,
          'loggedInAt', r.logged_in_at,
          'lastActiveAt', r.last_active_at,
          'visited', r.visited,
          'visited24h', r.visited_24h,
          'visited7d', r.visited_7d
        )
        order by r.last_active_at desc nulls last, r.email
      ),
      '[]'::json
    )
    from rows r
  );
end;
$$;

revoke all on function public.parent_logged_in_users(text) from public, anon, authenticated;
grant execute on function public.parent_logged_in_users(text) to service_role;
