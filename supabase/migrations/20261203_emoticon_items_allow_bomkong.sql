-- 봄이·콩이 함께 나오는 이모티콘 선반(shelf = bomkong) 허용. 기존 행은 그대로.
alter table public.emoticon_items drop constraint if exists emoticon_items_shelf_check;
alter table public.emoticon_items
  add constraint emoticon_items_shelf_check
  check (shelf in ('bomi', 'kongi', 'bomkong', 'etc'));
