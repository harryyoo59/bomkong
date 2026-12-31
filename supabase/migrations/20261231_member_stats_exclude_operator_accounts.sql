-- 회원현황: 사장님 이메일뿐 아니라 전화·카카오 계정도 모든 회원 통계에서 뺀다.
-- 기존 함수 정의는 그대로 두고, 운영자 제외만 아이디·전화번호까지 넓힌다.
-- 연결 통로(member-admin-rpc) 함수 이름·인자는 바꾸지 않는다.

create or replace function public.is_operator_member(
  p_id uuid,
  p_email text,
  p_phone text
)
returns boolean
language sql
immutable
as $$
  select
    coalesce(
      p_id in (
        'd78ff8a8-4d5b-4315-a5bd-abf898d6239a'::uuid,
        '8cfd07f4-2db2-4430-b0d1-4c0bd6f2830d'::uuid
      ),
      false
    )
    or coalesce(lower(btrim(p_email)), '') = 'harryyoo59@gmail.com'
    or regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g') in (
      '61413991588',
      '0413991588'
    )
    or (
      regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g') ~ '^0[0-9]{9}$'
      and ('61' || substr(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g'), 2))
        = '61413991588'
    );
$$;

revoke all on function public.is_operator_member(uuid, text, text) from public, anon, authenticated;
grant execute on function public.is_operator_member(uuid, text, text) to service_role;

create or replace function public.is_operator_person_key(p_person_key text)
returns boolean
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  uid uuid;
  em text;
  ph text;
begin
  if p_person_key is null or left(p_person_key, 5) <> 'user:' then
    return false;
  end if;
  begin
    uid := substring(p_person_key from 6)::uuid;
  exception
    when others then
      return false;
  end;
  if public.is_operator_member(uid, null, null) then
    return true;
  end if;
  select u.email, u.phone
    into em, ph
  from auth.users u
  where u.id = uid;
  if not found then
    return false;
  end if;
  return public.is_operator_member(uid, em, ph);
end;
$$;

revoke all on function public.is_operator_person_key(text) from public, anon, authenticated;
grant execute on function public.is_operator_person_key(text) to service_role;

create or replace function public.parent_signup_counts()
returns json
language sql
stable
security definer
set search_path = public, auth
as $$
  with u as (
    select (created_at at time zone 'Australia/Sydney') as created_local
    from auth.users
    where not public.is_operator_member(id, email, phone)
      and coalesce(email, '') not ilike '%+bomkong-probe%'
      and coalesce(email, '') not ilike '%@example.com'
      and coalesce(email, '') not ilike '%bot%@%'
      and coalesce(raw_user_meta_data->>'is_bot', '') <> 'true'
  ),
  bounds as (
    select
      date_trunc('day', now() at time zone 'Australia/Sydney') as today_start,
      date_trunc('week', now() at time zone 'Australia/Sydney') as week_start,
      date_trunc('month', now() at time zone 'Australia/Sydney') as month_start
  )
  select json_build_object(
    'total', (select count(*)::int from u),
    'lastMonth', (select count(*)::int from u, bounds b where u.created_local >= b.month_start - interval '1 month' and u.created_local < b.month_start),
    'thisMonth', (select count(*)::int from u, bounds b where u.created_local >= b.month_start and u.created_local < b.month_start + interval '1 month'),
    'lastWeek', (select count(*)::int from u, bounds b where u.created_local >= b.week_start - interval '1 week' and u.created_local < b.week_start),
    'thisWeek', (select count(*)::int from u, bounds b where u.created_local >= b.week_start and u.created_local < b.week_start + interval '1 week'),
    'today', (select count(*)::int from u, bounds b where u.created_local >= b.today_start and u.created_local < b.today_start + interval '1 day')
  );
$$;

revoke all on function public.parent_signup_counts() from public, anon, authenticated;
grant execute on function public.parent_signup_counts() to service_role;

create or replace function public.parent_active_counts()
returns json
language sql
stable
security definer
set search_path = public, auth
as $$
  with eligible as (
    select id
    from auth.users
    where not public.is_operator_member(id, email, phone)
      and coalesce(email, '') not ilike '%+bomkong-probe%'
      and coalesce(email, '') not ilike '%@example.com'
      and coalesce(email, '') not ilike '%bot%@%'
      and coalesce(raw_user_meta_data->>'is_bot', '') <> 'true'
      and last_sign_in_at is not null
  ),
  acts as (
    select
      s.user_id,
      (coalesce(s.updated_at, s.created_at) at time zone 'Australia/Sydney') as active_local
    from auth.sessions s
    inner join eligible e on e.id = s.user_id
  ),
  bounds as (
    select
      date_trunc('day', now() at time zone 'Australia/Sydney') as today_start,
      date_trunc('week', now() at time zone 'Australia/Sydney') as week_start,
      date_trunc('month', now() at time zone 'Australia/Sydney') as month_start
  )
  select json_build_object(
    'lastMonth', (select count(distinct a.user_id)::int from acts a, bounds b where a.active_local >= b.month_start - interval '1 month' and a.active_local < b.month_start),
    'thisMonth', (select count(distinct a.user_id)::int from acts a, bounds b where a.active_local >= b.month_start and a.active_local < b.month_start + interval '1 month'),
    'lastWeek', (select count(distinct a.user_id)::int from acts a, bounds b where a.active_local >= b.week_start - interval '1 week' and a.active_local < b.week_start),
    'thisWeek', (select count(distinct a.user_id)::int from acts a, bounds b where a.active_local >= b.week_start and a.active_local < b.week_start + interval '1 week'),
    'today', (select count(distinct a.user_id)::int from acts a, bounds b where a.active_local >= b.today_start and a.active_local < b.today_start + interval '1 day')
  );
$$;

revoke all on function public.parent_active_counts() from public, anon, authenticated;
grant execute on function public.parent_active_counts() to service_role;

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
    where not public.is_operator_member(id, email, phone)
      and coalesce(email, '') not ilike '%+bomkong-probe%'
      and coalesce(email, '') not ilike '%@example.com'
      and coalesce(email, '') not ilike '%bot%@%'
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
      select
        id,
        email,
        phone,
        last_sign_in_at,
        raw_user_meta_data
      from auth.users
      where not public.is_operator_member(id, email, phone)
        and coalesce(email, '') not ilike '%+bomkong-probe%'
        and coalesce(email, '') not ilike '%@example.com'
        and coalesce(email, '') not ilike '%bot%@%'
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
        e.id as id,
        coalesce(e.email, '') as email,
        coalesce(
          nullif(btrim(e.email), ''),
          nullif(btrim(e.phone), ''),
          nullif(btrim(e.raw_user_meta_data->>'nickname'), ''),
          nullif(btrim(e.raw_user_meta_data->>'preferred_username'), ''),
          nullif(btrim(e.raw_user_meta_data->>'user_name'), ''),
          nullif(btrim(e.raw_user_meta_data->>'name'), ''),
          nullif(btrim(e.raw_user_meta_data->>'full_name'), ''),
          '카카오 회원'
        ) as label,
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
          'id', r.id,
          'email', r.email,
          'label', r.label,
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
        order by r.is_logged_in desc, r.logged_in_at desc nulls last, r.label
      ),
      '[]'::json
    )
    from rows r
  );
