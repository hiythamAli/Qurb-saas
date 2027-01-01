-- Invoice self-stamp, SECURE design (rewritten 2027-01-01 security audit):
-- The QR carries only a random single-use token that STAFF pre-issued on the
-- server (invoice_tokens row, inserted under staff RLS). The customer claim
-- sends just the token; stamps/merchant/branch/expiry come from the server
-- row, never from the client payload — a forged/edited QR cannot mint stamps,
-- and a photographed invoice can never stamp twice (claimed_at lock).
-- Apply in Supabase SQL editor, then wire the cashier-ledger edge function
-- action `claim_invoice` to qurb_claim_invoice(actor, {token}).
alter table public.programs add column if not exists invoice_mode text not null default 'invoice'
  check(invoice_mode in ('invoice','item','amount'));
alter table public.programs add column if not exists amount_per_stamp_minor integer not null default 2000
  check(amount_per_stamp_minor between 1 and 1000000);
alter table public.programs add column if not exists max_stamps_per_invoice integer not null default 5
  check(max_stamps_per_invoice between 1 and 5);
alter table public.ledger_events alter column device_id drop not null;
alter table public.ledger_events alter column sequence drop not null;

create table if not exists public.invoice_tokens(
  token uuid primary key,
  merchant_id uuid not null references public.merchants on delete cascade,
  branch_id uuid not null,
  invoice_no text not null check(length(invoice_no) between 1 and 64),
  stamps integer not null check(stamps between 1 and 5),
  expires_at timestamptz not null,
  created_by uuid not null references auth.users,
  created_at timestamptz not null default now(),
  claimed_by uuid references auth.users,
  claimed_at timestamptz,
  wallet_id uuid references public.wallets,
  foreign key(merchant_id,branch_id) references public.branches(merchant_id,id)
);
create index if not exists invoice_tokens_merchant_idx on public.invoice_tokens(merchant_id,created_at desc);
alter table public.invoice_tokens enable row level security;
revoke all on public.invoice_tokens from public,anon,authenticated;
grant select,insert on public.invoice_tokens to authenticated;
drop policy if exists invoice_token_staff_read on public.invoice_tokens;
create policy invoice_token_staff_read on public.invoice_tokens
 for select to authenticated using(qurb_private.is_staff(merchant_id,branch_id));
drop policy if exists invoice_token_staff_insert on public.invoice_tokens;
create policy invoice_token_staff_insert on public.invoice_tokens
 for insert to authenticated
 with check(
   qurb_private.is_staff(merchant_id,branch_id)
   and created_by=auth.uid()
   and claimed_by is null and claimed_at is null and wallet_id is null
   and expires_at>now() and expires_at<=now()+interval '7 days'
   and stamps<=(select p.max_stamps_per_invoice from public.programs p
                 where p.merchant_id=invoice_tokens.merchant_id and p.active
                 order by p.id limit 1)
 );
-- No update/delete for authenticated: claiming happens only in the RPC below.

create or replace function public.qurb_claim_invoice(actor uuid, body jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  tok uuid:=coalesce(body->>'token', body->'claim'->>'token')::uuid;
  t public.invoice_tokens; w public.wallets; prog public.programs;
  store public.merchants; ev uuid:=gen_random_uuid();
  old_balance int; expiry timestamptz;
begin
  if actor is null or tok is null then
    return qurb_private.fail('invalid_input','بيانات الفاتورة غير مكتملة.'); end if;
  select * into t from public.invoice_tokens where token=tok for update;
  if not found then return qurb_private.fail('invalid_invoice','رمز الفاتورة غير صالح.'); end if;
  if t.claimed_at is not null then
    return qurb_private.fail('duplicate_invoice','هالفاتورة انختمت قبل — كل فاتورة مرة وحدة بس.'); end if;
  if t.expires_at<=now() then
    return qurb_private.fail('invoice_expired','انتهت صلاحية رمز هالفاتورة.'); end if;
  select * into store from public.merchants where id=t.merchant_id for update;
  select * into prog from public.programs where merchant_id=t.merchant_id and active order by id limit 1;
  if not found then return qurb_private.fail('program_disabled','البرنامج غير متاح.'); end if;
  if t.stamps>prog.max_stamps_per_invoice then
    return qurb_private.fail('invalid_stamps','عدد أختام الفاتورة خارج قاعدة المتجر.'); end if;
  if (select coalesce(sum(e.delta),0) from public.ledger_events e
      where e.merchant_id=t.merchant_id and e.kind='stamp'
        and e.occurred_at>=date_trunc('day',now(),'UTC'))+t.stamps>store.daily_credit_limit then
    return qurb_private.fail('daily_limit','تجاوزت العملية حد الإصدار اليومي للمتجر.'); end if;
  select * into w from public.wallets where program_id=prog.id and user_id=actor;
  if not found then
    if (select count(*) from public.wallets where merchant_id=t.merchant_id and active)>=store.member_limit then
      return qurb_private.fail('plan_limit','وصل المتجر إلى حد العضويات.'); end if;
    insert into public.wallets(merchant_id,program_id,user_id) values(t.merchant_id,prog.id,actor) returning * into w;
  elsif not w.active then return qurb_private.fail('wallet_disabled','البطاقة معطّلة.'); end if;
  if prog.mode='stamps' and (select coalesce(sum(e.delta),0) from public.ledger_events e
      where e.wallet_id=w.id and e.kind='stamp'
        and e.occurred_at>=date_trunc('day',now(),'UTC'))+t.stamps>20 then
    return qurb_private.fail('daily_cap','وصلت حد الأختام اليومي لهالبطاقة.'); end if;
  old_balance:=qurb_private.balance(w.id);
  if prog.expiry_days is not null then expiry:=now()+make_interval(days=>prog.expiry_days); end if;
  insert into public.ledger_events(id,merchant_id,wallet_id,branch_id,actor_id,device_id,request_id,sequence,kind,delta,amount_minor,occurred_at,offline,qr_jti,fingerprint,balance_after,expires_at)
  values(ev,t.merchant_id,w.id,t.branch_id,actor,null,tok,null,'stamp',t.stamps,null,now(),false,tok,encode(extensions.digest(tok::text,'sha256'),'hex'),old_balance+t.stamps,expiry);
  insert into qurb_private.credit_lots values(ev,w.id,t.stamps,expiry);
  update public.invoice_tokens set claimed_by=actor,claimed_at=now(),wallet_id=w.id where token=tok;
  return jsonb_build_object('ok',true,'wallet_id',w.id,'stamps',t.stamps,'balance',old_balance+t.stamps,'event_id',ev);
exception when invalid_text_representation then
  return qurb_private.fail('invalid_input','صيغة رمز الفاتورة غير صالحة.');
end $$;
revoke all on function public.qurb_claim_invoice(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.qurb_claim_invoice(uuid,jsonb) to service_role;
