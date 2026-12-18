-- Only the Edge function invokes this RPC, after verifying the Supabase user and customer QR.
create function public.qurb_account(actor uuid, body jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 action text:=body->>'action'; m uuid:=(body->>'merchant_id')::uuid; b uuid:=(body->>'branch_id')::uuid;
 u uuid; p public.programs; w public.wallets; staff public.merchant_staff; dev public.cashier_devices; store public.merchants;
 pin text:=body->>'pin'; reward_id uuid; wallet_data jsonb;
begin
 if actor is null then return qurb_private.fail('unauthorized','يلزم تسجيل الدخول.'); end if;
 if action='bootstrap' then
   return jsonb_build_object('merchants',coalesce((select jsonb_agg(jsonb_build_object(
    'id',mch.id,'name',mch.name,'slug',mch.slug,'role',s.role,'branch_id',s.branch_id,
    'branches',coalesce((select jsonb_agg(to_jsonb(bb)) from public.branches bb where bb.merchant_id=mch.id and bb.active and (s.branch_id is null or s.branch_id=bb.id)),'[]'::jsonb),
    'programs',coalesce((select jsonb_agg(to_jsonb(pp)) from public.programs pp where pp.merchant_id=mch.id and pp.active),'[]'::jsonb),
    'rewards',coalesce((select jsonb_agg(to_jsonb(rr)) from public.rewards rr where rr.merchant_id=mch.id and rr.active),'[]'::jsonb)))
    from public.merchant_staff s join public.merchants mch on mch.id=s.merchant_id where s.user_id=actor and s.active),'[]'::jsonb),
    'wallets',coalesce((select jsonb_agg(to_jsonb(ww)||jsonb_build_object('wallet_id',ww.id,'merchant_name',mm.name,'balance',qurb_private.balance(ww.id),'program',to_jsonb(pp))) from public.wallets ww join public.merchants mm on mm.id=ww.merchant_id join public.programs pp on pp.id=ww.program_id where ww.user_id=actor and ww.active),'[]'::jsonb));
 end if;
 if action='create_merchant' then
   if pin is not null and pin!~'^[0-9]{4,8}$' then return qurb_private.fail('invalid_pin','رمز الموظف يتكون من ٤ إلى ٨ أرقام.'); end if;
   insert into public.merchants(owner_id,name,slug) values(actor,btrim(body->>'name'),lower(btrim(body->>'slug'))) returning * into store;
   insert into public.branches(merchant_id,name) values(store.id,coalesce(nullif(btrim(body->>'branch_name'),''),'الفرع الرئيسي')) returning id into b;
   insert into public.merchant_staff(merchant_id,user_id,role) values(store.id,actor,'owner');
   insert into public.programs(merchant_id,name,mode,target,amount_unit_minor,points_per_unit,expiry_days) values(store.id,
    coalesce(nullif(btrim(body->>'program_name'),''),'ولاء المتجر'),coalesce(body->>'mode','stamps'),coalesce((body->>'target')::int,10),
    coalesce((body->>'amount_unit_minor')::int,500),coalesce((body->>'points_per_unit')::int,1),(body->>'expiry_days')::int) returning * into p;
   insert into public.rewards(merchant_id,program_id,name,cost) values(store.id,p.id,coalesce(nullif(btrim(body->>'reward_name'),''),'هدية الولاء'),p.target) returning id into reward_id;
   if pin is not null then insert into qurb_private.staff_pin(merchant_id,user_id,pin_hash) values(store.id,actor,extensions.crypt(pin,extensions.gen_salt('bf',9))); end if;
   return jsonb_build_object('merchant_id',store.id,'branch_id',b,'program_id',p.id,'reward_id',reward_id);
 end if;
 if action='issue' then
   select * into w from public.wallets where id=(body->>'wallet_id')::uuid and user_id=actor and active;
   if not found then return qurb_private.fail('forbidden','هذه البطاقة غير متاحة.'); end if;
   return jsonb_build_object('wallet_id',w.id,'merchant_id',w.merchant_id,'program_id',w.program_id,'balance',qurb_private.balance(w.id));
 end if;
 if action='enroll' then
   select * into store from public.merchants where id=m for update;
   if not found then return qurb_private.fail('not_found','المتجر غير موجود.'); end if;
   select * into p from public.programs where merchant_id=m and active and (body->>'program_id' is null or id=(body->>'program_id')::uuid) order by id limit 1;
   if not found then return qurb_private.fail('not_found','البرنامج غير متاح.'); end if;
   select * into w from public.wallets where program_id=p.id and user_id=actor;
   if not found then
     if (select count(*) from public.wallets where merchant_id=m and active)>=store.member_limit then return qurb_private.fail('plan_limit','وصل المتجر إلى حد العضويات.'); end if;
     insert into public.wallets(merchant_id,program_id,user_id) values(m,p.id,actor) returning * into w;
   elsif not w.active then return qurb_private.fail('wallet_disabled','البطاقة معطّلة.'); end if;
   return jsonb_build_object('wallet_id',w.id,'merchant_id',m,'program_id',p.id,'balance',qurb_private.balance(w.id));
 end if;
 select * into staff from public.merchant_staff where merchant_id=m and user_id=actor and active;
 if not found then return qurb_private.fail('forbidden','صلاحية الموظف غير متاحة.'); end if;
 if action='set_pin' then
   if pin is null or pin!~'^[0-9]{4,8}$' then return qurb_private.fail('invalid_pin','أدخل ٤ إلى ٨ أرقام.'); end if;
   if exists(select 1 from qurb_private.staff_pin where merchant_id=m and user_id=actor) and not qurb_private.verify_pin(m,actor,body->>'current_pin') then return qurb_private.fail('pin_denied','تعذّر التحقق من الرمز الحالي.'); end if;
   insert into qurb_private.staff_pin(merchant_id,user_id,pin_hash) values(m,actor,extensions.crypt(pin,extensions.gen_salt('bf',9)))
    on conflict(merchant_id,user_id) do update set pin_hash=excluded.pin_hash,failures=0,locked_until=null;
   return jsonb_build_object('ok',true);
 end if;
 if action='add_branch' then
   if staff.role<>'owner' then return qurb_private.fail('forbidden','إجراء مالك المتجر.'); end if;
   insert into public.branches(merchant_id,name) values(m,body->>'name') returning id into b; return jsonb_build_object('branch_id',b);
 end if;
 if action='set_staff' then
   u:=(body->>'user_id')::uuid;
   if staff.role<>'owner' or u=actor or body->>'role' not in ('cashier','manager') then return qurb_private.fail('forbidden','صلاحية إدارة الموظفين مطلوبة.'); end if;
   insert into public.merchant_staff(merchant_id,user_id,branch_id,role,active) values(m,u,b,body->>'role',coalesce((body->>'active')::boolean,true))
    on conflict(merchant_id,user_id) do update set role=excluded.role,branch_id=excluded.branch_id,active=excluded.active where public.merchant_staff.role<>'owner';
   return jsonb_build_object('ok',true);
 end if;
 if action='register_device' then
   if not exists(select 1 from public.branches where id=b and merchant_id=m and active) or (staff.branch_id is not null and staff.branch_id<>b) then return qurb_private.fail('wrong_branch','الفرع غير متاح للموظف.'); end if;
   insert into public.cashier_devices(id,merchant_id,user_id,branch_id) values((body->>'device_id')::uuid,m,actor,b) on conflict(id) do nothing;
   select * into dev from public.cashier_devices where id=(body->>'device_id')::uuid and merchant_id=m and user_id=actor and branch_id=b and active;
   if not found then return qurb_private.fail('device_conflict','الجهاز غير مرتبط بهذه الجلسة والفرع.'); end if;
   return jsonb_build_object('device_id',dev.id,'next_sequence',dev.last_sequence+1);
 end if;
 if action='lookup' then
   select * into w from public.wallets where id=(body->>'wallet_id')::uuid and merchant_id=m and program_id=(body->>'program_id')::uuid and active;
   if not found then return qurb_private.fail('not_found','البطاقة غير متاحة.'); end if;
   select * into p from public.programs where id=w.program_id and active;
   if not found then return qurb_private.fail('program_disabled','البرنامج معطّل.'); end if;
   return jsonb_build_object('wallet',to_jsonb(w)-'user_id','wallet_id',w.id,'balance',qurb_private.balance(w.id),'program',to_jsonb(p),
    'rewards',coalesce((select jsonb_agg(to_jsonb(rr)) from public.rewards rr where rr.program_id=p.id and rr.active),'[]'::jsonb));
 end if;
 return qurb_private.fail('invalid_action','الإجراء غير معروف.');
exception when unique_violation then return qurb_private.fail('conflict','السجل موجود مسبقًا.');
when check_violation or not_null_violation or invalid_text_representation or foreign_key_violation or numeric_value_out_of_range then return qurb_private.fail('invalid_input','راجع البيانات المدخلة.');
end $$;
revoke all on function public.qurb_account(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.qurb_account(uuid,jsonb) to service_role;