end;
$$;

revoke all on function public.parent_logged_in_users(text) from public, anon, authenticated;
grant execute on function public.parent_logged_in_users(text) to service_role;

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
  ph text;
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
    select u.email, u.phone, u.raw_user_meta_data
      into em, ph, meta
    from auth.users u
    where u.id = uid;

    -- 전화·카카오 회원은 이메일이 비어 있을 수 있음. 계정이 없으면 넣지 않음.
    if not found then
      return;
    end if;
    if public.is_operator_member(uid, em, ph) then
      return;
    end if;
    if em is not null and btrim(em) <> '' then
      if em ilike '%+bomkong-probe%'
         or em ilike '%@example.com'
         or em ilike '%bot%@%' then
        return;
      end if;
    end if;
    if coalesce(meta->>'is_bot', '') = 'true' then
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

create or replace function public.record_shop_button_visit(
  p_secret text,
  p_person_key text,
  p_button text
)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid;
  em text;
  ph text;
  meta jsonb;
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;
  if p_button is null or p_button not in (
    'bomkong',
    'naver',
    'olive',
    'zigzag',
    'ohouse',
    'gmarket',
    'st11',
    'ssg',
    'cj',
    'lotte',
    'gs',
    'himart',
    'clio',
    'pulmuone',
    'linkprice'
  ) then
    return;
  end if;
  if p_person_key is null
     or p_person_key !~ '^(user|guest):[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
    return;
  end if;

  if left(p_person_key, 5) = 'user:' then
    uid := substring(p_person_key from 6)::uuid;
    select u.email, u.phone, u.raw_user_meta_data
      into em, ph, meta
    from auth.users u
    where u.id = uid;

    -- 전화·카카오 회원은 이메일이 비어 있을 수 있음. 계정이 없으면 넣지 않음.
    if not found then
      return;
    end if;
    if public.is_operator_member(uid, em, ph) then
      return;
    end if;
    if em is not null and btrim(em) <> '' then
      if em ilike '%+bomkong-probe%'
         or em ilike '%@example.com'
         or em ilike '%bot%@%' then
        return;
      end if;
    end if;
    if coalesce(meta->>'is_bot', '') = 'true' then
      return;
    end if;
  end if;

  insert into public.shop_button_visit_days (person_key, button, visit_day)
  values (
    p_person_key,
    p_button,
    (timezone('Australia/Sydney', now()))::date
  )
  on conflict (person_key, button, visit_day) do nothing;
