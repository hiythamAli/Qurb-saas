'use strict';
let selectedReward='', recentSlip='',demoCount=4,demoCut=false;
const previousMarks=new Map();
const num=n=>QurbCards.number(n);
function balanceFor(member,r) {
  const used=state.redemptions.filter(x=>x.memberId===member.id && x.rewardId===r.id).length;
  const coupons=(state.coupons||[]).filter(c=>c.member===member.id && c.reward===r.id);
  const target=r.kind==='discount'?1:r.target;
  const amount=r.kind==='discount'?(r.day===today() && member.verifiedDay===r.day && !used?1:0)
    :r.kind==='visits'?(member.verifiedVisits||0):Math.max(0,(member.purchases||0)-used*target);
  const progress=Math.max(0,amount-coupons.length*target);
  return {target,count:Math.min(progress,target),available:Math.floor(progress/target),cut:coupons.filter(c=>!c.delivered),
    delivered:used+coupons.filter(c=>c.delivered).length,cycle:coupons.length+1};
}
function walletStamp(member,isPreview) {
  const list=state.rewards.filter(r=>r.kind!=='discount'||r.day===today());
  if(!list.length) return null;
  const r=list.find(r=>r.id===selectedReward)||list[0];
  const m=member||{id:'',purchases:0};
  const b=balanceFor(m,r),key=m.id+r.id,previous=previousMarks.get(key);
  previousMarks.set(key,b.count);
  const selector=list.length>1?'<label class="qc-stamp-select">البرنامج<select id="select-reward">'+options(Object.fromEntries(list.map(i=>[i.id,esc(i.name)])),r.id)+'</select></label>':'';
  return {name:r.name,total:b.target,count:b.count,unit:r.kind==='discount'?'زيارة مؤكّدة':'أختام',ready:!!member && b.available>0,
    action:isPreview?'':('cut:'+r.id+':'+b.cycle),selector,fresh:previous!==undefined && previous<b.count};
}
function detachedWallet(member) {
  const coupons=(state.coupons||[]).filter(c=>c.member===member.id && !c.delivered);
  if(!coupons.length) return '';
  return '<section class="coupon-wallet"><h2>جاهزة للاستلام · '+num(coupons.length)+'</h2>'+coupons.map(c=>{
    const r=state.rewards.find(x=>x.id===c.reward);
    return '<article class="coupon-slip '+(recentSlip===c.id?'new-slip':'')+'"><div><small>قسيمة مقصوصة</small><strong>'+esc(r?.name||'مكافأة')+'</strong></div>'+button('عرض رمز الاستلام','present:'+c.id,'dark')+'</article>';
  }).join('')+'</section>';
}
function memberRewards(member,detail=false) {
  const rows=state.rewards.map(r=>({r,b:balanceFor(member,r)}));
  const available=rows.reduce((s,x)=>s+x.b.available+x.b.cut.length,0);
  const delivered=rows.reduce((s,x)=>s+x.b.delivered,0);
  if(!detail) return '<small>'+num(available)+' مستحقة · '+num(delivered)+' مستلمة</small>'+button('تفاصيل المكافآت','memberRewards:'+member.id);
  if(!rows.length) return '<p>لم يضف النشاط مكافآت بعد.</p>';
  return '<div class="reward-lines">'+rows.map(({r,b})=>'<div class="reward-line"><strong>'+esc(r.name)+'</strong><small>'+num(b.count)+' / '+num(b.target)+' أختام · '+num(b.available)+' قابلة للقص · '+num(b.cut.length)+' جاهزة للاستلام · '+num(b.delivered)+' مستلمة</small>'+
    b.cut.map(c=>button('تسليم القسيمة '+num(c.cycle),'delivery:'+c.id)).join('')+'</div>').join('')+'</div>';
}
function demoTicket(name='') {
  const model={name:'هدية الزيارة العاشرة',total:10,count:demoCut?0:demoCount,ready:!demoCut && demoCount===10,action:'demoCut',unit:'أختام'};
  return '<aside class="demo-ticket"><div class="qc-preview-heading"><h2>جرّب تذكرة الولاء</h2><span>معاينة</span></div><div class="wallet-shadow">'+
    QurbCards.render({}, {name:name||'قُرب',member:QurbCards.sampleMember,preview:true,model})+'</div>'+
    (demoCut?'<div class="coupon-slip new-slip"><div><small>جاهزة للاستلام</small><strong>هدية الزيارة العاشرة</strong></div>'+button('تجربة الاستلام','demoReset')+'</div>':
      '<div class="demo-control">'+(demoCount<10?button('أضف ختمًا تجريبيًا','demoStamp'):'')+'</div>')+'</aside>';
}
function wireTicketAssets() {
  modal.addEventListener('close',()=>{delete modal.dataset.presented;});
  const link=document.createElement('link');link.rel='manifest';link.href='/ticket.webmanifest'+(join?'?shop='+encodeURIComponent(shop):'');document.head.append(link);
  if(join && shop) document.querySelector('link[rel="apple-touch-icon"]').href='/notification-icon/'+encodeURIComponent(shop);
  if('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('/alerts-sw.js').catch(()=>{});
}
function pushPanel(){
  const consent=state.pushConsent, supported='serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && isSecureContext;
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const standalone=window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const text=ios&&!standalone?'على iPhone، أضف التذكرة إلى الشاشة الرئيسية من قائمة المشاركة، ثم افتحها من الأيقونة لتفعيل الإشعارات.':
    !supported?'هذا المتصفح لا يدعم إشعارات الجوال.':Notification.permission==='denied'?'الإشعارات محظورة في إعدادات هذا الموقع على جهازك.':consent?'فعّلت عروض '+esc(state.name)+' وتذكيراته على هذا الجهاز.':!state.pushKey?'إشعارات الجوال غير متاحة لهذا النشاط حاليًا.':'بتفعيلها توافق على عروض '+esc(state.name)+' وتذكيراته على جهازك، حتى عند إغلاق التذكرة.';
  return '<section class="card ticket-section"><h2>إشعارات الجوال</h2><p class="muted">'+text+'</p>'+
    (consent && supported && Notification.permission==='granted'?button('اختبار إشعار على جهازي','testNotification')+'<small>الصوت حسب إعدادات إشعارات الجهاز والمتصفح.</small>':'')+
    (consent?button('إلغاء اشتراك هذا النشاط','pushOff'):'')+
    (!consent && supported && state.pushKey && (!ios||standalone) && Notification.permission!=='denied'?button('السماح بإشعارات هذا النشاط','pushOn','dark','bell'):'')+'</section>';
}
async function enableMobilePush() {
  if(await Notification.requestPermission()!=='granted') throw new Error('لم يمنح الجهاز إذن الإشعارات.');
  const reg=await navigator.serviceWorker.ready, key=Uint8Array.from(atob(state.pushKey.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
  const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
  await updateTicket({action:'pushSubscribe',accept:true,subscription:sub.toJSON()});
}
function reminderSettings() {
  const r=state.reminder||{enabled:false,days:14,body:'اشتقنا لزيارتك، مرّ علينا وشوف جديدنا.'};
  return '<details class="card reminder-config"><summary>تذكير العملاء بعد الغياب</summary><form class="form details-body" id="reminder-settings"><p>يصل مرة واحدة في كل فترة غياب للمشتركين بإشعارات الجوال، أينما كانوا.</p>'+
    '<label class="check"><input type="checkbox" name="enabled" '+(r.enabled?'checked':'')+'>تفعيل التذكير التلقائي</label><label>مدة الغياب<select name="days">'+options({7:'٧ أيام',14:'١٤ يومًا',30:'٣٠ يومًا',60:'٦٠ يومًا'},String(r.days))+'</select></label>'+
    '<label>نص الإشعار<textarea name="body" maxlength="180" required>'+esc(r.body)+'</textarea></label><button class="dark">حفظ التذكير</button></form></details>';
}
function mobileCampaign(c){
  if(c.status==='scheduled') return '';
  if(c.status==='draft') return button('مراجعة إرسال إشعار الجوال','pushReview:'+c.id,'dark');
  const rows=(state.pushStats||[]).filter(r=>r.event===c.id),count=key=>rows.filter(r=>key.includes(r.status)).reduce((n,r)=>n+r.n,0);
  const waiting=count(['queued','sending']);
  return '<p>قَبِل مزوّد الإشعارات '+num(count(['accepted']))+' · بانتظار الإرسال '+num(waiting)+' · تعذّر أو انتهى '+num(count(['failed','expired','cancelled']))+'</p>'+
    (waiting?button('متابعة الإرسال','pushContinue'):'');
}
function campaignScheduleControls(c) {
  if(!['push','card'].includes(c.channel)) return '';
  if(c.status==='scheduled') return '<p>مجدولة ليوم <bdi>'+esc(c.sendDay)+'</bdi> ضمن دفعة الساعة ١١ صباحًا بتوقيت غزة.</p>'+
    button('إلغاء الجدولة وإرجاعها للمسودات','cancelSchedule:'+c.id);
  if(c.status!=='draft' || (c.channel==='push'&&!state.pushReady)) return '';
  const tomorrow=new Date(Date.parse(today()+'T12:00:00Z')+86400000).toISOString().slice(0,10);
  return '<details class="reminder-config"><summary>جدولة الحملة ليوم آخر</summary><form class="form details-body" id="campaign-schedule" data-id="'+esc(c.id)+'">'+
    '<label>تاريخ الإرسال<input type="date" name="day" required min="'+tomorrow+'" value="'+tomorrow+'"></label>'+
    '<p>تبدأ الدفعة اليومية الساعة ١١ صباحًا بتوقيت غزة. يحدّد قُرب المشتركين المطابقين عند التشغيل.</p><button class="dark">تأكيد الجدولة</button></form></details>';
}
function walletAction(control,action,value,extra) {
  if(action==='demoStamp'||action==='demoReset'){
    if(action==='demoStamp') demoCount=Math.min(demoCount+1,10);else {demoCut=false;demoCount=0;}
    const wrap=control.closest('.demo-ticket');wrap.outerHTML=demoTicket(document.querySelector('#onboard [name=name]')?.value);return true;
  }
  if(action==='memberRewards'){const m=state.members.find(m=>m.id===value);if(m) openModal('مكافآت العضو '+esc(ticketNumber(m)),memberRewards(m,true));return true;}
  if(action==='delivery'){
    const c=state.coupons.find(c=>c.id===value);if(!c) return true;
    openModal('تسليم المكافأة','<form class="form" id="deliver-coupon" data-member="'+c.member+'" data-coupon="'+c.id+'"><p>اطلب من العميل عرض رمز الاستلام على تذكرته. أكّد التسليم عند إعطائه المكافأة.</p><label>رمز الاستلام<input dir="ltr" name="code" autocomplete="off" maxlength="10" pattern="[a-fA-F0-9]{10}" required></label><button class="dark">تأكيد تسليم المكافأة</button></form>');return true;
  }
  if(action==='cancelSchedule') {
    run(control,async()=>{await saveMerchant('unscheduleCampaign',{id:value});modal.close();render();notify('أُلغيت الجدولة وعادت الحملة للمسودات.');});return true;
  }
  if(action==='testNotification'){
    run(control,async()=>{
      const registration=await navigator.serviceWorker.ready;
      await registration.showNotification(state.name,{body:'هذا اختبار لعرض شعار النشاط وتنبيه جهازك.',icon:'/notification-icon/'+encodeURIComponent(shop),lang:'ar',dir:'rtl',silent:false,tag:'test-'+shop,renotify:true,data:{path:'/?join='+encodeURIComponent(shop)}});
    });return true;
  }
  if(action==='pushReview'){confirmAction('إرسال إشعار الجوال','سيتلقّى العرض المشتركون بإشعارات هذا النشاط ضمن الجمهور المحدد.','إرسال العرض','pushNow:'+value);return true;}
  if(action==='purchase'||action==='verifyVisit'){confirmAction(action==='purchase'?'تأكيد عملية شراء':'تأكيد زيارة الفرع','التذكرة '+esc(memberTag(value))+' · أضف الختم بعد التحقق من حضور العميل'+(action==='purchase'?' وإتمام الشراء.':'.'), 'تأكيد الختم',(action==='purchase'?'stampPurchase:':'stampVisit:')+value);return true;}
  if(!['cut','present','pushOn','pushOff','pushNow','pushContinue','demoCut','stampPurchase','stampVisit'].includes(action)) return false;
  run(control,async()=>{
    if(action==='cut'||action==='demoCut'){
      if(action==='cut') await updateTicket({action:'cut',rewardId:value,cycle:Number(extra)});
      control.closest('.qc-card')?.classList.add('cutting');
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches) await new Promise(r=>setTimeout(r,430));
      if(action==='demoCut'){demoCut=true;control.closest('.demo-ticket').outerHTML=demoTicket(document.querySelector('#onboard [name=name]')?.value);return;}
      recentSlip=state.coupons.find(c=>c.reward===value && c.cycle===Number(extra))?.id;render();notify('قُصّت القسيمة وأصبحت جاهزة للاستلام.');return;
    }
    if(action==='present'){
      const p=await ticketApi({action:'present',coupon:value});
      modal.dataset.presented=value;openModal('رمز استلام المكافأة','<div class="form"><p>أظهر الرمز لموظف المتجر عند استلام جائزتك.</p><b class="coupon-code">'+esc(p.code)+'</b><small>صالح حتى '+new Date(p.expires).toLocaleTimeString('ar',{hour:'2-digit',minute:'2-digit'})+'. فتح رمز جديد يلغي الرمز السابق.</small></div>');return;
    }
    if(action==='pushOn') await enableMobilePush();
    if(action==='pushOff') await updateTicket({action:'pushRevoke'});
    if(action==='pushNow'){const r=await api('/api/merchant',{action:'publishPush',id:value,revision:state.revision,confirm:true});await refresh();notify('أُدرج العرض لـ '+num(r.count)+' من المشتركين المطابقين.');}
    if(action==='pushContinue'){await api('/api/merchant',{action:'continuePush'});await refresh();}
    if(action==='stampPurchase'||action==='stampVisit'){await saveMerchant(action==='stampPurchase'?'purchase':'verifyVisit',{id:value,operation:control.dataset.op || (control.dataset.op=crypto.randomUUID())});notify('تأكّد الختم.');}
    if(modal.open) modal.close();render();
  });return true;
}

// The exported identifier can select a member, never authenticate a customer.
async function savePass(){
  const member=currentMember()
  if(!member||preview)throw Error('فعّل البطاقة أولًا.')
  const response=await fetch('/api/ticket?shop='+encodeURIComponent(shop)+'&qr=1',{headers:{'X-Ticket-Key':ticketToken()},cache:'no-store'})
  if(!response.ok||!response.headers.get('content-type')?.includes('image/svg+xml'))throw Error('تعذر تحميل الرمز. تحقق من الاتصال.')
  const svg=await response.text(),side=Number(svg.match(/viewBox="0 0 (\d+)/)?.[1])
  if(!side||side>200)throw Error('تعذر تجهيز الرمز.')
  const d=QurbCards.normalize(state.design),theme=QurbCards.themes.find(t=>t.id===d.theme)
  const canvas=document.createElement('canvas');canvas.width=900;canvas.height=1230
  const c=canvas.getContext('2d')
  const load=async src=>{const im=new Image();im.src=src;await im.decode();return im}
  c.fillStyle='#fffdf6';c.fillRect(0,0,900,1230);c.fillStyle=theme.base;c.fillRect(0,0,900,370)
  try{c.drawImage(await load(theme.art||'/art-'+theme.id+'.webp'),0,0,900,370)}catch{}
  const g=c.createLinearGradient(0,0,900,0);g.addColorStop(0,'#0001');g.addColorStop(1,'#000c');c.fillStyle=g;c.fillRect(0,0,900,370)
  c.direction='rtl';c.textAlign='right';c.fillStyle='white';c.font='bold 56px sans-serif';c.fillText(state.name,842,144,d.logo?615:785)
  if(d.logo)try{c.drawImage(await load(d.logo),50,58,128,128)}catch{}
  c.font='36px sans-serif';c.fillText(d.title||theme.title,842,230,790);c.font='30px sans-serif';c.fillText(state.branchName||'',842,305,790)
  const model=walletStamp(member,false)
  c.textAlign='center';c.fillStyle='#143a2a';c.font='bold 40px sans-serif';c.fillText(model?.name||'بطاقة العضوية',450,452,800)
  if(model){
    const n=Math.min(model.total,15),gap=Math.min(84,790/n)
    const mark=await load('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(QurbCards.stampIcon(d.stamp).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" ').replace('currentColor','white')))
    for(let i=0;i<n;i++){
      const x=450+(i-(n-1)/2)*gap,r=gap*.41
      c.fillStyle=i<model.count?theme.base:'#bbc6bc';c.beginPath();c.arc(x,522,r,0,Math.PI*2);c.fill();c.drawImage(mark,x-r*.68,522-r*.68,r*1.36,r*1.36)
    }
    c.fillStyle='#143a2a';c.font='32px sans-serif';c.fillText(num(model.count)+' من '+num(model.total)+' · وقت الحفظ',450,610)
  }
  const size=side*Math.floor(438/side)
  const qr=await load('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('<svg ','<svg width="'+size+'" height="'+size+'" ')))
  c.imageSmoothingEnabled=false;c.drawImage(qr,Math.floor((900-size)/2),635,size,size)
  c.direction='ltr';c.font='bold 36px monospace';c.fillText(ticketNumber(member),450,1120)
  c.direction='rtl';c.font='26px sans-serif';c.fillText('قُرب   ·   '+new Date().toLocaleDateString('ar-EG')+'   ·   اعرض الرمز عند الكاشير',450,1192)
  const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  if(!image)throw Error('تعذر حفظ الصورة.')
  let saved=false
  try{
    await new Promise((resolve,reject)=>{
      const r=indexedDB.open('qurb-passes',1)
      r.onupgradeneeded=()=>r.result.createObjectStore('cards',{keyPath:'id'})
      r.onerror=r.onblocked=reject
      r.onsuccess=()=>{const t=r.result.transaction('cards','readwrite')
        t.oncomplete=()=>{r.result.close();resolve()};t.onabort=reject
        t.objectStore('cards').put({id:shop,name:state.name,updated:Date.now(),image})}
    });saved=true
  }catch{}
  const url=URL.createObjectURL(image)
  openModal(saved?'حُفظت البطاقة على هذا الجهاز':'بطاقتك جاهزة للتنزيل','<div class="pass-result"><img alt="نسخة البطاقة" src="'+url+'"><a class="button dark" href="'+url+'" download="Qurb.png">تنزيل صورة البطاقة</a>'+(saved?'<a class="button" href="/preview/wallet/">فتح محفظتي</a>':'')+'<small>احفظ الصورة من جديد بعد كل تحديث للرصيد. لا تشارك رمزك مع الآخرين.</small></div>')
  modal.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true})
}
