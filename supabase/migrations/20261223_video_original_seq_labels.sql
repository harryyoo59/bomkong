-- 원본 보관 번호: 0, 1, 1-1, 2, 2-1 … 를 적을 수 있게 함
-- 기존 숫자 번호(1, 2, 7, 301 …)는 글자로만 바꾸고 값은 그대로 둠

alter table public.video_originals
  drop constraint if exists video_originals_seq_no_check;

alter table public.video_originals
  alter column seq_no type text using trim(seq_no::text);

alter table public.video_originals
  add constraint video_originals_seq_no_check
  check (seq_no ~ '^(0|[1-9][0-9]*(-1)?)$');

create or replace function public.video_original_seq_ok(p_seq_no text)
returns boolean
language sql
immutable
as $$
  select p_seq_no is not null and p_seq_no ~ '^(0|[1-9][0-9]*(-1)?)$';
$$;

revoke all on function public.video_original_seq_ok(text) from public;
grant execute on function public.video_original_seq_ok(text) to anon, authenticated, service_role;

drop function if exists public.upsert_video_original(
  text, text, integer, text, text, timestamptz, text, text
);

create or replace function public.upsert_video_original(
  p_secret text,
  p_id text,
  p_seq_no text,
  p_title text,
  p_name text,
  p_added_at timestamptz,
  p_storage_path text,
  p_mime_type text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.media_write_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;
  if p_id is null or length(trim(p_id)) < 1 then
    raise exception 'bad_id';
  end if;
  if not public.video_original_seq_ok(trim(coalesce(p_seq_no, ''))) then
    raise exception 'bad_seq';
  end if;
  if p_title is null or length(trim(p_title)) < 1 then
    raise exception 'bad_title';
  end if;

  insert into public.video_originals (
    id, seq_no, title, name, note, added_at, storage_path, mime_type, updated_at
  )
  values (
    trim(p_id),
    trim(p_seq_no),
    trim(p_title),
    coalesce(p_name, ''),
    '',
    coalesce(p_added_at, now()),
    nullif(trim(coalesce(p_storage_path, '')), ''),
    coalesce(nullif(trim(coalesce(p_mime_type, '')), ''), 'video/mp4'),
    now()
  )
  on conflict (id) do update set
    seq_no = excluded.seq_no,
    title = excluded.title,
    name = excluded.name,
    added_at = excluded.added_at,
    storage_path = excluded.storage_path,
    mime_type = excluded.mime_type,
    updated_at = now();

  if nullif(trim(coalesce(p_storage_path, '')), '') is not null then
    perform public.consume_media_upload_ticket(
      p_secret,
      'video-originals',
      trim(p_storage_path)
    );
  end if;
end;
$$;

revoke all on function public.upsert_video_original(text, text, text, text, text, timestamptz, text, text) from public;
grant execute on function public.upsert_video_original(text, text, text, text, text, timestamptz, text, text) to anon, authenticated, service_role;

drop function if exists public.update_video_original_meta(text, text, text, integer);

create or replace function public.update_video_original_meta(
  p_secret text,
  p_id text,
  p_title text,
  p_seq_no text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.media_write_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;
  if p_id is null or length(trim(p_id)) < 1 then
    raise exception 'bad_id';
  end if;
  if p_title is null or length(trim(p_title)) < 1 then
    raise exception 'bad_title';
  end if;
  if not public.video_original_seq_ok(trim(coalesce(p_seq_no, ''))) then
    raise exception 'bad_seq';
  end if;

  if exists (
    select 1
    from public.video_originals
    where seq_no = trim(p_seq_no)
      and id <> trim(p_id)
  ) then
    raise exception 'seq_taken';
  end if;

  update public.video_originals
  set
    title = trim(p_title),
    seq_no = trim(p_seq_no),
    updated_at = now()
  where id = trim(p_id);

  if not found then
    raise exception 'not_found';
  end if;
end;
$$;

revoke all on function public.update_video_original_meta(text, text, text, text) from public;
grant execute on function public.update_video_original_meta(text, text, text, text) to anon, authenticated, service_role;