end;
$$;

revoke all on function public.record_shop_button_visit(text, text, text) from public, anon, authenticated;
grant execute on function public.record_shop_button_visit(text, text, text) to service_role;

-- 이모티콘 구매 기록은 이 함수로 빈 이메일을 빼고 있었음.
create or replace function public.emoticon_buyer_allowed(p_member_id text)
returns boolean
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  em text;
  ph text;
  meta jsonb;
  uid uuid;
  found_buyer boolean := false;
begin
  if p_member_id is null or btrim(p_member_id) = '' then
    return false;
  end if;

  begin
    uid := btrim(p_member_id)::uuid;
  exception
    when others then
      uid := null;
  end;

  select m.email into em
  from public.members m
  where m.id = btrim(p_member_id);

  if found then
    found_buyer := true;
  end if;

  if em is null or btrim(em) = '' then
    select u.email, u.phone, u.raw_user_meta_data
      into em, ph, meta
    from auth.users u
    where u.id::text = btrim(p_member_id);
    if found then
      found_buyer := true;
    end if;
  else
    select u.phone, u.raw_user_meta_data
      into ph, meta
    from auth.users u
    where u.id::text = btrim(p_member_id);
  end if;

  if not found_buyer then
    return false;
  end if;
  if public.is_operator_member(uid, em, ph) then
    return false;
  end if;
  if em is not null and btrim(em) <> '' then
    if em ilike '%+bomkong-probe%'
       or em ilike '%@example.com'
       or em ilike '%bot%@%' then
      return false;
    end if;
  end if;
  if coalesce(meta->>'is_bot', '') = 'true' then
    return false;
  end if;
  return true;
end;
$$;

revoke all on function public.emoticon_buyer_allowed(text) from public, anon, authenticated;
grant execute on function public.emoticon_buyer_allowed(text) to service_role;

