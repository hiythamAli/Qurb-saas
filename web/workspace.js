'use strict';
let designWhatsapp = "", adminRows = null, lastInbox = null, inboxPollBusy = false;
const workspaceNav = {design:['تصميم البطاقة','design'],inbox:['مركز الإشعارات','bell'],connections:['قنوات التواصل','send'],billing:['الاشتراك','billing'],admin:['إدارة المنصة','shield']};
const glyphs = {
  design:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18m-7 5h3"/>',
  bell:'<path d="M5 16h14l-2-4V9a5 5 0 0 0-10 0v3l-2 4Zm5 3a2 2 0 0 0 4 0"/>',
  billing:'<path d="M5 3h14v18l-3-2-4 2-4-2-3 2Z"/><path d="M8 8h8m-8 4h6"/>'
};
function shortDate(t) {return new Intl.DateTimeFormat('ar',{day:'numeric',month:'short',year:'numeric'}).format(t);}
const memberTag = id => 'RQ-'+String(id).slice(0,8).toUpperCase();
function inboxContent() {
  const items=state.notices||[], unread=items.filter(x=>!x.seen).length;
  return '<section class="card form"><div class="card-head"><div><h2>الوارد</h2><p class="muted">'+unread+' غير مقروءة ضمن آخر 100 إشعار</p></div>'+
    (unread?button('تحديد كمقروء','markInbox'):'')+'</div>'+
    (items.length?items.map(n=>'<article class="inbox-item '+(n.seen?'':'unread')+'"><span class="avatar">'+icon('bell')+'</span><div><strong>'+esc(n.title)+'</strong><p>'+esc(n.body)+'</p><small>'+shortDate(n.created)+'</small></div></article>').join(''):'<p class="empty">لا توجد إشعارات بعد.</p>')+
    '<div class="actions">'+button('تحديث الوارد','reloadInbox')+(join?'':button('تنبيهات هذا الجهاز','browserAlerts'))+'</div><small class="muted">يتحدّث الوارد عند فتح الصفحة.</small></section>';
}
function connectionsPage() {
  const w=state.whatsapp;
  return title('قنوات التواصل','يتصل كل نشاط برقم واتساب للأعمال يملكه.')+'<div class="grid workspace-grid"><section class="card form"><div class="card-head"><h2>WhatsApp Business</h2>'+badge(w?'رقم موثّق':'غير مربوط')+'</div>'+
    (w?'<p>الرقم المسجّل لدى Meta <b dir="ltr">'+esc(w.display)+'</b></p><p>'+w.templates.length+' قالب تسويقي نصي معتمد متاح.</p>'+button('فصل الرقم وسحب موافقات القناة','disconnectWA','danger'):'')+
    '<details '+(w?'':'open')+'><summary>'+(w?'تحديث بيانات الربط والقوالب':'ربط رقم النشاط')+'</summary><form id="connect-wa" class="form"><p>من إعدادات تطبيق Meta للأعمال، أدخل معرّف حساب واتساب ومعرّف رقم الهاتف ومفتاح مستخدم النظام بصلاحيات الإدارة والمراسلة. يتحقق قُرب من الرقم ويحفظ المفتاح مشفّرًا. <a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started" target="_blank" rel="noopener noreferrer">إعداد حساب Meta للأعمال</a></p>'+
    '<label>معرّف حساب WhatsApp Business<input name="waba" dir="ltr" inputmode="numeric" pattern="[0-9]{5,32}" required></label><label>معرّف رقم الهاتف لدى Meta<input name="sender" dir="ltr" inputmode="numeric" pattern="[0-9]{5,32}" required></label>'+
    '<label>مفتاح الوصول<input name="token" type="password" autocomplete="off" maxlength="3500" required></label><button class="dark">التحقق وربط الرقم</button></form></details></section>'+
    '<section class="card form"><h2>زر محادثة المتجر</h2><form class="form" id="chat-number"><label>رقم واتساب العام للنشاط<input dir="ltr" type="tel" name="phone" pattern="[+][1-9][0-9]{7,14}" placeholder="+970…" value="'+esc(state.chatNumber || '')+'"></label><small>يظهر رقم النشاط على البطاقة. يبدأ العميل المحادثة بنفسه. امسح الرقم واحفظ لإخفاء الزر.</small><button>حفظ رقم المحادثة</button></form><h2>داخل التذكرة</h2><p>تصل تحديثات الأختام إلى الوارد. يمكن للعميل الاشتراك في العروض وسحب موافقته من تفضيلات البطاقة.</p><h2>SMS</h2><p>المتاح حاليًا معاينة نص الرسالة. لا يوجد مزوّد رسائل نصية متصل.</p><h2>حالة تسليم واتساب</h2><p>يعرض قُرب قبول Meta للطلب. يتطلب تأكيد التسليم أو القراءة ربط إشعارات الحالة من Meta.</p></section></div>';
}
function billingPage() {
  const b=state.subscription;
  return title('اشتراك النشاط','باقات لكل فرع، حسب عدد تذاكر الولاء النشطة.')+
    '<section class="card sub-summary"><div><small>الباقة الحالية</small><h2>'+esc(b.name)+(state.trialEnds===b.expires && b.active==='growth'?' · تجربة مجانية':'')+'</h2><p>'+state.members.length+' من '+b.limit+' تذكرة'+(b.expires?' · حتى '+shortDate(b.expires):'')+'</p></div>'+badge(state.checkoutMode==='live'?'دفع إلكتروني':state.checkoutMode==='test'?'بوابة دفع تجريبية':'تفعيل يدوي')+'</section>'+
    (b.requested?'<p class="notice">طلب باقة '+esc(state.tiers[b.requested].name)+' بانتظار مراجعة الإدارة. '+button('سحب الطلب','cancelPlan')+'</p>':'')+
    '<div class="plan-grid">'+Object.entries(state.tiers).map(([id,t])=>'<article class="card plan '+(id===b.active?'current':'')+'"><h2>'+t.name+'</h2><strong class="price">'+t.price+' <small>ر.س</small></strong><p>'+(id==='free'?'مجانًا':'لكل 30 يومًا')+'</p><p>حتى '+t.limit+' تذكرة نشطة<br>'+ (id==='free'?'التذكرة الأساسية وتخصيص الهوية':'القوالب الخمسة وتخصيص الهوية')+' وإدارة المكافآت</p>'+
      (id==='free'?badge('الباقة الأساسية'):button(id===b.active?'طلب تجديد':'طلب '+t.name,'plan:'+id,'dark')+(state.checkoutMode?button('الدفع عبر Stripe','checkout:'+id):''))+'</article>').join('')+'</div><p class="notice">تراجع الإدارة الطلب بعد التحقق من الدفع خارج المنصة. لا يوجد خصم أو تجديد آلي. عند الانتهاء تعود حدود الباقة المجانية وتظل البطاقات القائمة صالحة. رسوم Meta منفصلة.</p>'+(state.checkoutMode?'<p class="notice">'+(state.checkoutMode==='test'?'بوابة Stripe في وضع الاختبار. الدفعة التجريبية لا تُفعّل باقة مدفوعة.':'الدفع الإلكتروني دفعة واحدة لكل فترة. تُفعّل الباقة بعد التحقق من Stripe عند العودة.')+' '+button('التحقق من آخر دفعة','syncCheckout')+'</p>':'');
}
function adminPage() {
  return title('إدارة المنصة','مراجعة الاشتراكات وصلاحية الباقات.',button('تحديث الطلبات','adminRefresh'))+'<form id="design-contact" class="card form"><label>واتساب طلبات التصميم المخصص<input type="tel" dir="ltr" name="phone" placeholder="+970…" value="'+esc(designWhatsapp)+'"></label><button>حفظ رقم المنصة</button></form>'+'<section class="card form">'+(adminRows===null?'<p role="status">جارٍ تحميل الأنشطة…</p>':adminRows.map(r=>'<div class="admin-row"><div><strong>'+esc(r.name)+'</strong><small>'+esc(state.tiers[r.active].name)+' · '+r.members+' تذكرة'+(r.expires?' · '+shortDate(r.expires):'')+'</small></div>'+
      (r.requested?'<div><b>طلب '+esc(state.tiers[r.requested].name)+'</b><div class="actions">'+button('مراجعة التفعيل','review:'+r.id,'dark')+button('رفض الطلب','decline:'+r.id)+'</div></div>':badge('لا يوجد طلب'))+'</div>').join(''))+'</section>';
}
async function loadAdmin() {
  const data=await api('/api/admin');adminRows=data.stores;designWhatsapp=data.designWhatsapp||"";
  if(page==='admin') render();
}
function ticketExtras(m) {
  const proof=state.waProof;
  return (state.chatNumber?'<a target="_blank" rel="noopener noreferrer" class="button" href="https://wa.me/'+encodeURIComponent(state.chatNumber.slice(1))+'">محادثة المتجر على واتساب</a>':'')+'<details class="card permissions"><summary>إشعارات البطاقة وعروض النشاط</summary><div class="details-body form">'+
    '<p class="muted">الأختام وتحديثات العضوية تُضاف إلى الوارد. العروض اختيارية.</p>'+button(m.offers?'إيقاف عروض التذكرة':'الاشتراك في عروض التذكرة','offers',m.offers?'':'dark')+inboxContent()+'</div></details>'+
    (state.whatsapp?'<details class="card permissions"><summary>رسائل واتساب</summary><div class="details-body form">'+
    (proof?'<p>'+ (proof.verified?'وافقت على عروض هذا النشاط وتم تأكيد رقمك.':proof.code?'أرسل الرمز من رقمك إلى واتساب المتجر خلال 15 دقيقة ليؤكد موظف المتجر الرقم.':'انتهت مهلة التحقق. ألغِ الطلب لبدء تحقق جديد.')+'</p>'+
      (proof.code?'<p dir="ltr"><b>'+esc(proof.code)+'</b></p><a class="button" target="_blank" rel="noopener noreferrer" href="https://wa.me/'+encodeURIComponent(state.whatsapp.replace(/\D/g,''))+'?text='+encodeURIComponent('أوافق على عروض واتساب من '+state.name+'، تذكرتي '+memberTag(m.id)+'، رمز التحقق '+proof.code)+'">فتح محادثة المتجر</a>':'')+button('إلغاء موافقة واتساب','revokeWA'):
    '<form class="form" id="wa-consent"><label>رقم واتساب الدولي<input dir="ltr" name="phone" type="tel" placeholder="+970…" pattern="[+][1-9][0-9]{7,14}" required></label><label class="check"><input type="checkbox" name="accept" required>أوافق على تلقي عروض هذا النشاط عبر واتساب.</label><button>بدء التحقق من رقمي</button></form>')+'</div></details>':'')+
    '<section class="card ticket-section"><h2>إدارة تذكرتي</h2><p class="muted">يمكنك إنهاء عضويتك وحذف سجل البطاقة وموافقاتها.</p>'+button('إزالة تذكرتي','deleteSelf','danger')+'</section>';
}
function campaignControls(c) {
  if(c.channel==='push') return mobileCampaign(c);
  if(c.channel==='card' && c.status==='draft') return button('مراجعة نشر العرض داخل التذاكر','publishReview:'+c.id,'dark');
  if(c.channel!=='whatsapp') return '';
  if(!state.whatsapp) return '<p>اربط رقم النشاط من قنوات التواصل لتفعيل الإرسال.</p>';
  const allowed=state.members.filter(m=>m.waState==='verified' && (c.audience==='all'||(c.audience==='nearby'&&match(m).status==='in')||(c.audience==='birthdays'&&m.birthday?.slice(5)===today().slice(5))||(c.audience==='inactive'&&Date.now()-(m.lastVisit||m.joined)>=30*86400000)));
  if(!allowed.length || !state.whatsapp.templates.length) return '<p>يتطلب الإرسال عضوًا مطابقًا أكّد رقمه وقالبًا تسويقيًا نصيًا معتمدًا دون متغيّرات.</p>';
  return '<form class="form" id="wa-send" data-id="'+esc(c.id)+'"><label>التذكرة المؤهلة<select name="member">'+options(Object.fromEntries(allowed.map(m=>[m.id,memberTag(m.id)])))+'</select></label><label>النص المعتمد الذي سيُرسل<select name="template">'+state.whatsapp.templates.map((t,i)=>'<option value="'+i+'">'+esc(t.language+' · '+t.body)+'</option>').join('')+'</select></label><label class="check"><input type="checkbox" required>راجعت المستلم ونص Meta وأؤكد الإرسال لهذه التذكرة.</label><button class="dark">إرسال من رقم النشاط</button></form>';
}
function workspaceForm(form,fields) {
  if(form.id==='design-contact') return api('/api/admin',{action:'designContact',phone:fields.phone}).then(loadAdmin).then(()=>notify('تم حفظ رقم طلبات التصميم.'));
  const handled=['campaign-schedule','deliver-coupon','reminder-settings','chat-number','card-design-form','connect-wa','wa-consent','wa-verify','wa-send'];
  if(!handled.includes(form.id)) return null;
  return (async()=>{
    if(form.id==='deliver-coupon') await saveMerchant('redeem',{id:form.dataset.member,coupon:form.dataset.coupon,code:fields.code.toUpperCase(),operation:form.dataset.op || (form.dataset.op=crypto.randomUUID())});
    if(form.id==='campaign-schedule') await saveMerchant('scheduleCampaign',{id:form.dataset.id,day:fields.day,confirm:true});
    if(form.id==='reminder-settings') await saveMerchant('reminder',{enabled:form.elements.enabled.checked,days:Number(fields.days),body:fields.body});
    if(form.id==='chat-number') await saveMerchant('chatNumber',{phone:fields.phone});
    if(form.id==='card-design-form') await saveMerchant('design',{design:QurbCards.read(form)});
    if(form.id==='connect-wa') await saveMerchant('waConnect',fields);
    if(form.id==='wa-consent') await updateTicket({action:'waConsent',phone:fields.phone,accept:form.elements.accept.checked});
    if(form.id==='wa-verify') await saveMerchant('waVerify',{...fields,id:form.dataset.id});
    if(form.id==='wa-send') {
      const t=state.whatsapp.templates[Number(fields.template)];await saveMerchant('waSend',{campaign:form.dataset.id,member:fields.member,template:t.name,language:t.language,confirm:true});
    }
    if(modal.open) modal.close();render();notify(form.id==='wa-send'?'قبلت Meta طلب الإرسال.':'تم حفظ التغييرات.');
  })();
}
function confirmAction(name,text,label,action) {
  openModal(name,'<div class="form"><p>'+text+'</p><div class="actions">'+button(label,action,'dark')+'<form method="dialog"><button>رجوع</button></form></div></div>');
}
function workspaceAction(control,action,value) {
  const actions=['checkout','syncCheckout','offers','markInbox','reloadInbox','browserAlerts','deleteSelf','deleteOther','removeSelf','removeOther','publishReview','publishNow','plan','requestPlan','cancelPlan','review','decline','approvePlan','declinePlan','adminRefresh','verifyWA','revokeWA','disconnectWA','confirmDisconnect'];
  if(!actions.includes(action)) return false;
  if(action==='deleteSelf') {confirmAction('إزالة تذكرتي','سيُحذف سجل مشترياتك وأختامك وموافقاتك من هذا النشاط. لا يمكن استرجاعها.','إزالة نهائية','removeSelf');return true;}
  if(action==='deleteOther') {confirmAction('إلغاء بطاقة عضو','ستُحذف البطاقة <b dir="ltr">'+esc(memberTag(value))+'</b> وسجلها وموافقاتها نهائيًا.','حذف هذه البطاقة','removeOther:'+value);return true;}
  if(action==='plan') {confirmAction('طلب اشتراك',esc(state.tiers[value].name)+' · '+state.tiers[value].price+' ر.س لكل 30 يومًا. تُراجع الإدارة الطلب يدويًا.','تأكيد الطلب','requestPlan:'+value);return true;}
  if(action==='disconnectWA') {confirmAction('فصل واتساب','سيُحذف مفتاح Meta وموافقات واتساب المسجّلة لهذا النشاط.','تأكيد الفصل','confirmDisconnect');return true;}
  if(action==='review'||action==='decline') {
    const store=adminRows.find(r=>r.id===value); if(!store?.requested) return true;
    confirmAction('مراجعة اشتراك '+esc(store.name),esc(state.tiers[store.requested].name)+' · '+state.tiers[store.requested].price+' ر.س مقابل 30 يومًا. '+(action==='review'?'أكّد التفعيل بعد التحقق من الدفع.':'لن تتغيّر الباقة الحالية.'),action==='review'?'تأكيد التفعيل':'تأكيد الرفض',(action==='review'?'approvePlan:':'declinePlan:')+value);return true;
  }
  if(action==='publishReview') {confirmAction('نشر عرض التذكرة','يظهر العرض في وارد التذاكر المطابقة التي اشتركت في العروض عند النشر.','تأكيد النشر داخل التذاكر','publishNow:'+value);return true;}
  if(action==='verifyWA') {openModal('تأكيد رقم العميل','<form id="wa-verify" data-id="'+esc(value)+'" class="form"><p>طابق رقم المُرسل والرمز اللذين وصلا في محادثة واتساب الخاصة بنشاطك.</p><label>رقم المُرسل الدولي<input name="phone" dir="ltr" type="tel" required></label><label>رمز موافقة العميل<input name="code" dir="ltr" inputmode="numeric" pattern="[0-9]{8}" required></label><button class="dark">تأكيد الرقم</button></form>');return true;}
  run(control,async()=>{
    let feedback='تم حفظ التغيير.';
    if(action==='browserAlerts') {
      if(!('Notification' in window) || !isSecureContext) {notify('هذا المتصفح لا يتيح تنبيهات النظام هنا. يمكنك قراءة الوارد داخل قُرب.');return;}
      const result=await Notification.requestPermission();
      if(result==='granted') {
        try {if('serviceWorker' in navigator) await navigator.serviceWorker.register('/alerts-sw.js');} catch { /* foreground Notification may still work */ }
        feedback='تم السماح بتنبيهات هذه الصفحة أثناء فتحها.';
      } else feedback='لم يُمنح الإذن. الإشعارات متاحة داخل الوارد.';
      notify(feedback);return;
    }
    if(action==='checkout') {
      const r=await api('/api/merchant',{action:'checkout',plan:value});
      if(!r.url || new URL(r.url).origin!=='https://checkout.stripe.com') throw new Error('تعذّر فتح بوابة الدفع.');
      window.location.assign(r.url);return;
    }
    if(action==='syncCheckout') {
      const r=await api('/api/merchant',{action:'syncCheckout'});await refresh();
      feedback=checkoutMessage(r.state);
    }
    if(action==='removeSelf') {await updateTicket({action:'deleteTicket',confirm:true});localStorage.removeItem(ticketKey);
      try{const r=indexedDB.open('qurb-passes',1);r.onupgradeneeded=()=>r.result.createObjectStore('cards',{keyPath:'id'});r.onsuccess=()=>{r.result.transaction('cards','readwrite').objectStore('cards').delete(shop);r.result.close()}}catch{}
      lastInbox=null;feedback='أُزيلت تذكرتك وسجلها.';}
    if(action==='removeOther') {await saveMerchant('deleteMember',{id:value,confirm:true});feedback='أُلغيت بطاقة العضو.';}
    if(action==='offers') await updateTicket({action:'offers',accept:!currentMember().offers});
    if(action==='revokeWA') await updateTicket({action:'waRevoke'});
    if(action==='confirmDisconnect') await saveMerchant('waDisconnect',{});
    if(action==='reloadInbox') {if(join) await updateTicket(); else await refresh();feedback='تم تحديث الوارد.';}
    if(action==='markInbox') {
      const through=Math.max(0,...state.notices.map(n=>n.created));
      if(join) await updateTicket({action:'readInbox',through}); else await saveMerchant('readInbox',{through});
    }
    if(action==='publishNow') {const r=await api('/api/merchant',{action:'publishCard',id:value,revision:state.revision});await refresh();feedback='نُشر العرض في '+r.count+' تذكرة مطابقة.';}
    if(action==='requestPlan') await saveMerchant('requestPlan',{plan:value});
    if(action==='cancelPlan') await saveMerchant('cancelRequest',{});
    if(action==='adminRefresh') await loadAdmin();
    if(action==='approvePlan'||action==='declinePlan') {
      const r=adminRows.find(s=>s.id===value);
      await api('/api/admin',{action:action==='approvePlan'?'approve':'decline',shop:r.id,plan:r.requested,requestedAt:r.requestedAt});
      await refresh();await loadAdmin();
    }
    if(modal.open) modal.close();render();notify(feedback);
  });
  return true;
}
async function pollInbox() {
  if(!state || preview || document.hidden || busy || inboxPollBusy || (modal.open&&!modal.dataset.presented) || (join && !currentMember()) || (!join && !configured())) return;
  inboxPollBusy=true;
  try {
    const data=await api(join?'/api/ticket?shop='+encodeURIComponent(shop):'/api/inbox');
    if(join && modal.open && modal.dataset.presented){
      if(data.coupons?.some(c=>c.id===modal.dataset.presented&&!c.delivered)) return;
      modal.close();
    }
    if(join && !data.members?.length) {state=data;lastInbox=null;render();return;}
    const notes=data.notices || [],latest=notes[0]?.event || '';
    if(lastInbox!==null && latest && latest!==lastInbox && !notes[0].seen) {
      const n=notes[0];notify(n.title);
      if(!join && 'Notification' in window && Notification.permission==='granted') {
        try {
          const reg='serviceWorker' in navigator && await navigator.serviceWorker.getRegistration();
          if(reg?.active) await reg.showNotification('قُرب · '+n.title,{body:n.body,tag:n.event});else new Notification('قُرب · '+n.title,{body:n.body,tag:n.event});
        } catch { /* The in-app inbox remains available. */ }
      }
    }
    const changed=lastInbox!==latest;lastInbox=latest;state.notices=notes;
    if(join && (changed || JSON.stringify(data.coupons)!==JSON.stringify(state.coupons) || JSON.stringify(data.rewards)!==JSON.stringify(state.rewards) || data.pushConsent!==state.pushConsent) && !document.activeElement?.closest('input,textarea,select')){
      const openSummaries=[...document.querySelectorAll('.ticket-wrap details[open] summary')].map(el=>el.textContent);
      state=data;render();
      for(const el of document.querySelectorAll('.ticket-wrap details summary')) if(openSummaries.includes(el.textContent)) el.parentElement.open=true;
    }
    if(!join && page==='inbox' && changed) render();
    if(!join && $('#inbox-count')) $('#inbox-count').textContent=String(notes.filter(n=>!n.seen).length);
  } catch { /* The next visible-page refresh will retry. */ } finally {inboxPollBusy=false;}
}
setInterval(pollInbox,20000);
setInterval(()=>{if(typeof join!=='undefined' && join && state?.coupons?.some(c=>!c.delivered)) pollInbox();},3500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden) pollInbox();});

