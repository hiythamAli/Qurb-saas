'use client';
import {useEffect,useState} from 'react';
import {WorkspaceShell,number} from '@/components/workspace-shell';
import {Stamp} from '@/features/studio/Artwork';
import {configured,cloud} from '@/lib/cloud';
import {loadRealData} from '@/lib/realdata';
import '../workspace-sections.css';
const tabs=['الاشتراك','المدفوعات والإيصالات','بيانات الفاتورة','إدارة الحساب'] as const;
const plans=[
 {id:'cards',name:'بطاقات الولاء',price:49,desc:'بطاقة على جوال زبونك، أختام ونقاط، إشعارات رجوع، فرع واحد مشمول.',features:['عملاء غير محدودين','بطاقة ولاء على جوال العميل بدون تطبيق','أختام ونقاط ومكافآت وإحالات','إشعارات قرب واسترجاع وتنبيه كثرة الأختام','تحليلات الرجوع','فرع واحد مشمول']},
 {id:'pos',name:'الكاشير + الولاء',price:129,desc:'كل البطاقات + كاشير خفيف من المتصفح بدون ما تشغّل موظف زيادة.',features:['كل مزايا بطاقات الولاء','مسح وختم من متصفح الكاشير','حماية من سرقة الأختام (تهدئة وحد يومي ورمز كاشير)','عروض عند المسح','موظفون وصلاحيات وكاشيرات مرتبطة','فرع واحد مشمول'],hot:true},
];
const countries=['فلسطين','الأردن','مصر','السعودية','الإمارات','قطر','الكويت','عُمان','لبنان','سوريا','العراق','أخرى'];
type Invoice={country:string;email:string;name:string};
export default function Billing(){
 const [tab,setTab]=useState<(typeof tabs)[number]>('الاشتراك');
 const [plan,setPlan]=useState('cards');const [branches,setBranches]=useState(1);const [msg,setMsg]=useState('');
 const [trialEnd,setTrialEnd]=useState('');const [linkMsg,setLinkMsg]=useState('');
 const [invoice,setInvoice]=useState<Invoice>({country:'فلسطين',email:'',name:''});const [invoiceMsg,setInvoiceMsg]=useState('');
 useEffect(()=>{try{
   const r=localStorage.getItem('qurb/billing/v1');
   if(r){const v=JSON.parse(r);setPlan(v.plan||'cards');setBranches(v.branches||1);setTrialEnd(v.trialEnd||'')}
   const iv=localStorage.getItem('qurb/billing/invoice/v1');
   if(iv)setInvoice({country:'فلسطين',email:'',name:'',...JSON.parse(iv)});
 }catch{}},[]);
 const chosen=plans.find(p=>p.id===plan)!;const extra=Math.max(0,branches-1);const total=chosen.price+extra*19;
 const persist=(p=plan,b=branches,t=trialEnd)=>{try{localStorage.setItem('qurb/billing/v1',JSON.stringify({plan:p,branches:b,trialEnd:t}))}catch{}};
 const trialLabel=trialEnd?new Intl.DateTimeFormat('ar-u-nu-latn',{dateStyle:'long'}).format(new Date(trialEnd+'T12:00:00')):'';
 const request=async()=>{
  persist();
  setMsg('جارٍ إرسال طلب الاشتراك…');
  try{
   const rd=await loadRealData().catch(()=>null);
   const sb=await cloud();const {data:{user}}=await sb.auth.getUser();
   if(!user)throw Error('not-signed-in');
   const {error}=await sb.from('subscription_requests').insert({
    merchant_id:rd?.merchantId||null,merchant_name:rd?.merchantName||'متجر قُرب',
    contact:user.email||user.id,plan,branches,amount_minor:total*100,currency:'ILS',
    note:'طلب عبر فواتيري — تفعيل يدوي بعد تأكيد الدفع'});
   if(error)throw Error(error.message);
   setMsg('وصل طلب اشتراكك لإدارة قُرب فعليًا ✅ ادفع عبر رابط فواتيري، وبيتفعّل يدويًا بعد تأكيد الدفع. ما انخصم شي تلقائيًا.');
  }catch(e){
   try{const q=JSON.parse(localStorage.getItem('qurb/subscription-queue/v1')||'[]');q.push({plan,branches,total,at:Date.now()});localStorage.setItem('qurb/subscription-queue/v1',JSON.stringify(q))}catch{}
   setMsg('ما وصل الطلب للخادم هلا ('+((e as Error).message==='not-signed-in'?'لازم تسجّل دخولك أولًا':'صلاحية الإرسال لسه بدها تفعيل من الإدارة')+')، فانحفظ بقائمة انتظار على هذا الجهاز بس — مش طلب مؤكد عند الإدارة بعد.');
  }
 };
 const sendPaymentLink=()=>{
  if(!invoice.email.trim()){setLinkMsg('عبّي «البريد الإلكتروني للفواتير» بتبويب بيانات الفاتورة أولًا، عشان نعرف وين يروح الرابط.');return}
  setLinkMsg(`بصراحة: ما انبعت شي هلا. إرسال رابط الدفع لبريدك (${invoice.email.trim()}) بيشتغل مع ربط بوابة الدفع وفواتيري — لحد وقتها، اطلب الاشتراك من الزر تحت والإدارة بتبعتلك الرابط يدويًا.`);
 };
 const saveInvoice=()=>{
  const email=invoice.email.trim();
  if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){setInvoiceMsg('البريد الإلكتروني شكله مش صحيح — شيّك عليه وجرّب تاني.');return}
  try{localStorage.setItem('qurb/billing/invoice/v1',JSON.stringify({...invoice,email}));
   setInvoiceMsg('انحفظت بيانات الفاتورة على جهازك ✓ بتظهر على فواتيرك بعد ربط الحساب وبوابة الدفع.')}
  catch{setInvoiceMsg('ما قدرنا نحفظ على الجهاز.')}
 };
 return <WorkspaceShell active="billing" title="الاشتراك والفوترة" description="سعر واحد واضح، بدون مفاجآت. الدفع محلي والتفعيل يدوي بعد التأكيد." training={!configured}
  actions={<span className="qs-badge demo">أسعار مقترحة · بانتظار اعتماد صاحب المنصة</span>}>
  <div className="qs-banner"><Stamp id="shield-check" size={24}/><div><b>بصراحة: ما في خصم تلقائي ولا بوابة دفع مربوطة هلا.</b><p>الأسعار المعروضة مقترحة ولسا ما اعتمدها صاحب المنصة نهائيًا. الدفع بيكون برابط فواتيري، والإدارة بتفعّل اشتراكك يدويًا بعد التأكيد، والتجديد التلقائي مطفي.</p></div></div>
  <div className="qs-tabs" role="group" aria-label="أقسام الفوترة" style={{marginTop:16}}>{tabs.map(t=><button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</div>

  {tab==='الاشتراك'&&<>
   <section className="work-panel" style={{marginBottom:16}}><h2>تفاصيل اشتراكك</h2>
    <div className="qs-form" style={{marginTop:12}}>
     <label>باقتك الحالية<input value={`${chosen.name} — ₪${number(chosen.price)} / شهر`} readOnly/></label>
     <label>نهاية الفترة التجريبية<input type="date" value={trialEnd} onChange={e=>{setTrialEnd(e.target.value);persist(plan,branches,e.target.value)}}/>
      <small>{trialLabel?`بتنتهي تجربتك بتاريخ ${trialLabel}.`:'لسا ما تحددت — اختر تاريخ نهاية تجربتك أو اتركها، وبتتأكد فعليًا مع تفعيل حسابك.'} التاريخ هون محفوظ على جهازك بس لحد ربط الحساب.</small></label>
     <label>التجديد التلقائي<input value="مطفي — ما بينخصم شي بدون إذنك" readOnly/>
      <small>قبل انتهاء اشتراكك منذكّرك، وإنت بتقرر تجدد أو لا.</small></label>
     <label>عدد الفروع<input type="number" min={1} max={20} value={branches} onChange={e=>{const b=Math.max(1,Number(e.target.value));setBranches(b);persist(plan,b)}}/>
      <small>الفرع الأول مشمول، كل فرع إضافي ₪{number(19)}/شهر (مقترح).</small></label>
     <label>المجموع الشهري<input value={`₪${number(total)}`} readOnly/></label>
    </div>
    <h3 style={{marginTop:18}}>مزايا اشتراكك — {chosen.name}</h3>
    <ul style={{margin:'10px 0 0',paddingInlineStart:18,lineHeight:2}}>{chosen.features.map(f=><li key={f}>{f}</li>)}</ul>
    <div className="qs-actions" style={{marginTop:16}}>
     <button className="work-btn primary" onClick={request}>طلب الاشتراك عبر فواتيري</button>
     <button className="work-btn secondary" onClick={sendPaymentLink}><Stamp id="credit-card" size={17}/> إرسال رابط الدفع بالبريد الإلكتروني</button>
    </div>
    {msg&&<p className="qs-saved" role="status" style={{marginTop:10}}>{msg}</p>}
    {linkMsg&&<p className="qs-muted" role="status" style={{marginTop:10}}>{linkMsg}</p>}
   </section>

   <div className="qs-cards" style={{gridTemplateColumns:'repeat(auto-fit,minmax(260px,1fr))'}}>
    {plans.map(p=><section key={p.id} className="work-panel qs-card">
     <div className="qs-card-head"><h2>{p.name}</h2>{p.hot&&<span className="qs-badge demo">الأكثر طلبًا</span>}</div>
     <p className="qs-price">₪{number(p.price)}<small style={{fontSize:15}}> / شهر</small></p>
     <p className="qs-muted" style={{marginTop:8}}>{p.desc}</p>
     <ul style={{margin:'12px 0',paddingInlineStart:18,lineHeight:1.9}}>{p.features.map(f=><li key={f}>{f}</li>)}</ul>
     <button className={'work-btn '+(plan===p.id?'primary':'secondary')} onClick={()=>{setPlan(p.id);persist(p.id)}}>{plan===p.id?'باقتك المختارة':'اختيار هاي الباقة'}</button>
    </section>)}
   </div>
  </>}

  {tab==='المدفوعات والإيصالات'&&<section className="work-panel qs-empty">
   <span><Stamp id="receipt" size={32}/></span>
   <h2>لسا ما في مدفوعات</h2>
   <p>ما انخصم منك شي وما في إيصالات بعد — وهاد الطبيعي قبل أول دفع. بعد ما تدفع عبر رابط فواتيري وتأكّد الإدارة الدفع، كل دفعة وإيصالها بيظهروا هون بتاريخهم ومبلغهم وباقتهم.</p>
   <button className="work-btn secondary" onClick={()=>setTab('الاشتراك')}>شوف اشتراكك واطلب الدفع</button>
  </section>}

  {tab==='بيانات الفاتورة'&&<section className="work-panel"><h2>بيانات الفاتورة</h2>
   <p className="qs-muted" style={{marginTop:6}}>هيك بتطلع فواتيرك وإيصالاتك. البيانات بتنحفظ على جهازك هلا، وبتنربط بحسابك مع بوابة الدفع.</p>
   <div className="qs-form" style={{marginTop:14}}>
    <label>بلد الفاتورة<select value={invoice.country} onChange={e=>{setInvoice({...invoice,country:e.target.value});setInvoiceMsg('')}}>
     {countries.map(c=><option key={c} value={c}>{c}</option>)}</select></label>
    <label>البريد الإلكتروني للفواتير<input type="email" dir="ltr" style={{textAlign:'left'}} placeholder="name@mail.com" value={invoice.email}
     onChange={e=>{setInvoice({...invoice,email:e.target.value});setInvoiceMsg('')}}/>
     <small>الفواتير وروابط الدفع بتروح لهالبريد.</small></label>
    <label>الاسم على الفاتورة<input placeholder="اسم النشاط أو اسمك كما بدك يظهر" value={invoice.name}
     onChange={e=>{setInvoice({...invoice,name:e.target.value});setInvoiceMsg('')}}/></label>
   </div>
   <div className="qs-actions" style={{marginTop:16}}>
    <button className="work-btn primary" onClick={saveInvoice}>حفظ بيانات الفاتورة</button>
    {invoiceMsg&&<span className="qs-saved" role="status">{invoiceMsg}</span>}</div>
  </section>}

  {tab==='إدارة الحساب'&&<section className="work-panel"><h2>إدارة الحساب</h2>
   <p className="qs-muted" style={{marginTop:8}}>إلغاء الاشتراك أو طلب استرداد بيتم بالتواصل مع إدارة قُرب هلا، لحد ما يتربط الدفع التلقائي. التجديد التلقائي مطفي، فما في شي بينخصم إذا وقّفت.</p>
   <div className="qs-actions" style={{marginTop:12}}><a className="work-btn secondary" href="/settings/">الإعدادات</a><a className="work-btn secondary" href="/auth/">الملف الشخصي والأمان</a></div></section>}
 </WorkspaceShell>;
}
