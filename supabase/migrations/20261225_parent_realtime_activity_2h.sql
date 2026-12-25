-- 회원현황: 최근 2시간 실시간 회원 활동 (10분 구간 12개, 시드니 시각)
-- 사장님·봇은 넣지 않음. 조건은 parent_logged_in_users 와 같음.
-- 운영 DB에는 나중에 적용.

create or replace function public.parent_realtime_activity_2h(p_secret text)
returns json
language plpgsql
stable
security definer
set search_path to 'public', 'auth'
as $$
declare
  ts_now timestamptz := now();
  ts_from timestamptz := ts_now - interval '2 hours';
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
    acts as (
      select
        e.id as user_id,
        coalesce(s.updated_at, s.created_at) as active_at
      from eligible e
      inner join auth.sessions s on s.user_id = e.id
      where coalesce(s.updated_at, s.created_at) >= ts_from
    ),
    bucket_bounds as (
      select
        gs.idx,
        ts_from + (gs.idx * interval '10 minutes') as bucket_start,
        ts_from + ((gs.idx + 1) * interval '10 minutes') as bucket_end
      from generate_series(0, 11) as gs(idx)
    ),
    bucket_counts as (
      select
        b.idx,
        to_char(b.bucket_start at time zone 'Australia/Sydney', 'HH24:MI') as label,
        count(distinct a.user_id)::int as cnt
      from bucket_bounds b
      left join acts a
        on a.active_at >= b.bucket_start
       and (
         a.active_at < b.bucket_end
         or (b.idx = 11 and a.active_at <= ts_now)
       )
      group by b.idx, b.bucket_start
    )
    select json_build_object(
      'windowMinutes', 120,
      'activeNowCount', (select count(distinct user_id)::int from acts),
      'updatedAt', to_char(ts_now at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
      'buckets', coalesce(
        (
          select json_agg(
            json_build_object('label', c.label, 'count', c.cnt)
            order by c.idx
          )
          from bucket_counts c
        ),
        '[]'::json
      )
    )
  );
end;
$$;

revoke all on function public.parent_realtime_activity_2h(text) from public, anon, authenticated;
grant execute on function public.parent_realtime_activity_2h(text) to service_role;
