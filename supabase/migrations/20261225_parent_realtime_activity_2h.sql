-- 회원현황: 최근 2시간 실시간 활동 (사이트 / 쇼핑, 10분 구간 12개, 시드니 시각)
-- room_visit_days 는 날짜만 있어 2시간 구분이 안 되므로 가벼운 버킷 표를 씀.
-- 운영 DB에는 나중에 적용.

create table if not exists public.realtime_activity_buckets (
  person_key text not null,
  channel text not null check (channel in ('site', 'shopping')),
  bucket_start timestamptz not null,
  last_seen_at timestamptz not null default now(),
  primary key (person_key, channel, bucket_start)
);

create index if not exists realtime_activity_buckets_channel_bucket_idx
  on public.realtime_activity_buckets (channel, bucket_start);

alter table public.realtime_activity_buckets enable row level security;

revoke all on table public.realtime_activity_buckets from public, anon, authenticated;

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
  ts_from timestamptz := ts_now - interval '2 hours';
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
        ts_bucket - ((11 - gs.idx) * interval '10 minutes') as bucket_start
      from generate_series(0, 11) as gs(idx)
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
      'windowMinutes', 120,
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
