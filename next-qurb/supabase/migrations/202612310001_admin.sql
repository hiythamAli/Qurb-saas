-- Platform owner admin: manual subscription activation (Jawwal Pay / Bank of Palestine / PayPal).
-- Idempotent where practical; apply once on live project, then insert owner into platform_admins.
create table if not exists public.platform_admins (
 user_id uuid primary key references auth.users, created_at timestamptz not null default now());
create table if not exists public.subscription_requests (
 id uuid primary key default gen_random_uuid(),
 merchant_id uuid references public.merchants on delete cascade,
 merchant_name text not null, contact text not null,
 plan text not null default 'pro', branches integer not null default 1 check(branches>0),
 payment_method text check(payment_method in ('jawwal_pay','bank_of_palestine','paypal')),
 payment_ref text, amount_minor bigint, currency text not null default 'ILS',
 status text not null default 'pending' check(status in ('pending','active','rejected','expired')),
 requested_at timestamptz not null default now(), reviewed_by uuid references auth.users,
 reviewed_at timestamptz, active_until timestamptz, note text);
create or replace function qurb_private.is_platform_admin() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.platform_admins where user_id=(select auth.uid())); $$;
revoke execute on function qurb_private.is_platform_admin() from public,anon;
grant execute on function qurb_private.is_platform_admin() to authenticated;
alter table public.platform_admins enable row level security;
alter table public.subscription_requests enable row level security;
drop policy if exists admin_self on public.platform_admins;
create policy admin_self on public.platform_admins for select to authenticated using(user_id=auth.uid());
drop policy if exists admin_requests on public.subscription_requests;
create policy admin_requests on public.subscription_requests for all to authenticated
 using(qurb_private.is_platform_admin()) with check(qurb_private.is_platform_admin());
revoke all on public.platform_admins,public.subscription_requests from public,anon,authenticated;
grant select on public.platform_admins to authenticated;
grant select,insert,update on public.subscription_requests to authenticated;