create or replace function public.record_lobby_button_click(
  p_secret text,
  p_person_key text,
  p_button text
)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid;
  em text;
  ph text;
  meta jsonb;
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;
  if p_button is null or p_button not in ('share', 'company') then
    return;
  end if;
  if p_person_key is null
     or p_person_key !~ '^(user|anon):[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
    return;
  end if;

  if left(p_person_key, 5) = 'user:' then
    uid := substring(p_person_key from 6)::uuid;
    select u.email, u.phone, u.raw_user_meta_data
      into em, ph, meta
    from auth.users u
    where u.id = uid;

    -- 전화·카카오 회원은 이메일이 비어 있을 수 있음. 계정이 없으면 넣지 않음.
    if not found then
      return;
    end if;
    if public.is_operator_member(uid, em, ph) then
      return;
    end if;
    if em is not null and btrim(em) <> '' then
      if em ilike '%+bomkong-probe%'
         or em ilike '%@example.com'
         or em ilike '%bot%@%' then
        return;
      end if;
    end if;
    if coalesce(meta->>'is_bot', '') = 'true' then
      return;
    end if;
  end if;

  insert into public.lobby_button_click_days (person_key, button, click_day)
  values (
    p_person_key,
    p_button,
    (timezone('Australia/Sydney', now()))::date
  )
  on conflict (person_key, button, click_day) do nothing;
end;
$$;

revoke all on function public.record_lobby_button_click(text, text, text) from public, anon, authenticated;
grant execute on function public.record_lobby_button_click(text, text, text) to service_role;

create or replace function public.parent_lobby_button_click_counts()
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
  ),
  buttons as (
    select unnest(array['share', 'company']) as button
  )
  select coalesce(
    json_object_agg(
      b.button,
      json_build_object(
        'lastMonth', (
          select count(distinct v.person_key)::int
          from public.lobby_button_click_days v, bounds
          where v.button = b.button
            and v.click_day >= (bounds.month_start - interval '1 month')::date
            and v.click_day < bounds.month_start
            and not public.is_operator_person_key(v.person_key)
        ),
        'thisMonth', (
          select count(distinct v.person_key)::int
          from public.lobby_button_click_days v, bounds
          where v.button = b.button
            and v.click_day >= bounds.month_start
            and v.click_day < (bounds.month_start + interval '1 month')::date
            and not public.is_operator_person_key(v.person_key)
        ),
        'lastWeek', (
          select count(distinct v.person_key)::int
          from public.lobby_button_click_days v, bounds
          where v.button = b.button
            and v.click_day >= (bounds.week_start - interval '1 week')::date
            and v.click_day < bounds.week_start
            and not public.is_operator_person_key(v.person_key)
        ),
        'thisWeek', (
          select count(distinct v.person_key)::int
          from public.lobby_button_click_days v, bounds
          where v.button = b.button
            and v.click_day >= bounds.week_start
            and v.click_day < (bounds.week_start + interval '1 week')::date
            and not public.is_operator_person_key(v.person_key)
        ),
        'today', (
          select count(distinct v.person_key)::int
          from public.lobby_button_click_days v, bounds
          where v.button = b.button
            and v.click_day = bounds.today_start
            and not public.is_operator_person_key(v.person_key)
        )
      )
    ),
    '{}'::json
  )
  from buttons b;
$$;

revoke all on function public.parent_lobby_button_click_counts() from public, anon, authenticated;
grant execute on function public.parent_lobby_button_click_counts() to service_role;

