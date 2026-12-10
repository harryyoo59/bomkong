-- 이모티콘·캐릭터 미디어 잠금 표: 행 단위 잠금(RLS) 켜기
-- 일반 손님(anon/authenticated)은 표 직접 읽기·쓰기 불가
-- 관리용 비밀 함수(SECURITY DEFINER)와 service_role 만 사용

alter table public.media_write_guard enable row level security;
alter table public.media_upload_tickets enable row level security;

-- 정책 없음 = 손님 역할은 행 0개 (기본 거절)
-- 권한도 다시 막아 이중 잠금
revoke all on public.media_write_guard from anon, authenticated;
revoke all on public.media_upload_tickets from anon, authenticated;

grant select on public.media_write_guard to service_role;
grant all on public.media_upload_tickets to service_role;
grant usage, select on sequence public.media_upload_tickets_id_seq to service_role;
