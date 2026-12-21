const noCache = {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'};
const json = (data, status = 200) => Response.json(data, {status, headers: noCache});
const initial = {name: '', category: '', branchName: '', lat: null, lon: null, radius: 500, rewards: [], redemptions: [], campaigns: []};
const uuid = value => typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
const query = (db, sql, ...params) => db.prepare(sql).bind(...params);
const dayFormatter = new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Gaza', year: 'numeric', month: '2-digit', day: '2-digit'});
const localDate = () => {
  const values = Object.fromEntries(dayFormatter.formatToParts(new Date()).map(({type, value}) => [type, value]));
  return [values.year, values.month, values.day].join('-');
};
const locationWindow = 15 * 60_000;
const coordinates = (lat, lon) => Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
const branchKey = ({lat, lon}) => [lat, lon].join(',');
const locationFields = {locationTime: null, branch: null, distance: null, locationAccuracy: null};
const textValue = (value, max, min = 1) => typeof value === 'string' && value.trim().length >= min && value.length <= max;

function distance(a, b) {
  const rad = Math.PI / 180;
  const d = Math.sin((a.lat - b.lat) * rad / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((a.lon - b.lon) * rad / 2) ** 2;
  return Math.round(12_742_000 * Math.asin(Math.sqrt(Math.min(1, d))));
}

function areaMatch(member, settings, now = Date.now()) {
  if (!member.locationTime) return {status: 'none'};
  const expires = member.locationTime + locationWindow;
  if (expires <= now || member.branch !== branchKey(settings)) return {status: 'expired'};
  const {distance: metres, locationAccuracy: accuracy} = member;
  if (!Number.isFinite(metres) || !Number.isFinite(accuracy)) return {status: 'expired'};
  const status = metres + accuracy <= settings.radius ? 'in' : metres - accuracy > settings.radius ? 'out' : 'edge';
  return {status, metres, accuracy, expires};
}

function memberView(profile, settings) {
  const {branch, distance, locationAccuracy, locationTime, phone, consent, wa, ...profileView} = profile;
  return {...profileView, match: areaMatch(profile, settings), waState: wa ? (wa.verified ? "verified" : "pending") : "none", hasLegacyContact: Boolean(phone || consent)};
}

function readSettings(row) {
  return {...initial, ...JSON.parse(row.settings)};
}

const moduleCache = {};
function qrRequire(path) {
  const key = path.replace(/^\.\//, '').replace(/\.js$/, '');
  if (!moduleCache[key]) {
    const module = {exports: {}};
    moduleCache[key] = module;
    qrModules[key](module, module.exports, qrRequire);
  }
  return moduleCache[key].exports;
}

function qrImage(id, origin) {return qrSvg(new URL('/?join=' + id, origin).href);}
function qrSvg(payload) {
  const QR = qrRequire('index');
  const qr = new QR(-1, qrRequire('QRErrorCorrectLevel').M);
  qr.addData(payload);
  qr.make();
  const size = qr.getModuleCount();
  const path = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (qr.isDark(y, x)) path.push('M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z');
    }
  }
  return new Response('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (size + 8) + ' ' + (size + 8) +
    '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="' + path.join('') + '"/></svg>',
    {headers: {...noCache, 'Content-Type': 'image/svg+xml'}});
}

async function saveSettings(db, row, settings, revision) {
  const result = await query(db, 'UPDATE merchant SET settings=?, revision=revision+1 WHERE id=? AND revision=?',
    JSON.stringify(settings), row.id, revision).run();
  return result.meta.changes ? json({revision: row.revision + 1}) : json({error: 'تغيّرت البيانات في نافذة أخرى. حدّث الصفحة وأعد المحاولة.'}, 409);
}

function validCampaign(c) {
  return textValue(c.name, 80) && textValue(c.offer, 240) && textValue(c.code, 20, c.channel==='push' ? 0 : 1)
    && ['nearby', 'all', 'birthdays', 'inactive', 'new', 'returning', 'nearReward', 'readyReward'].includes(c.audience) && ['card', 'push', 'whatsapp', 'sms'].includes(c.channel);
}

function validReward(r) {
  return textValue(r.name, 80) && ['visits', 'purchases', 'discount'].includes(r.kind)
    && Number.isInteger(r.target) && r.target >= 1 && r.target <= 100;
}

async function merchantApi(request, env, url) {
  const {DB:db,QURB_ORIGIN:origin}=env;
  const owner = request.headers.get('oai-authenticated-user-id');
  if (!owner) return json({error: 'يلزم تسجيل الدخول لإدارة النشاط.'}, 401);
  let row = await query(db, 'SELECT * FROM merchant WHERE owner=?', owner).first();
  if (!row) {
    await query(db, 'INSERT OR IGNORE INTO merchant(id,owner,settings) VALUES (?,?,?)', crypto.randomUUID(), owner, JSON.stringify(initial)).run();
    row = await query(db, 'SELECT * FROM merchant WHERE owner=?', owner).first();
  }
  const settings = readSettings(row);
  if(url.pathname==='/api/inbox') return request.method==='GET' ? json({notices:(await inboxQuery(db,row.id,'merchant')).results}) : fail('طريقة غير مدعومة.',405);
  if (url.pathname === '/api/qr') {
    if (request.method !== 'GET') return json({error: 'طريقة الطلب غير مدعومة.'}, 405);
    if (!settings.name) return json({error: 'أكمل إعداد الفرع لتفعيل رمز الولاء.'}, 409);
    return qrImage(row.id, origin || url.origin);
  }
  if (request.method === 'GET') {
    const tickets = await query(db, 'SELECT profile,EXISTS(SELECT 1 FROM push_device d WHERE d.merchant=t.merchant AND d.member=t.id) AS pushConsent FROM ticket t WHERE merchant=? ORDER BY t.rowid DESC', row.id).all();
    const workspace=await workspaceData(db,row,request,env);
    return json({...settings, ...workspace, design:effectiveDesign(settings.design,workspace.subscription), coupons:await getCoupons(db,row.id), id: row.id, revision: row.revision, members: tickets.results.map(record => ({...memberView(JSON.parse(record.profile), settings),pushConsent:Boolean(record.pushConsent)}))});
  }
  const input = await request.json();
  switch (input?.action) {
    case 'chatNumber': {
      if(typeof input.phone!=='string' || (input.phone!=='' && !/^[+][1-9][0-9]{7,14}$/.test(input.phone))) return fail('أدخل رقمًا دوليًا صحيحًا.');
      settings.chatNumber=input.phone;break;
    }
    case 'design': {
      if (!validDesign(input.design)) return fail('راجع حقول تصميم البطاقة.');
      const {theme,color,title,subtitle,logo,stamp='square'}=input.design;
      settings.design={theme,color,title,subtitle,logo,stamp};
      const result=await query(db,`UPDATE merchant SET settings=?, revision=revision+1 WHERE id=? AND revision=?
        AND (?='atlas' OR EXISTS(SELECT 1 FROM subscription WHERE merchant=? AND active IN ('growth','pro') AND expires>?))`,
        JSON.stringify(settings),row.id,input.revision,theme,row.id,Date.now()).run();
      if(result.meta.changes) return json({ok:true});
      const sub=await query(db,'SELECT active,expires FROM subscription WHERE merchant=?',row.id).first();
      return theme!=='atlas' && subscriptionView(sub).active==='free'? fail('هذا القالب متاح ضمن الباقات المدفوعة.',403):fail('تغيّر التصميم. حدّث الصفحة.',409);
    }
    case 'deleteMember':
      if (!uuid(input.id) || input.confirm!==true) return fail('أكّد حذف هذه البطاقة.');
      return await removeTicket(db,row.id,input.id) ? json({ok:true}) : fail('البطاقة غير موجودة.',404);
    case 'readInbox':
      await query(db,"UPDATE notice SET seen=1 WHERE merchant=? AND recipient='merchant' AND created<=?",row.id,Number(input.through)||0).run();
      return json({ok:true});
    case 'reminder': {
      if(typeof input.enabled!=='boolean' || ![7,14,30,60].includes(input.days) || !textValue(input.body,180)) return fail('راجع مدة الغياب ونص التذكير.');
      settings.reminder={enabled:input.enabled,days:input.days,body:input.body.trim()};break;
    }
    case 'scheduleCampaign': case 'unscheduleCampaign': return scheduleCampaign(env,row,settings,input);
    case 'publishPush': return publishPush(env,row,settings,input);
    case 'continuePush': return json(await dispatchJobs(env,row.id));
    case 'publishCard': return publishCard(db,row,settings,input);
    case 'checkout': case 'syncCheckout': return checkoutApi(env,row,input,origin || url.origin);
    case 'requestPlan': return requestPlan(db,row.id,input.plan);
    case 'cancelRequest':
      await query(db,'UPDATE subscription SET requested=NULL,requested_at=NULL WHERE merchant=?',row.id).run();
      return json({ok:true});
    case 'waConnect': return connectWA(env,row.id,input);
    case 'waDisconnect':
      await db.batch([query(db,'DELETE FROM wa_connection WHERE merchant=?',row.id),query(db,"UPDATE ticket SET profile=json_remove(profile,'$.wa') WHERE merchant=? AND json_type(profile,'$.wa') IS NOT NULL",row.id)]);
      return json({ok:true});
    case 'waVerify': return verifyRecipient(db,row.id,input);
    case 'waSend': return sendWA(env,row,settings,input);
    case 'configure': {
      const {name, category, branchName, lat, lon, radius} = input;
      if (!textValue(name, 80) || !textValue(category, 80) || !textValue(branchName, 80) ||
        !(coordinates(lat, lon) || (lat === null && lon === null)) || !Number.isInteger(radius) || radius < 50 || radius > 5000) {
        return json({error: 'أكمل بيانات النشاط وتحقق من الموقع الاختياري والنطاق.'}, 400);
      }
      if (input.logo !== undefined) {
        const design={theme:'atlas',color:'',title:'',subtitle:'',...settings.design,logo:input.logo};
        if (!validDesign(design)) return fail('تعذّر حفظ الشعار.');
        settings.design=design;
      }
      if(!settings.name && input.firstReward!==undefined){
        const reward={name:input.firstReward,kind:'visits',target:input.firstTarget};
        if(!validReward(reward)) return fail('راجع اسم المكافأة وعدد الأختام.');
        settings.rewards.unshift({...reward,id:crypto.randomUUID(),day:localDate()});
      }
      if(!settings.name&&input.initialStamp){
        const d={theme:'atlas',color:'',title:'',subtitle:'',logo:'',...settings.design,stamp:input.initialStamp};
        if(!validDesign(d))return fail('اختر ختمًا من المكتبة.');
        settings.design=d;
      }
      const startTrial=input.startTrial===true && !settings.name && !settings.trialEnds;
      Object.assign(settings, {name: name.trim(), category: category.trim(), branchName: branchName.trim(), lat, lon, radius});
      if(startTrial){
        const ends=Date.now()+month;
        if(designIds.includes(input.initialTheme))settings.design={...settings.design,theme:input.initialTheme};
        settings.trialEnds=ends;
        const results=await db.batch([
          query(db,'UPDATE merchant SET settings=?,revision=revision+1 WHERE id=? AND revision=?',JSON.stringify(settings),row.id,input.revision),
          query(db,"INSERT OR IGNORE INTO subscription(merchant,active,expires) SELECT ?,'growth',? WHERE changes()=1",row.id,ends)
        ]);
        return results[0].meta.changes ? json({ok:true}):fail('تغيّرت البيانات. حدّث الصفحة.',409);
      }
      break;
    }
    case 'campaign':
      if (!validCampaign(input) || settings.campaigns.length >= 2000) return json({error: 'مسودة الحملة غير صالحة.'}, 400);
      settings.campaigns.unshift({id: crypto.randomUUID(), name: input.name.trim(), channel: input.channel,
        audience: input.audience, offer: input.offer.trim(), code: input.code.trim(), status: 'draft'});
      break;
    case 'reward':
      if (!validReward(input) || settings.rewards.length >= 2000) return json({error: 'بيانات المكافأة غير صالحة.'}, 400);
      settings.rewards.unshift({id: crypto.randomUUID(), name: input.name.trim(), kind: input.kind, target: input.target, day: localDate()});
      break;
    case 'purchase': case 'verifyVisit': return recordStamp(db,row,input);
    case 'redeem': return deliverCoupon(db,row,settings,input);
    default:
      return json({error: 'الإجراء غير مدعوم.'}, 400);
  }
  return saveSettings(db, row, settings, input.revision);
}

async function ticketApi(request, env, url) {
  const db=env.DB;
  const id = url.searchParams.get('shop');
  if (!uuid(id)) return json({error: 'رابط تذكرة الولاء غير صالح.'}, 404);
  const row = await query(db, 'SELECT settings FROM merchant WHERE id=?', id).first();
  if (!row) return json({error: 'رابط تذكرة الولاء غير متاح. استخدم رمز النشاط الحالي.'}, 404);
  const settings = readSettings(row);
  const configured = Boolean(settings.name);
  const preview = url.searchParams.has('preview');
  const token = preview ? null : request.headers.get('X-Ticket-Key');
  const readMember = async () => {
    const ticket = await query(db, 'SELECT profile FROM ticket WHERE merchant=? AND token=?', id, token).first();
    return ticket ? JSON.parse(ticket.profile) : null;
  };
  let member = uuid(token) ? await readMember() : null;
  if(request.method==='GET' && url.searchParams.get('qr')==='1'){
    if(preview||!configured||!member||!uuid(member.id)) return fail('فعّل بطاقتك أولًا.',401);
    return qrSvg('QURB1:'+id+':'+member.id);
  }
  if (request.method === 'POST') {
    if (preview || !configured) return json({error: 'هذه التذكرة غير متاحة للتفعيل.'}, 409);
    const input = await request.json();
    const now = Date.now();
    const day = localDate();
    if (input?.action === 'claim') {
      if (!uuid(token) || input.accept !== true) return json({error: 'تعذّر تفعيل تذكرة الولاء.'}, 400);
      if (!member) {
        const profile = {id: crypto.randomUUID(), joined: now, visits: 1, purchases: 0, scanDate: day, lastVisit: now};
        const limitSql = "coalesce((SELECT CASE WHEN expires<=? THEN 50 WHEN active='pro' THEN 2500 WHEN active='growth' THEN 500 ELSE 50 END FROM subscription WHERE merchant=?),50)";
        await db.batch([
          query(db,'INSERT OR IGNORE INTO ticket (merchant,token,id,profile) SELECT ?,?,?,? WHERE (SELECT count(*) FROM ticket WHERE merchant=?)<'+limitSql,id,token,profile.id,JSON.stringify(profile),id,now,id),
          query(db,"INSERT OR IGNORE INTO notice(merchant,recipient,event,title,body,created) SELECT ?,'merchant',?,'تذكرة جديدة','انضم عضو إلى برنامج الولاء.',? WHERE EXISTS(SELECT 1 FROM ticket WHERE merchant=? AND id=?)",id,'join-'+profile.id,now,id,profile.id)
        ]);
        if (!await readMember()) return fail('وصل النشاط إلى حد التذاكر في باقته. تظل التذاكر الحالية فعّالة.',409);
      }
    } else {
      if (!member) return json({error: 'فعّل تذكرتك أولًا.'}, 401);
      let changes;
      switch (input?.action) {
        case 'cut': {
          const error=await cutCoupon(db,id,member,settings,input);if(error) return error;break;
        }
        case 'present': return presentCoupon(db,id,member,input);
        case 'pushSubscribe': {
          const error=await subscribeDevice(env,id,member,input);if(error) return error;break;
        }
        case 'pushRevoke':
          await query(db,'DELETE FROM push_device WHERE merchant=? AND member=?',id,member.id).run();break;
        case 'deleteTicket':
          if(input.confirm!==true) return fail('أكّد إزالة التذكرة.');
          await removeTicket(db,id,member.id);
          break;
        case 'offers': changes={offers:input.accept===true ? 1 : 0}; break;
        case 'readInbox':
          await query(db,'UPDATE notice SET seen=1 WHERE merchant=? AND recipient=? AND created<=?',id,member.id,Number(input.through)||0).run();
          break;
        case 'waConsent': {
          const wa=await waConsent(db,id,input);
          if(!wa) return fail('تحقق من الرقم وموافقتك واتصال النشاط بواتساب.');
          changes={wa};break;
        }
        case 'waRevoke': changes={wa:null};break;
        case 'scan':
          await query(db, "UPDATE ticket SET profile=json_set(profile,'$.scanDate',?,'$.lastVisit',?,'$.visits',coalesce(json_extract(profile,'$.visits'),0)+1) WHERE merchant=? AND token=? AND coalesce(json_extract(profile,'$.scanDate'),'')<>?", day, now, id, token, day).run();
          break;
        case 'birthday':
          if (input.value !== '' && (typeof input.value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(input.value) || input.value > day
            || Number.isNaN(Date.parse(input.value)) || new Date(input.value).toISOString().slice(0, 10) !== input.value)) {
            return json({error: 'تاريخ الميلاد غير صالح.'}, 400);
          }
          changes = {birthday: input.value};
          break;
        case 'forgetContact':
          changes = {phone: null, consent: null};
          break;
        case 'forgetLocation':
          changes = locationFields;
          break;
        case 'location':
          if (!coordinates(settings.lat, settings.lon)) return fail('لم يحدد النشاط موقع الفرع بعد.',409);
          if (!coordinates(input.lat, input.lon) || !Number.isFinite(input.accuracy) || input.accuracy < 0) {
            return json({error: 'تعذّر قراءة موقع الجهاز بدقة كافية.'}, 400);
          }
          changes = {distance: distance(input, settings), locationTime: now, locationAccuracy: Math.max(1, Math.ceil(input.accuracy)), branch: branchKey(settings)};
          break;
        default:
          return json({error: 'الإجراء غير مدعوم.'}, 400);
      }
      if (changes) {
        await query(db, 'UPDATE ticket SET profile=json_patch(profile,?) WHERE merchant=? AND token=?',
          JSON.stringify(changes), id, token).run();
      }
    }
    member = await readMember();
  }
  const conn=await query(db,'SELECT display,sender FROM wa_connection WHERE merchant=?',id).first();
  const wa=member?.wa;
  const waProof=wa && conn?.sender===wa.sender ? {verified:Boolean(wa.verified),code:wa.until>Date.now()?wa.code:null,until:wa.until} : null;
  const sub=await query(db,'SELECT active,expires FROM subscription WHERE merchant=?',id).first();
  const device=member && await query(db,'SELECT consent_at FROM push_device WHERE merchant=? AND member=?',id,member.id).first();
  return json({coupons:member?await getCoupons(db,id,member.id):[], pushKey:pushPublicKey(env),pushConsent:Boolean(device),design:effectiveDesign(settings.design,subscriptionView(sub)),chatNumber:settings.chatNumber || '', whatsapp:conn?.display || null,waProof,notices:member?(await inboxQuery(db,id,member.id)).results:[],name: settings.name || 'النشاط المحلي', branchName: settings.branchName || 'الفرع الرئيسي', configured,
    locationEnabled:coordinates(settings.lat,settings.lon), radius: settings.radius, rewards: settings.rewards, members: member ? [memberView(member, settings)] : [],
    redemptions: settings.redemptions.filter(entry => entry.memberId === member?.id)});
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    env={...env,DB:env.DB,QURB_ORIGIN:env.QURB_ORIGIN || url.origin};
    try {
      if(['GET','HEAD'].includes(request.method)){
        const canonical={'/preview/dashboard':'/app','/preview/dashboard/':'/app','/preview/studio':'/app#design','/preview/studio/':'/app#design','/preview/cashier':'/app#stamp','/preview/cashier/':'/app#stamp','/landing.html':'/preview/'};
        const choice=url.searchParams.get('template');
        if(/^\/preview\/studio\/?$/.test(url.pathname)&&designIds.includes(choice))return Response.redirect(new URL('/app?template='+choice+'#design',url.origin).href,302);
        if(Object.hasOwn(canonical,url.pathname))return Response.redirect(new URL(canonical[url.pathname],url.origin).href,302);
      }
      if((request.method==='GET'||request.method==='HEAD') && !(url.pathname==='/'&&(url.searchParams.has('join')||url.searchParams.has('checkout')))){
        const path=Object.hasOwn(nextExport,url.pathname)?url.pathname:url.pathname+'/';
        if(Object.hasOwn(nextExport,path)){
          if(path!==url.pathname) return Response.redirect(new URL(path+url.search,url.origin).href,308);
          const [mime,body]=nextExport[path];
          return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(body),ch=>ch.charCodeAt(0)),{headers:{'Content-Type':mime,'Content-Encoding':'gzip','Cache-Control':path.startsWith('/preview/_next/static/')?'public,max-age=31536000,immutable':'no-cache','X-Content-Type-Options':'nosniff','Permissions-Policy':'geolocation=()'},encodeBody:'manual'});
        }
      }
      if(url.pathname==='/request-design' && request.method==='GET'){
        const phone=await designContact(env);
        if(!/^[+]?[1-9][0-9]{7,14}$/.test(phone)) return new Response('طلبات التصميم غير متاحة حاليًا.',{status:404});
        const link=new URL('https://wa.me/'+phone.replace(/^\+/,''));
        link.searchParams.set('text','مرحبًا، أرغب بطلب تصميم مخصص لتذكرة الولاء الخاصة بمتجري عبر قُرب.');
        return new Response(null,{status:302,headers:{Location:link.href,'Cache-Control':'no-store'}});
      }
      if (url.pathname.startsWith('/api/')) {
        if (!env.DB) return json({error: 'قاعدة بيانات الولاء غير متصلة.'}, 503);
        if(url.pathname==='/api/public-config' && request.method==='GET') return json({designAvailable:Boolean(await designContact(env)),tiers});
        if(url.pathname==='/api/reminder-dispatch') return await reminderDispatch(request,env);
        if (!['GET', 'POST'].includes(request.method)) return json({error: 'طريقة الطلب غير مدعومة.'}, 405);
        if (request.method === 'POST') {
          if (request.headers.get('Origin') !== url.origin || !request.headers.get('Content-Type')?.startsWith('application/json')) {
            return json({error: 'الطلب غير مسموح.'}, 403);
          }
          if (Number(request.headers.get('Content-Length')) > 12000) return json({error: 'حجم الطلب أكبر من المسموح.'}, 413);
        }
        if (url.pathname === '/api/admin') return await adminApi(request,env);
        if (url.pathname === '/api/ticket') return await ticketApi(request, env, url);
        if (['/api/merchant', '/api/qr','/api/inbox'].includes(url.pathname)) return await merchantApi(request, env, url);
        return json({error: 'المسار غير موجود.'}, 404);
      }
      if(url.pathname.startsWith('/notification-icon/') && env.DB && request.method==='GET') return await brandNotificationIcon(env,url.pathname.slice('/notification-icon/'.length));
      if(url.pathname==='/ticket.webmanifest'){
        const id=url.searchParams.get('shop');
        const entry=uuid(id)?'/?join='+id:'/';
        return Response.json({id:entry,start_url:entry,scope:'/',name:'قُرب | تذكرة الولاء',short_name:'قُرب',lang:'ar',dir:'rtl',display:'standalone',background_color:'#f2f2eb',theme_color:'#103c32',icons:[192,512].map(n=>({src:'/app-icon-'+n+'.png',sizes:n+'x'+n,type:'image/png',purpose:'any'}))},{headers:{'Content-Type':'application/manifest+json',...noCache}});
      }
      if(url.pathname==='/' && !url.searchParams.has('join') && !url.searchParams.has('checkout') && ['GET','HEAD'].includes(request.method)) return Response.redirect(new URL('/preview/'+url.search,url.origin).href,302);
      if(url.pathname==='/app' && !request.headers.get('oai-authenticated-user-id')){
        const login=new URL('/signin-with-chatgpt',url.origin);
        login.searchParams.set('return_to','/app'+(designIds.includes(url.searchParams.get('template'))?'?template='+url.searchParams.get('template')+'#design':url.searchParams.get('trial')==='1'?'?trial=1':url.searchParams.get('setup')==='1'?'?setup=1':''));
        return Response.redirect(login.href,302);
      }
      if(url.pathname==='/app') url.pathname='/index.html';
      if(url.pathname==='/' && !url.searchParams.has('join') && !url.searchParams.has('checkout')) url.pathname='/landing.html';
      if (!Object.hasOwn(assets, url.pathname)) return new Response('Not found', {status: 404});
      if(/\.(webp|png)$/.test(url.pathname)) return new Response(Uint8Array.from(atob(assets[url.pathname]),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/'+url.pathname.split('.').pop(),'Cache-Control':'public, max-age=3600'}});
      const type = url.pathname.endsWith('.css') ? 'text/css' : url.pathname.endsWith('.js') ? 'text/javascript' : 'text/html';
      return new Response(assets[url.pathname], {headers: {...noCache, 'Content-Type': type + '; charset=utf-8',
        'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'geolocation=(self)'}});
    } catch (error) {
      if (error instanceof SyntaxError) return json({error: 'تعذّرت قراءة بيانات الطلب.'}, 400);
      console.error('Qurb request failed',url.pathname,error.name);
      return json({error: 'تعذّر إتمام العملية. أعد المحاولة.'}, 500);
    }
  }
};
