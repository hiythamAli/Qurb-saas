'use client';
import {useEffect,useState} from 'react';
import {WorkspaceShell} from '@/components/workspace-shell';
import {Stamp} from '@/features/studio/Artwork';
import {configured,cloud} from '@/lib/cloud';
import {syncProfileToDevice} from '@/lib/auth-providers';
import '../workspace-sections.css';

type Privacy={showPhoneToStaff:boolean;marketing:boolean;analyticsSharing:boolean;publicStore:boolean};
type Profile={owner:string;email:string;phone:string;store:string;branch:string;lang:'ar'|'en'|'de';privacy:Privacy};
const defaults:Profile={owner:'',email:'',phone:'',store:'',branch:'الفرع الرئيسي',lang:'ar',privacy:{showPhoneToStaff:false,marketing:false,analyticsSharing:false,publicStore:true}};
const menu=[
 {icon:'palette',title:'التصميم',desc:'هوية المتجر وبطاقة الولاء',href:'/design/'},
 {icon:'store',title:'الفروع',desc:'فروعك وساعات عملها ونطاق القرب',href:'/branches/'},
 {icon:'person-standing',title:'الموظفون والصلاحيات',desc:'مين بيشتغل على الكاشير وشو صلاحياته',href:'/staff/'},
 {icon:'shield-check',title:'الإعدادات',desc:'قواعد الأختام والتهدئة وساعات الهدوء',href:'/settings/'},
 {icon:'wallet-cards',title:'الاشتراك والفوترة',desc:'خطتك وفواتيرك وترقية الاشتراك',href:'/billing/'},
];
const privacyRows:{key:keyof Privacy;title:string;desc:string}[]=[
 {key:'showPhoneToStaff',title:'إظهار رقم هاتف العميل للموظفين',desc:'مطفي افتراضيًا — الموظف بيشوف الاسم والرصيد بس.'},
 {key:'marketing',title:'رسائل تسويقية للعملاء',desc:'تفضيل محفوظ هون بس؛ الإرسال الفعلي (Push) لسه مش مربوط.'},
 {key:'analyticsSharing',title:'مشاركة إحصاءات مجهولة لتحسين قُرب',desc:'أرقام مجمّعة بدون أسماء أو أرقام عملاء.'},
 {key:'publicStore',title:'صفحة متجر عامة',desc:'رابط تسجيل العملاء بيشتغل من أي حدا معه الرابط.'},
];
export default function Profile(){
 const [p,setP]=useState<Profile>(defaults),[branches,setBranches]=useState<string[]>(['الفرع الرئيسي']),[msg,setMsg]=useState('');
 useEffect(()=>{try{const r=localStorage.getItem('qurb/profile/v1');if(r){const v=JSON.parse(r);setP({...defaults,...v,privacy:{...defaults.privacy,...(v.privacy||{})}})}
  if(configured){void cloud().then(async c=>{const {data}=await c.auth.getUser();if(data.user){syncProfileToDevice(data.user);const r2=localStorage.getItem('qurb/profile/v1');if(r2){const v=JSON.parse(r2);setP(prev=>({...prev,...v,privacy:{...prev.privacy,...(v.privacy||{})}}))}}}).catch(()=>{})}
  const b=localStorage.getItem('qurb/branches/v1');if(b){const names=(JSON.parse(b) as {name:string}[]).map(x=>x.name).filter(Boolean);if(names.length)setBranches(names)}}catch{}},[]);
 const up=<K extends keyof Profile>(k:K,v:Profile[K])=>{setP(prev=>({...prev,[k]:v}));setMsg('')};
 async function save(){try{localStorage.setItem('qurb/profile/v1',JSON.stringify(p));localStorage.setItem('qurb-lang',p.lang)}catch{setMsg('ما قدرنا نحفظ على الجهاز.');return}
  if(!configured){setMsg('انحفظ على هالجهاز.');return}
  try{const c=await cloud();const {data}=await c.auth.getSession();
   if(!data.session){setMsg('انحفظ على هالجهاز. سجّل دخول عشان يتزامن مع حسابك.');return}
   const {error}=await c.auth.updateUser({data:{full_name:p.owner,phone:p.phone,business_name:p.store,branch:p.branch,lang:p.lang,privacy:p.privacy}});
   setMsg(error?'انحفظ على هالجهاز، بس المزامنة مع الحساب فشلت. حاول مرة ثانية.':'انحفظ وتزامن مع حسابك ✅');
  }catch{setMsg('انحفظ على هالجهاز، بس ما قدرنا نوصل للخادم للمزامنة.')}}
 async function signOut(){
  try{if(configured)await (await cloud()).auth.signOut()}catch{}
  try{['qurb/profile/v1','qurb/real-wallets/v1','qurb/subscription-queue/v1'].forEach(k=>localStorage.removeItem(k))}catch{}
  try{indexedDB.deleteDatabase('qurb-gaza-v1')}catch{}
  location.assign('/auth/')
 }
 return <WorkspaceShell active="profile" title="الملف الشخصي" description="بياناتك وبيانات متجرك — بتتزامن مع حسابك لما تكون مسجّل دخول." training={!configured}
  actions={<button className="work-btn primary" onClick={save}><Stamp id="check" size={19}/> حفظ الملف</button>}>
  <div className="qs-banner"><Stamp id="shield-check" size={24}/><div><b>المزامنة:</b><p>الحفظ بيخزن على جهازك وبيزامن اسمك وهاتفك واسم متجرك مع حسابك إذا مسجّل دخول. تغيير إيميل الدخول وكلمة السر من صفحة الحساب.</p></div></div>
  <div className="qs-stack" style={{marginTop:16}}>
   <section className="work-panel"><div className="work-panel-head"><div><h2>بيانات صاحب المتجر</h2><p>اسمك ووسيلة التواصل معك.</p></div><span className="work-panel-icon"><Stamp id="person-standing"/></span></div>
    <div className="qs-form">
     <label>اسم صاحب المتجر<input value={p.owner} onChange={e=>up('owner',e.target.value)} placeholder="اسمك الكامل" autoComplete="name"/></label>
     <label>البريد الإلكتروني<input type="email" dir="ltr" value={p.email} onChange={e=>up('email',e.target.value)} placeholder="you@shop.ps" autoComplete="email"/><small>للتواصل والعرض هون — تغيير إيميل الدخول من صفحة الحساب.</small></label>
     <label>رقم الهاتف<input type="tel" dir="ltr" value={p.phone} onChange={e=>up('phone',e.target.value)} placeholder="0599 000 000" autoComplete="tel" inputMode="tel"/></label>
    </div></section>
   <section className="work-panel"><div className="work-panel-head"><div><h2>المتجر واللغة</h2><p>وين بتشتغل عادةً وبأي لغة بتفضّل التطبيق.</p></div><span className="work-panel-icon"><Stamp id="store"/></span></div>
    <div className="qs-form">
     <label>اسم المتجر<input value={p.store} onChange={e=>up('store',e.target.value)} placeholder="مخبز الحارة"/></label>
     <label>فرع العمل<select value={p.branch} onChange={e=>up('branch',e.target.value)}>{branches.map(b=><option key={b} value={b}>{b}</option>)}</select><small>الفروع بتتعدّل من صفحة الفروع.</small></label>
     <label>لغة التطبيق<select value={p.lang} onChange={e=>up('lang',e.target.value as Profile['lang'])}><option value="ar">العربية</option><option value="en">English</option><option value="de">Deutsch</option></select><small>اختيار محفوظ على الجهاز؛ ترجمة كل الشاشات لسه قيد التجهيز.</small></label>
    </div></section>
   <section className="work-panel"><div className="work-panel-head"><div><h2>الحساب والأمان</h2><p>بيانات الدخول بتتغيّر من صفحة الحساب، مش من هون.</p></div><span className="work-panel-icon"><Stamp id="key-round"/></span></div>
    <div className="qs-actions"><a className="work-btn secondary" href="/auth/">تغيير البريد الإلكتروني</a><a className="work-btn secondary" href="/auth/">تغيير كلمة السر</a><button className="work-btn secondary" onClick={()=>void signOut()}>تسجيل الخروج ومسح بيانات هالجهاز</button></div></section>
   <section className="work-panel"><div className="work-panel-head"><div><h2>تفضيلات الخصوصية</h2><p>إنت بتقرر شو بينشاف وشو بينبعت.</p></div><span className="work-panel-icon"><Stamp id="shield-check"/></span></div>
    <div className="qs-stack">{privacyRows.map(r=><div className="qs-row" key={r.key}><div><h3>{r.title}</h3><p>{r.desc}</p></div>
     <label className="qs-switch"><input type="checkbox" checked={p.privacy[r.key]} onChange={e=>up('privacy',{...p.privacy,[r.key]:e.target.checked})}/><i/>{p.privacy[r.key]?'مفعّل':'مطفي'}</label></div>)}</div></section>
   <section className="work-panel"><div className="work-panel-head"><div><h2>أقسام متجرك</h2><p>روابط سريعة لإدارة شغلك.</p></div></div>
    {menu.map(m=><a className="work-action-row" key={m.href} href={m.href}><span className="work-action-icon"><Stamp id={m.icon}/></span><span><strong>{m.title}</strong><small>{m.desc}</small></span><span aria-hidden>‹</span></a>)}</section>
   {msg&&<p className="qs-saved" role="status">{msg}</p>}
  </div>
 </WorkspaceShell>;
}
