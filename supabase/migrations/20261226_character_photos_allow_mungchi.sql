-- 뭉치 가이드 그림 선반(shelf = mungchi) 허용. 기존 봄이·콩이·함께 데이터는 그대로.
alter table public.character_photos drop constraint if exists character_photos_shelf_check;
alter table public.character_photos
  add constraint character_photos_shelf_check
  check (shelf in ('bomi', 'kongi', 'duo', 'mungchi'));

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
  if p_shelf is null or p_shelf not in ('bomi', 'kongi', 'duo', 'mungchi') then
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
