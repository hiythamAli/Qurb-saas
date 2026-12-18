create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema qurb_private;
revoke all on schema qurb_private from public, anon, authenticated;

create table public.merchants (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users,
 name text not null check(length(btrim(name)) between 1 and 100), slug text unique not null check(slug ~ '^[a-z0-9][a-z0-9-]{1,60}$'),
 member_limit integer not null default 50 check(member_limit>0), daily_credit_limit integer not null default 10000 check(daily_credit_limit>0),
 created_at timestamptz not null default now()
);
create table public.branches (
 id uuid primary key default gen_random_uuid(), merchant_id uuid not null references public.merchants on delete cascade,
 name text not null check(length(btrim(name)) between 1 and 100), active boolean not null default true, unique(merchant_id,id)
);
create table public.merchant_staff (
 merchant_id uuid not null references public.merchants on delete cascade, user_id uuid not null references auth.users,
 role text not null check(role in ('owner','manager','cashier')), branch_id uuid, active boolean not null default true,
 primary key(merchant_id,user_id), foreign key(merchant_id,branch_id) references public.branches(merchant_id,id)
);
create table public.programs (
 id uuid primary key default gen_random_uuid(), merchant_id uuid not null references public.merchants on delete cascade, unique(merchant_id,id),
 name text not null check(length(btrim(name)) between 1 and 100), mode text not null check(mode in ('stamps','points')),
 target integer not null check(target between 1 and 1000000), amount_unit_minor integer not null check(amount_unit_minor between 1 and 1000000),
 points_per_unit integer not null check(points_per_unit between 1 and 10000), expiry_days integer check(expiry_days between 1 and 3650),
 active boolean not null default true
);
create table public.rewards (
 id uuid primary key default gen_random_uuid(), merchant_id uuid not null, program_id uuid not null,
 name text not null check(length(btrim(name)) between 1 and 100), cost integer not null check(cost between 1 and 1000000),
 active boolean not null default true, foreign key(merchant_id,program_id) references public.programs(merchant_id,id)
);
create table public.wallets (
 id uuid primary key default gen_random_uuid(), merchant_id uuid not null, program_id uuid not null, user_id uuid not null references auth.users,
 active boolean not null default true, joined_at timestamptz not null default now(), unique(program_id,user_id), unique(merchant_id,id),
 foreign key(merchant_id,program_id) references public.programs(merchant_id,id)
);
create table public.cashier_devices (
 id uuid primary key, merchant_id uuid not null, user_id uuid not null, branch_id uuid not null,
 last_sequence bigint not null default 0 check(last_sequence>=0), active boolean not null default true, registered_at timestamptz not null default now(),
 foreign key(merchant_id,user_id) references public.merchant_staff, foreign key(merchant_id,branch_id) references public.branches(merchant_id,id)
);
create table public.ledger_events (
 id uuid primary key default gen_random_uuid(), merchant_id uuid not null, wallet_id uuid not null, branch_id uuid not null,
 actor_id uuid not null references auth.users, device_id uuid not null references public.cashier_devices, request_id uuid not null,
 sequence bigint not null check(sequence>0), kind text not null check(kind in ('stamp','redeem','undo')), delta integer not null, amount_minor bigint,
 reward_id uuid references public.rewards, target_event_id uuid references public.ledger_events,
 occurred_at timestamptz not null, posted_at timestamptz not null default now(), offline boolean not null default false,
 qr_jti uuid not null, fingerprint text not null, balance_after integer not null check(balance_after>=0), expires_at timestamptz,
 unique(merchant_id,request_id), unique(device_id,sequence), unique(target_event_id),
 foreign key(merchant_id,wallet_id) references public.wallets(merchant_id,id), foreign key(merchant_id,branch_id) references public.branches(merchant_id,id)
);
create unique index qurb_single_scan on public.ledger_events(merchant_id,qr_jti,kind) where kind in ('stamp','redeem');
create index qurb_wallet_history on public.ledger_events(wallet_id,posted_at desc);
create index qurb_credits_daily on public.ledger_events(merchant_id,occurred_at) where kind='stamp';
create table qurb_private.credit_lots (
 event_id uuid primary key references public.ledger_events, wallet_id uuid not null references public.wallets,
 remaining integer not null check(remaining>=0), expires_at timestamptz
);
create index qurb_available_lots on qurb_private.credit_lots(wallet_id,expires_at) where remaining>0;
create table qurb_private.spend_lots (
 redemption_id uuid references public.ledger_events, lot_id uuid references qurb_private.credit_lots,
 amount integer not null check(amount>0), primary key(redemption_id,lot_id)
);
alter table qurb_private.spend_lots enable row level security;
create table qurb_private.staff_pin (
 merchant_id uuid not null, user_id uuid not null, pin_hash text not null, failures integer not null default 0,
 locked_until timestamptz, primary key(merchant_id,user_id), foreign key(merchant_id,user_id) references public.merchant_staff
);
create function qurb_private.is_staff(m uuid,b uuid default null) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.merchant_staff s where s.merchant_id=m and s.user_id=(select auth.uid()) and s.active and (b is null or s.branch_id is null or s.branch_id=b));
$$;
create function qurb_private.owns_wallet(w uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.wallets where id=w and user_id=(select auth.uid()));
$$;
grant usage on schema qurb_private to authenticated;
revoke execute on all functions in schema qurb_private from public,anon,authenticated;
grant execute on function qurb_private.is_staff(uuid,uuid),qurb_private.owns_wallet(uuid) to authenticated;
alter table public.merchants enable row level security;
alter table public.branches enable row level security;
alter table public.merchant_staff enable row level security;
alter table public.programs enable row level security;
alter table public.rewards enable row level security;
alter table public.wallets enable row level security;
alter table public.cashier_devices enable row level security;
alter table public.ledger_events enable row level security;
alter table qurb_private.credit_lots enable row level security;
alter table qurb_private.staff_pin enable row level security;
create policy staff_merchant on public.merchants for select to authenticated using(qurb_private.is_staff(id));
create policy staff_branch on public.branches for select to authenticated using(qurb_private.is_staff(merchant_id,id));
create policy own_staff on public.merchant_staff for select to authenticated using(user_id=auth.uid());
create policy program_read on public.programs for select to authenticated using(qurb_private.is_staff(merchant_id) or exists(select 1 from public.wallets w where w.program_id=programs.id and w.user_id=auth.uid()));
create policy reward_read on public.rewards for select to authenticated using(qurb_private.is_staff(merchant_id) or exists(select 1 from public.wallets w where w.program_id=rewards.program_id and w.user_id=auth.uid()));
create policy wallet_read on public.wallets for select to authenticated using(user_id=auth.uid() or qurb_private.is_staff(merchant_id));
create policy my_devices on public.cashier_devices for select to authenticated using(user_id=auth.uid() and qurb_private.is_staff(merchant_id,branch_id));
create policy event_read on public.ledger_events for select to authenticated using(qurb_private.owns_wallet(wallet_id) or qurb_private.is_staff(merchant_id,branch_id));
revoke all on public.merchants,public.branches,public.merchant_staff,public.programs,public.rewards,public.wallets,public.cashier_devices,public.ledger_events from public,anon,authenticated;
grant select on public.merchants,public.branches,public.merchant_staff,public.programs,public.rewards,public.wallets,public.cashier_devices to authenticated;
grant select(id,merchant_id,wallet_id,branch_id,actor_id,device_id,request_id,sequence,kind,delta,amount_minor,reward_id,target_event_id,occurred_at,posted_at,offline,balance_after,expires_at) on public.ledger_events to authenticated;
create function qurb_private.balance(w uuid) returns integer language sql stable set search_path='' as $$
 select coalesce(sum(remaining),0)::integer from qurb_private.credit_lots where wallet_id=w and (expires_at is null or expires_at>now());
$$;
create function qurb_private.fail(code text,message text) returns jsonb language sql immutable as $$
 select jsonb_build_object('code',code,'error',message);
$$;
create function qurb_private.verify_pin(m uuid,u uuid,pin text) returns boolean language plpgsql set search_path='' as $$
declare rec qurb_private.staff_pin;
begin
 select * into rec from qurb_private.staff_pin where merchant_id=m and user_id=u for update;
 if not found or rec.locked_until>now() then return false; end if;
 if pin is null or pin!~'^[0-9]{4,8}$' or extensions.crypt(pin,rec.pin_hash)<>rec.pin_hash then
   update qurb_private.staff_pin set failures=case when rec.failures>=4 then 0 else rec.failures+1 end,
     locked_until=case when rec.failures>=4 then now()+interval '15 minutes' else null end where merchant_id=m and user_id=u;
   return false;
 end if;
 update qurb_private.staff_pin set failures=0,locked_until=null where merchant_id=m and user_id=u;
 return true;
end $$;
revoke execute on function qurb_private.balance(uuid),qurb_private.fail(text,text),qurb_private.verify_pin(uuid,uuid,text) from public,anon,authenticated;