create or replace function public.record_realtime_activity(
  p_secret text,
  p_person_key text,
  p_channel text
)
returns void
language plpgsql
security definer
set search_path to 'public', 'auth'
as $$
declare
  bucket timestamptz;
  uid uuid;
  em text;
  ph text;
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;
  if p_channel is null or p_channel not in ('site', 'shopping') then
    return;
  end if;
  if p_person_key is null or btrim(p_person_key) = '' then
    return;
  end if;
  if p_person_key !~ '^(user|anon):[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
    return;
  end if;

  if left(btrim(p_person_key), 5) = 'user:' then
    uid := substring(btrim(p_person_key) from 6)::uuid;
    select u.email, u.phone
      into em, ph
    from auth.users u
    where u.id = uid;
    if public.is_operator_member(uid, em, ph) then
      return;
    end if;
  end if;

  bucket := date_trunc('hour', now())
    + (floor(extract(minute from now()) / 10) * interval '10 minutes');

  insert into public.realtime_activity_buckets (
    person_key, channel, bucket_start, last_seen_at
  )
  values (btrim(p_person_key), p_channel, bucket, now())
  on conflict (person_key, channel, bucket_start)
  do update set last_seen_at = now();

  -- 6시간 그래프보다 길게, 최소 24시간 이상 남긴다.
  delete from public.realtime_activity_buckets
  where bucket_start < (now() - interval '48 hours');
end;
$$;

revoke all on function public.record_realtime_activity(text, text, text) from public, anon, authenticated;
grant execute on function public.record_realtime_activity(text, text, text) to service_role;

