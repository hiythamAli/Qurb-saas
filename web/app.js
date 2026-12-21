'use strict';
const $ = (selector) => document.querySelector(selector);
const app = $('#app'), modal = $('#modal');
const paths = {
  pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  home:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  people:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m5 9v-2a5 5 0 0 0-3-4"/>',
  send:'<path d="m22 2-7 20-4-9-9-4 20-7ZM11 13 22 2"/>',
  gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8H8a2.5 2.5 0 1 1 2.4-3.2L12 8Zm0 0h4a2.5 2.5 0 1 0-2.4-3.2L12 8Z"/>',
  qr:'<path d="M3 3h6v6H3zm12 0h6v6h-6zM3 15h6v6H3zm12 0h3v3h-3zm6 0v6h-6M3 12h3m6-9v3m0 5v5"/>',
  radar:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12 19 5"/><circle cx="12" cy="12" r="1"/>'
};
const icon = (name) => '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>';
paths.store = '<path d="M3 10v11h18V10M2 10l3-6h14l3 6M2 10a3 3 0 0 0 5 2 3 3 0 0 0 5 0 3 3 0 0 0 5 0 3 3 0 0 0 5-2M9 21v-6h6v6"/>';
paths.shield = '<path d="M12 22s7-3 7-10V5l-7-3-7 3v7c0 7 7 10 7 10Z"/><path d="m9 12 2 2 4-4"/>';
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]));
const params = new URLSearchParams(location.search);
const shop = params.get('join');
const join = params.has('join');
const preview = join && params.has('preview');
const ticketKey = 'qurb-ticket:' + shop;
Object.assign(paths,glyphs);
const region = 'Asia/Gaza';
const dateFormat = new Intl.DateTimeFormat('en-CA', {timeZone: region, year: 'numeric', month: '2-digit', day: '2-digit'});
const today = () => {
  const values = Object.fromEntries(dateFormat.formatToParts().map(({type, value}) => [type, value]));
  return [values.year, values.month, values.day].join('-');
};
const nav = {
  home: ['نظرة عامة', 'home'], nearby: ['الموقع والنطاق', 'pin'], audience: ['الجمهور القريب', 'radar'],
  qr: ['رمز الولاء', 'qr'], members: ['الأعضاء', 'people'], campaigns: ['الحملات والعروض', 'send'],
  rewards: ['المكافآت', 'gift'], settings: ['بيانات النشاط', 'store']
};
Object.assign(nav,workspaceNav,{stamp:['المسح والأختام','qr']});
const audiences = {nearby: 'الأعضاء داخل النطاق', all: 'جميع الأعضاء', birthdays: 'أعياد الميلاد اليوم', inactive: 'آخر زيارة قبل 30 يومًا أو أكثر', new:'انضموا خلال آخر 7 أيام', returning:'عملاء عادوا مرتين أو أكثر (زيارات مؤكدة)', nearReward:'باقي ختم أو ختمان على مكافأة', readyReward:'لديهم مكافأة قابلة للقص'};
const channels = {push:'إشعار الجوال',card: 'داخل التذكرة', whatsapp: 'واتساب', sms: 'SMS'};
const channelNotes = {
  push:'يصل إلى الجهاز بعد موافقة العميل. استخدم جميع الأعضاء أو شريحة الغياب للوصول دون مشاركة الموقع.',
  card: 'يمكن نشر العرض في وارد التذاكر المطابقة التي وافقت على العروض. يظهر عند فتح التذكرة.',
  whatsapp: 'يتطلب الإرسال رقم نشاط موثّقًا لدى Meta وقالبًا معتمدًا وعضوًا وافق وأكّد رقم واتساب.',
  sms: 'معاينة فقط. الإرسال يحتاج مزوّد SMS ورقمًا يقدمه العميل وموافقة على الرسائل.'
};
const matches = {in: 'داخل النطاق', edge: 'قرب الحد · الدقة غير كافية', out: 'خارج النطاق', expired: 'يلزم تحقق جديد', none: 'الموقع غير مشارك'};
const rewardKinds = {visits: 'زيارات', purchases: 'مشتريات', discount: 'خصم يومي'};
const categories = ['مقهى','مخبز','حلاق','صالون','مطعم','مكتبة','محل هدايا','صيدلية','مغسلة','ورشة تطريز','أزياء وإكسسوارات', 'مطاعم ومقاهٍ', 'تجزئة وبقالة', 'صحة ولياقة', 'تجميل وعناية', 'إلكترونيات', 'خدمات محلية'];
const areaCities = {gaza: ['غزة', 31.5017, 34.4668], riyadh: ['الرياض', 24.7136, 46.6753], amman: ['عمّان', 31.9539, 35.9106], cairo: ['القاهرة', 30.0444, 31.2357]};
let state, joinUrl, map, toastTimer, areaDraft;
let setupActive=false, stampMember='', cameraStream=null, cameraFrame=0, cameraGeneration=0;
let page = 'home', setupStep = 1, search = '', simulation = false, previewClaim = false, busy = false;
let demoRadius, audienceChannel = 'card';
let branchMessage = '';

function notify(message) {
  $('#toast').textContent = message;
  if(modal.open){
    let status=modal.querySelector('[data-dialog-status]');
    if(!status){status=document.createElement('p');status.dataset.dialogStatus='';status.className='notice';status.setAttribute('role','status');modal.append(status);}
    status.textContent=message;
  }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('#toast').textContent = ''; }, 4500);
}

const button = (label, action, style = '', glyph = '') => '<button type="button" class="' + style + '" data-action="' + action + '">' + (glyph ? icon(glyph) : '') + label + '</button>';
const badge = (label, kind = '') => '<span class="tag ' + kind + '">' + label + '</span>';
const title = (name, description, extra = '') => '<div class="heading"><div><h1 tabindex="-1">' + name + '</h1><p class="muted">' + description + '</p></div>' + extra + '</div>';
const merchantName = () => esc(state.name || 'نشاطك');
const branchName = () => esc(state.branchName || 'الفرع الرئيسي');
const hasPoint = row => Number.isFinite(row.lat) && Number.isFinite(row.lon);
const configured = () => Boolean(state.name);
const ticketNumber = member => 'RQ-' + String(member.id).slice(0, 8).toUpperCase();
const currentMember = () => state.members[0];
const match = member => member.match?.expires <= Date.now() ? {status: 'expired'} : (member.match || {status: 'none'});
const inside = () => state.members.filter(member => match(member).status === 'in');
const distanceLabel = n => n >= 1000 ? new Intl.NumberFormat('ar', {maximumFractionDigits: 1}).format(n / 1000) + ' كم' : n + ' م';
const options = (values, selected) => Object.entries(values).map(([id, label]) => '<option value="' + id + '"' + (id === selected ? ' selected' : '') + '>' + label + '</option>').join('');

function ticketToken() {
  try { return localStorage.getItem(ticketKey) || ''; }
  catch { return ''; }
}

async function api(path, data) {
  const headers = {Accept: 'application/json'};
  if (join && !preview) headers['X-Ticket-Key'] = ticketToken();
  if (data) headers['Content-Type'] = 'application/json';
  const response = await fetch(path, {headers, method: data ? 'POST' : 'GET', body: data ? JSON.stringify(data) : undefined, cache: 'no-store'});
  if (!response.headers.get('Content-Type')?.includes('application/json')) {
    throw new Error('افتح قُرب في تبويب مستقل وسجّل الدخول بحساب المالك للوصول إلى النسخة الخاصة.');
  }
  const result = await response.json();
  if (!response.ok) {
    const error=new Error(result.error || 'تعذّر الاتصال بقُرب.');error.status=response.status;throw error;
  }
  return result;
}

const ticketApi = data => api('/api/ticket?shop=' + encodeURIComponent(shop) + (preview ? '&preview=1' : ''), data);
async function updateTicket(data) {
  state = await ticketApi(data);
}

async function refresh() {
  state = await api('/api/merchant');
}

async function saveMerchant(action, details) {
  const submit=()=>api('/api/merchant', {...details, action, revision:state.revision});
  try {await submit();}
  catch(error){
    if(error.status!==409) throw error;
    const oldRevision=state.revision;
    await refresh();
    if(state.revision===oldRevision || !['campaign','reward'].includes(action)) throw error;
    await submit();
  }
  await refresh();
}

function openModal(name, body) {
  modal.innerHTML = '<div class="card-head"><h2 id="modal-title">' + name + '</h2><form method="dialog"><button aria-label="إغلاق">×</button></form></div>' + body;
  if (!modal.open) modal.showModal();
}

