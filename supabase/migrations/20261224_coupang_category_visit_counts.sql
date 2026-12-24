-- 회원현황: 쿠팡 상품 방 카테고리·하위 코너에 들어온 사람 수
-- 하루·한 사람·한 카테고리당 한 줄. 시드니 날짜. 사장님·봇은 넣지 않음.
-- 오늘부터 집계. 운영 반영 전에 이 파일을 적용해야 숫자가 쌓인다.

create table if not exists public.coupang_category_visit_days (
  person_key text not null,
  category text not null,
  visit_day date not null,
  constraint coupang_category_visit_days_pkey primary key (person_key, category, visit_day),
  constraint coupang_category_visit_days_category_check check (
    category in (
      'age-0-3',
      'age-3-5',
      'age-6-7',
      'age-0-7',
      'general',
      'general-food',
      'general-living',
      'general-season',
      'general-etc',
      'cosmetics'
    )
  ),
  constraint coupang_category_visit_days_person_check check (
    person_key ~ '^(user|guest):[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
  )
);

create index if not exists coupang_category_visit_days_category_day_idx
  on public.coupang_category_visit_days (category, visit_day);

alter table public.coupang_category_visit_days enable row level security;

revoke all on table public.coupang_category_visit_days from public, anon, authenticated;

create or replace function public.record_coupang_category_visit(
  p_secret text,
  p_person_key text,
  p_category text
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
  if p_category is null or p_category not in (
    'age-0-3',
    'age-3-5',
    'age-6-7',
    'age-0-7',
    'general',
    'general-food',
    'general-living',
    'general-season',
    'general-etc',
    'cosmetics'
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

  insert into public.coupang_category_visit_days (person_key, category, visit_day)
  values (
    p_person_key,
    p_category,
    (timezone('Australia/Sydney', now()))::date
  )
  on conflict (person_key, category, visit_day) do nothing;
end;
$$;

revoke all on function public.record_coupang_category_visit(text, text, text) from public, anon, authenticated;
grant execute on function public.record_coupang_category_visit(text, text, text) to service_role;

create or replace function public.coupang_category_visit_counts(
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

  select coalesce(json_object_agg(category, counts), '{}'::json)
    into result
  from (
    select
      c.category,
      json_build_object(
        'lastMonth', (
          select count(distinct v.person_key)::int
          from public.coupang_category_visit_days v
          where v.category = c.category
            and v.visit_day >= (month_start - interval '1 month')::date
            and v.visit_day < month_start
        ),
        'thisMonth', (
          select count(distinct v.person_key)::int
          from public.coupang_category_visit_days v
          where v.category = c.category
            and v.visit_day >= month_start
            and v.visit_day < (month_start + interval '1 month')::date
        ),
        'lastWeek', (
          select count(distinct v.person_key)::int
          from public.coupang_category_visit_days v
          where v.category = c.category
            and v.visit_day >= (week_start - interval '1 week')::date
            and v.visit_day < week_start
        ),
        'thisWeek', (
          select count(distinct v.person_key)::int
          from public.coupang_category_visit_days v
          where v.category = c.category
            and v.visit_day >= week_start
            and v.visit_day < (week_start + interval '1 week')::date
        ),
        'today', (
          select count(distinct v.person_key)::int
          from public.coupang_category_visit_days v
          where v.category = c.category
            and v.visit_day = today_start
        )
      ) as counts
    from (
      values
        ('age-0-3'),
        ('age-3-5'),
        ('age-6-7'),
        ('age-0-7'),
        ('general'),
        ('general-food'),
        ('general-living'),
        ('general-season'),
        ('general-etc'),
        ('cosmetics')
    ) as c(category)
  ) counted;

  return result;
end;
$$;

revoke all on function public.coupang_category_visit_counts(text) from public, anon, authenticated;
grant execute on function public.coupang_category_visit_counts(text) to service_role;
