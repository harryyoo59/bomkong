-- 8번 영상 원본 보관실: 유튜브와 별도로 원본만 쌓아 둠 (손님 재생과 무관)

create table if not exists public.video_originals (
  id text primary key,
  seq_no integer not null unique check (seq_no >= 1),
  title text not null default '',
  name text not null default '',
  note text not null default '',
  added_at timestamptz not null default now(),
  storage_path text,
  mime_type text not null default 'video/mp4',
  updated_at timestamptz not null default now()
);

create index if not exists video_originals_seq_idx
  on public.video_originals (seq_no asc);

alter table public.video_originals enable row level security;

drop policy if exists video_originals_select_all on public.video_originals;
create policy video_originals_select_all
  on public.video_originals for select using (true);

drop policy if exists video_originals_insert_all on public.video_originals;
create policy video_originals_insert_all
  on public.video_originals for insert with check (true);

drop policy if exists video_originals_update_all on public.video_originals;
create policy video_originals_update_all
  on public.video_originals for update using (true) with check (true);

drop policy if exists video_originals_delete_all on public.video_originals;
create policy video_originals_delete_all
  on public.video_originals for delete using (true);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'video-originals',
  'video-originals',
  true,
  524288000,
  array['video/mp4','video/quicktime','video/webm','video/x-m4v','application/octet-stream']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists video_originals_storage_select on storage.objects;
create policy video_originals_storage_select
  on storage.objects for select
  using (bucket_id = 'video-originals');

drop policy if exists video_originals_storage_insert on storage.objects;
create policy video_originals_storage_insert
  on storage.objects for insert
  with check (bucket_id = 'video-originals');

drop policy if exists video_originals_storage_update on storage.objects;
create policy video_originals_storage_update
  on storage.objects for update
  using (bucket_id = 'video-originals')
  with check (bucket_id = 'video-originals');

drop policy if exists video_originals_storage_delete on storage.objects;
create policy video_originals_storage_delete
  on storage.objects for delete
  using (bucket_id = 'video-originals');