function navigate(next) {
  stopCamera();
  if(!configured() && next==='home'){page='home';history.replaceState(null,'','/app'+location.search);render();return;}
  if (!Object.hasOwn(nav,next) || (!configured() && !(next==='admin' && state.admin))) return;
  if(setupActive && next!=='admin') return;
  if(next==='admin' && !state.admin) return;
  page = next;
  if(next==='admin') loadAdmin().catch(e=>notify(e.message));
  areaDraft = undefined;
  branchMessage = '';
  search = '';stampMember='';
  history.replaceState(null, '', '#' + next);
  render();
  window.scrollTo(0, 0);
  $('.heading h1')?.focus({preventScroll: true});
}

function mapHtml(editable = false) {
  return '<div class="map-shell' + (editable ? ' editable' : '') + '"><div class="map-window"' +
    (editable ? ' tabindex="0" role="region" aria-label="خريطة اختيار الفرع. حركها بالأسهم واضغط Enter لاختيار المركز."' : ' role="img" aria-label="موقع الفرع ودائرة نصف القطر"') +
    '><div class="map-tiles" aria-hidden="true"></div><div class="map-overlay" aria-hidden="true" hidden><span class="geo-circle"></span><span class="geo-pin"></span></div></div>' +
    '<div class="map-controls"><button type="button" data-map="in" aria-label="تكبير الخريطة">+</button><button type="button" data-map="out" aria-label="تصغير الخريطة">−</button><button type="button" data-map="fit" aria-label="إعادة توسيط الخريطة">' + icon('radar') + '</button></div>' +
    '<div class="map-message notice" role="status" hidden>تعذّر تحميل خريطة الشوارع. يمكنك استخدام موقعك أو إدخال الإحداثيات.</div>' +
    '<a class="geo-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener" dir="ltr">© OpenStreetMap</a></div>' +
    (editable ? '<div class="map-footer"><p class="muted">حرّك الخريطة ثم اضغط على موقع الفرع.</p><button type="button" data-map="centre" form="area">اختر مركز الخريطة</button></div>' : '');
}

function activityFields(values, cta, id) {
  return '<form id="' + id + '" class="form"><label>اسم النشاط<input name="name" maxlength="80" value="' + esc(values.name) + '" placeholder="مثال: دار نسيج" required></label>' +
    '<label>نوع النشاط<input name="category" list="categories" maxlength="80" value="' + esc(values.category) + '" placeholder="اختر أو اكتب نوع نشاطك" required></label><datalist id="categories">' +
    categories.map(value => '<option value="' + esc(value) + '"></option>').join('') + '</datalist>' +
    '<label>اسم الفرع<input name="branchName" maxlength="80" value="' + esc(values.branchName || 'الفرع الرئيسي') + '" required></label><button class="dark">' + cta + '</button></form>';
}
function programFields(values){
  return '<form id="onboard-program" class="form"><label>اسم المكافأة<input name="firstReward" maxlength="80" value="'+esc(values.firstReward||'')+'" placeholder="مثال: كوب قهوة مجاني" required></label><label>عدد الأختام<input name="firstTarget" type="number" min="1" max="100" value="'+esc(values.firstTarget||10)+'" required></label><div class="q-wizard-actions"><button class="dark">متابعة</button>'+button('تخطي الآن','skipReward')+'</div></form>';
}
function logoFields(values){
  const logo=values.logo||values.design?.logo||'';
  const gallery=configured()?'':'<label>تصميم بطاقتك خلال التجربة<select name="chosenTheme">'+QurbCards.themes.map(t=>'<option value="'+t.id+'" '+(suggestedDesign(values).theme===t.id?'selected':'')+'>'+t.label+' · '+t.detail+'</option>').join('')+'</select></label><small>تجربة مجانية ٣٠ يومًا. بعد انتهائها يعود القالب الأساسي ما لم تُفعّل باقة مدفوعة.</small>';
  return '<form id="onboard-logo" class="form">'+gallery+'<label class="q-drop"><span class="q-upload-thumb">'+(logo?'<img src="'+esc(logo)+'" alt="الشعار المختار">':icon('design'))+'</span><strong>ارفع شعار نشاطك</strong><small>PNG أو JPG أو WebP</small><input type="file" name="brandFile" accept="image/png,image/webp,image/jpeg"></label><div class="q-wizard-actions"><button class="dark">متابعة</button>'+button('تخطي الآن','skipLogo')+'</div></form>';
}
function suggestedDesign(v){
  if(configured())return state.design||{};
  const rules=[[/حلاق|صالون|تجميل/,'mirror'],[/مقه|قهو|كوفي/,'dallah'],[/مخب|فرن|حلوي/,'sesame'],[/مطعم|طعام/,'sufra'],[/أزياء|خياط|ملابس/,'loom'],[/رياض|لياق/,'court'],[/بقال|تجزئة/,'olive'],[/مكتب|قرطا/,'ink'],[/صيدل/,'balm'],[/هدايا|ورد/,'jasmin']];
  const t=QurbCards.themes.find(x=>x.id===v.chosenTheme)||QurbCards.themes.find(x=>x.id===params.get('template'))||QurbCards.themes.find(x=>x.id===rules.find(([match])=>match.test(v.category))?.[1]);
  return {theme:t?.id||'atlas',stamp:t?.stamp||'square'};
}
function wizardCard(values){
  const target=Number(values.firstTarget)||10;
  return '<div class="q-wizard-card">'+QurbCards.render({...suggestedDesign(values),logo:values.logo??state.design?.logo??''},{name:values.name||'اسم نشاطك',branch:values.branchName||'الفرع الرئيسي',member:QurbCards.sampleMember,preview:true,model:{name:values.firstReward||'مكافأتك الأولى',total:target,count:0,ready:false,action:'',unit:'أختام'}})+'</div>';
}
function openSetup(){
  stopCamera();setupActive=true;setupStep=1;areaDraft={...state,logo:state.design?.logo||''};
  history.replaceState(null,'','/app?setup=1');render();
}
async function finishSetup(point){
  const v=areaDraft||state;
  if(!v.name||!v.category||!v.branchName) throw new Error('أكمل بيانات النشاط.');
  const data={name:v.name,category:v.category,branchName:v.branchName,lat:point.lat,lon:point.lon,radius:point.radius,logo:v.logo??state.design?.logo??'',startTrial:false};
  if(!configured()){
    const d=suggestedDesign(v);data.initialTheme=d.theme;data.initialStamp=d.stamp;data.startTrial=true;
  }
  if(!configured()&&v.firstReward){data.firstReward=v.firstReward;data.firstTarget=Number(v.firstTarget)}
  await saveMerchant('configure',data);setupActive=false;setupStep=1;areaDraft=undefined;history.replaceState(null,'','/app');navigate('home');notify('تم إعداد نشاطك.');
}

function areaForm(values, setup) {
  const point = hasPoint(values);
  const presets = [100, 250, 500, 1000, 2500];
  return '<div class="location-grid"><section class="card map-card"><div class="card-head"><div><h2>موقع الفرع</h2><p class="muted">الخريطة تبيّن دائرة الاستهداف حول الدبوس.</p></div></div>' + mapHtml(true) + '</section>' +
    '<section class="card"><form class="form" id="area"><div><h2>إعدادات النطاق</h2><p class="muted">حدّد مكان الفرع ثم اضبط نصف القطر.</p></div>' +
    button('استخدم موقعي الحالي', 'branchLocation', '', 'pin') +
    '<p id="branch-status" class="inline-status" role="status">' + esc(branchMessage || (point ? 'تم تحديد نقطة على الخريطة.' : 'اختر موقعًا لحفظ الفرع.')) + '</p>' +
    '<details' + (location.hash === '#coordinates' ? ' open' : '') + '><summary>الإحداثيات أو رابط الخريطة</summary><div class="form details-body"><div class="coordinates">' +
    '<label>خط العرض<input name="lat" dir="ltr" type="number" step="any" min="-90" max="90" value="' + (values.lat ?? '') + '"></label>' +
    '<label>خط الطول<input name="lon" dir="ltr" type="number" step="any" min="-180" max="180" value="' + (values.lon ?? '') + '"></label></div>' +
    '<label>رابط خرائط Google الكامل<input id="map-link" dir="ltr" type="url" placeholder="https://www.google.com/maps/…"></label>' + button('تحديد من الرابط', 'mapLink') +
    '<label>انتقل إلى مدينة<select id="map-city"><option value="">اختر مدينة</option>' + options(Object.fromEntries(Object.entries(areaCities).map(([key, item]) => [key, item[0]]))) + '</select></label></div></details>' +
    '<label>نصف قطر الاستهداف بالمتر<input name="radius" min="50" max="5000" step="1" type="number" value="' + values.radius + '" required></label>' +
    '<div class="actions radius-options" aria-label="أنصاف أقطار مقترحة">' + presets.map(r => button(distanceLabel(r), 'radius:' + r, Number(values.radius) === r ? 'chosen' : '')).join('') + '</div>' +
    '<p class="muted">يُحتسب موقع العميل إذا شاركه من التذكرة خلال آخر 15 دقيقة وسمحت دقته بتحديد القرب.</p>' +
    '<div class="actions form-actions">' + (setup ? button('تخطي الموقع','skipLocation') : '') + '<button class="dark">' + (setup ? 'تفعيل برنامج الولاء' : 'حفظ الموقع والنطاق') + '</button></div></form></section></div>';
}

