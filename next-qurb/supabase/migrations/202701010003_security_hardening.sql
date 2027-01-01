-- Security hardening 2027-01-01 (audit fixes). Apply AFTER 202701010001/002.
-- 1) Subscription requests: a merchant could insert status='active' with a
--    far-future active_until (self-activation). Force pending + sane fields.
drop policy if exists merchant_request_insert on public.subscription_requests;
create policy merchant_request_insert on public.subscription_requests
 for insert to authenticated
 with check (
   status='pending'
   and reviewed_by is null and reviewed_at is null and active_until is null
   and payment_ref is null
   and plan in ('cards','pos')
   and branches between 1 and 20
   and currency='ILS'
   and coalesce(amount_minor,0) between 0 and 10000000
   and length(btrim(merchant_name)) between 1 and 120
   and length(btrim(contact)) between 1 and 120
   and coalesce(length(note),0)<=500
   and merchant_id is not null
   and exists (select 1 from public.merchant_staff s
     where s.merchant_id=subscription_requests.merchant_id
       and s.user_id=auth.uid() and s.active)
 );
-- Spam cap: at most 3 pending requests per merchant.
create or replace function qurb_private.cap_subscription_requests() returns trigger
language plpgsql set search_path='' as $$
begin
  if (select count(*) from public.subscription_requests
      where merchant_id=new.merchant_id and status='pending')>=3 then
    raise exception 'too many pending subscription requests';
  end if;
  return new;
end $$;
drop trigger if exists cap_subscription_requests on public.subscription_requests;
create trigger cap_subscription_requests before insert on public.subscription_requests
 for each row execute function qurb_private.cap_subscription_requests();

-- 2) Merchant creation spam / slug squatting: max 3 stores per owner account.
create or replace function qurb_private.cap_merchants() returns trigger
language plpgsql set search_path='' as $$
begin
  if (select count(*) from public.merchants where owner_id=new.owner_id)>=3 then
    raise exception 'merchant limit for this account';
  end if;
  return new;
end $$;
drop trigger if exists cap_merchants on public.merchants;
create trigger cap_merchants before insert on public.merchants
 for each row execute function qurb_private.cap_merchants();

-- 3) Enroll spam (filling a merchant member_limit / wallet farming):
--    max 20 new wallets per user per day, 100 total.
create or replace function qurb_private.cap_wallets() returns trigger
language plpgsql set search_path='' as $$
begin
  if (select count(*) from public.wallets where user_id=new.user_id)>=100
     or (select count(*) from public.wallets
         where user_id=new.user_id and joined_at>=now()-interval '1 day')>=20 then
    raise exception 'wallet limit for this account';
  end if;
  return new;
end $$;
drop trigger if exists cap_wallets on public.wallets;
create trigger cap_wallets before insert on public.wallets
 for each row execute function qurb_private.cap_wallets();

-- 4) Per-wallet daily stamp cap on EVERY stamp path (cashier + invoice),
--    stamps-mode programs only. Server-side anti-spam, not just client logic.
create or replace function qurb_private.cap_daily_stamps() returns trigger
language plpgsql set search_path='' as $$
declare prog_mode text;
begin
  if new.kind<>'stamp' then return new; end if;
  select p.mode into prog_mode from public.wallets w
    join public.programs p on p.id=w.program_id where w.id=new.wallet_id;
  if prog_mode='stamps' and (select coalesce(sum(e.delta),0) from public.ledger_events e
      where e.wallet_id=new.wallet_id and e.kind='stamp'
        and e.occurred_at>=date_trunc('day',new.occurred_at,'UTC')
        and e.occurred_at<date_trunc('day',new.occurred_at,'UTC')+interval '1 day')
      +new.delta>20 then
    raise exception 'daily stamp cap for this wallet';
  end if;
  return new;
end $$;
drop trigger if exists cap_daily_stamps on public.ledger_events;
create trigger cap_daily_stamps before insert on public.ledger_events
 for each row execute function qurb_private.cap_daily_stamps();

-- 5) Invoice token issuance spam: max 500 tokens per merchant per day.
create or replace function qurb_private.cap_invoice_tokens() returns trigger
language plpgsql set search_path='' as $$
begin
  if (select count(*) from public.invoice_tokens
      where merchant_id=new.merchant_id and created_at>=now()-interval '1 day')>=500 then
    raise exception 'invoice token limit for today';
  end if;
  return new;
end $$;
drop trigger if exists cap_invoice_tokens on public.invoice_tokens;
create trigger cap_invoice_tokens before insert on public.invoice_tokens
 for each row execute function qurb_private.cap_invoice_tokens();
