-- 이모티콘 단독 이용(월/연) 상태 — 정기 구독(영상)과 따로 둠
alter table public.members
  add column if not exists emoticon_billing_status text not null default 'none'
    check (emoticon_billing_status = any (array['none'::text, 'paid'::text, 'past_due'::text, 'canceled'::text])),
  add column if not exists emoticon_stripe_subscription_id text,
  add column if not exists emoticon_paid_until timestamptz;

create index if not exists members_emoticon_subscription_idx
  on public.members (emoticon_stripe_subscription_id);

create or replace function public.apply_emoticon_billing(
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
    emoticon_billing_status,
    emoticon_stripe_subscription_id,
    emoticon_paid_until,
    updated_at
  )
  values (
    trim(p_member_id),
    coalesce(nullif(trim(p_email), ''), ''),
    'none',
    nullif(trim(coalesce(p_stripe_customer_id, '')), ''),
    p_billing_status,
    nullif(trim(coalesce(p_stripe_subscription_id, '')), ''),
    p_paid_until,
    now()
  )
  on conflict (id) do update set
    email = case
      when nullif(trim(coalesce(excluded.email, '')), '') is not null then excluded.email
      else m.email
    end,
    stripe_customer_id = coalesce(excluded.stripe_customer_id, m.stripe_customer_id),
    emoticon_billing_status = excluded.emoticon_billing_status,
    emoticon_stripe_subscription_id = coalesce(
      excluded.emoticon_stripe_subscription_id,
      m.emoticon_stripe_subscription_id
    ),
    emoticon_paid_until = excluded.emoticon_paid_until,
    updated_at = now();
end;
$$;

revoke all on function public.apply_emoticon_billing(text, text, text, text, text, timestamptz, text) from public;
grant execute on function public.apply_emoticon_billing(text, text, text, text, text, timestamptz, text)
  to anon, authenticated, service_role;