function onboarding() {
  const v=areaDraft||state;
  const steps=['نشاطك','الهوية','المكافأة','الموقع'];
  const headings=['خلّينا نتعرّف على نشاطك','خلّ بطاقتك تحمل هويتك','ما المكافأة التي تنتظر عميلك؟','خلّ عملاءك أقرب إليك'];
  const descriptions=['الاسم والنوع والفرع هي نقطة البداية. يمكنك تعديلها لاحقًا.','ارفع شعار المتجر، وسنضيفه إلى بطاقة الولاء.','اختر هدية وعدد الأختام اللازمة لاستحقاقها.','أضف موقع الفرع لتفعيل استهداف القرب، أو تخطّ الخطوة.'];
  const form=setupStep===1?activityFields(v,'متابعة','onboard'):setupStep===2?logoFields(v):setupStep===3?(configured()?'<section class="q-existing"><h3>برنامجك الحالي محفوظ</h3><p>يمكنك تعديل أو إضافة مكافآت من لوحة التحكم دون تغيير المكافآت الحالية.</p>'+button('متابعة إلى الموقع','skipReward','dark')+'</section>':programFields(v)):areaForm(v,true);
  return '<main class="q-wizard"><header class="q-wizard-top"><a class="q-brand logo" href="/"><img src="/preview/brand/qurb-mark.svg" width="43" height="43" alt=""><strong>قُرب</strong></a><div class="q-wizard-top-actions">'+(configured()?button('الخروج من الإعداد','leaveSetup'):'<a href="/" class="button">الموقع التعريفي</a>')+'</div></header>'+
  '<div class="q-wizard-grid"><section class="q-wizard-main"><div class="q-wizard-progress"><span>إعداد النشاط</span><strong>'+num(setupStep)+' من '+num(steps.length)+'</strong></div><div class="q-wizard-meter" aria-hidden="true">'+steps.map((_,i)=>'<i class="'+(i<setupStep?'done':'')+'"></i>').join('')+'</div><ol class="q-wizard-steps">'+steps.map((x,i)=>'<li '+(i+1===setupStep?'aria-current="step"':'')+'>'+esc(x)+'</li>').join('')+'</ol>'+
  '<div class="q-wizard-stage" data-step="'+setupStep+'"><div class="heading"><div><h1 tabindex="-1">'+headings[setupStep-1]+'</h1><p>'+descriptions[setupStep-1]+'</p></div></div>'+form+'</div>'+
  '<div class="q-wizard-footer">'+(setupStep>1?button('الخطوة السابقة','setupBack'):'<span>معلومات النشاط الأساسية مطلوبة لإنشاء البطاقة.</span>')+'</div></section>'+
  '<aside class="q-wizard-side"><div class="q-wizard-brand-pattern" aria-hidden="true"><i></i><i></i><i></i></div><div class="q-wizard-side-copy"><span>بطاقتك الرقمية</span><h2>ولاء يبدأ<br>بهويتك.</h2><p>معاينة بطاقتك أثناء الإعداد</p></div><div id="wizard-card">'+wizardCard(v)+'</div></aside></div></main>';
}

function dashboard() {
  const members=state.members || [];
  const rewardRows=members.flatMap(m=>state.rewards.map(r=>({m,r,b:balanceFor(m,r)})));
  const ready=rewardRows.reduce((n,x)=>n+x.b.available+x.b.cut.length,0);
  const readyMembers=new Set(rewardRows.filter(x=>x.b.available||x.b.cut.length).map(x=>x.m.id)).size;
  const near=new Set(rewardRows.filter(({r,b})=>r.kind!=='discount'&&!b.available&&b.count>0&&b.target-b.count<=2).map(x=>x.m.id)).size;
  const visits=members.reduce((n,m)=>n+(m.verifiedVisits||0),0);
  const subscribed=members.filter(m=>m.pushConsent).length;
  const counters=[['إجمالي العملاء',members.length,'people','بطاقات مسجّلة'],['الزيارات المؤكدة',visits,'qr','اعتمدها المتجر'],['مكافآت جاهزة',ready,'gift',readyMembers+' عميل مستحق'],['مشتركو التنبيهات',subscribed,'bell','وافقوا على إشعارات الجوال']];
  const now=new Date(), buckets=Array.from({length:7},(_,i)=>{const d=new Date(now.getTime()-(6-i)*86400000);return {day:new Intl.DateTimeFormat('ar',{weekday:'short',timeZone:region}).format(d),key:dateFormat.format(d),count:0}});
  // The data records signup timestamps, not daily historical visit counts.
  members.forEach(m=>{if(!Number.isFinite(m.joined))return;const v=buckets.find(x=>x.key===dateFormat.format(new Date(m.joined)));if(v)v.count++});
  const peak=Math.max(1,...buckets.map(x=>x.count));
  const bars=buckets.map(x=>'<div class="q-bar-col"><span>'+num(x.count)+'</span><div class="q-bar-track"><i style="--bar:'+Math.max(2,x.count/peak*100)+'%"></i></div><small>'+esc(x.day)+'</small></div>').join('');
  const shortcuts=[['qr','رمز الانضمام','انسخ أو اطبع رمز متجرك','qr'],['stamp','إضافة ختم','امسح بطاقة العميل أو ابحث عنها','qr'],['design','استوديو البطاقة','خصّص هوية الولاء','design'],['campaigns','إنشاء حملة','حدد الرسالة والجمهور','send']];
  return title('نظرة عامة على متجرك','تابع برنامج الولاء، وخلّ كل زيارة تقرّب عملاءك أكثر.',button('تحديث البيانات','refresh'))+
    '<section class="q-welcome"><div class="q-welcome-copy"><span class="q-welcome-label">'+icon('gift')+' فرص الولاء</span><h2>'+ (near?num(near)+' عميل قريب من مكافأته':ready?num(ready)+' مكافأة بانتظار عملائك':'كل زيارة تقرّبك أكثر')+'</h2><p>'+(near?'ذكّر العملاء القريبين من المكافأة وشجّعهم على العودة.':ready?'راجع الاستحقاقات المؤكدة وسهّل استلامها.':'جهّز بطاقتك وشارك رمز الانضمام مع أول عملائك.')+'</p><div class="actions">'+button(near?'فتح الحملات':'رمز الانضمام',near?'nav:campaigns':'nav:qr','primary',near?'send':'qr')+button('تصميم البطاقة','nav:design','q-hero-secondary','design')+'</div></div><div class="q-welcome-art" aria-hidden="true"><i></i><i></i><i></i></div></section>'+
    '<div class="q-kpi-title"><h2>أداء برنامج الولاء</h2><span class="muted">من بيانات متجرك</span></div><div class="stats q-kpis">'+counters.map(([name,count,glyph,note])=>'<article class="card metric"><span class="avatar">'+icon(glyph)+'</span><span>'+name+'</span><strong>'+num(count)+'</strong><small>'+esc(note)+'</small></article>').join('')+'</div>'+
    journeyPanel(members)+'<div class="q-dashboard-grid"><section class="card q-chart"><div class="card-head"><div><h2>انضمام العملاء</h2><p class="muted">عدد البطاقات الجديدة خلال آخر ٧ أيام</p></div><span class="tag">'+num(buckets.reduce((n,x)=>n+x.count,0))+' جديد</span></div><div class="q-bars" aria-label="عدد العملاء الجدد لكل يوم">'+bars+'</div></section>'+
    '<section class="card q-shortcuts"><div class="card-head"><div><h2>وصول سريع</h2><p class="muted">أدواتك اليومية في مكان واحد</p></div></div>'+shortcuts.map(([id,label,detail,glyph])=>'<button class="q-shortcut" type="button" data-action="nav:'+id+'"><span class="avatar">'+icon(glyph)+'</span><span><strong>'+label+'</strong><small>'+detail+'</small></span></button>').join('')+'</section></div>'+
    '<section class="card q-location"><div class="card-head"><div><h2>استهداف القرب</h2><p class="muted">'+(hasPoint(state)?num(inside().length)+' عميل داخل نطاق الفرع حاليًا':'لم يتم تفعيل موقع الفرع بعد')+'</p></div>'+button(hasPoint(state)?'معاينة الجمهور':'تحديد الموقع',hasPoint(state)?'nav:audience':'nav:nearby','', 'pin')+'</div></section>';
}

