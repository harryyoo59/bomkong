-- 쿠팡 방 상품 그림: 누른 횟수. 하루 기준은 시드니 날짜.
-- 순서는 전날 많이 눌린 상품이 위. 사장님 클릭은 앱에서 넣지 않음.

create table if not exists public.coupang_product_clicks (
  id bigint generated always as identity primary key,
  product_id text not null,
  click_day date not null,
  clicked_at timestamptz not null default now(),
  constraint coupang_product_clicks_product_check check (
    product_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    and char_length(product_id) between 1 and 80
  )
);

create index if not exists coupang_product_clicks_day_product_idx
  on public.coupang_product_clicks (click_day, product_id);

alter table public.coupang_product_clicks enable row level security;

revoke all on table public.coupang_product_clicks from public, anon, authenticated;

create or replace function public.record_coupang_product_click(
  p_secret text,
  p_product_id text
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
  if p_product_id is null
     or p_product_id !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
     or char_length(p_product_id) > 80 then
    return;
  end if;

  insert into public.coupang_product_clicks (product_id, click_day)
  values (
    p_product_id,
    (timezone('Australia/Sydney', now()))::date
  );
end;
$$;

revoke all on function public.record_coupang_product_click(text, text) from public, anon, authenticated;
grant execute on function public.record_coupang_product_click(text, text) to service_role;

create or replace function public.coupang_product_yesterday_clicks(
  p_secret text
)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  yesterday date;
  result json;
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;

  yesterday := (timezone('Australia/Sydney', now()))::date - 1;

  select coalesce(json_object_agg(product_id, clicks), '{}'::json)
    into result
  from (
    select product_id, count(*)::int as clicks
    from public.coupang_product_clicks
    where click_day = yesterday
    group by product_id
  ) counted;

  return result;
end;
$$;

revoke all on function public.coupang_product_yesterday_clicks(text) from public, anon, authenticated;
grant execute on function public.coupang_product_yesterday_clicks(text) to service_role;
