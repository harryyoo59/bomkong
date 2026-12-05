-- 선물하기: 이메일로 이미 가입된 회원 id 찾기 (비밀글 필요)
create or replace function public.find_member_id_by_email(
  p_secret text,
  p_email text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  expected text := coalesce(current_setting('app.billing_app_secret', true), '');
  found_id text;
  want text := lower(trim(coalesce(p_email, '')));
begin
  if p_secret is null or length(trim(p_secret)) < 8 then
    raise exception 'billing secret missing';
  end if;
  if expected <> '' and p_secret <> expected then
    raise exception 'billing secret mismatch';
  end if;
  if want is null or length(want) < 3 or position('@' in want) < 2 then
    return null;
  end if;

  select m.id into found_id
  from public.members m
  where lower(trim(m.email)) = want
  order by m.updated_at desc nulls last
  limit 1;

  return found_id;
end;
$$;

revoke all on function public.find_member_id_by_email(text, text) from public;
grant execute on function public.find_member_id_by_email(text, text)
  to anon, authenticated, service_role;
