-- 회원 자기 정보 보기 잠금: 로그인 번호를 줄마다 다시 묻지 않도록 다듬기
-- 권한·결과는 같고, 조회만 조금 더 가벼워짐

drop policy if exists members_select_own on public.members;

create policy members_select_own
  on public.members
  for select
  using (id = (select auth.uid())::text);