function demoMembers(radius) {
  function sample(label, metres, accuracy) {
    const status = metres + accuracy <= radius ? 'in' : metres - accuracy > radius ? 'out' : 'edge';
    return [label, {status, metres, accuracy}];
  }
  return [
    sample('مثال ١', 90, 25),
    sample('مثال ٢', 245, 70),
    sample('مثال ٣', 760, 55),
    ['مثال ٤', {status: 'expired'}],
    ['مثال ٥', {status: 'none'}]
  ];
}

function audiencePage() {
  const radius = simulation ? demoRadius ?? state.radius : state.radius;
  const demoPresets = Object.fromEntries([...new Set([50, 100, 250, 500, 1000, 2500, 5000, state.radius])].sort((a, b) => a - b).map(n => [n, distanceLabel(n)]));
  const list = simulation ? demoMembers(radius) : state.members.map(member => [ticketNumber(member), match(member)]);
  const counts = list.reduce((acc, [, item]) => { acc[item.status] = (acc[item.status] || 0) + 1; return acc; }, {});
  return title('الجمهور القريب', 'عاين التذاكر المؤهلة حسب آخر تحقق اختياري من الموقع.', button('تحديث البيانات', 'refresh')) +
    '<div class="actions audience-actions"><div class="segmented" role="group" aria-label="مصدر البيانات"><button data-action="actual" aria-pressed="' + !simulation + '">التذاكر المسجّلة</button>' +
    '<button data-action="simulate" aria-pressed="' + simulation + '">بيانات محاكاة</button></div>' + badge('النطاق ' + distanceLabel(radius)) + '</div>' +
    (simulation ? '<div class="notice sample-banner demo-controls"><p>تذاكر افتراضية بمسافات ثابتة. غيّر نصف القطر لترى أثره على المطابقة.</p><label>نطاق المحاكاة<select id="demo-radius">' +
      options(demoPresets, String(radius)) + '</select></label></div>' : '') +
    '<div class="stats audience-stats">' + [['in', 'داخل النطاق'], ['edge', 'دقة غير كافية'], ['out', 'خارج النطاق'], ['expired', 'يلزم تحقق جديد'], ['none', 'دون موقع']].map(([key, label]) =>
      '<article class="card metric"><span>' + label + '</span><strong>' + (counts[key] || 0) + '</strong></article>').join('') + '</div>' +
    '<div class="grid audience-grid"><section class="card"><div class="card-head"><div><h2>حالة التذاكر</h2><p class="muted">المسافات تقديرية حسب دقة الموقع.</p></div></div>' +
    (list.length ? '<div class="audience-list">' + list.map(([label, item]) => '<div class="row"><span class="avatar">' + icon('pin') + '</span><div><strong>' + esc(label) + '</strong>' +
      (item.metres === undefined ? '' : '<small>' + distanceLabel(item.metres) + ' · دقة ±' + distanceLabel(item.accuracy) + '</small>') + '</div>' + badge(matches[item.status], 'match-' + item.status) + '</div>').join('') + '</div>' :
      '<div class="empty">لا توجد تذاكر بعد. فعّل تذكرة من رمز الفرع أو افتح بيانات المحاكاة.</div>') +
    '</section><section class="card form"><div class="card-head"><div><h2>معاينة حملة قرب</h2><p class="muted">هذه المعاينة لا ترسل أي رسائل.</p></div><span class="avatar">' + icon('send') + '</span></div>' +
    '<label>القناة<select id="audience-channel">' + options(channels, audienceChannel) + '</select></label><p id="channel-note" class="notice">' + channelNotes[audienceChannel] + '</p>' +
    '<div class="preview-message"><strong>مثال للعرض</strong><p>أهلًا من ' + merchantName() + '، خصم على زيارتك اليوم. استخدم الرمز <b dir="ltr">NEAR10</b>.</p></div>' +
    '<p><strong>' + (counts.in || 0) + '</strong> ' + (simulation ? 'تذاكر افتراضية' : 'تذاكر مسجّلة') + ' داخل النطاق. الأهلية الجغرافية مستقلة عن موافقة التواصل.</p>' +
    button('إنشاء مسودة', 'newNearby', 'dark') + '</section></div>' +
    '<details class="card permissions"><summary>حدود الموقع وبيانات الجهاز والقنوات</summary><div class="details-body"><dl>' +
    '<dt>المتصفح</dt><dd>التحقق من الموقع يعمل من صفحة مفتوحة عبر HTTPS بعد الإذن. قد يمنعه المتصفح أو نظام التشغيل أو العرض داخل إطار مضمّن. لا يوجد تتبّع خلفي عند إغلاق التذكرة.</dd>' +
    '<dt>الموقع</dt><dd>يحفظ قُرب المسافة ودقتها ووقت التحقق بدل إحداثيات العميل. تُستبعد النتيجة بعد 15 دقيقة أو بعد تغيير موقع الفرع. يستطيع العميل حذف آخر تحقق.</dd>' +
    '<dt>بيانات الجهاز</dt><dd>يستخدم قُرب مفتاحًا عشوائيًا لحفظ التذكرة في المتصفح. لا يستخرج رقم الهاتف أو جهات الاتصال أو هوية الجهاز أو عنوان IP للتعرّف على العملاء. لا يجري مسحًا لأجهزة Wi‑Fi أو Bluetooth القريبة.</dd>' +
    '<dt>القنوات</dt><dd>واتساب يتطلب ربط رقم العمل وموافقة مستقلة مؤكدة. قناة SMS معاينة فقط. تنبيهات النظام تعمل بإذن المتصفح أثناء فتح الصفحة.</dd>' +
    '</dl></div></details>';
}

function qrPage() {
  return title('رمز الولاء', 'يؤدي الرمز إلى التذكرة الخاصة بفرعك.') + '<div class="grid"><section class="card qr"><div class="logo qr-logo"><span>' + icon('pin') + '</span><div>قُرب</div></div>' +
    '<h2>تذكرة ولاء ' + merchantName() + '</h2><p>' + branchName() + '</p><img src="/api/qr" alt="رمز QR لفتح تذكرة الولاء">' +
    '<div class="actions qr-actions">' + button('نسخ الرابط', 'copy', 'dark') + '<a class="button" href="' + esc(joinUrl) + '" target="_blank" rel="noopener">فتح رابط التذكرة</a>' +
    '<a class="button" href="/api/qr" download="qurb-loyalty.svg">تحميل الرمز</a>' + button('طباعة الرمز', 'print') + '</div></section>' +
    '<section class="card flow-card"><h2>جرّب رحلة العميل</h2><ol><li><strong>امسح الرمز بكاميرا الهاتف</strong><p>أو افتح رابط التذكرة مباشرة.</p></li>' +
    '<li><strong>سجّل الدخول بحساب المالك</strong><p>الرابط يعمل فقط لمن لديه صلاحية لهذه النسخة الخاصة.</p></li>' +
    '<li><strong>اضغط «خذ تذكرة الولاء»</strong><p>ستظهر التذكرة في لوحة الأعضاء. الموقع اختياري بعد إصدارها.</p></li></ol>' +
    '<div class="actions"><a class="button" href="' + esc(joinUrl) + '&amp;preview=1" target="_blank" rel="noopener">معاينة دون تسجيل تذكرة</a>'+button('تصميم البطاقة','nav:design')+button('إعداد مكافأة الأختام','nav:rewards')+'</div></section></div>';
}

