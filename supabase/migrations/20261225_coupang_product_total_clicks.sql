-- 쿠팡 방 상품 그림: 누적 누른 횟수. 관리자 표시용.
-- 전날 횟수는 coupang_product_yesterday_clicks, 누적은 이 함수.

create or replace function public.coupang_product_total_clicks(
  p_secret text
)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  result json;
begin
  if not public.billing_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;

  select coalesce(json_object_agg(product_id, clicks), '{}'::json)
    into result
  from (
    select product_id, count(*)::int as clicks
    from public.coupang_product_clicks
    group by product_id
  ) counted;

  return result;
end;
$$;

revoke all on function public.coupang_product_total_clicks(text) from public, anon, authenticated;
grant execute on function public.coupang_product_total_clicks(text) to service_role;
