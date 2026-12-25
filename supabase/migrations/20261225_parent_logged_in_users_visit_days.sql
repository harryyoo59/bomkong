-- 회원현황: 로그인 아이디 화면을 전체 가입 회원으로 넓히고, 사람마다 방문 일수를 붙임
-- 사장님·봇은 넣지 않음. 방문 일수는 시드니 날짜, 같은 날은 한 번만 셈.
-- 운영 반영 전에 이 파일만 저장소에 둠.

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
      select id, email, last_sign_in_at
      from auth.users
      where email is not null
        and email <> ''
        and lower(email) <> 'harryyoo59@gmail.com'
        and email not ilike '%+bomkong-probe%'
        and email not ilike '%@example.com'
        and email not ilike '%bot%@%'
        and coalesce(raw_user_meta_data->>'is_bot', '') <> 'true'
    ),
    bounds as (
      select
        date_trunc('day', now() at time zone 'Australia/Sydney') as today_start,
        date_trunc('week', now() at time zone 'Australia/Sydney') as week_start,
        date_trunc('month', now() at time zone 'Australia/Sydney') as month_start
    ),
    visit_days as (
      select e.id, d.visit_day
      from eligible e
      inner join (
        select
          substring(v.person_key from 6)::uuid as user_id,
          v.visit_day
        from public.room_visit_days v
        where v.person_key like 'user:%'
          and v.room in ('app', 'coupang', 'shops')
        union
        select
          s.user_id,
          (coalesce(s.updated_at, s.created_at) at time zone 'Australia/Sydney')::date as visit_day
        from auth.sessions s
      ) d on d.user_id = e.id
    ),
    rows as (
      select
        e.email as email,
        exists (
          select 1
          from auth.sessions s
          where s.user_id = e.id
            and (s.not_after is null or s.not_after > now())
        ) as is_logged_in,
        coalesce(
          (
            select max(s.created_at)
            from auth.sessions s
            where s.user_id = e.id
              and (s.not_after is null or s.not_after > now())
          ),
          e.last_sign_in_at
        ) as logged_in_at,
        (
          select count(*)::int
          from visit_days vd, bounds b
          where vd.id = e.id
            and vd.visit_day >= (b.month_start - interval '1 month')::date
            and vd.visit_day < b.month_start::date
        ) as last_month,
        (
          select count(*)::int
          from visit_days vd, bounds b
          where vd.id = e.id
            and vd.visit_day >= b.month_start::date
            and vd.visit_day < (b.month_start + interval '1 month')::date
        ) as this_month,
        (
          select count(*)::int
          from visit_days vd, bounds b
          where vd.id = e.id
            and vd.visit_day >= (b.week_start - interval '1 week')::date
            and vd.visit_day < b.week_start::date
        ) as last_week,
        (
          select count(*)::int
          from visit_days vd, bounds b
          where vd.id = e.id
            and vd.visit_day >= b.week_start::date
            and vd.visit_day < (b.week_start + interval '1 week')::date
        ) as this_week,
        (
          select count(*)::int
          from visit_days vd, bounds b
          where vd.id = e.id
            and vd.visit_day = b.today_start::date
        ) as today
      from eligible e
    )
    select coalesce(
      json_agg(
        json_build_object(
          'email', r.email,
          'isLoggedIn', r.is_logged_in,
          'loggedInAt', r.logged_in_at,
          'visitDays', json_build_object(
            'lastMonth', r.last_month,
            'thisMonth', r.this_month,
            'lastWeek', r.last_week,
            'thisWeek', r.this_week,
            'today', r.today
          )
        )
        order by r.is_logged_in desc, r.logged_in_at desc nulls last, r.email
      ),
      '[]'::json
    )
    from rows r
  );
end;
$$;

revoke all on function public.parent_logged_in_users(text) from public, anon, authenticated;
grant execute on function public.parent_logged_in_users(text) to service_role;
