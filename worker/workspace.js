const tiers = {
  free: {name:'البداية', price:0, limit:50},
  growth: {name:'النمو', price:49, limit:500},
  pro: {name:'الأعمال', price:129, limit:2500}
};
const month = 30 * 86400000;
const adminUser = (req,env) => Boolean(req.headers.get('oai-authenticated-user-id') && env.QURB_ADMIN_EMAIL && req.headers.get('oai-authenticated-user-email')?.trim().toLowerCase() === env.QURB_ADMIN_EMAIL.trim().toLowerCase());
const fail = (message, status=400) => json({error:message},status);
function subscriptionView(s) {
  const active = s?.expires > Date.now() && Object.hasOwn(tiers,s.active) ? s.active : 'free';
  return {active, expires:active === 'free' ? 0 : s.expires, requested:s?.requested || null, requestedAt:s?.requested_at || null, ...tiers[active]};
}
const inboxQuery = (db,id,recipient) => query(db,'SELECT event,title,body,created,seen FROM notice WHERE merchant=? AND recipient=? ORDER BY created DESC LIMIT 100',id,recipient).all();
const noteStatement = (db,shop,who,event,title,body,now=Date.now()) => query(db,'INSERT OR IGNORE INTO notice(merchant,recipient,event,title,body,created) VALUES(?,?,?,?,?,?)',shop,who,event,title,body,now);
async function workspaceData(db,row,request,env) {
  const [sub,notes,connection] = await Promise.all([
    query(db,'SELECT * FROM subscription WHERE merchant=?',row.id).first(),inboxQuery(db,row.id,'merchant'),
    query(db,'SELECT display,templates FROM wa_connection WHERE merchant=?',row.id).first()
  ]);
  const counts=(await query(db,'SELECT event,status,count(*) AS n FROM push_job WHERE merchant=? GROUP BY event,status',row.id).all()).results;
  const consent=await query(db,'SELECT count(*) AS n FROM push_device WHERE merchant=?',row.id).first();
  return {pushStats:counts,pushMembers:consent.n,pushReady:Boolean(pushPublicKey(env)),checkoutMode:stripeMode(env),subscription:subscriptionView(sub), tiers, notices:notes.results, admin:adminUser(request,env),
    whatsapp:connection ? {display:connection.display,templates:JSON.parse(connection.templates)} : null};
}
function effectiveDesign(design,sub) {
  return design && sub.active==='free' ? {...design,theme:'atlas'} : design;
}
function validDesign(d) {
  return d && (d.stamp===undefined||[...symbolIds,'square','coffee','scissors','bread','burger','leaf','bag','star','gift'].includes(d.stamp)) && [...designIds,'atlas','atelier','pulse','bloom','press'].includes(d.theme) && typeof d.color==='string' && /^(#[a-f0-9]{6})?$/i.test(d.color)
    && textValue(d.title,46,0) && textValue(d.subtitle,100,0) && typeof d.logo==='string' && d.logo.length<=7600
    && (d.logo==='' || /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(d.logo));
}
async function removeTicket(db,id,member) {
  const result=await db.batch([
    query(db,'DELETE FROM ticket WHERE merchant=? AND id=?',id,member),
    query(db,"DELETE FROM notice WHERE merchant=? AND (recipient=? OR (recipient='merchant' AND event=?))",id,member,'join-'+member),
    query(db,'DELETE FROM wa_delivery WHERE merchant=? AND member=?',id,member),
    query(db,'DELETE FROM sms_delivery WHERE merchant=? AND member=?',id,member),
    query(db,`UPDATE merchant SET settings=json_set(settings,'$.redemptions',json((SELECT json_group_array(json(value)) FROM json_each(merchant.settings,'$.redemptions') WHERE json_extract(value,'$.memberId')<>?))), revision=revision+1 WHERE id=?`,member,id)
  ]);
  return result[0].meta.changes;
}
function audienceSql(a,settings,now,shop) {
  if (a==='nearReward' || a==='readyReward') {
    // Only confirmed visits/purchases count, using the same spent/cut calculation as the wallet.
    const target="CAST(json_extract(r.value,'$.target') AS INTEGER)";
    const progress=`CASE WHEN json_extract(r.value,'$.kind')='visits' THEN coalesce(json_extract(profile,'$.verifiedVisits'),0)
      ELSE max(0,coalesce(json_extract(profile,'$.purchases'),0)-${target}*(SELECT count(*) FROM json_each(?) AS rd WHERE json_extract(rd.value,'$.memberId')=json_extract(profile,'$.id') AND json_extract(rd.value,'$.rewardId')=json_extract(r.value,'$.id'))) END
      -${target}*(SELECT count(*) FROM reward_coupon rc WHERE rc.merchant=? AND rc.member=json_extract(profile,'$.id') AND rc.reward=json_extract(r.value,'$.id'))`;
    const condition=a==='nearReward'?`BETWEEN max(1,${target}-2) AND ${target}-1`:`>= ${target}`;
    return [`EXISTS(SELECT 1 FROM json_each(?) AS r WHERE json_extract(r.value,'$.kind') IN ('visits','purchases') AND (${progress}) ${condition})`,[JSON.stringify(settings.rewards),JSON.stringify(settings.redemptions),shop]];
  }
  if (a==='nearby' && !coordinates(settings.lat,settings.lon)) return ['0',[]];
  if (a==='new') return ["json_extract(profile,'$.joined')>=?",[now-7*86400000]];
  if (a==='returning') return ["coalesce(json_extract(profile,'$.verifiedVisits'),0)>=2",[]];
  if (a==='nearby') return ["json_extract(profile,'$.branch')=? AND json_extract(profile,'$.locationTime')>? AND json_extract(profile,'$.distance')+json_extract(profile,'$.locationAccuracy')<=?",[branchKey(settings),now-locationWindow,settings.radius]];
  if (a==='birthdays') return ["substr(json_extract(profile,'$.birthday'),6)=?",[localDate().slice(5)]];
  if (a==='inactive') return ["coalesce(json_extract(profile,'$.lastVisit'),json_extract(profile,'$.joined'))<=?",[now-month]];
  return ['1',[]];
}
async function publishCard(db,row,settings,input,scheduled=false) {
  const c=settings.campaigns.find(item=>item.id===input.id);
  if (!c || c.channel!=='card' || c.status!==(scheduled?'scheduled':'draft')) return fail('هذه المسودة غير متاحة للنشر.',409);
  const batchId=crypto.randomUUID(), now=Date.now(), [predicate,args]=audienceSql(c.audience,settings,now,row.id);
  c.status='published';c.batch=batchId;
  const result=await db.batch([
    query(db,'UPDATE merchant SET settings=?, revision=revision+1 WHERE id=? AND revision=?',JSON.stringify(settings),row.id,input.revision),
    query(db,`INSERT OR IGNORE INTO notice(merchant,recipient,event,title,body,created)
      SELECT merchant,id,?,?,?,? FROM ticket WHERE merchant=? AND json_extract(profile,'$.offers')=1 AND `+predicate+
      " AND EXISTS(SELECT 1 FROM merchant,json_each(settings,'$.campaigns') WHERE merchant.id=? AND json_extract(value,'$.batch')=?)",
      c.id,c.name,c.offer+' · '+c.code,now,row.id,...args,row.id,batchId)
  ]);
  return result[0].meta.changes ? json({count:result[1].meta.changes}) : fail('تغيّرت المسودة. حدّث الصفحة.',409);
}
async function requestPlan(db,id,plan) {
  if (!['growth','pro'].includes(plan)) return fail('الباقة غير صالحة.');
  await query(db,'INSERT INTO subscription(merchant,requested,requested_at) VALUES(?,?,?) ON CONFLICT(merchant) DO UPDATE SET requested=excluded.requested,requested_at=excluded.requested_at',id,plan,Date.now()).run();
  return json({ok:true});
}
async function designContact(env){
  const setting=await env.DB.prepare("SELECT value FROM platform_setting WHERE key='designWhatsapp'").first();
  return setting?.value ?? env.QURB_DESIGN_WHATSAPP ?? '+972592375722';
}
async function adminApi(request,env) {
  if (!adminUser(request,env)) return fail('هذه المساحة لمدير المنصة.',403);
  const db=env.DB;
  if(request.method==='GET') {
    const data=await db.prepare("SELECT m.id,json_extract(m.settings,'$.name') AS name,s.active,s.expires,s.requested,s.requested_at,(SELECT count(*) FROM ticket WHERE merchant=m.id) AS members FROM merchant m LEFT JOIN subscription s ON s.merchant=m.id ORDER BY s.requested_at DESC,m.rowid DESC").all();
    return json({designWhatsapp:await designContact(env),stores:data.results.map(r=>({...subscriptionView(r),id:r.id,name:r.name || 'نشاط قيد الإعداد',members:r.members}))});
  }
  const i=await request.json();
  if(i.action==='designContact'){
    if(typeof i.phone!=='string' || (i.phone && !/^[+][1-9][0-9]{7,14}$/.test(i.phone))) return fail('أدخل رقمًا دوليًا صحيحًا.');
    await query(db,"INSERT INTO platform_setting(key,value) VALUES('designWhatsapp',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",i.phone).run();
    return json({ok:true});
  }
  if(!uuid(i.shop) || !['approve','decline'].includes(i.action) || !['growth','pro'].includes(i.plan) || !Number.isInteger(i.requestedAt)) return fail('طلب غير صالح.');
  const now=Date.now(), approve=i.action==='approve', event=crypto.randomUUID();
  const update= approve ? query(db,`UPDATE subscription SET active=requested,expires=(CASE WHEN active=requested AND expires>? THEN expires ELSE ? END)+?,requested=NULL,requested_at=NULL WHERE merchant=? AND requested=? AND requested_at=?`,now,now,month,i.shop,i.plan,i.requestedAt)
    : query(db,'UPDATE subscription SET requested=NULL,requested_at=NULL WHERE merchant=? AND requested=? AND requested_at=?',i.shop,i.plan,i.requestedAt);
  const result=await db.batch([update,query(db,`INSERT INTO notice(merchant,recipient,event,title,body,created) SELECT ?,'merchant',?,?,?,? WHERE changes()>0`,i.shop,event,approve?'فُعّلت الباقة':'تم إغلاق طلب الترقية',tiers[i.plan].name,now)]);
  return result[0].meta.changes ? json({ok:true}):fail('سبق تحديث هذا الطلب.',409);
}