function stopCamera(){
  cameraGeneration++;cancelAnimationFrame(cameraFrame);cameraFrame=0;
  cameraStream?.getTracks().forEach(t=>t.stop());cameraStream=null;
}
function findStamp(value){
  const text=String(value).trim();
  const qr=text.match(/^QURB1:([a-f0-9-]{36}):([a-f0-9-]{36})$/i);
  if(qr&&qr[1]!==state.id){notify('هذه البطاقة تخص نشاطًا آخر.');return;}
  const found=state.members.filter(m=>qr?m.id===qr[2]:ticketNumber(m).toUpperCase()===text.toUpperCase());
  if(found.length!==1){notify(found.length?'الرمز مختصر وغير فريد. استخدم رمز QR.':'لم نجد بطاقة تطابق هذا الرمز.');return;}
  stopCamera();stampMember=found[0].id;render();
}
async function openCamera(){
  if(!navigator.mediaDevices?.getUserMedia) {notify('المسح المباشر غير مدعوم في هذا المتصفح. أدخل رمز البطاقة أدناه.');return;}
  stopCamera();const generation=cameraGeneration;
  let detector;
  try{if((await BarcodeDetector.getSupportedFormats()).includes('qr_code'))detector=new BarcodeDetector({formats:['qr_code']})}catch{}
  if(!detector){
    if(!window.jsQR)await new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src='/scan.js';script.onload=resolve;
      script.onerror=()=>reject(Error('تعذّر تحميل قارئ الكاميرا، أدخل رقم البطاقة.'));document.head.append(script);
    });
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
    canvas.width=canvas.height=472;
    detector={detect(video){
      const side=Math.min(video.videoWidth,video.videoHeight);
      ctx.drawImage(video,(video.videoWidth-side)/2,(video.videoHeight-side)/2,side,side,0,0,472,472);
      const hit=window.jsQR(ctx.getImageData(0,0,472,472).data,472,472,{inversionAttempts:'dontInvert'});
      return hit?[{rawValue:hit.data}]:[];
    }};
  }
  if(generation!==cameraGeneration)return;
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
  if(generation!==cameraGeneration||page!=='stamp'){stream.getTracks().forEach(t=>t.stop());return;}
  cameraStream=stream;
  const video=$('#stamp-video');if(!video){stopCamera();return;}
  video.hidden=false;video.srcObject=stream;try{await video.play()}catch{if(generation===cameraGeneration)stopCamera();throw Error('تعذر تشغيل الكاميرا. استخدم رقم البطاقة.')}if(generation!==cameraGeneration)return;
  $('#stamp-camera-empty').hidden=true;$('#stamp-camera-close').hidden=false;

  let last=0;
  const tick=async(time)=>{
    if(cameraGeneration!==generation)return;
    if(time-last>170&&video.readyState>=2){last=time;try{const codes=await detector.detect(video);if(cameraGeneration!==generation)return;const found=codes.find(c=>c.rawValue?.startsWith('QURB1:'));if(found){findStamp(found.rawValue);if(cameraGeneration!==generation)return;}}catch{}}
    if(cameraGeneration===generation)cameraFrame=requestAnimationFrame(tick);
  };
  cameraFrame=requestAnimationFrame(tick);
}
function stampPage(){
  const m=state.members.find(x=>x.id===stampMember);
  return title('المسح والأختام','تحقق من بطاقة العميل ثم سجّل العملية.')+
  '<div class="q-stamp-grid"><section class="card q-scan-panel"><div class="q-camera"><div id="stamp-camera-empty"><div class="q-scan-reticle">'+icon('qr')+'</div><h2>امسح بطاقة العميل</h2><p>الرمز للتعرّف على البطاقة، وليس إثباتًا للشراء.</p>'+button('فتح الكاميرا','cameraOpen','dark')+'</div><video id="stamp-video" muted playsinline hidden></video><button id="stamp-camera-close" type="button" data-action="cameraClose" hidden>إيقاف الكاميرا</button></div><form class="form" id="stamp-search"><label>أو أدخل رمز البطاقة<input id="stamp-code" name="code" dir="ltr" placeholder="RQ-XXXXXXXX" required maxlength="100" autocomplete="off"></label><button class="dark">البحث عن البطاقة</button></form></section>'+
  '<section class="card q-stamp-result">'+(m?'<div class="q-selected"><span class="avatar">'+icon('people')+'</span><div><h2>'+esc(ticketNumber(m))+'</h2><p class="muted">بطاقة مؤكدة لهذا النشاط</p></div></div><div class="q-stamp-metrics"><div><strong>'+num(m.verifiedVisits||0)+'</strong><small>زيارات مؤكدة</small></div><div><strong>'+num(m.purchases||0)+'</strong><small>عمليات شراء</small></div></div><div class="actions">'+button('تأكيد شراء','purchase:'+m.id,'dark','qr')+button('تأكيد زيارة','verifyVisit:'+m.id,'','pin')+'</div>'+memberRewards(m,true):'<div class="q-stamp-empty"><span class="avatar">'+icon('people')+'</span><h2>في انتظار بطاقة</h2><p>ستظهر بيانات العميل ومكافآته هنا بعد البحث أو المسح.</p></div>')+'</section></div>';
}
async function showMemberQR(){
  const response=await fetch('/api/ticket?shop='+encodeURIComponent(shop)+'&qr=1',{headers:{'X-Ticket-Key':ticketToken()},cache:'no-store'});
  if(!response.ok||!response.headers.get('Content-Type')?.includes('image/svg+xml'))throw new Error('تعذر عرض رمز البطاقة.');
  const objectUrl=URL.createObjectURL(await response.blob());
  openModal('بطاقتك لدى الكاشير','<div class="q-member-qr"><img src="'+esc(objectUrl)+'" alt="رمز QR الخاص ببطاقة الولاء"><strong dir="ltr">'+esc(ticketNumber(currentMember()))+'</strong><p>أرِ الرمز للكاشير عند تسجيل الزيارة أو الشراء.</p></div>');
  modal.addEventListener('close',()=>URL.revokeObjectURL(objectUrl),{once:true});
}
window.addEventListener('pagehide',stopCamera);
function memberTable() {
  const list = state.members.filter(member => (ticketNumber(member) + ' ' + (member.name || '')).toLowerCase().includes(search.toLowerCase()));
  if (!list.length) return '<div class="empty">لا توجد تذاكر مطابقة.</div>';
  return '<table><thead><tr><th>التذكرة</th><th>الزيارات</th><th>المشتريات</th><th>حالة النطاق</th><th>المكافآت</th><th>الإجراءات</th></tr></thead><tbody>' +
    list.map(member => '<tr><td><b dir="ltr">' + ticketNumber(member) + '</b></td><td>' + member.visits + '</td><td>' + (member.purchases || 0) + '</td><td>' +
      badge(matches[match(member).status]) + '</td><td>'+memberRewards(member)+'</td><td><div class="actions">' +button('تأكيد زيارة','verifyVisit:'+member.id) + button('تأكيد شراء', 'purchase:' + member.id) + button('إلغاء البطاقة','deleteOther:'+member.id,'danger') + (member.waState==='pending'?button('تأكيد واتساب','verifyWA:'+member.id):'') +
      '</div></td></tr>').join('') + '</tbody></table>';
}

function campaignsPage() {
  return title('الحملات والعروض', 'أنشئ مسودة وحدّد الجمهور والقناة قبل مراجعة النشر.', button('مسودة جديدة', 'new', 'dark', 'send')) + reminderSettings() +
    '<section class="card">' + (state.campaigns.length ? state.campaigns.map(c => '<div class="row"><span class="avatar">' + icon('send') +
      '</span><div><strong>' + esc(c.name) + '</strong><small>' + audiences[c.audience] + ' · ' + channels[c.channel] +
      '</small></div>' + badge(c.status==='published'?'منشورة':c.status==='scheduled'?'مجدولة · '+esc(c.sendDay):'مسودة') + button('عرض', 'campaign:' + esc(c.id)) + '</div>').join('') : '<div class="empty">لا توجد مسودات بعد.</div>') + '</section>';
}

function campaignForm(nearby) {
  openModal('مسودة حملة', '<form class="form" id="campaign"><label>اسم الحملة<input name="name" maxlength="80" required></label>' +
    '<label>الجمهور<select name="audience">' + options(audiences, nearby ? 'nearby' : 'all') + '</select></label><label>القناة<select name="channel">' +
    options(channels, nearby ? $('#audience-channel')?.value : 'card') + '</select></label><label>العرض<textarea name="offer" rows="3" maxlength="240" required></textarea></label>' +
    '<label>رمز العرض (اختياري لإشعار الجوال)<input name="code" maxlength="20"></label><p class="notice">تُحفظ الحملة كمسودة خاصة للمعاينة.</p><button class="dark">حفظ المسودة</button></form>');
}

