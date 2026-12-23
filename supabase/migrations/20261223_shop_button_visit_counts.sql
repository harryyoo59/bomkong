-- 회원현황: 상품 방 단추마다 누른 사람 수
-- 하루·한 사람·한 단추당 한 줄. 시드니 날짜. 사장님·봇은 넣지 않음.

create table if not exists public.shop_button_visit_days (
  person_key text not null,
  button text not null,
  visit_day date not null,
  constraint shop_button_visit_days_pkey primary key (person_key, button, visit_day),
  constraint shop_button_visit_days_button_check check (
    button in (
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
    )
  ),
  constraint shop_button_visit_days_person_check check (
    person_key ~ '^(user|guest):[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
  )
);

create index if not exists shop_button_visit_days_button_day_idx
  on public.shop_button_visit_days (button, visit_day);

alter table public.shop_button_visit_days enable row level security;

revoke all on table public.shop_button_visit_days from public, anon, authenticated;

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
        ),
        'thisMonth', (
          select count(distinct v.person_key)::int
          from public.shop_button_visit_days v
          where v.button = b.button
            and v.visit_day >= month_start
            and v.visit_day < (month_start + interval '1 month')::date
        ),
        'lastWeek', (
          select count(distinct v.person_key)::int
          from public.shop_button_visit_days v
          where v.button = b.button
            and v.visit_day >= (week_start - interval '1 week')::date
            and v.visit_day < week_start
        ),
        'thisWeek', (
          select count(distinct v.person_key)::int
          from public.shop_button_visit_days v
          where v.button = b.button
            and v.visit_day >= week_start
            and v.visit_day < (week_start + interval '1 week')::date
        ),
        'today', (
          select count(distinct v.person_key)::int
          from public.shop_button_visit_days v
          where v.button = b.button
            and v.visit_day = today_start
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
