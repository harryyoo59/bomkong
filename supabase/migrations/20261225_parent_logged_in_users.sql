-- 회원현황: 지금 로그인한 회원의 아이디(이메일) 목록
-- 사장님·봇은 넣지 않음. 조건은 parent_login_visit_counts 와 같음.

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
        exists (select 1 from visited v where v.id = l.id) as visited
      from logged_in l
      inner join auth.users u on u.id = l.id
    )
    select coalesce(
      json_agg(
        json_build_object(
          'email', r.email,
          'loggedInAt', r.logged_in_at,
          'lastActiveAt', r.last_active_at,
          'visited', r.visited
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
