-- 회원현황: 로비에서 지인 알리기·회사 사이트를 누른 사람 수
-- 하루·한 사람·한 단추당 한 줄. 시드니 날짜. 전월/금월/전주/금주/오늘.
-- 로그인 회원(user:)과 로그인 안 한 손님(anon:) 모두 셈.
-- 관리자·사장님·봇·탐침은 넣지 않음. 이메일 없는 전화·카카오 회원은 셈.
-- 예전 클릭 기록은 없음.

create table if not exists public.lobby_button_click_days (
  person_key text not null,
  button text not null,
  click_day date not null,
  constraint lobby_button_click_days_pkey primary key (person_key, button, click_day),
  constraint lobby_button_click_days_button_check check (
    button in ('share', 'company')
  ),
  constraint lobby_button_click_days_person_check check (
    person_key ~ '^(user|anon):[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
  )
);

create index if not exists lobby_button_click_days_button_day_idx
  on public.lobby_button_click_days (button, click_day);

alter table public.lobby_button_click_days enable row level security;

revoke all on table public.lobby_button_click_days from public, anon, authenticated;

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
    select u.email, u.raw_user_meta_data
      into em, meta
    from auth.users u
    where u.id = uid;

    -- 전화·카카오 회원은 이메일이 비어 있을 수 있음. 계정이 없으면 넣지 않음.
    if not found then
      return;
    end if;
    if em is not null and btrim(em) <> '' then
      if lower(em) = 'harryyoo59@gmail.com' then
        return;
      end if;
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
        ),
        'thisMonth', (
          select count(distinct v.person_key)::int
          from public.lobby_button_click_days v, bounds
          where v.button = b.button
            and v.click_day >= bounds.month_start
            and v.click_day < (bounds.month_start + interval '1 month')::date
        ),
        'lastWeek', (
          select count(distinct v.person_key)::int
          from public.lobby_button_click_days v, bounds
          where v.button = b.button
            and v.click_day >= (bounds.week_start - interval '1 week')::date
            and v.click_day < bounds.week_start
        ),
        'thisWeek', (
          select count(distinct v.person_key)::int
          from public.lobby_button_click_days v, bounds
          where v.button = b.button
            and v.click_day >= bounds.week_start
            and v.click_day < (bounds.week_start + interval '1 week')::date
        ),
        'today', (
          select count(distinct v.person_key)::int
          from public.lobby_button_click_days v, bounds
          where v.button = b.button
            and v.click_day = bounds.today_start
        )
      )
    ),
    '{}'::json
  )
  from buttons b;
$$;

revoke all on function public.parent_lobby_button_click_counts() from public, anon, authenticated;
grant execute on function public.parent_lobby_button_click_counts() to service_role;
