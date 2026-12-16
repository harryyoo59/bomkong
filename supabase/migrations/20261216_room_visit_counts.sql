-- 회원현황: 쿠팡 방·상품 구매 방에 들어온 사람 수
-- 하루·한 사람·한 방당 한 줄. 시드니 날짜. 사장님·봇은 넣지 않음.

create table if not exists public.room_visit_days (
  person_key text not null,
  room text not null,
  visit_day date not null,
  constraint room_visit_days_pkey primary key (person_key, room, visit_day),
  constraint room_visit_days_room_check check (room in ('coupang', 'shops')),
  constraint room_visit_days_person_check check (
    person_key ~ '^(user|guest):[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
  )
);

create index if not exists room_visit_days_room_day_idx
  on public.room_visit_days (room, visit_day);

alter table public.room_visit_days enable row level security;

revoke all on table public.room_visit_days from public, anon, authenticated;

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
  if p_room is null or p_room not in ('coupang', 'shops') then
    return;
  end if;
  if p_person_key is null
     or p_person_key !~ '^(user|guest):[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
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
    ),
    'thisMonth', (
      select count(distinct person_key)::int
      from public.room_visit_days
      where room = p_room
        and visit_day >= month_start
        and visit_day < (month_start + interval '1 month')::date
    ),
    'lastWeek', (
      select count(distinct person_key)::int
      from public.room_visit_days
      where room = p_room
        and visit_day >= (week_start - interval '1 week')::date
        and visit_day < week_start
    ),
    'thisWeek', (
      select count(distinct person_key)::int
      from public.room_visit_days
      where room = p_room
        and visit_day >= week_start
        and visit_day < (week_start + interval '1 week')::date
    ),
    'today', (
      select count(distinct person_key)::int
      from public.room_visit_days
      where room = p_room
        and visit_day = today_start
    )
  );
end;
$$;

revoke all on function public.room_visit_counts(text, text) from public, anon, authenticated;
grant execute on function public.room_visit_counts(text, text) to service_role;
