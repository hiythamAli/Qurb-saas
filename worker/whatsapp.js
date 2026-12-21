const graph = 'https://graph.facebook.com/v26.0/';
const bytes64 = a => btoa(String.fromCharCode(...new Uint8Array(a)));
const from64 = s => Uint8Array.from(atob(s),v=>v.charCodeAt(0));
async function vault(master) {
  return crypto.subtle.importKey('raw',from64(master),{name:'AES-GCM'},false,['encrypt','decrypt']);
}
async function sealToken(token,master,shop) {
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(shop)},await vault(master),new TextEncoder().encode(token));
  return bytes64(iv)+'.'+bytes64(data);
}
async function openToken(sealed,master,shop) {
  const [iv,cipher]=sealed.split('.');
  return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(iv),additionalData:new TextEncoder().encode(shop)},await vault(master),from64(cipher)));
}
async function metaRequest(path,token,body) {
  const res=await fetch(graph+path,{method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(9000),headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
  if(!res.ok) throw new Error('meta');
  return res.json();
}
async function approvedTemplates(waba,token) {
  const result=await metaRequest(waba+'/message_templates?fields=name,language,status,category,components&limit=100',token);
  return (result.data || []).filter(t=>t.status==='APPROVED' && t.category==='MARKETING' && Array.isArray(t.components) && t.components.every(c=>['BODY','FOOTER','HEADER'].includes(c.type) && (!c.format || c.format==='TEXT') && typeof c.text==='string' && !c.text.includes('{{'))).map(t=>({name:t.name,language:t.language,body:t.components.map(c=>c.text).join('\n')}));
}
async function connectWA(env,id,i) {
  if(!env.QURB_VAULT_KEY) return fail('أمان مفاتيح الاتصال غير مهيأ.',503);
  if(!/^\d{5,32}$/.test(i.waba) || !/^\d{5,32}$/.test(i.sender) || !textValue(i.token,3500,15)) return fail('تحقّق من معرّفات Meta ومفتاح الوصول.');
  try {
    const result=await metaRequest(i.waba+'/phone_numbers?fields=id,display_phone_number,code_verification_status&limit=100',i.token);
    const phone=result.data?.find(p=>p.id===i.sender && p.code_verification_status==='VERIFIED');
    if(!phone || !phone.display_phone_number) return fail('لم تؤكد Meta وجود هذا الرقم الموثّق ضمن حسابك.',422);
    const templates=await approvedTemplates(i.waba,i.token);
    const secret=await sealToken(i.token,env.QURB_VAULT_KEY,id);
    await env.DB.batch([
      query(env.DB,"UPDATE ticket SET profile=json_remove(profile,'$.wa') WHERE merchant=? AND json_extract(profile,'$.wa.sender')<>?",id,i.sender),
      query(env.DB,'INSERT INTO wa_connection(merchant,waba,sender,display,secret,templates) VALUES(?,?,?,?,?,?) ON CONFLICT(merchant) DO UPDATE SET waba=excluded.waba,sender=excluded.sender,display=excluded.display,secret=excluded.secret,templates=excluded.templates',id,i.waba,i.sender,phone.display_phone_number,secret,JSON.stringify(templates))
    ]);
    return json({ok:true});
  } catch {return fail('تعذّر التحقق من Meta. راجع صلاحيات المفتاح والحساب وحاول مجددًا.',422);}
}
async function verifyRecipient(db,id,i) {
  if(!uuid(i.id) || !/^\d{8}$/.test(i.code) || !/^\+[1-9]\d{7,14}$/.test(i.phone)) return fail('أدخل رقم المُرسل الدولي والرمز الوارد في محادثة العميل.');
  const result=await query(db,`UPDATE ticket SET profile=json_remove(json_set(profile,'$.wa.verified',1),'$.wa.code','$.wa.until') WHERE merchant=? AND id=? AND json_extract(profile,'$.wa.code')=? AND json_extract(profile,'$.wa.phone')=? AND json_extract(profile,'$.wa.until')>? AND json_extract(profile,'$.wa.sender')=(SELECT sender FROM wa_connection WHERE merchant=?)`,id,i.id,i.code,i.phone,Date.now(),id).run();
  return result.meta.changes?json({ok:true}):fail('الرقم أو الرمز غير مطابق أو منتهي الصلاحية.',409);
}
async function waConsent(db,id,i) {
  const conn=await query(db,'SELECT sender FROM wa_connection WHERE merchant=?',id).first();
  if(!conn || i.accept!==true || !/^\+[1-9]\d{7,14}$/.test(i.phone)) return null;
  const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%100000000).padStart(8,'0');
  return {phone:i.phone,sender:conn.sender,code,until:Date.now()+15*60000,verified:0,at:Date.now()};
}
async function sendWA(env,row,settings,i) {
  const db=env.DB, c=settings.campaigns.find(c=>c.id===i.campaign && c.channel==='whatsapp');
  if(!c || !uuid(i.member) || i.confirm!==true) return fail('راجع الحملة والعضو وأكّد الإرسال.');
  const conn=await query(db,'SELECT * FROM wa_connection WHERE merchant=?',row.id).first();
  if(!conn) return fail('اربط رقم النشاط عبر Meta أولًا.',409);
  const cached=JSON.parse(conn.templates).find(t=>t.name===i.template && t.language===i.language);
  if(!cached) return fail('اختر قالبًا معتمدًا من إعدادات القناة.');
  let token,templates;
  try {token=await openToken(conn.secret,env.QURB_VAULT_KEY,row.id);templates=await approvedTemplates(conn.waba,token);}
  catch {return fail('تعذّر التحقق من القالب وصلاحيات Meta.',422);}
  if(!templates.some(t=>t.name===cached.name && t.language===cached.language && t.body===cached.body)) return fail('تغيّر قالب Meta. أعد مزامنة الرقم وراجع النص.',409);
  const now=Date.now(),[predicate,args]=audienceSql(c.audience,settings,now,row.id);
  const filter="merchant=? AND id=? AND json_extract(profile,'$.wa.verified')=1 AND json_extract(profile,'$.wa.sender')=? AND "+predicate;
  const [reserved,recipient]=await db.batch([
    query(db,`INSERT OR IGNORE INTO wa_delivery(merchant,member,campaign,status,created) SELECT merchant,id,?,'pending',? FROM ticket WHERE `+filter,c.id,now,row.id,i.member,conn.sender,...args),
    query(db,"SELECT json_extract(profile,'$.wa.phone') AS phone FROM ticket WHERE "+filter,row.id,i.member,conn.sender,...args)
  ]);
  if(!reserved.meta.changes || !recipient.results?.[0]) return fail('العضو غير مؤهل أو سبق تسجيل محاولة لهذه الحملة.',409);
  let status='unknown';
  try {
    const result=await metaRequest(conn.sender+'/messages',token,{messaging_product:'whatsapp',to:recipient.results[0].phone.slice(1),type:'template',template:{name:cached.name,language:{code:cached.language}}});
    if(result.messages?.[0]?.id) status='accepted';
  } catch { /* Provider outcome can be ambiguous. Keep the reservation to prevent duplicate sends. */ }
  await query(db,'UPDATE wa_delivery SET status=? WHERE merchant=? AND member=? AND campaign=?',status,row.id,i.member,c.id).run();
  return status==='accepted'?json({status}):fail('لم يتأكد قبول Meta. سُجّلت المحاولة ومُنع تكرارها.',502);
}
