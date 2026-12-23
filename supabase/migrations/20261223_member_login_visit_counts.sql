-- 회원현황: 지금 로그인한 회원, 앱 방문 여부, 로그인 없이 물건구매로 간 손님
-- 사장님·봇은 넣지 않음. 앱 방문은 하루·한 사람당 한 줄.

alter table public.room_visit_days
  drop constraint if exists room_visit_days_room_check;

alter table public.room_visit_days
  add constraint room_visit_days_room_check
  check (room in ('coupang', 'shops', 'app'));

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

  insert into public.room_visit_days (person_key, room, visit_day)
  values (
    p_person_key,
    p_room,
    (timezone('Australia/Sydney', now()))::date
  )
  on conflict (person_key, room, visit_day) do nothing;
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
    )
  );
$$;

revoke all on function public.parent_login_visit_counts() from public, anon, authenticated;
grant execute on function public.parent_login_visit_counts() to service_role;
