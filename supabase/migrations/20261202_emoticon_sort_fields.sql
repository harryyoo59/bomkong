-- 로비 정렬: 사용 횟수 + 같은 내용 그룹
alter table public.emoticon_items
  add column if not exists copy_count integer not null default 0,
  add column if not exists content_group text,
  add column if not exists group_order integer;

create index if not exists emoticon_items_shelf_copy_count_idx
  on public.emoticon_items (shelf, copy_count desc);

create index if not exists emoticon_items_shelf_group_order_idx
  on public.emoticon_items (shelf, group_order, name);

-- 손님도 「복사」할 때 횟수만 안전하게 1 올림 (다른 열은 건드리지 않음)
create or replace function public.increment_emoticon_copy_count(p_id text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_count integer;
begin
  if p_id is null or length(trim(p_id)) < 1 then
    return 0;
  end if;

  update public.emoticon_items
  set
    copy_count = coalesce(copy_count, 0) + 1,
    updated_at = now()
  where id = trim(p_id)
  returning copy_count into new_count;

  return coalesce(new_count, 0);
end;
$$;

revoke all on function public.increment_emoticon_copy_count(text) from public;
grant execute on function public.increment_emoticon_copy_count(text) to anon, authenticated, service_role;

-- title(없으면 이름)을 보고 처음 그룹 채우기. 제목 없는 콩24~31 등은 기타 맨 뒤.
with classified as (
  select
    id,
    case
      when coalesce(nullif(trim(title), ''), nullif(trim(name), '')) ~* '(좋아요|음~|므흣|뿌잉|하하|헤헤|생글|방긋|싱긋|흐뭇|따뜻|부끄|수줍|신난|점프|뿌우)'
        then '웃음·좋아요'
      when coalesce(nullif(trim(title), ''), nullif(trim(name), '')) ~* '(고마|땡큐|수고|부탁|화이팅)'
        then '고마워요·수고했어요'
      when coalesce(nullif(trim(title), ''), nullif(trim(name), '')) ~* '(화났|흥|두고봐|씩씩|시무룩)'
        then '화남·삐짐'
      when coalesce(nullif(trim(title), ''), nullif(trim(name), '')) ~* '(대박|헐|어머)'
        then '놀람'
      when coalesce(nullif(trim(title), ''), nullif(trim(name), '')) ~* '(안녕|낼봐|또.?봐|다음에|즐.?하루|생각.?날|달려)'
        then '인사'
      when coalesce(nullif(trim(title), ''), nullif(trim(name), '')) ~* '(슬퍼)'
        then '슬픔'
      when coalesce(nullif(trim(title), ''), nullif(trim(name), '')) ~* '(알았|알겠)'
        then '알았어요'
      when title is null or length(trim(title)) = 0
        then '기타'
      else '기타'
    end as content_group
  from public.emoticon_items
)
update public.emoticon_items e
set
  content_group = c.content_group,
  group_order = case c.content_group
    when '웃음·좋아요' then 10
    when '고마워요·수고했어요' then 20
    when '화남·삐짐' then 30
    when '놀람' then 40
    when '인사' then 50
    when '슬픔' then 60
    when '알았어요' then 70
    else 900
  end
from classified c
where e.id = c.id;