function campaignPreview(c) {
  const members=state.members.filter(m=>c.channel==='push'?m.pushConsent:c.channel==='card'?m.offers:c.channel==='whatsapp'?m.waState==='verified':true);
  const matching=members.filter(m=>c.audience==='all' || (c.audience==='nearby' && match(m).status==='in') ||
    (c.audience==='birthdays' && m.birthday?.slice(5)===today().slice(5)) ||
    (c.audience==='inactive' && Date.now()-(m.lastVisit||m.joined)>=30*86400000) || (c.audience==='new' && m.joined>=Date.now()-7*86400000) || (c.audience==='returning' && (m.verifiedVisits||0)>=2) || (['nearReward','readyReward'].includes(c.audience) && state.rewards.some(r=>{if(r.kind==='discount')return false;const b=balanceFor(m,r);return c.audience==='readyReward'?b.available>0:b.available===0 && b.count>0 && b.target-b.count<=2;})));
  const countText=c.channel==='sms'?'التذاكر المطابقة حاليًا':'المشتركون المطابقون حاليًا';
  openModal(esc(c.name), '<div class="form"><p>'+audiences[c.audience]+' · '+channels[c.channel]+'</p><div class="preview-message"><strong>'+
    merchantName()+'</strong><p>'+esc(c.offer)+'</p>'+(c.code?'<b dir="ltr">'+esc(c.code)+'</b>':'')+'</div><p>'+countText+' <strong>'+
    num(matching.length)+'</strong></p><p class="notice">'+channelNotes[c.channel]+'</p>'+campaignControls(c)+campaignScheduleControls(c)+'</div>');
}

function rewardPage() {
  return title('المكافآت', 'حدّد ما يظهر في تذكرة العميل بعد تحقق شرط المكافأة.', button('مكافأة جديدة', 'newReward', 'dark', 'gift')) +
    '<section class="card">' + (state.rewards.length ? state.rewards.map(r => '<div class="row"><span class="avatar">' + icon('gift') +
      '</span><div><strong>' + esc(r.name) + '</strong><small>' + rewardKinds[r.kind] + ' · ' +
      (r.kind === 'discount' ? r.target + '% · ' + esc(r.day) : r.target) + '</small></div></div>').join('') : '<p class="empty">أضف مكافأة للزيارات أو المشتريات.</p>') + '</section>';
}

function rewardForm() {
  openModal('مكافأة جديدة', '<form class="form" id="reward"><label>اسم المكافأة<input name="name" maxlength="80" required></label>' +
    '<label>شرط الاستحقاق<select name="kind">' + options(rewardKinds, 'purchases') + '</select></label><label>العدد المطلوب أو نسبة الخصم' +
    '<input type="number" name="target" min="1" max="100" required></label><button class="dark">حفظ المكافأة</button></form>');
}

function merchantLayout(body) {
  const groups=[['مساحة العمل',['home','stamp','members','qr','design','rewards']],['التسويق',['campaigns','audience','nearby','inbox']],['إدارة النشاط',['settings','connections','billing','admin']]];
  const labels={home:'نظرة عامة',stamp:'المسح والأختام',members:'العملاء والأختام',qr:'رمز الانضمام',design:'استوديو البطاقات',rewards:'المكافآت',campaigns:'الحملات والإشعارات',audience:'الجمهور المستهدف',nearby:'مواقع الفروع',inbox:'الوارد',settings:'الإعدادات',connections:'التكاملات',billing:'الاشتراك',admin:'إدارة المنصة'};
  const navButton=id=>'<button type="button" data-action="nav:'+id+'"'+(id===page?' class="active" aria-current="page"':'')+'>'+icon(nav[id][1])+'<span>'+labels[id]+'</span></button>';
  return '<div class="layout q-workspace"><aside class="sidebar"><a class="logo q-brand" href="/"><img src="/preview/brand/qurb-mark.svg" width="43" height="43" alt=""><strong>قُرب</strong></a>'+
    '<div class="shop"><span class="avatar">'+icon('store')+'</span><div><strong>'+merchantName()+'</strong><small>'+branchName()+'</small></div></div>'+
    '<button type="button" class="mobile-menu" aria-expanded="false" aria-controls="merchant-menu" data-action="mobileMenu">القائمة '+icon('home')+'</button><nav id="merchant-menu" class="nav q-group-nav" aria-label="مساحة التاجر">'+groups.map(([label,ids])=>'<div class="q-nav-group"><span class="q-nav-label">'+label+'</span>'+ids.filter(id=>Object.hasOwn(nav,id)&&(id!=='admin'||state.admin)).map(navButton).join('')+'</div>').join('')+'</nav>'+
    '<div class="bottom"><a href="/">'+icon('home')+' الموقع التعريفي</a><a href="/signout-with-chatgpt?return_to=%2F" target="_top">تسجيل الخروج</a></div></aside>'+
    '<main><header class="top"><div class="q-crumb"><small>مساحة العمل</small><span>/</span><strong>'+labels[page]+'</strong></div><div class="head-actions"><button data-action="nav:inbox" aria-label="الإشعارات">'+icon('bell')+' <span id="inbox-count">'+state.notices.filter(n=>!n.seen).length+'</span></button><a class="button" href="'+esc(joinUrl)+'&amp;preview=1" target="_blank" rel="noopener">'+icon('qr')+' معاينة البطاقة</a><div class="q-profile" title="'+merchantName()+'">'+esc((state.name||'قُرب').trim().slice(0,1))+'</div></div></header><div class="content">'+body+'</div></main><nav class="quick-nav" aria-label="وصول سريع">'+[['home','الرئيسية','home'],['members','العملاء','people'],['stamp','المسح','qr'],['campaigns','الحملات','send'],['inbox','الوارد','bell']].map(([id,label,glyph])=>'<button type="button" class="'+(id==='stamp'?'q-dock-main':'q-dock-item')+'" data-action="nav:'+id+'" '+(page===id?'aria-current="page"':'')+'><span class="q-dock-icon">'+icon(glyph)+'</span><span>'+label+'</span></button>').join('')+'</nav></div>';
}

function render() {
  stopCamera();
  map?.destroy();
  map = undefined;
  if (join) { renderTicket(); return; }
  if ((setupActive||!configured()) && !(page==='admin' && state.admin)) {
    app.innerHTML = onboarding();
  } else {
    const pages = {
      design:()=>title('استوديو البطاقات','اختر تصميمًا وجرّب الأختام قبل حفظ بطاقتك.')+QurbCards.editor(state.design,{name:state.name,branch:state.branchName,paid:state.subscription.active!=='free'}),
      inbox:()=>title('مركز الإشعارات','تحديثات العضويات والاشتراك في مساحة النشاط.')+inboxContent(), connections:connectionsPage,billing:billingPage,admin:adminPage,
      home: dashboard, stamp: stampPage, audience: audiencePage, qr: qrPage, campaigns: campaignsPage, rewards: rewardPage,
      nearby: () => title('الموقع والنطاق', 'اضبط موقع فرعك والمسافة المستخدمة في معاينة الجمهور.') + areaForm(areaDraft || state, false),
      settings: () => title('بيانات النشاط', 'اسم النشاط والفرع يظهران في التذكرة.') + '<section class="card setup-form">' + activityFields(state, 'حفظ بيانات النشاط', 'settings') + '</section><section class="card q-location"><h2>إعداد النشاط الإرشادي</h2><p class="muted">حدّث بياناتك وهويتك وموقع الفرع خطوة بخطوة.</p>'+button('فتح خطوات الإعداد','openSetup','dark')+'</section>',
      members: () => title('الأعضاء', 'راجع التذاكر والزيارات والمشتريات.', button('تحديث البيانات', 'refresh')) +
        '<section class="card form"><label>ابحث برقم التذكرة أو الاسم<input id="search" value="' + esc(search) + '" placeholder="RQ-…"></label><div class="table">' + memberTable() + '</div></section>'
    };
    app.innerHTML = merchantLayout(pages[page]());
    if(page==='design'){
      const f=$('#card-design-form'),r=state.rewards.find(x=>x.kind!=='discount');
      const selected=QurbCards.themes.find(t=>t.id===params.get('template'));
      if(selected&&!f.dataset.loaded&&location.search.includes('template=')){
        if(state.subscription.active!=='free'){
          f.elements.theme.value=selected.id;f.elements.stamp.value=selected.stamp||'square';f.elements.color.value='';QurbCards.redraw(f);
        }else notify('هذا التصميم ضمن الباقات المدفوعة.');
        history.replaceState(null,'','/app#design');
      }
      if(r){f.dataset.goal=r.target;f.dataset.count=Math.min(r.target,4);f.dataset.reward=r.name;QurbCards.redraw(f)}
    }
    $('.nav .active')?.scrollIntoView({block: 'nearest', inline: 'nearest'});
  }
  const values = areaDraft || state;
  if ($('.map-shell')) {
    map = QurbMap.mount($('.map-shell'), {point: hasPoint(values) ? values : null, radius: values.radius,
      onPick: $('#area') ? point => setPoint(point, false) : null});
  }
}

