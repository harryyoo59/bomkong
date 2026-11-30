-- 로비 제목 + 복사용 그림 경로 (로비 썸네일 storage_path 는 그대로)
alter table public.emoticon_items
  add column if not exists title text,
  add column if not exists copy_storage_path text;
