const publicCouponFields = 'id,member,reward,cycle,issued,delivered';
async function getCoupons(db, shop, member) {
  const statement = member ? query(db,'SELECT '+publicCouponFields+' FROM reward_coupon WHERE merchant=? AND member=? ORDER BY issued',shop,member)
    : query(db,'SELECT '+publicCouponFields+' FROM reward_coupon WHERE merchant=? ORDER BY issued',shop);
  return (await statement.all()).results;
}
function rewardBalance(member, reward, legacy) {
  const previouslyUsed = legacy.filter(entry=>entry.memberId===member.id && entry.rewardId===reward.id).length;
  if (reward.kind==='discount') return reward.day===localDate() && member.verifiedDay===reward.day && !previouslyUsed ? 1 : 0;
  if (reward.kind==='visits') return member.verifiedVisits || 0;
  return Math.max(0,(member.purchases||0)-previouslyUsed*reward.target);
}
async function cutCoupon(db,shop,member,settings,input) {
  const reward=settings.rewards.find(r=>r.id===input.rewardId);
  if (!reward || !Number.isSafeInteger(input.cycle) || input.cycle<1) return fail('القسيمة غير صالحة.');
  const target=reward.kind==='discount'?1:reward.target;
  if (rewardBalance(member,reward,settings.redemptions)<target*input.cycle) return fail('أكمل الأختام أولًا.',409);
  const issued=Date.now();
  await query(db,`INSERT OR IGNORE INTO reward_coupon(id,merchant,member,reward,cycle,issued)
    SELECT ?,?,?,?,?,? FROM ticket WHERE merchant=? AND id=? AND
    (SELECT count(*) FROM reward_coupon WHERE merchant=? AND member=? AND reward=?)=?`,
    crypto.randomUUID(),shop,member.id,reward.id,input.cycle,issued,shop,member.id,shop,member.id,reward.id,input.cycle-1).run();
  const existing=await query(db,'SELECT id FROM reward_coupon WHERE merchant=? AND member=? AND reward=? AND cycle=?',shop,member.id,reward.id,input.cycle).first();
  return existing ? null : fail('حدّث التذكرة وأعد المحاولة.',409);
}
async function proofHash(id,code) {
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id+'|'+code));
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
}
async function presentCoupon(db,shop,member,input) {
  if (!uuid(input.coupon)) return fail('القسيمة غير صالحة.');
  const code=Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();
  const expires=Date.now()+180000;
  const result=await query(db,'UPDATE reward_coupon SET proof=?,expires=? WHERE merchant=? AND member=? AND id=? AND delivered IS NULL',await proofHash(input.coupon,code),expires,shop,member.id,input.coupon).run();
  return result.meta.changes?json({code,expires}):fail('القسيمة غير متاحة للاستلام.',409);
}
async function deliverCoupon(db,row,settings,input) {
  if(!uuid(input.id)||!uuid(input.coupon)||!uuid(input.operation)||typeof input.code!=='string'||!/^([0-9A-F]{10})$/i.test(input.code)) return fail('أدخل رمز الاستلام الظاهر على جهاز العميل.');
  const now=Date.now(), hash=await proofHash(input.coupon,input.code.toUpperCase());
  const record=await query(db,'SELECT reward,operation FROM reward_coupon WHERE id=? AND merchant=? AND member=?',input.coupon,row.id,input.id).first();
  if(record?.operation===input.operation) return json({ok:true});
  const reward=settings.rewards.find(r=>r.id===record?.reward);
  if(!reward) return fail('القسيمة غير موجودة.',404);
  const result=await db.batch([
    query(db,`UPDATE reward_coupon SET delivered=?,operation=?,proof=NULL,expires=NULL WHERE merchant=? AND member=? AND id=?
      AND delivered IS NULL AND proof=? AND expires>?`,now,input.operation,row.id,input.id,input.coupon,hash,now),
    query(db,`INSERT OR IGNORE INTO notice(merchant,recipient,event,title,body,created)
      SELECT ?,?,?,'استلمت مكافأتك',?,? WHERE changes()>0`,row.id,input.id,'delivered-'+input.coupon,reward.name,now)
  ]);
  return result[0].meta.changes?json({ok:true}):fail('انتهى الرمز أو صُرفت القسيمة أو لم يتطابق الرمز.',409);
}
async function recordStamp(db,row,input) {
  if(!uuid(input.id)||!uuid(input.operation)) return fail('عملية الختم غير صالحة.');
  const day=localDate(),now=Date.now(),purchase=input.action==='purchase';
  const event=purchase?'buy-'+input.operation:'visit-'+day;
  const result=await db.batch([
    query(db,`UPDATE ticket SET profile=json_set(profile,
        '$.verifiedVisits',coalesce(json_extract(profile,'$.verifiedVisits'),0)+CASE WHEN coalesce(json_extract(profile,'$.verifiedDay'),'')<>? THEN 1 ELSE 0 END,
        '$.verifiedDay',?,'$.lastVisit',?,'$.purchases',coalesce(json_extract(profile,'$.purchases'),0)+?)
      WHERE merchant=? AND id=? AND NOT EXISTS(SELECT 1 FROM notice WHERE merchant=? AND recipient=? AND event=?)`+
      (purchase?'':" AND coalesce(json_extract(profile,'$.verifiedDay'),'')<>?"),
      day,day,now,purchase?1:0,row.id,input.id,row.id,input.id,event,...(purchase?[]:[day])),
    query(db,`INSERT OR IGNORE INTO notice(merchant,recipient,event,title,body,created)
      SELECT merchant,id,?,'وصل ختم جديد',?,? FROM ticket WHERE merchant=? AND id=? AND changes()>0`,
      event,purchase?'أكّد المتجر عملية شراء.':'أكّد المتجر زيارتك اليوم.',now,row.id,input.id)
  ]);
  if(result[0].meta.changes) return json({ok:true});
  if(await query(db,'SELECT 1 FROM ticket WHERE merchant=? AND id=?',row.id,input.id).first()) return purchase?json({ok:true}):fail('زيارة اليوم مؤكّدة بالفعل.',409);
  return fail('التذكرة غير موجودة.',404);
}
