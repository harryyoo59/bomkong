-- 원본 보관: 제목과 보관 번호를 함께 고침 (번호는 서로 겹치면 안 됨)

create or replace function public.update_video_original_meta(
  p_secret text,
  p_id text,
  p_title text,
  p_seq_no integer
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
  if p_seq_no is null or p_seq_no < 1 then
    raise exception 'bad_seq';
  end if;

  if exists (
    select 1
    from public.video_originals
    where seq_no = p_seq_no
      and id <> trim(p_id)
  ) then
    raise exception 'seq_taken';
  end if;

  update public.video_originals
  set
    title = trim(p_title),
    seq_no = p_seq_no,
    updated_at = now()
  where id = trim(p_id);

  if not found then
    raise exception 'not_found';
  end if;
end;
$$;

revoke all on function public.update_video_original_meta(text, text, text, integer) from public;
grant execute on function public.update_video_original_meta(text, text, text, integer) to anon, authenticated, service_role;