create or replace function public.parent_realtime_activity_2h(p_secret text)
returns json
language plpgsql
stable
security definer
set search_path to 'public', 'auth'
as $$
declare
  ts_now timestamptz := now();
  ts_from timestamptz := ts_now - interval '6 hours';
  ts_bucket timestamptz;
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;

  ts_bucket := date_trunc('hour', ts_now)
    + (floor(extract(minute from ts_now) / 10) * interval '10 minutes');

  return (
    with bucket_bounds as (
      select
        gs.idx,
        ts_bucket - ((35 - gs.idx) * interval '10 minutes') as bucket_start
      from generate_series(0, 35) as gs(idx)
    ),
    site_counts as (
      select
        b.idx,
        to_char(b.bucket_start at time zone 'Australia/Sydney', 'HH24:MI') as label,
        count(distinct a.person_key)::int as cnt
      from bucket_bounds b
      left join public.realtime_activity_buckets a
        on a.channel = 'site'
       and a.bucket_start = b.bucket_start
       and not public.is_operator_person_key(a.person_key)
      group by b.idx, b.bucket_start
    ),
    shopping_counts as (
      select
        b.idx,
        to_char(b.bucket_start at time zone 'Australia/Sydney', 'HH24:MI') as label,
        count(distinct a.person_key)::int as cnt
      from bucket_bounds b
      left join public.realtime_activity_buckets a
        on a.channel = 'shopping'
       and a.bucket_start = b.bucket_start
       and not public.is_operator_person_key(a.person_key)
      group by b.idx, b.bucket_start
    )
    select json_build_object(
      'windowMinutes', 360,
      'updatedAt', to_char(ts_now at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
      'site', json_build_object(
        'activeNowCount', (
          select count(distinct person_key)::int
          from public.realtime_activity_buckets
          where channel = 'site'
            and last_seen_at >= ts_from
            and not public.is_operator_person_key(person_key)
        ),
        'buckets', coalesce(
          (
            select json_agg(
              json_build_object('label', c.label, 'count', c.cnt)
              order by c.idx
            )
            from site_counts c
          ),
          '[]'::json
        )
      ),
      'shopping', json_build_object(
        'activeNowCount', (
          select count(distinct person_key)::int
          from public.realtime_activity_buckets
          where channel = 'shopping'
            and last_seen_at >= ts_from
            and not public.is_operator_person_key(person_key)
        ),
        'buckets', coalesce(
          (
            select json_agg(
              json_build_object('label', c.label, 'count', c.cnt)
              order by c.idx
            )
            from shopping_counts c
          ),
          '[]'::json
        )
      )
    )
  );
end;
$$;

revoke all on function public.parent_realtime_activity_2h(text) from public, anon, authenticated;
grant execute on function public.parent_realtime_activity_2h(text) to service_role;

create or replace function public.room_visit_counts(
  p_secret text,
  p_room text
)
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
  if p_room is null or p_room not in ('coupang', 'shops') then
    raise exception 'bad room';
  end if;

  today_start := (timezone('Australia/Sydney', now()))::date;
  week_start := date_trunc('week', timezone('Australia/Sydney', now()))::date;
  month_start := date_trunc('month', timezone('Australia/Sydney', now()))::date;

  return json_build_object(
    'lastMonth', (
      select count(distinct person_key)::int
      from public.room_visit_days
      where room = p_room
        and visit_day >= (month_start - interval '1 month')::date
        and visit_day < month_start
        and not public.is_operator_person_key(person_key)
    ),
    'thisMonth', (
      select count(distinct person_key)::int
      from public.room_visit_days
      where room = p_room
        and visit_day >= month_start
        and visit_day < (month_start + interval '1 month')::date
        and not public.is_operator_person_key(person_key)
    ),
    'lastWeek', (
      select count(distinct person_key)::int
      from public.room_visit_days
      where room = p_room
        and visit_day >= (week_start - interval '1 week')::date
        and visit_day < week_start
        and not public.is_operator_person_key(person_key)
    ),
    'thisWeek', (
      select count(distinct person_key)::int
      from public.room_visit_days
      where room = p_room
        and visit_day >= week_start
        and visit_day < (week_start + interval '1 week')::date
        and not public.is_operator_person_key(person_key)
    ),
    'today', (
      select count(distinct person_key)::int
      from public.room_visit_days
      where room = p_room
        and visit_day = today_start
        and not public.is_operator_person_key(person_key)
    )
  );
end;
$$;

revoke all on function public.room_visit_counts(text, text) from public, anon, authenticated;
grant execute on function public.room_visit_counts(text, text) to service_role;

create or replace function public.shop_button_visit_counts(
  p_secret text
)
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
  result json;
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;

  today_start := (timezone('Australia/Sydney', now()))::date;
  week_start := date_trunc('week', timezone('Australia/Sydney', now()))::date;
  month_start := date_trunc('month', timezone('Australia/Sydney', now()))::date;

  select coalesce(json_object_agg(button, counts), '{}'::json)
    into result
  from (
    select
      b.button,
      json_build_object(
        'lastMonth', (
          select count(distinct v.person_key)::int
          from public.shop_button_visit_days v
          where v.button = b.button
            and v.visit_day >= (month_start - interval '1 month')::date
            and v.visit_day < month_start
            and not public.is_operator_person_key(v.person_key)
        ),
        'thisMonth', (
          select count(distinct v.person_key)::int
          from public.shop_button_visit_days v
          where v.button = b.button
            and v.visit_day >= month_start
            and v.visit_day < (month_start + interval '1 month')::date
            and not public.is_operator_person_key(v.person_key)
        ),
        'lastWeek', (
          select count(distinct v.person_key)::int
          from public.shop_button_visit_days v
          where v.button = b.button
            and v.visit_day >= (week_start - interval '1 week')::date
            and v.visit_day < week_start
            and not public.is_operator_person_key(v.person_key)
        ),
        'thisWeek', (
          select count(distinct v.person_key)::int
          from public.shop_button_visit_days v
          where v.button = b.button
            and v.visit_day >= week_start
            and v.visit_day < (week_start + interval '1 week')::date
            and not public.is_operator_person_key(v.person_key)
        ),
        'today', (
          select count(distinct v.person_key)::int
          from public.shop_button_visit_days v
          where v.button = b.button
            and v.visit_day = today_start
            and not public.is_operator_person_key(v.person_key)
        )
      ) as counts
    from (
      values
        ('bomkong'),
        ('naver'),
        ('olive'),
        ('zigzag'),
        ('ohouse'),
        ('gmarket'),
        ('st11'),
        ('ssg'),
        ('cj'),
        ('lotte'),
        ('gs'),
        ('himart'),
        ('clio'),
        ('pulmuone'),
        ('linkprice')
    ) as b(button)
  ) counted;

  return result;
end;
$$;

revoke all on function public.shop_button_visit_counts(text) from public, anon, authenticated;
grant execute on function public.shop_button_visit_counts(text) to service_role;