function setPoint(point, fit, message = 'تم اختيار موقع الفرع. احفظه لتحديث النطاق.') {
  const form = $('#area');
  if (!form) return;
  form.elements.lat.value = point.lat.toFixed(6);
  form.elements.lon.value = point.lon.toFixed(6);
  branchMessage = message;
  $('#branch-status').textContent = message;
  map?.setPoint(point, fit);
}

function pointFromLink() {
  try {
    const url = new URL($('#map-link').value);
    if (!/^(?:www\.|maps\.)?google\.[a-z.]+$/i.test(url.hostname)) throw Error();
    const pair = [url.searchParams.get('q'), url.searchParams.get('query'),
      url.pathname.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/)?.slice(1).join(','), url.pathname.match(/@(-?[\d.]+,-?[\d.]+)/)?.[1]]
      .find(value => /^-?[\d.]+,\s*-?[\d.]+$/.test(value || ''));
    if (!pair) throw Error();
    const [lat, lon] = pair.split(',').map(Number);
    if (!hasPoint({lat, lon}) || Math.abs(lat) > 90 || Math.abs(lon) > 180) throw Error();
    setPoint({lat, lon}, true);
  } catch {
    const message = 'الصق رابط خرائط Google كاملًا يحتوي على الإحداثيات، أو اختر موقعك مباشرة من الخريطة.';
    $('#branch-status').textContent = message;
    notify(message);
  }
}

function currentLocation() {
  return new Promise((resolve, reject) => {
    const fail = message => reject(new Error(message));
    if (!window.isSecureContext || !navigator.geolocation) {
      fail('الموقع غير متاح في هذه الصفحة. افتح الرابط مباشرة عبر HTTPS في متصفح يدعم تحديد الموقع.');
      return;
    }
    navigator.geolocation.getCurrentPosition(({coords}) => resolve(coords), error => {
      const messages = {1: 'إذن الموقع مرفوض أو محظور. افتح الصفحة في تبويب مستقل وراجع إذن الموقع في المتصفح والجهاز.',
        2: 'تعذّر تحديد موقع الجهاز. تأكد من تفعيل خدمات الموقع.', 3: 'انتهت مهلة تحديد الموقع. جرّب مرة أخرى.'};
      fail(messages[error.code] || 'تعذّر تحديد موقع الجهاز.');
    }, {timeout: 12000, maximumAge: 0, enableHighAccuracy: true});
  });
}

function renderTicket() {
  const member = preview ? (previewClaim ? {id: 'preview1', visits: 1, purchases: 0, match: {status: 'none'}} : null) : currentMember();
  const item = member && match(member);
  const status = item ? matches[item.status] + (item.metres !== undefined ? ' · ' + distanceLabel(item.metres) + ' عن الفرع' : '') : '';
  app.innerHTML = '<main class="join ticket-page"><div class="ticket-wrap">' +
    (preview ? '<p class="notice ticket-note">معاينة للتاجر · دون إنشاء تذكرة أو مشاركة الموقع</p>' : '') +
    '<div class="wallet-bar"><strong>قُرب</strong><span>محفظة الولاء</span></div><div class="wallet-shadow">'+QurbCards.render(state.design,{name:state.name,branch:state.branchName,member,model:walletStamp(member,preview),claimButton:state.configured ? button(preview?'معاينة التذكرة المفعّلة':'خذ تذكرة الولاء',preview?'previewClaim':'claim','primary','qr'):'<p>سيصبح الإصدار متاحًا بعد إعداد الفرع.</p>'})+'</div>' +
    (member ? detachedWallet(member) +
      (preview ? '' : '<section class="card q-client-scan"><h2>رمز البطاقة</h2><p class="muted">استخدمه عند الكاشير.</p>'+button('إظهار رمز المسح','memberQR','dark','qr')+button('حفظ بطاقتي','savePass')+'</section>'+pushPanel()+'<section class="card ticket-section"><h2>تحقّق من قربك</h2><p class="muted">مشاركة اختيارية لمرة واحدة. تُحتسب النتيجة لمدة 15 دقيقة. تذكرتك تعمل دون إذن الموقع.</p>' +
        '<p id="customer-location" class="notice" role="status">' + esc(status) + '</p><div class="actions">' +
        (state.locationEnabled?button('تحقّق من موقعي', 'locate', 'dark', 'pin'):'<span class="muted">لم يحدد النشاط موقع الفرع بعد.</span>') + (item.status !== 'none' ? button('حذف آخر تحقق', 'forgetLocation') : '') + '</div></section>' +
        '<details class="card permissions"><summary>تفضيلات التذكرة</summary><div class="details-body form"><form class="form" id="birthday"><label>تاريخ الميلاد (اختياري)' +
        '<input name="birthday" type="date" max="' + today() + '" value="' + esc(member.birthday || '') + '"></label><button>حفظ التاريخ</button></form>' +
        (member.hasLegacyContact ? button('حذف بيانات التواصل السابقة', 'forgetContact') : '') +
        '<p class="muted">تُحفظ التذكرة وسجل الولاء. استخدم نفس المتصفح لفتحها مجددًا. مسح بيانات المتصفح أو تغيير الجهاز ينشئ تذكرة منفصلة.</p></div></details>'+ticketExtras(member)) :
      preview ? '' : '<p class="muted ticket-note">بالضغط على الزر توافق على حفظ تذكرة الولاء وسجل الزيارات في هذا النشاط. لا يلزم اسم أو رقم هاتف أو مشاركة موقع.</p>') +
    '</div></main>';
}

async function run(buttonOrForm, action) {
  if (busy) return;
  busy = true;
  const control = buttonOrForm?.tagName === 'FORM' ? buttonOrForm.querySelector('button[type="submit"], button:not([type])') : buttonOrForm;
  if (control) control.disabled = true;
  try { await action(); }
  catch (error) { notify(error.message); }
  finally {
    busy = false;
    if (control?.isConnected) control.disabled = false;
  }
}

document.addEventListener('click', event => {
  const control = event.target.closest('[data-action]');
  if (!control || !state) return;
  const [action, value, extra] = control.dataset.action.split(':');
  if(action==='reportCSV'){exportJourney();return;}
  if(action==='mobileMenu'){
    const opened=control.getAttribute('aria-expanded')==='true';
    control.setAttribute('aria-expanded',String(!opened));$('#merchant-menu').classList.toggle('menu-open',!opened);return;
  }
  if(walletAction(control,action,value,extra) || workspaceAction(control,action,value)) return;
  if (action === 'nav') { navigate(value); return; }
  if (action === 'openSetup') {openSetup();return;}
  if (action === 'leaveSetup') {if(!configured())return;setupActive=false;areaDraft=undefined;history.replaceState(null,'','/app');navigate('home');return;}
  if (action === 'skipLogo') {setupStep=3;render();return;}
  if (action === 'skipReward') {if(areaDraft&&!configured()){delete areaDraft.firstReward;delete areaDraft.firstTarget;}setupStep=4;render();return;}
  if (action === 'skipLocation') {run(control,()=>finishSetup({lat:state.lat??null,lon:state.lon??null,radius:state.radius||500}));return;}
  if (action === 'setupBack') {
    if(setupStep>1){setupStep--;render();} return;
  }
  if (action==='cameraOpen'){run(control,openCamera);return;}
  if (action==='cameraClose'){stopCamera();render();return;}
  if(action==='savePass'){run(control,savePass);return;}
  if (action==='memberQR'){run(control,showMemberQR);return;}
  if (action==='stampLookup'){findStamp($('#stamp-code')?.value||'');return;}
  if (action === 'radius') {
    const radius = Number(value);
    $('#area').elements.radius.value = radius;
    map?.setRadius(radius);
    $('.radius-options').querySelectorAll('button').forEach(item => item.classList.toggle('chosen', item === control));
    return;
  }
  if (action === 'mapLink') { pointFromLink(); return; }
  if (action === 'actual' || action === 'simulate') { simulation = action === 'simulate'; render(); return; }
  if (action === 'new' || action === 'newNearby') { campaignForm(action === 'newNearby'); return; }
  if (action === 'campaign') { campaignPreview(state.campaigns.find(c => c.id === value)); return; }
  if (action === 'newReward') { rewardForm(); return; }
  if (action === 'previewClaim') { previewClaim = true; render(); return; }
  if (action === 'print') { window.print(); return; }
  run(control, async () => {
    if (action === 'copy') {
      try { await navigator.clipboard.writeText(joinUrl); notify('تم نسخ رابط التذكرة.'); }
      catch { openModal('رابط التذكرة', '<input dir="ltr" readonly value="' + esc(joinUrl) + '">'); }
    }
    if (action === 'refresh') { await refresh(); render(); notify('تم تحديث البيانات.'); }
    if (action === 'branchLocation' || action === 'locate') {
      const status = $(action === 'branchLocation' ? '#branch-status' : '#customer-location');
      status.textContent = 'جارٍ تحديد الموقع…';
      try {
        const coords = await currentLocation();
        if (action === 'branchLocation' && status.isConnected) {
          setPoint({lat: coords.latitude, lon: coords.longitude}, true, 'تم تحديد موقع جهازك بدقة تقارب ' + distanceLabel(Math.ceil(coords.accuracy)) + '. راجع الدبوس قبل الحفظ.');
        } else if (action === 'locate') {
          await updateTicket({action: 'location', lat: coords.latitude, lon: coords.longitude, accuracy: coords.accuracy});
          render();
        }
      } catch (error) {
        if (status.isConnected) status.textContent = error.message;
      }
    }
    if (action === 'claim') {
      try { if (!ticketToken()) localStorage.setItem(ticketKey, crypto.randomUUID()); }
      catch { throw new Error('لا يمكن حفظ التذكرة في هذا المتصفح. فعّل التخزين وافتح الرابط في تبويب مستقل.'); }
      await updateTicket({action: 'claim', accept: true});
      render();
    }
    if (action === 'forgetLocation' || action === 'forgetContact') {
      await updateTicket({action});
      render();
      notify(action === 'forgetLocation' ? 'تم حذف آخر تحقق.' : 'تم حذف بيانات التواصل.');
    }
  });
});