function checkoutMessage(status){return ({paid:'تم التحقق من الدفع وتفعيل الباقة.',tested:'اكتمل اختبار الدفع.',open:'صفحة الدفع مفتوحة ولم تتأكد دفعة.',none:'لا توجد دفعة معلّقة.',expired:'انتهت صلاحية صفحة الدفع.'})[status] || 'لم يتأكد الدفع.';}
function journeyRows(members){
 const n=members.length,started=members.filter(m=>m.verifiedVisits>0).length,returned=members.filter(m=>m.verifiedVisits>1).length
 const redeemed=new Set([...state.coupons.filter(x=>x.delivered).map(x=>x.member),...state.redemptions.map(x=>x.memberId)])
 return [['بطاقات مسجّلة',n],['زيارة مؤكّدة',started],['زيارتان مؤكّدتان أو أكثر',returned],['عملاء استلموا مكافأة',members.filter(m=>redeemed.has(m.id)).length]]
}
function journeyPanel(members){
 const rows=journeyRows(members),rate=members.length?num(Math.round(100*rows[2][1]/members.length))+'٪':'—'
 return '<section class="card journey"><div class="card-head"><div><h2>رحلة العملاء</h2><small>نسبة العودة بين المسجّلين · '+rate+'</small></div>'+button('تنزيل CSV','reportCSV')+'</div>'+rows.map(([name,count])=>'<div class="journey-row"><span>'+name+'</span><strong>'+num(count)+'</strong><progress value="'+count+'" max="'+Math.max(1,members.length)+'"></progress></div>').join('')+'</section>'
}
function exportJourney(){
 const csv=['المؤشر,عدد العملاء',...journeyRows(state.members).map(r=>r.join(','))].join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='Qurb-'+today()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
