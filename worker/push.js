const utf8=new TextEncoder();
function base64url(bytes) {return btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');}
function decode64(value) {return Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')),ch=>ch.charCodeAt(0));}
function bytesTogether(...parts) {
  const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));
  let index=0;for(const p of parts){out.set(p,index);index+=p.length;}return out;
}
function pushPublicKey(env) {
  if(!env.QURB_PUSH_JWK) return null;
  const k=JSON.parse(env.QURB_PUSH_JWK);
  return base64url(bytesTogether(Uint8Array.of(4),decode64(k.x),decode64(k.y)));
}
function validPushDevice(s) {
  if(!s || !textValue(s.endpoint,2048) || !/^[\w-]{87}$/.test(s.keys?.p256dh||'') || !/^[\w-]{22}$/.test(s.keys?.auth||'')) return false;
  try {
    const u=new URL(s.endpoint),host=u.hostname;
    return u.protocol==='https:' && !u.port && !u.username && !u.password && !u.hash && u.pathname.length>1 &&
      (['fcm.googleapis.com','web.push.apple.com','updates.push.services.mozilla.com'].includes(host)
        || host.endsWith('.push.apple.com') || host.endsWith('.notify.windows.com') || host.endsWith('.push.services.mozilla.com'))
      && decode64(s.keys.p256dh)[0]===4;
  } catch {return false;}
}
async function subscribeDevice(env,shop,member,input) {
  if(!pushPublicKey(env)) return fail('إشعارات الجوال غير مهيّأة.',503);
  if(input.accept!==true || !validPushDevice(input.subscription)) return fail('تعذّر اعتماد اشتراك الإشعارات على هذا الجهاز.');
  const {endpoint,keys}=input.subscription;
  try {await crypto.subtle.importKey('raw',decode64(keys.p256dh),{name:'ECDH',namedCurve:'P-256'},false,[]);}catch{return fail('مفتاح الجهاز غير صالح.');}
  await query(env.DB,`INSERT INTO push_device(merchant,member,subscription,consent_at) VALUES(?,?,?,?)
    ON CONFLICT(merchant,member) DO UPDATE SET subscription=excluded.subscription,consent_at=excluded.consent_at`,
    shop,member.id,JSON.stringify({endpoint,keys:{p256dh:keys.p256dh,auth:keys.auth}}),Date.now()).run();
  return null;
}
async function hkdfWebPush(input,salt,info,length) {
  const k=await crypto.subtle.importKey('raw',input,'HKDF',false,['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},k,length*8));
}
// RFC 8291 single record and RFC 8292 VAPID for an authenticated provider endpoint.
async function encryptPush(device,data) {
  const ua=decode64(device.keys.p256dh), salt=crypto.getRandomValues(new Uint8Array(16));
  const pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  const server=new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey));
  const peer=await crypto.subtle.importKey('raw',ua,{name:'ECDH',namedCurve:'P-256'},false,[]);
  const shared=await crypto.subtle.deriveBits({name:'ECDH',public:peer},pair.privateKey,256);
  const material=await hkdfWebPush(shared,decode64(device.keys.auth),bytesTogether(utf8.encode('WebPush: info\0'),ua,server),32);
  const key=await hkdfWebPush(material,salt,utf8.encode('Content-Encoding: aes128gcm\0'),16);
  const iv=await hkdfWebPush(material,salt,utf8.encode('Content-Encoding: nonce\0'),12);
  const aes=await crypto.subtle.importKey('raw',key,'AES-GCM',false,['encrypt']);
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},aes,bytesTogether(utf8.encode(JSON.stringify(data)),Uint8Array.of(2)));
  return bytesTogether(salt,Uint8Array.of(0,0,16,0,65),server,new Uint8Array(cipher));
}
async function sendPush(env,device,payload) {
  const jwk=JSON.parse(env.QURB_PUSH_JWK), enc=obj=>base64url(utf8.encode(JSON.stringify(obj)));
  const jwt=enc({typ:'JWT',alg:'ES256'})+'.'+enc({aud:new URL(device.endpoint).origin,exp:Math.floor(Date.now()/1000)+3600,sub:env.QURB_ORIGIN});
  const signing=await crypto.subtle.importKey('jwk',jwk,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
  const signed=base64url(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},signing,utf8.encode(jwt)));
  const body=await encryptPush(device,payload);
  return fetch(device.endpoint,{method:'POST',redirect:'manual',signal:AbortSignal.timeout(8000),headers:{
    Authorization:'vapid t='+jwt+'.'+signed+', k='+pushPublicKey(env),'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream',TTL:'86400'
  },body});
}
const reminderLast="coalesce(json_extract(t.profile,'$.lastVisit'),json_extract(t.profile,'$.joined'))";
const reminderEligible=`json_extract(m.settings,'$.reminder.enabled')=1 AND ${reminderLast}<=?-(86400000*json_extract(m.settings,'$.reminder.days'))`;
const reminderEvent="'return-'||"+reminderLast;
async function dispatchJobs(env,shop=null) {
  const db=env.DB,now=Date.now(),limit=8,cutoff=now-3*86400000;
  const jobs=(await query(db,`SELECT j.*,d.subscription FROM push_job j JOIN push_device d USING(merchant,member)
    WHERE j.status IN ('queued','sending') AND j.next_try<=? AND j.created>? `+(shop?'AND j.merchant=? ':'')+
    'ORDER BY j.created LIMIT ?',now,cutoff,...(shop?[shop]:[]),limit).all()).results;
  let accepted=0;
  for (const j of jobs) {
    const key=[j.merchant,j.member,j.event],lease=crypto.randomUUID();
    const held=await query(db,`UPDATE push_job SET status='sending',lease=?,next_try=?,attempts=attempts+1
      WHERE merchant=? AND member=? AND event=? AND status IN ('queued','sending') AND next_try<=?`,lease,Date.now()+120000,...key,now).run();
    if(!held.meta.changes) continue;
    let status='queued',again=Date.now()+Math.min(3600000,60000*2**j.attempts);
    try {
      const live=await query(db,`SELECT d.subscription,json_extract(m.settings,'$.name') AS name,json_extract(m.settings,'$.design.logo')<>'' AS branded FROM push_device d
        JOIN merchant m ON m.id=d.merchant JOIN ticket t ON t.merchant=d.merchant AND t.id=d.member WHERE d.merchant=? AND d.member=?`+
        (j.event.startsWith('return-')?' AND '+reminderEligible+' AND '+reminderEvent+'=?':''),j.merchant,j.member,...(j.event.startsWith('return-')?[Date.now(),j.event]:[])).first();
      if(!live || live.subscription!==j.subscription) status='cancelled';
      else {
        const device=JSON.parse(live.subscription);
        const response=await sendPush(env,device,{shop:j.merchant,tag:j.event,title:live.name+' · '+j.title,body:j.body,branded:Boolean(live.branded)});
        if(response.ok){status='accepted';accepted++;}
        else if([404,410].includes(response.status)){
          await query(db,'DELETE FROM push_device WHERE merchant=? AND member=? AND subscription=?',j.merchant,j.member,live.subscription).run();status='expired';
        } else if(response.status!==429 && response.status<500) status='failed';
      }
    } catch { /* Transient provider errors are retried under the same notification tag. */ }
    if(status==='queued' && j.attempts>=4) status='failed';
    await query(db,'UPDATE push_job SET status=?,next_try=?,lease=NULL WHERE merchant=? AND member=? AND event=? AND lease=?',status,again,...key,lease).run();
  }
  await query(db,"UPDATE push_job SET status='expired' WHERE status IN ('queued','sending') AND created<=?"+(shop?' AND merchant=?':''),cutoff,...(shop?[shop]:[])).run();
  return {processed:jobs.length,accepted};
}
async function publishPush(env,row,settings,input,scheduled=false) {
  const c=settings.campaigns.find(item=>item.id===input.id);
  if(!env.QURB_PUSH_JWK) return fail('إشعارات الجوال غير مهيّأة.',503);
  if(!c||c.channel!=='push'||c.status!==(scheduled?'scheduled':'draft')||input.confirm!==true) return fail('راجع مسودة إشعار الجوال.',409);
  const now=Date.now(),[predicate,args]=audienceSql(c.audience,settings,now,row.id);
  const batch=crypto.randomUUID();c.status='published';c.batch=batch;
  const result=await env.DB.batch([
    query(env.DB,'UPDATE merchant SET settings=?,revision=revision+1 WHERE id=? AND revision=?',JSON.stringify(settings),row.id,input.revision),
    query(env.DB,`INSERT OR IGNORE INTO push_job(merchant,member,event,title,body,created) SELECT t.merchant,t.id,?,?,?,?
      FROM ticket t JOIN push_device d ON t.merchant=d.merchant AND t.id=d.member WHERE t.merchant=? AND `+predicate+
      " AND EXISTS(SELECT 1 FROM merchant,json_each(settings,'$.campaigns') WHERE merchant.id=? AND json_extract(value,'$.batch')=?)",
      c.id,c.name,[c.offer,c.code].filter(Boolean).join(' · '),now,row.id,...args,row.id,batch)
  ]);
  if(!result[0].meta.changes) return fail('تغيّرت المسودة. حدّث الصفحة.',409);
  const processed=scheduled ? {processed:0,accepted:0} : await dispatchJobs(env,row.id);
  return json({count:result[1].meta.changes,...processed});
}
// Store the chosen day with the draft. The daily worker determines recipients at publication.
function validCampaignDay(day) {
  if(typeof day!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || day<=localDate()) return false;
  const timestamp=Date.parse(day+'T12:00:00Z');
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0,10)===day;
}
async function scheduleCampaign(env,row,settings,input) {
  const campaign=settings.campaigns.find(item=>item.id===input.id);
  if(!campaign || !['push','card'].includes(campaign.channel)) return fail('الجدولة متاحة لعروض التذكرة وإشعارات الجوال.');
  if(input.action==='unscheduleCampaign') {
    if(campaign.status!=='scheduled') return fail('لم تعد الحملة مجدولة.',409);
    campaign.status='draft';
    delete campaign.sendDay;
  } else {
    if(campaign.status!=='draft') return fail('يمكن جدولة المسودة فقط.',409);
    if(input.confirm!==true || !validCampaignDay(input.day)) return fail('اختر يومًا ابتداءً من الغد.');
    if(campaign.channel==='push' && !pushPublicKey(env)) return fail('إشعارات الجوال غير مهيّأة.',503);
    campaign.status='scheduled';
    campaign.sendDay=input.day;
  }
  return saveSettings(env.DB,row,settings,input.revision);
}
async function publishDueCampaigns(env,today) {
  const candidates=(await query(env.DB,`SELECT m.id AS shop,json_extract(c.value,'$.id') AS campaign
    FROM merchant m,json_each(m.settings,'$.campaigns') c
    WHERE json_extract(c.value,'$.status')='scheduled' AND json_extract(c.value,'$.sendDay')<=?
    ORDER BY json_extract(c.value,'$.sendDay'),m.id,c.key LIMIT 5`,today).all()).results;
  let published=0;
  // Re-read the current merchant version for every campaign, including multiple campaigns for one shop.
  for(const item of candidates.slice(0,4)) {
    const row=await query(env.DB,'SELECT id,revision,settings FROM merchant WHERE id=?',item.shop).first();
    if(!row) continue;
    const settings=readSettings(row), c=settings.campaigns.find(x=>x.id===item.campaign);
    if(!c || c.status!=='scheduled' || c.sendDay>today) continue;
    const input={id:c.id,revision:row.revision,confirm:true};
    const result=c.channel==='push' ? await publishPush(env,row,settings,input,true) : await publishCard(env.DB,row,settings,input,true);
    if(result.ok) published++;
    else if(result.status!==409) throw new Error('Campaign dispatch unavailable');
  }
  return {published,more:candidates.length>4 || (candidates.length>0 && !published)};
}
async function brandNotificationIcon(env,id) {
  const row=uuid(id) && await query(env.DB,"SELECT json_extract(settings,'$.design.logo') AS logo FROM merchant WHERE id=?",id).first();
  const logo=typeof row?.logo==='string' && row.logo.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
  const bytes=logo?logo[2]:assets['/app-icon-192.png'];
  return new Response(Uint8Array.from(atob(bytes),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/'+(logo?logo[1]:'png'),'Cache-Control':'private, max-age=300','X-Content-Type-Options':'nosniff'}});
}
async function reminderDispatch(request,env) {
  if(!env.QURB_DISPATCH_HASH || request.method!=='POST') return fail('غير مسموح.',403);
  const key=request.headers.get('X-Qurb-Dispatch')||'';
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',utf8.encode(key))),n=>n.toString(16).padStart(2,'0')).join('');
  if(hash!==env.QURB_DISPATCH_HASH) return fail('غير مسموح.',403);
  const input=await request.json(), db=env.DB, now=Date.now();
  if(input.probe===true) {
    await query(db,"INSERT INTO reminder_run(day,updated,queued) VALUES('probe',?,0) ON CONFLICT(day) DO UPDATE SET updated=excluded.updated",now).run();
    return json({verifiedAt:now});
  }
  if(input.check===true) return json({ready:Boolean(pushPublicKey(env)),probe:await db.prepare("SELECT updated FROM reminder_run WHERE day='probe'").first(),
    last:await db.prepare("SELECT day,updated,queued FROM reminder_run WHERE day<>'probe' ORDER BY updated DESC LIMIT 1").first()});
  if(input.run!==true) return fail('حدّد العملية.');
  const today=localDate();
  const scheduled=await publishDueCampaigns(env,today);
  const created=await db.batch([
    query(db,`INSERT OR IGNORE INTO push_job(merchant,member,event,title,body,created)
      SELECT d.merchant,d.member,${reminderEvent},'اشتقنا لزيارتك',json_extract(m.settings,'$.reminder.body'),?
      FROM push_device d JOIN merchant m ON m.id=d.merchant JOIN ticket t ON t.merchant=d.merchant AND t.id=d.member WHERE ${reminderEligible}`,now,now),
    query(db,'INSERT INTO reminder_run(day,updated,queued) VALUES(?,?,changes()) ON CONFLICT(day) DO UPDATE SET updated=excluded.updated,queued=reminder_run.queued+excluded.queued',today,now)
  ]);
  const batch=await dispatchJobs(env);
  return json({queued:created[0].meta.changes,...batch,publishedCampaigns:scheduled.published,more:batch.processed===8 || scheduled.more});
}
