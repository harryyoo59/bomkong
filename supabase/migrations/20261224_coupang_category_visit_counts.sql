-- 회원현황: 쿠팡 상품 방 카테고리·하위 코너 입장 횟수
-- 방에 들어올 때마다 한 줄. 시드니 날짜. 사장님·관리자·봇은 앱에서 넣지 않음.
-- 오늘부터 집계. 운영 반영 전에 이 파일을 적용해야 숫자가 쌓인다.

create table if not exists public.coupang_category_visits (
  id bigint generated always as identity primary key,
  category text not null,
  visit_day date not null,
  visited_at timestamptz not null default now(),
  constraint coupang_category_visits_category_check check (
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
  )
);

create index if not exists coupang_category_visits_day_category_idx
  on public.coupang_category_visits (visit_day, category);

alter table public.coupang_category_visits enable row level security;

revoke all on table public.coupang_category_visits from public, anon, authenticated;

create or replace function public.record_coupang_category_visit(
  p_secret text,
  p_category text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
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

  insert into public.coupang_category_visits (category, visit_day)
  values (
    p_category,
    (timezone('Australia/Sydney', now()))::date
  );
end;
$$;

revoke all on function public.record_coupang_category_visit(text, text) from public, anon, authenticated;
grant execute on function public.record_coupang_category_visit(text, text) to service_role;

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
          select count(*)::int
          from public.coupang_category_visits v
          where v.category = c.category
            and v.visit_day >= (month_start - interval '1 month')::date
            and v.visit_day < month_start
        ),
        'thisMonth', (
          select count(*)::int
          from public.coupang_category_visits v
          where v.category = c.category
            and v.visit_day >= month_start
            and v.visit_day < (month_start + interval '1 month')::date
        ),
        'lastWeek', (
          select count(*)::int
          from public.coupang_category_visits v
          where v.category = c.category
            and v.visit_day >= (week_start - interval '1 week')::date
            and v.visit_day < week_start
        ),
        'thisWeek', (
          select count(*)::int
          from public.coupang_category_visits v
          where v.category = c.category
            and v.visit_day >= week_start
            and v.visit_day < (week_start + interval '1 week')::date
        ),
        'today', (
          select count(*)::int
          from public.coupang_category_visits v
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
