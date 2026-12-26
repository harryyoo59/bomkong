-- 회원현황: 최근 6시간 실시간 활동 (사이트 / 쇼핑, 10분 구간 36개, 시드니 시각)
-- 기존 조회 함수 이름 parent_realtime_activity_2h 는 그대로 둔다.
-- 연결 통로(member-admin-rpc)를 다시 올리지 않아도 되게 하기 위함.
-- 기록은 최소 24시간보다 넉넉히 48시간 보관한다.

create or replace function public.record_realtime_activity(
  p_secret text,
  p_person_key text,
  p_channel text
)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  bucket timestamptz;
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
