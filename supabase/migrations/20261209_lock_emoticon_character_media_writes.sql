-- 이모티콘·캐릭터 사진/동영상: 아무나 넣기·고치기·지우기 막기
-- 관리자 서버만 비밀글 + 업로드 티켓으로 씀

create table if not exists public.media_write_guard (
  id integer primary key check (id = 1),
  write_secret text not null
);

insert into public.media_write_guard (id, write_secret)
values (1, '6VLS6ZlVWcSQUgnpg8tFprZPdWi7yvrc3Fsdn0coV5Zu9JJU')
on conflict (id) do nothing;

revoke all on public.media_write_guard from anon, authenticated;
grant select on public.media_write_guard to service_role;

create table if not exists public.media_upload_tickets (
  id bigserial primary key,
  bucket_id text not null,
  object_path text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists media_upload_tickets_lookup_idx
  on public.media_upload_tickets (bucket_id, object_path, expires_at);

revoke all on public.media_upload_tickets from anon, authenticated;
grant all on public.media_upload_tickets to service_role;
grant usage, select on sequence public.media_upload_tickets_id_seq to service_role;

create or replace function public.media_write_secret_ok(p_secret text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  expected text;
begin
  if p_secret is null or length(trim(p_secret)) < 16 then
    return false;
  end if;
  select write_secret into expected from public.media_write_guard where id = 1;
  if expected is null or expected = '' then
    return false;
  end if;
  return p_secret is not distinct from expected;
end;
$$;

revoke all on function public.media_write_secret_ok(text) from public;
grant execute on function public.media_write_secret_ok(text) to anon, authenticated, service_role;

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
  if p_bucket is null or p_bucket not in ('emoticon-files', 'character-photos') then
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

create or replace function public.consume_media_upload_ticket(
  p_secret text,
  p_bucket text,
  p_path text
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
  delete from public.media_upload_tickets
  where bucket_id = p_bucket and object_path = trim(p_path);
end;
$$;

revoke all on function public.consume_media_upload_ticket(text, text, text) from public;
grant execute on function public.consume_media_upload_ticket(text, text, text) to anon, authenticated, service_role;

-- 저장소 정책에서 티켓 표를 직접 못 보게 막고, 이 함수로만 확인
create or replace function public.has_valid_media_upload_ticket(
  p_bucket text,
  p_path text
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.media_upload_tickets t
    where t.bucket_id = p_bucket
      and t.object_path = p_path
      and t.expires_at > now()
  );
$$;

revoke all on function public.has_valid_media_upload_ticket(text, text) from public;
grant execute on function public.has_valid_media_upload_ticket(text, text) to anon, authenticated, service_role;

create or replace function public.upsert_emoticon_item(
  p_secret text,
  p_id text,
  p_shelf text,
  p_name text,
  p_note text,
  p_added_at timestamptz,
  p_storage_path text,
  p_mime_type text,
  p_title text default null,
  p_title_set boolean default false,
  p_copy_storage_path text default null,
  p_copy_count integer default null,
  p_content_group text default null,
  p_group_order integer default null,
  p_keep_meta boolean default true
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  existing_title text;
  existing_copy text;
  existing_copy_count integer := 0;
  existing_group text;
  existing_group_order integer;
  next_title text;
  next_copy text;
  next_copy_count integer;
  next_group text;
  next_group_order integer;
begin
  if not public.media_write_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;
  if p_id is null or length(trim(p_id)) < 1 then
    raise exception 'bad_id';
  end if;
  if p_shelf is null or p_shelf not in ('bomi', 'kongi', 'bomkong', 'etc') then
    raise exception 'bad_shelf';
  end if;
  if p_storage_path is null or length(trim(p_storage_path)) < 1 then
    raise exception 'bad_path';
  end if;

  if coalesce(p_keep_meta, true) then
    select title, copy_storage_path, copy_count, content_group, group_order
      into existing_title, existing_copy, existing_copy_count, existing_group, existing_group_order
    from public.emoticon_items
    where id = trim(p_id);
  end if;

  next_title := case
    when coalesce(p_title_set, false) then nullif(trim(coalesce(p_title, '')), '')
    else existing_title
  end;
  next_copy := coalesce(nullif(trim(coalesce(p_copy_storage_path, '')), ''), existing_copy);
  next_copy_count := coalesce(
    p_copy_count,
    greatest(coalesce(existing_copy_count, 0), 0)
  );
  next_group := coalesce(nullif(trim(coalesce(p_content_group, '')), ''), existing_group);
  next_group_order := coalesce(p_group_order, existing_group_order);

  insert into public.emoticon_items (
    id, shelf, name, note, added_at, storage_path, mime_type,
    title, copy_storage_path, copy_count, content_group, group_order, updated_at
  )
  values (
    trim(p_id),
    p_shelf,
    coalesce(p_name, ''),
    coalesce(p_note, ''),
    coalesce(p_added_at, now()),
    trim(p_storage_path),
    coalesce(nullif(trim(coalesce(p_mime_type, '')), ''), 'image/png'),
    next_title,
    next_copy,
    next_copy_count,
    next_group,
    next_group_order,
    now()
  )
  on conflict (id) do update set
    shelf = excluded.shelf,
    name = excluded.name,
    note = excluded.note,
    added_at = excluded.added_at,
    storage_path = excluded.storage_path,
    mime_type = excluded.mime_type,
    title = excluded.title,
    copy_storage_path = excluded.copy_storage_path,
    copy_count = excluded.copy_count,
    content_group = excluded.content_group,
    group_order = excluded.group_order,
    updated_at = now();

  perform public.consume_media_upload_ticket(p_secret, 'emoticon-files', trim(p_storage_path));
end;
$$;

revoke all on function public.upsert_emoticon_item(text, text, text, text, text, timestamptz, text, text, text, boolean, text, integer, text, integer, boolean) from public;
grant execute on function public.upsert_emoticon_item(text, text, text, text, text, timestamptz, text, text, text, boolean, text, integer, text, integer, boolean) to anon, authenticated, service_role;

create or replace function public.update_emoticon_item_fields(
  p_secret text,
  p_id text,
  p_shelf text,
  p_title text default null,
  p_set_title boolean default false,
  p_copy_storage_path text default null,
  p_set_copy boolean default false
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
  if p_shelf is null or p_shelf not in ('bomi', 'kongi', 'bomkong', 'etc') then
    raise exception 'bad_shelf';
  end if;

  update public.emoticon_items
  set
    title = case
      when coalesce(p_set_title, false) then nullif(trim(coalesce(p_title, '')), '')
      else title
    end,
    copy_storage_path = case
      when coalesce(p_set_copy, false) then nullif(trim(coalesce(p_copy_storage_path, '')), '')
      else copy_storage_path
    end,
    updated_at = now()
  where id = trim(p_id) and shelf = p_shelf;

  if not found then
    raise exception 'not_found';
  end if;

  if coalesce(p_set_copy, false)
    and p_copy_storage_path is not null
    and length(trim(p_copy_storage_path)) > 0 then
    perform public.consume_media_upload_ticket(
      p_secret,
      'emoticon-files',
      trim(p_copy_storage_path)
    );
  end if;
end;
$$;

revoke all on function public.update_emoticon_item_fields(text, text, text, text, boolean, text, boolean) from public;
grant execute on function public.update_emoticon_item_fields(text, text, text, text, boolean, text, boolean) to anon, authenticated, service_role;

create or replace function public.delete_emoticon_item(
  p_secret text,
  p_id text,
  p_shelf text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  main_path text;
  copy_path text;
begin
  if not public.media_write_secret_ok(p_secret) then
    raise exception 'forbidden';
  end if;

  select storage_path, copy_storage_path
    into main_path, copy_path
  from public.emoticon_items
  where id = trim(p_id) and shelf = p_shelf;

  delete from public.emoticon_items
  where id = trim(p_id) and shelf = p_shelf;

  return jsonb_build_object(
    'main_path', coalesce(main_path, ''),
    'copy_path', coalesce(copy_path, '')
  );
end;
$$;

revoke all on function public.delete_emoticon_item(text, text, text) from public;
grant execute on function public.delete_emoticon_item(text, text, text) to anon, authenticated, service_role;

create or replace function public.upsert_character_photo_item(
  p_secret text,
  p_id text,
  p_shelf text,
  p_name text,
  p_note text,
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
  if p_shelf is null or p_shelf not in ('bomi', 'kongi', 'duo') then
    raise exception 'bad_shelf';
  end if;
  if p_storage_path is null or length(trim(p_storage_path)) < 1 then
    raise exception 'bad_path';
  end if;

  insert into public.character_photos (
    id, shelf, name, note, added_at, storage_path, mime_type, updated_at
  )
  values (
    trim(p_id),
    p_shelf,
    coalesce(p_name, ''),
    coalesce(p_note, ''),
    coalesce(p_added_at, now()),
    trim(p_storage_path),
    coalesce(nullif(trim(coalesce(p_mime_type, '')), ''), 'image/jpeg'),
    now()
  )
  on conflict (id) do update set
    shelf = excluded.shelf,
    name = excluded.name,
    note = excluded.note,
    added_at = excluded.added_at,
    storage_path = excluded.storage_path,
    mime_type = excluded.mime_type,
    updated_at = now();

  perform public.consume_media_upload_ticket(
    p_secret,
    'character-photos',
    trim(p_storage_path)
  );
end;
$$;

revoke all on function public.upsert_character_photo_item(text, text, text, text, text, timestamptz, text, text) from public;
grant execute on function public.upsert_character_photo_item(text, text, text, text, text, timestamptz, text, text) to anon, authenticated, service_role;

create or replace function public.rename_character_photo_item(
  p_secret text,
  p_id text,
  p_shelf text,
  p_name text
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
  update public.character_photos
  set name = coalesce(p_name, ''), updated_at = now()
  where id = trim(p_id) and shelf = p_shelf;
  if not found then
    raise exception 'not_found';
  end if;
end;
$$;

revoke all on function public.rename_character_photo_item(text, text, text, text) from public;
grant execute on function public.rename_character_photo_item(text, text, text, text) to anon, authenticated, service_role;

create or replace function public.delete_character_photo_item(
  p_secret text,
  p_id text,
  p_shelf text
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
  from public.character_photos
  where id = trim(p_id) and shelf = p_shelf;

  delete from public.character_photos
  where id = trim(p_id) and shelf = p_shelf;

  return jsonb_build_object(
    'main_path', coalesce(main_path, '')
  );
end;
$$;

revoke all on function public.delete_character_photo_item(text, text, text) from public;
grant execute on function public.delete_character_photo_item(text, text, text) to anon, authenticated, service_role;

-- 공개 읽기만 남기고, 쓰기 정책 제거
drop policy if exists emoticon_items_insert_all on public.emoticon_items;
drop policy if exists emoticon_items_update_all on public.emoticon_items;
drop policy if exists emoticon_items_delete_all on public.emoticon_items;

drop policy if exists character_photos_insert_all on public.character_photos;
drop policy if exists character_photos_update_all on public.character_photos;
drop policy if exists character_photos_delete_all on public.character_photos;

drop policy if exists emoticon_files_storage_insert on storage.objects;
drop policy if exists emoticon_files_storage_update on storage.objects;
drop policy if exists emoticon_files_storage_delete on storage.objects;

drop policy if exists character_photos_storage_insert on storage.objects;
drop policy if exists character_photos_storage_update on storage.objects;
drop policy if exists character_photos_storage_delete on storage.objects;

-- 유효한 티켓이 있을 때만 파일 올리기/덮어쓰기
create policy emoticon_files_storage_insert
  on storage.objects for insert
  with check (
    bucket_id = 'emoticon-files'
    and public.has_valid_media_upload_ticket('emoticon-files', name)
  );

create policy emoticon_files_storage_update
  on storage.objects for update
  using (
    bucket_id = 'emoticon-files'
    and public.has_valid_media_upload_ticket('emoticon-files', name)
  )
  with check (
    bucket_id = 'emoticon-files'
    and public.has_valid_media_upload_ticket('emoticon-files', name)
  );

create policy character_photos_storage_insert
  on storage.objects for insert
  with check (
    bucket_id = 'character-photos'
    and public.has_valid_media_upload_ticket('character-photos', name)
  );

create policy character_photos_storage_update
  on storage.objects for update
  using (
    bucket_id = 'character-photos'
    and public.has_valid_media_upload_ticket('character-photos', name)
  )
  with check (
    bucket_id = 'character-photos'
    and public.has_valid_media_upload_ticket('character-photos', name)
  );

