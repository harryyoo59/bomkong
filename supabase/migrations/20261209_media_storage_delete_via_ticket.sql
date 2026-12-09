-- 파일 삭제는 storage.objects 직접 DELETE 가 막혀 있어,
-- 티켓 + Storage API 로 지우도록 RPC 반환값·정책을 맞춤.

drop function if exists public.delete_emoticon_item(text, text, text);
drop function if exists public.delete_character_photo_item(text, text, text);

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

drop policy if exists emoticon_files_storage_delete on storage.objects;
create policy emoticon_files_storage_delete
  on storage.objects for delete
  using (
    bucket_id = 'emoticon-files'
    and public.has_valid_media_upload_ticket('emoticon-files', name)
  );

drop policy if exists character_photos_storage_delete on storage.objects;
create policy character_photos_storage_delete
  on storage.objects for delete
  using (
    bucket_id = 'character-photos'
    and public.has_valid_media_upload_ticket('character-photos', name)
  );
