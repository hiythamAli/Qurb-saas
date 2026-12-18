create function public.qurb_post_event(actor uuid, body jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 action text:=body->>'action'; m uuid:=(body->>'merchant_id')::uuid; b uuid:=(body->>'branch_id')::uuid; wid uuid:=(body->>'wallet_id')::uuid;
 dev_id uuid:=(body->>'device_id')::uuid; req uuid:=(body->>'request_id')::uuid; seq bigint:=(body->>'sequence')::bigint;
 jti uuid:=(body->>'qr_jti')::uuid; happened timestamptz:=(body->>'happened_at')::timestamptz; offline_mode boolean:=coalesce((body->>'offline')::boolean,false);
 amount bigint:=(body->>'amount_minor')::bigint; qty integer:=(body->>'quantity')::int;
 rid uuid:=(body->>'reward_id')::uuid; target uuid:=(body->>'target_event_id')::uuid;
 prior public.ledger_events; store public.merchants; seat public.merchant_staff; dev public.cashier_devices; card public.wallets; prog public.programs;
 fingerprint text; old_balance integer; delta integer; expiry timestamptz; event uuid:=gen_random_uuid(); lot record; left_to_spend integer;
begin
 if action is null or action not in ('stamp','redeem','undo') or actor is null or req is null or m is null or b is null or wid is null or dev_id is null or jti is null or seq is null or seq<1 or happened is null then return qurb_private.fail('invalid_input','بيانات العملية غير مكتملة.'); end if;
 -- Merchant lock serializes subscription limits and per-shop idempotency across terminals.
 select * into store from public.merchants where id=m for update;
 select * into seat from public.merchant_staff where merchant_id=m and user_id=actor and active for share;
 if not found then return qurb_private.fail('forbidden','لا يملك المستخدم صلاحية الكاشير.'); end if;
 if (seat.branch_id is not null and seat.branch_id<>b) or not exists(select 1 from public.branches where id=b and merchant_id=m and active) then return qurb_private.fail('wrong_branch','الفرع غير متاح لهذا الموظف.'); end if;
 select * into dev from public.cashier_devices where id=dev_id and user_id=actor and merchant_id=m and branch_id=b and active for update;
 if not found then return qurb_private.fail('device_conflict','الجهاز غير معتمد لهذا الفرع.'); end if;
 fingerprint:=encode(extensions.digest(jsonb_build_array(action,m,b,wid,actor,dev_id,req,seq,jti,extract(epoch from happened),offline_mode,qty,amount,rid,target)::text,'sha256'),'hex');
 select * into prior from public.ledger_events e where e.merchant_id=m and e.request_id=req;
 if found then
  if prior.fingerprint<>fingerprint then return qurb_private.fail('idempotency_conflict','معرّف العملية مسجّل ببيانات مختلفة.'); end if;
  return jsonb_build_object('event_id',prior.id,'wallet_id',wid,'balance',prior.balance_after,'delta',prior.delta,'replayed',true,'posted_at',prior.posted_at);
 end if;
 if seq<=dev.last_sequence then return qurb_private.fail('stale_sequence','رقم تسلسل الجهاز مستخدم.'); end if;
 if offline_mode and action<>'stamp' then return qurb_private.fail('online_required','الاستبدال والتراجع يتطلبان اتصالًا مباشرًا.'); end if;
 if happened>clock_timestamp()+interval '30 seconds' or happened<clock_timestamp()-case when offline_mode then interval '24 hours' else interval '2 minutes' end then return qurb_private.fail('time_window','انتهت مهلة مزامنة العملية.'); end if;
 if exists(select 1 from public.ledger_events e where e.merchant_id=m and e.qr_jti=jti and e.kind=action and action<>'undo') then return qurb_private.fail('duplicate_scan','استُخدم هذا الرمز لهذه العملية. حدّث رمز العميل.'); end if;
 select * into card from public.wallets where id=wid and merchant_id=m and program_id=(body->>'program_id')::uuid and active for update;
 if not found then return qurb_private.fail('wallet_disabled','البطاقة غير متاحة لهذا النشاط.'); end if;
 select * into prog from public.programs where id=card.program_id and active for share;
 if not found then return qurb_private.fail('program_disabled','البرنامج معطّل.'); end if;
 old_balance:=qurb_private.balance(wid);
 if action='stamp' then
  if prog.mode='stamps' then
    if qty is null or qty not between 1 and 5 or amount is not null then return qurb_private.fail('invalid_quantity','عدد الأختام بين ١ و٥.'); end if;
    delta:=qty;
  else
    if amount is null or amount not between 1 and 1000000000 or qty is not null then return qurb_private.fail('invalid_amount','أدخل مبلغًا صحيحًا بأصغر وحدة نقدية.'); end if;
    if amount/prog.amount_unit_minor*prog.points_per_unit not between 1 and 1000000 then return qurb_private.fail('points_limit','المبلغ خارج نطاق احتساب النقاط.'); end if;
    delta:=(amount/prog.amount_unit_minor)*prog.points_per_unit;
  end if;
  if (select coalesce(sum(e.delta),0) from public.ledger_events e where e.merchant_id=m and e.kind='stamp' and e.occurred_at>=date_trunc('day',happened,'UTC') and e.occurred_at<date_trunc('day',happened,'UTC')+interval '1 day')+delta>store.daily_credit_limit then return qurb_private.fail('daily_limit','تجاوزت العملية حد الإصدار اليومي للمتجر.'); end if;
  if prog.expiry_days is not null then
   expiry:=happened+make_interval(days=>prog.expiry_days);
   if expiry<=clock_timestamp() then return qurb_private.fail('credit_expired','انتهت صلاحية رصيد هذه العملية.'); end if;
  end if;
 elsif action='redeem' then
  select -cost into delta from public.rewards where id=rid and program_id=prog.id and active;
  if not found then return qurb_private.fail('invalid_reward','المكافأة غير متاحة لهذا البرنامج.'); end if;
  if old_balance < -delta then return qurb_private.fail('insufficient_balance','الرصيد المتاح لا يكفي للاستبدال.'); end if;
 elsif action='undo' then
  select * into prior from public.ledger_events e where e.id=target and e.kind in ('stamp','redeem') and e.merchant_id=m and e.wallet_id=wid and e.actor_id=actor and e.branch_id=b for update;
  if not found then return qurb_private.fail('invalid_target','يمكنك التراجع عن عملية أجريتها لهذا العضو فقط.'); end if;
  if prior.posted_at<clock_timestamp()-interval '30 seconds' then return qurb_private.fail('undo_expired','انتهت مهلة التراجع المحددة بثلاثين ثانية.'); end if;
  if exists(select 1 from public.ledger_events where target_event_id=target) then return qurb_private.fail('already_reversed','ألغيت العملية مسبقًا.'); end if;
  if prior.kind='stamp' and not exists(select 1 from qurb_private.credit_lots l where l.event_id=target and l.remaining=prior.delta and (l.expires_at is null or l.expires_at>now())) then return qurb_private.fail('already_spent','استُهلك الرصيد أو ألغيت العملية مسبقًا.'); end if;
  if prior.kind='stamp' then delta:=-prior.delta;
  else
   select coalesce(sum(sp.amount),0) into delta from qurb_private.spend_lots sp join qurb_private.credit_lots l on l.event_id=sp.lot_id where sp.redemption_id=target and (l.expires_at is null or l.expires_at>now());
  end if;
 end if;
 if action in ('undo','redeem') and not qurb_private.verify_pin(m,actor,body->>'pin') then return qurb_private.fail('pin_denied','تعذّر التحقق من رمز الموظف.'); end if;
 insert into public.ledger_events(id,merchant_id,wallet_id,branch_id,actor_id,device_id,request_id,sequence,kind,delta,amount_minor,reward_id,target_event_id,occurred_at,offline,qr_jti,fingerprint,balance_after,expires_at)
 values(event,m,wid,b,actor,dev_id,req,seq,action,delta,case when action='stamp' then amount end,case when action='redeem' then rid end,case when action='undo' then target end,happened,offline_mode,jti,fingerprint,old_balance+delta,expiry);
 if action='stamp' then
  insert into qurb_private.credit_lots values(event,wid,delta,expiry);
 elsif action='undo' then
  if prior.kind='stamp' then update qurb_private.credit_lots set remaining=0 where event_id=target;
  else update qurb_private.credit_lots l set remaining=l.remaining+sp.amount from qurb_private.spend_lots sp where sp.redemption_id=target and l.event_id=sp.lot_id; end if;
 else
  left_to_spend:=-delta;
  for lot in select l.event_id,l.remaining from qurb_private.credit_lots l where l.wallet_id=wid and l.remaining>0 and (l.expires_at is null or l.expires_at>now()) order by l.expires_at nulls last,l.event_id for update loop
   insert into qurb_private.spend_lots values(event,lot.event_id,least(left_to_spend,lot.remaining));
   update qurb_private.credit_lots set remaining=remaining-least(left_to_spend,lot.remaining) where event_id=lot.event_id;
   left_to_spend:=left_to_spend-least(left_to_spend,lot.remaining);
   exit when left_to_spend=0;
  end loop;
 end if;
 update public.cashier_devices set last_sequence=seq where id=dev_id;
 return jsonb_build_object('event_id',event,'wallet_id',wid,'balance',old_balance+delta,'delta',delta,'replayed',false,'posted_at',now(),'expires_at',expiry);
exception when unique_violation then return qurb_private.fail('conflict','العملية مسجّلة مسبقًا.');
when invalid_text_representation or numeric_value_out_of_range or datetime_field_overflow or invalid_datetime_format then return qurb_private.fail('invalid_input','صيغة بيانات العملية غير صالحة.');
end $$;
revoke all on function public.qurb_post_event(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.qurb_post_event(uuid,jsonb) to service_role;