document.addEventListener('input', ({target}) => {
  if(target.name==='chosenTheme'&&areaDraft){areaDraft.chosenTheme=target.value;$('#wizard-card').innerHTML=wizardCard(areaDraft);}
  if(target.form?.id==='onboard'&&target.name==='name'&&$('#wizard-card')) $('#wizard-card').innerHTML=wizardCard({...areaDraft,name:target.value});
  if (target.id === 'search') { search = target.value; $('.table').innerHTML = memberTable(); }
  if (target.form?.id === 'area' && target.name === 'radius') {
    const radius = Number(target.value);
    if (target.validity.valid && target.value) map?.setRadius(radius);
    $('.radius-options').querySelectorAll('button').forEach(item => item.classList.toggle('chosen', item.dataset.action === 'radius:' + radius));
  }
});

document.addEventListener('change', ({target}) => {
  if(target.id==='select-reward'){selectedReward=target.value;render();return;}
  if (target.id === 'audience-channel') {
    audienceChannel = target.value;
    $('#channel-note').textContent = channelNotes[audienceChannel];
  }
  if (target.id === 'demo-radius') {
    demoRadius = Number(target.value);
    render();
    $('#demo-radius').focus({preventScroll: true});
  }
  if (target.id === 'map-city' && areaCities[target.value]) {
    const [, lat, lon] = areaCities[target.value];
    map?.view({lat, lon}, 12);
    $('#branch-status').textContent = 'تم عرض المدينة. اضغط على موقع الفرع لتحديد الدبوس.';
  }
  if (target.form?.id === 'area' && ['lat', 'lon'].includes(target.name)) {
    const form = target.form;
    if (form.elements.lat.value && form.elements.lon.value && form.elements.lat.validity.valid && form.elements.lon.validity.valid) {
      setPoint({lat: Number(form.elements.lat.value), lon: Number(form.elements.lon.value)}, true);
    } else {
      map?.setPoint(null);
      $('#branch-status').textContent = 'أدخل إحداثيات صالحة أو اختر موقعًا على الخريطة.';
    }
  }
});

document.addEventListener('submit', event => {
  const form = event.target;
  if (!form.id) return;
  event.preventDefault();
  run(form, async () => {
    const fields = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, String(value).trim()]));
    const extraAction=workspaceForm(form,fields);if(extraAction){await extraAction;return;}
    if (form.id === 'onboard' || form.id === 'settings') {
      if (!fields.name || !fields.category || !fields.branchName) throw new Error('أكمل اسم النشاط ونوعه واسم الفرع.');
      if (form.id === 'onboard') {
        areaDraft = {...(areaDraft || state), ...fields};
        setupStep = 2;
        render();
        $('.heading h1').focus();
      } else {
        await saveMerchant('configure', {...statePoint(), ...fields});
        render();
        notify('تم حفظ بيانات النشاط.');
      }
      return;
    }
    if (form.id === 'onboard-logo') {
      if(!areaDraft) throw new Error('أكمل بيانات النشاط أولًا.');
      const file=form.elements.brandFile.files[0];
      areaDraft.logo=file?await QurbCards.readImage(file):areaDraft.logo??state.design?.logo??'';
      setupStep=3;render();$('.heading h1').focus();return;
    }
    if (form.id === 'onboard-program') {
      if(!areaDraft) throw new Error('أكمل بيانات النشاط أولًا.');
      areaDraft={...areaDraft,firstReward:fields.firstReward,firstTarget:Number(fields.firstTarget)};
      setupStep=4;render();$('.heading h1').focus();return;
    }
    if(form.id==='stamp-search'){findStamp(fields.code);return;}
    if (form.id === 'area') {
      if (!fields.lat || !fields.lon) throw new Error('اختر موقع الفرع على الخريطة أو استخدم موقعك الحالي.');
      const {name, category, branchName} = areaDraft || state;
      const wasSetup = setupActive||!configured();
      if(wasSetup){await finishSetup({lat:Number(fields.lat),lon:Number(fields.lon),radius:Number(fields.radius)});return;}
      await saveMerchant('configure', {name, category: category || 'نشاط محلي', branchName: branchName || 'الفرع الرئيسي',
        ...(wasSetup?{firstReward:areaDraft.firstReward,firstTarget:Number(areaDraft.firstTarget),logo:areaDraft?.logo||'',startTrial:params.get('trial')==='1'}:{}),
        lat: Number(fields.lat), lon: Number(fields.lon), radius: Number(fields.radius)});
      areaDraft = undefined;
      branchMessage = '';
      if (wasSetup) navigate('home');
      else render();
      notify(wasSetup ? 'برنامج الولاء جاهز.' : 'تم حفظ الموقع والنطاق.');
      return;
    }
    if (form.id === 'birthday') {
      await updateTicket({action: 'birthday', value: fields.birthday});
      render();
      notify('تم حفظ التفضيلات.');
      return;
    }
    if (form.id === 'reward') fields.target = Number(fields.target);
    await saveMerchant(form.id, fields);
    modal.close();
    navigate(form.id === 'reward' ? 'rewards' : 'campaigns');
    notify(form.id === 'reward' ? 'تم حفظ المكافأة.' : 'تم حفظ المسودة.');
  });
});

const statePoint = () => ({lat: state.lat, lon: state.lon, radius: state.radius});
async function start() {
  app.innerHTML = '<main class="join" role="status">جارٍ تحميل قُرب…</main>';
  try {
    if (join) {
      state = await ticketApi();
      if (!preview && state.configured && currentMember()) await updateTicket({action: 'scan'});
    } else {
      await refresh();
      setupActive=!configured()||params.get('setup')==='1';
      if(setupActive) areaDraft={...state,logo:state.design?.logo||''};
      joinUrl = new URL('/?join=' + state.id, location.href).href;
      const target = location.hash.slice(1);
      if (Object.hasOwn(nav,target) && (target!=='admin'||state.admin)) page=target;
      if(page==='admin') await loadAdmin();
      if(page==='billing' && state.checkoutMode && params.get('checkout')==='return'){
        try{const checked=await api('/api/merchant',{action:'syncCheckout'});await refresh();notify(checkoutMessage(checked.state));history.replaceState(null,'','/app#billing');}
        catch(e){notify(e.message);}
      }
    }
    lastInbox=state.notices?.[0]?.event||'';
    render();
  } catch (error) {
    app.innerHTML = '<main class="join"><section class="card form"><h1>قُرب</h1><p>' + esc(error.message) + '</p><a class="button dark" href="' + esc(location.href) + '">إعادة المحاولة</a>' +
      (!join ? '<a class="button" href="/signin-with-chatgpt?return_to=%2Fapp" target="_top">تسجيل الدخول</a>' : '') + '</section></main>';
  }
}
wireTicketAssets();
start();
