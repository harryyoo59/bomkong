-- 원본 창고·미공개·로고·운영 문구·영상 규칙: 손님 쓰기 막기
-- 관리자 서버만 비밀글(+파일은 임시 표)로 씀. 보기는 그대로.

-- 1) 올리기 임시 표: 원본·미공개·로고 창고도 허용
create or replace function public.request_media_upload_ticket(
  p_secret text,
  p_bucket text,
  p_path text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.media_write_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;
  if p_bucket is null or p_bucket not in (
    'emoticon-files',
    'character-photos',
    'video-originals',
    'unreleased-videos',
    'logo-files'
  ) then
    raise exception 'bad_bucket';
  end if;
  if p_path is null or length(trim(p_path)) < 1 or position('..' in p_path) > 0 then
    raise exception 'bad_path';
  end if;

  delete from public.media_upload_tickets
  where expires_at < now()
     or (bucket_id = p_bucket and object_path = trim(p_path));

  insert into public.media_upload_tickets (bucket_id, object_path, expires_at)
  values (p_bucket, trim(p_path), now() + interval '20 minutes');

  return jsonb_build_object(
    'ok', true,
    'bucket', p_bucket,
    'path', trim(p_path)
  );
end;
$$;

revoke all on function public.request_media_upload_ticket(text, text, text) from public;
grant execute on function public.request_media_upload_ticket(text, text, text) to anon, authenticated, service_role;

-- 2) 표 쓰기 정책 제거 (보기는 유지)
drop policy if exists video_originals_insert_all on public.video_originals;
drop policy if exists video_originals_update_all on public.video_originals;
drop policy if exists video_originals_delete_all on public.video_originals;

drop policy if exists unreleased_items_insert_all on public.unreleased_items;
drop policy if exists unreleased_items_update_all on public.unreleased_items;
drop policy if exists unreleased_items_delete_all on public.unreleased_items;

drop policy if exists logo_items_insert_all on public.logo_items;
drop policy if exists logo_items_update_all on public.logo_items;
drop policy if exists logo_items_delete_all on public.logo_items;

drop policy if exists admin_copy_insert_all on public.admin_copy_store;
drop policy if exists admin_copy_update_all on public.admin_copy_store;

drop policy if exists video_rules_insert_all on public.video_rules_store;
drop policy if exists video_rules_update_all on public.video_rules_store;

