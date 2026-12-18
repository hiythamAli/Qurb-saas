function stripeMode(env) {
  const key=env.QURB_STRIPE_SECRET;
  return /^(sk|rk)_live_/.test(key)?'live':/^(sk|rk)_test_/.test(key)?'test':null;
}
async function stripe(env,path,form,operation) {
  const headers={Authorization:'Bearer '+env.QURB_STRIPE_SECRET};
  if(form) headers['Content-Type']='application/x-www-form-urlencoded';
  if(operation) headers['Idempotency-Key']=operation;
  const res=await fetch('https://api.stripe.com/v1/'+path,{headers,method:form?'POST':'GET',body:form,redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!res.ok) throw new Error('stripe');
  return res.json();
}
async function reconcileCheckout(env,id) {
  const mode=stripeMode(env);
  if(!mode) return {state:'disabled'};
  const db=env.DB;
  const row=await query(db,"SELECT * FROM plan_checkout WHERE merchant=? AND state='open'",id).first();
  if(!row) return {state:'none'};
  if(!row.session) return {state:'pending',plan:row.plan};
  const s=await stripe(env,'checkout/sessions/'+encodeURIComponent(row.session));
  if(s.id!==row.session || s.client_reference_id!==id || s.metadata?.order!==row.id || s.metadata?.plan!==row.plan || s.livemode!==(mode==='live')) return {state:'unverified'};
  if(s.status==='expired') {
    await query(db,"UPDATE plan_checkout SET state='expired' WHERE id=? AND state='open'",row.id).run();return {state:'expired'};
  }
  if(s.status!=='complete' || s.payment_status!=='paid' || s.currency!=='sar' || s.amount_total!==tiers[row.plan].price*100) return {state:'open',plan:row.plan,url:s.url};
  const now=Date.now();
  const updates=[query(db,"UPDATE plan_checkout SET state=?,applied=? WHERE id=? AND merchant=? AND state='open'",mode==='live'?'paid':'tested',now,row.id,id)];
  if(mode==='live') updates.push(query(db,`INSERT INTO subscription(merchant,active,expires) SELECT ?,?,? WHERE changes()>0
    ON CONFLICT(merchant) DO UPDATE SET active=excluded.active,expires=CASE WHEN active=excluded.active AND expires>? THEN expires+? ELSE excluded.expires END,requested=NULL,requested_at=NULL`,id,row.plan,now+month,now,month));
  await db.batch(updates);
  return {state:mode==='live'?'paid':'tested'};
}
async function checkoutApi(env,row,input,origin) {
  const mode=stripeMode(env);
  if(!mode) return fail('بوابة الدفع غير متصلة. طلب التفعيل اليدوي متاح.',409);
  try {
    const previous=await reconcileCheckout(env,row.id);
    if(input.action==='syncCheckout') return json(previous);
    if(!['growth','pro'].includes(input.plan)) return fail('اختر باقة صالحة.');
    if(previous.state==='open') return previous.plan===input.plan ? json(previous):fail('لديك صفحة دفع مفتوحة لباقة أخرى. يمكنك استكمالها من الاشتراك.',409);
    if(!['none','expired','pending','tested','paid'].includes(previous.state)) return fail('تعذّر التحقق من صفحة الدفع السابقة.',409);
    const db=env.DB,now=Date.now();
    await query(db,"INSERT OR IGNORE INTO plan_checkout(merchant,id,plan,created) VALUES(?,?,?,?)",row.id,crypto.randomUUID(),input.plan,now).run();
    const order=await query(db,"SELECT * FROM plan_checkout WHERE merchant=? AND state='open'",row.id).first();
    if(!order || order.plan!==input.plan) return fail('لديك طلب آخر قيد الإعداد.',409);
    const form=new URLSearchParams({
      mode:'payment','payment_method_types[0]':'card','line_items[0][quantity]':'1','line_items[0][price_data][currency]':'sar',
      'line_items[0][price_data][unit_amount]':String(tiers[order.plan].price*100),'line_items[0][price_data][product_data][name]':'قُرب · '+tiers[order.plan].name+' · 30 يومًا',
      client_reference_id:row.id,'metadata[order]':order.id,'metadata[plan]':order.plan,
      success_url:origin+'/app?checkout=return#billing',cancel_url:origin+'/app?checkout=cancel#billing'
    });
    const s=await stripe(env,'checkout/sessions',form,'qurb-'+order.id);
    if(!s.id || !/^https:\/\/checkout\.stripe\.com\//.test(s.url || '')) return fail('لم تتوفر صفحة دفع صالحة.',502);
    await query(db,"UPDATE plan_checkout SET session=? WHERE id=? AND state='open'",s.id,order.id).run();
    return json({state:'open',url:s.url});
  } catch {return fail('تعذّر الاتصال ببوابة الدفع. يمكنك إعادة التحقق من الاشتراك دون بدء دفع جديد.',502);}
}
