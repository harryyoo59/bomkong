-- 봄콩 부모 회원 · Stripe 정기구독 상태 (투어맵 members 방식)
create table if not exists public.members (
  id text primary key,
  email text not null default '',
  billing_status text not null default 'none'
    check (billing_status = any (array['none'::text, 'paid'::text, 'past_due'::text, 'canceled'::text])),
  stripe_customer_id text,
  stripe_subscription_id text,
  paid_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists members_email_idx on public.members (email);
create index if not exists members_stripe_customer_idx on public.members (stripe_customer_id);
create index if not exists members_stripe_subscription_idx on public.members (stripe_subscription_id);

alter table public.members enable row level security;

-- 손님·로그인 부모는 자기 행만 읽기 (쓰기·웹훅은 아래 비밀 함수)
drop policy if exists members_select_own on public.members;
create policy members_select_own
  on public.members
  for select
  to authenticated
  using (id = auth.uid()::text);

drop policy if exists members_select_anon_deny on public.members;

revoke all on public.members from anon;
grant select on public.members to authenticated;

create or replace function public.apply_member_billing(
  p_secret text,
  p_member_id text,
  p_billing_status text,
  p_stripe_customer_id text default null,
  p_stripe_subscription_id text default null,
  p_paid_until timestamptz default null,
  p_email text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  expected text := coalesce(current_setting('app.billing_app_secret', true), '');
begin
  if p_secret is null or length(trim(p_secret)) < 8 then
    raise exception 'billing secret missing';
  end if;
  -- 앱에서 보낸 비밀과 DB 설정 비밀이 같아야 함 (둘 중 하나라도 맞으면 OK: env 우선 검증은 앱에서)
  if expected <> '' and p_secret <> expected then
    raise exception 'billing secret mismatch';
  end if;
  if p_member_id is null or length(trim(p_member_id)) < 1 then
    raise exception 'member id missing';
  end if;
  if p_billing_status is null
     or p_billing_status not in ('none', 'paid', 'past_due', 'canceled') then
    raise exception 'bad billing status';
  end if;

  insert into public.members as m (
    id,
    email,
    billing_status,
    stripe_customer_id,
    stripe_subscription_id,
    paid_until,
    updated_at
  )
  values (
    trim(p_member_id),
    coalesce(nullif(trim(p_email), ''), ''),
    p_billing_status,
    nullif(trim(coalesce(p_stripe_customer_id, '')), ''),
    nullif(trim(coalesce(p_stripe_subscription_id, '')), ''),
    p_paid_until,
    now()
  )
  on conflict (id) do update set
    email = case
      when nullif(trim(coalesce(excluded.email, '')), '') is not null then excluded.email
      else m.email
    end,
    billing_status = excluded.billing_status,
    stripe_customer_id = coalesce(excluded.stripe_customer_id, m.stripe_customer_id),
    stripe_subscription_id = coalesce(excluded.stripe_subscription_id, m.stripe_subscription_id),
    paid_until = excluded.paid_until,
    updated_at = now();
end;
$$;

revoke all on function public.apply_member_billing(text, text, text, text, text, timestamptz, text) from public;
grant execute on function public.apply_member_billing(text, text, text, text, text, timestamptz, text)
  to anon, authenticated, service_role;