-- 3) 원본 창고 RPC
create or replace function public.upsert_video_original(
  p_secret text,
  p_id text,
  p_seq_no integer,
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
  if p_seq_no is null or p_seq_no < 1 then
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
    p_seq_no,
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

revoke all on function public.upsert_video_original(text, text, integer, text, text, timestamptz, text, text) from public;
grant execute on function public.upsert_video_original(text, text, integer, text, text, timestamptz, text, text) to anon, authenticated, service_role;

create or replace function public.update_video_original_title(
  p_secret text,
  p_id text,
  p_title text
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

  update public.video_originals
  set title = trim(p_title), updated_at = now()
  where id = trim(p_id);

  if not found then
    raise exception 'not_found';
  end if;
end;
$$;

revoke all on function public.update_video_original_title(text, text, text) from public;
grant execute on function public.update_video_original_title(text, text, text) to anon, authenticated, service_role;

create or replace function public.delete_video_original(
  p_secret text,
  p_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  main_path text;
begin
  if not public.media_write_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;

  select storage_path into main_path
  from public.video_originals
  where id = trim(p_id);

  delete from public.video_originals
  where id = trim(p_id);

  return jsonb_build_object('main_path', coalesce(main_path, ''));
end;
$$;

revoke all on function public.delete_video_original(text, text) from public;
grant execute on function public.delete_video_original(text, text) to anon, authenticated, service_role;

-- 4) 미공개 RPC
create or replace function public.upsert_unreleased_item(
  p_secret text,
  p_id text,
  p_lang text,
  p_name text,
  p_title text,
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
  if p_lang is null or p_lang not in ('ko', 'en') then
    raise exception 'bad_lang';
  end if;
  if p_title is null or length(trim(p_title)) < 1 then
    raise exception 'bad_title';
  end if;

  insert into public.unreleased_items (
    id, lang, name, title, note, added_at, storage_path, mime_type, updated_at
  )
  values (
    trim(p_id),
    p_lang,
    coalesce(p_name, ''),
    trim(p_title),
    '',
    coalesce(p_added_at, now()),
    nullif(trim(coalesce(p_storage_path, '')), ''),
    coalesce(nullif(trim(coalesce(p_mime_type, '')), ''), 'video/mp4'),
    now()
  )
  on conflict (id) do update set
    lang = excluded.lang,
    name = excluded.name,
    title = excluded.title,
    added_at = excluded.added_at,
    storage_path = excluded.storage_path,
    mime_type = excluded.mime_type,
    updated_at = now();

  if nullif(trim(coalesce(p_storage_path, '')), '') is not null then
    perform public.consume_media_upload_ticket(
      p_secret,
      'unreleased-videos',
      trim(p_storage_path)
    );
  end if;
end;
$$;

revoke all on function public.upsert_unreleased_item(text, text, text, text, text, timestamptz, text, text) from public;
grant execute on function public.upsert_unreleased_item(text, text, text, text, text, timestamptz, text, text) to anon, authenticated, service_role;

create or replace function public.delete_unreleased_item(
  p_secret text,
  p_id text,
  p_lang text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  main_path text;
begin
  if not public.media_write_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;
  if p_lang is null or p_lang not in ('ko', 'en') then
    raise exception 'bad_lang';
  end if;

  select storage_path into main_path
  from public.unreleased_items
  where id = trim(p_id) and lang = p_lang;

  delete from public.unreleased_items
  where id = trim(p_id) and lang = p_lang;

  return jsonb_build_object('main_path', coalesce(main_path, ''));
end;
$$;

revoke all on function public.delete_unreleased_item(text, text, text) from public;
grant execute on function public.delete_unreleased_item(text, text, text) to anon, authenticated, service_role;

-- 5) 로고 RPC
create or replace function public.upsert_logo_item(
  p_secret text,
  p_id text,
  p_serial integer,
  p_title text,
  p_blurb text,
  p_name text,
  p_added_at timestamptz,
  p_built_in boolean,
  p_storage_path text,
  p_mime_type text,
  p_width integer,
  p_height integer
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

  insert into public.logo_items (
    id, serial, title, blurb, name, note, added_at, built_in,
    storage_path, mime_type, width, height, updated_at
  )
  values (
    trim(p_id),
    greatest(coalesce(p_serial, 1), 1),
    trim(p_title),
    coalesce(p_blurb, ''),
    coalesce(p_name, ''),
    '',
    coalesce(p_added_at, now()),
    coalesce(p_built_in, false),
    nullif(trim(coalesce(p_storage_path, '')), ''),
    coalesce(nullif(trim(coalesce(p_mime_type, '')), ''), 'image/png'),
    p_width,
    p_height,
    now()
  )
  on conflict (id) do update set
    serial = excluded.serial,
    title = excluded.title,
    blurb = excluded.blurb,
    name = excluded.name,
    added_at = excluded.added_at,
    built_in = excluded.built_in,
    storage_path = excluded.storage_path,
    mime_type = excluded.mime_type,
    width = excluded.width,
    height = excluded.height,
    updated_at = now();

  if nullif(trim(coalesce(p_storage_path, '')), '') is not null then
    perform public.consume_media_upload_ticket(
      p_secret,
      'logo-files',
      trim(p_storage_path)
    );
  end if;
end;
$$;

revoke all on function public.upsert_logo_item(text, text, integer, text, text, text, timestamptz, boolean, text, text, integer, integer) from public;
grant execute on function public.upsert_logo_item(text, text, integer, text, text, text, timestamptz, boolean, text, text, integer, integer) to anon, authenticated, service_role;

create or replace function public.delete_logo_item(
  p_secret text,
  p_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  main_path text;
begin
  if not public.media_write_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;

  select storage_path into main_path
  from public.logo_items
  where id = trim(p_id);

  delete from public.logo_items
  where id = trim(p_id);

  return jsonb_build_object('main_path', coalesce(main_path, ''));
end;
$$;

revoke all on function public.delete_logo_item(text, text) from public;
grant execute on function public.delete_logo_item(text, text) to anon, authenticated, service_role;

-- 6) 운영 문구·영상 규칙 RPC
create or replace function public.upsert_admin_copy_store(
  p_secret text,
  p_payload jsonb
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
  if p_payload is null then
    raise exception 'bad_payload';
  end if;

  insert into public.admin_copy_store (id, payload, updated_at)
  values (1, p_payload, now())
  on conflict (id) do update set
    payload = excluded.payload,
    updated_at = now();
end;
$$;

revoke all on function public.upsert_admin_copy_store(text, jsonb) from public;
grant execute on function public.upsert_admin_copy_store(text, jsonb) to anon, authenticated, service_role;

create or replace function public.upsert_video_rules_store(
  p_secret text,
  p_admin_body text,
  p_ai_body text,
  p_checklist_body text,
  p_english_body text,
  p_cookie_body text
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

  insert into public.video_rules_store (
    id, admin_body, ai_body, checklist_body, english_body, cookie_body, updated_at
  )
  values (
    1,
    coalesce(p_admin_body, ''),
    coalesce(p_ai_body, ''),
    coalesce(p_checklist_body, ''),
    coalesce(p_english_body, ''),
    coalesce(p_cookie_body, ''),
    now()
  )
  on conflict (id) do update set
    admin_body = excluded.admin_body,
    ai_body = excluded.ai_body,
    checklist_body = excluded.checklist_body,
    english_body = excluded.english_body,
    cookie_body = excluded.cookie_body,
    updated_at = now();
end;
$$;

revoke all on function public.upsert_video_rules_store(text, text, text, text, text, text) from public;
grant execute on function public.upsert_video_rules_store(text, text, text, text, text, text) to anon, authenticated, service_role;

-- 7) 파일 창고: 쓰기·지우기는 임시 표 있을 때만
drop policy if exists video_originals_storage_insert on storage.objects;
create policy video_originals_storage_insert
  on storage.objects for insert
  with check (
    bucket_id = 'video-originals'
    and public.has_valid_media_upload_ticket('video-originals', name)
  );

drop policy if exists video_originals_storage_update on storage.objects;
create policy video_originals_storage_update
  on storage.objects for update
  using (
    bucket_id = 'video-originals'
    and public.has_valid_media_upload_ticket('video-originals', name)
  )
  with check (
    bucket_id = 'video-originals'
    and public.has_valid_media_upload_ticket('video-originals', name)
  );

drop policy if exists video_originals_storage_delete on storage.objects;
create policy video_originals_storage_delete
  on storage.objects for delete
  using (
    bucket_id = 'video-originals'
    and public.has_valid_media_upload_ticket('video-originals', name)
  );

drop policy if exists unreleased_videos_storage_insert on storage.objects;
create policy unreleased_videos_storage_insert
  on storage.objects for insert
  with check (
    bucket_id = 'unreleased-videos'
    and public.has_valid_media_upload_ticket('unreleased-videos', name)
  );

drop policy if exists unreleased_videos_storage_update on storage.objects;
create policy unreleased_videos_storage_update
  on storage.objects for update
  using (
    bucket_id = 'unreleased-videos'
    and public.has_valid_media_upload_ticket('unreleased-videos', name)
  )
  with check (
    bucket_id = 'unreleased-videos'
    and public.has_valid_media_upload_ticket('unreleased-videos', name)
  );

drop policy if exists unreleased_videos_storage_delete on storage.objects;
create policy unreleased_videos_storage_delete
  on storage.objects for delete
  using (
    bucket_id = 'unreleased-videos'
    and public.has_valid_media_upload_ticket('unreleased-videos', name)
  );

drop policy if exists logo_files_storage_insert on storage.objects;
create policy logo_files_storage_insert
  on storage.objects for insert
  with check (
    bucket_id = 'logo-files'
    and public.has_valid_media_upload_ticket('logo-files', name)
  );

drop policy if exists logo_files_storage_update on storage.objects;
create policy logo_files_storage_update
  on storage.objects for update
  using (
    bucket_id = 'logo-files'
    and public.has_valid_media_upload_ticket('logo-files', name)
  )
  with check (
    bucket_id = 'logo-files'
    and public.has_valid_media_upload_ticket('logo-files', name)
  );

drop policy if exists logo_files_storage_delete on storage.objects;
create policy logo_files_storage_delete
  on storage.objects for delete
  using (
    bucket_id = 'logo-files'
    and public.has_valid_media_upload_ticket('logo-files', name)
  );
