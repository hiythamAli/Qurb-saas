'use client';
import {useEffect,useState} from 'react';
import {WorkspaceShell,number} from '@/components/workspace-shell';
import {Stamp} from '@/features/studio/Artwork';
import {configured} from '@/lib/cloud';
import '../workspace-sections.css';
type Role='مالك'|'مدير'|'كاشير';
type Member={name:string;role:Role;branch:string;seeCustomers:boolean;seeDesign:boolean;redeem:boolean;lastLogin?:string|null};
type PermKey='seeCustomers'|'seeDesign'|'redeem';
type AccessLog={at:number;member:string;change:string};
const permLabels:Record<PermKey,string>={seeCustomers:'مشاهدة قائمة العملاء',seeDesign:'تعديل تصميم البطاقة',redeem:'استبدال المكافآت'};
const accessLogKey='qurb/staff-access-log/v1';
const seed:Member[]=[{name:'صاحب المتجر',role:'مالك',branch:'كل الفروع',seeCustomers:true,seeDesign:true,redeem:true,lastLogin:null}];
const tabs=['الفريق','العمليات','الصلاحيات'] as const;
export default function Staff(){
 const [tab,setTab]=useState<(typeof tabs)[number]>('الفريق');
 const [list,setList]=useState<Member[]>(seed);const [form,setForm]=useState({name:'',role:'كاشير' as Role,branch:'الفرع الرئيسي'});const [msg,setMsg]=useState('');
 const [accessLog,setAccessLog]=useState<AccessLog[]>([]);
 useEffect(()=>{try{const r=localStorage.getItem('qurb/staff/v1');if(r)setList(JSON.parse(r))}catch{}
  try{const r=localStorage.getItem(accessLogKey);if(r)setAccessLog(JSON.parse(r))}catch{}},[]);
 const save=(v:Member[])=>{setList(v);try{localStorage.setItem('qurb/staff/v1',JSON.stringify(v))}catch{}};
 const perm=(i:number,k:PermKey,v:boolean)=>{
  const member=list[i];if(!member||member[k]===v)return;
  save(list.map((x,j)=>j===i?{...x,[k]:v}:x));
  const entry:AccessLog={at:Date.now(),member:member.name,change:(v?'انمنحت صلاحية ':'انلغت صلاحية ')+permLabels[k]};
  const next=[entry,...accessLog].slice(0,100);setAccessLog(next);
  try{localStorage.setItem(accessLogKey,JSON.stringify(next))}catch{}
  setMsg('انسجّل تغيير الوصول بالسجل المحلي: '+member.name+' — '+entry.change+'.');
 };
 const lastLoginLabel=(m:Member)=>m.lastLogin?new Date(m.lastLogin).toLocaleString('ar-EG-u-nu-latn',{dateStyle:'medium',timeStyle:'short'}):'غير مسجّل بعد';
 return <WorkspaceShell active="staff" title="الموظفون والصلاحيات" description="الكاشير بيمسح بس — بدون ما يشوف عملاءك أو يغيّر تصميمك. كل موظف على قد شغله." training={!configured}
  actions={<span className="qs-badge demo">دعوات توضيحية · الربط السحابي لاحقًا</span>}>
  <div className="qs-banner"><Stamp id="shield-check" size={24}/><div><b>بصراحة: الأدوار والصلاحيات هون إعدادات محفوظة على جهازك.</b><p>الدعوة الفعلية بالبريد وفرض الصلاحيات على الخادم بيجوا مع ربط الحسابات، فعمود آخر دخول فاضي لحد ما يتربط تسجيل الدخول. تغييرات الصلاحيات بتنسجّل هلا بسجل وصول محلي على جهازك. أرقام الأداء توضيحية.</p></div></div>
  <div className="qs-tabs" role="group" aria-label="أقسام الموظفين" style={{marginTop:16}}>{tabs.map(t=><button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</div>
  {tab==='الفريق'&&<>
   <div className="qs-list">
    <div className="qs-row" style={{border:0,background:'transparent',padding:'0 16px'}} aria-hidden="true"><div><p><b>الموظف</b></p></div><div style={{minWidth:150}}><p><b>آخر دخول</b></p></div><span style={{minWidth:76}}/></div>
    {list.map((m,i)=><section key={i} className="work-panel qs-row">
    <div style={{flex:1,minWidth:0}}><h3>{m.name}</h3><p>{m.role} · {m.branch}</p><p>أختام اليوم: {number(0)} · مكافآت: {number(0)} · عملاء جدد: {number(0)} <span className="qs-badge demo">توضيحي</span></p></div>
    <div style={{minWidth:150}}><p className="qs-small">آخر دخول</p><p><b>{lastLoginLabel(m)}</b></p>{!m.lastLogin&&<p className="qs-small">بيتعبّى مع ربط الحسابات</p>}</div>
    {m.role!=='مالك'?<button className="work-btn secondary" onClick={()=>save(list.filter((_,j)=>j!==i))}>إزالة</button>:<span style={{minWidth:76}}/>}
   </section>)}</div>
   <section className="work-panel" style={{marginTop:16}}><h2>دعوة موظف</h2>
    <div className="qs-form" style={{marginTop:12}}>
     <label>الاسم<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="اسم الموظف"/></label>
     <label>الدور<select value={form.role} onChange={e=>setForm({...form,role:e.target.value as Role})}><option>كاشير</option><option>مدير</option></select><small>الكاشير: مسح وختم فقط افتراضيًا.</small></label>
     <label>الفرع<input value={form.branch} onChange={e=>setForm({...form,branch:e.target.value})}/></label>
    </div>
    <div className="qs-actions" style={{marginTop:14}}><button className="work-btn primary" disabled={!form.name.trim()} onClick={()=>{save([...list,{...form,seeCustomers:form.role==='مدير',seeDesign:false,redeem:form.role==='مدير',lastLogin:null}]);setForm({...form,name:''});setMsg('انضاف للفريق محليًا. الدعوة الفعلية بعد ربط الحسابات.')}}>إضافة للفريق</button>{msg&&<span className="qs-saved" role="status">{msg}</span>}</div>
   </section></>}
  {tab==='العمليات'&&<section className="work-panel"><h2>آخر عمليات الفريق</h2><p className="qs-muted" style={{marginTop:8}}>لسا ما في عمليات مسجّلة من موظفين. بس يتربط المسح بالحسابات، كل ختم واستبدال بيظهر هون باسم الموظف وفرعه. شوف <a href="/scan-log/">سجل المسح</a>.</p></section>}
  {tab==='الصلاحيات'&&<div className="qs-list">{list.map((m,i)=><section key={i} className="work-panel">
    <h3>{m.name} — {m.role}</h3>
    <div className="qs-checks" style={{marginTop:12}}>
     <label><input type="checkbox" checked={m.seeCustomers} disabled={m.role==='مالك'} onChange={e=>perm(i,'seeCustomers',e.target.checked)}/> يشوف قائمة العملاء</label>
     <label><input type="checkbox" checked={m.seeDesign} disabled={m.role==='مالك'} onChange={e=>perm(i,'seeDesign',e.target.checked)}/> يعدّل تصميم البطاقة</label>
     <label><input type="checkbox" checked={m.redeem} disabled={m.role==='مالك'} onChange={e=>perm(i,'redeem',e.target.checked)}/> يستبدل مكافآت (برمز PIN)</label>
    </div></section>)}
   {msg&&<p className="qs-saved" role="status">{msg}</p>}
   <section className="work-panel">
    <div className="work-panel-head"><div><h2>سجل تغييرات الوصول</h2><p>كل منح أو إلغاء صلاحية من هون بينسجّل محليًا على هذا الجهاز باسم الموظف والوقت. فرض الصلاحيات على الخادم والسجل المركزي بيجوا مع ربط الحسابات.</p></div>
    <span className="qs-badge demo">{number(accessLog.length)} تغيير محلي</span></div>
    {accessLog.length===0?<p className="qs-muted">لسه ما في تغييرات صلاحيات مسجّلة. بدّل أي صلاحية فوق وبيظهر هون فورًا.</p>:
    <div className="qs-list">{accessLog.map((e,i)=><article key={e.at+'-'+i} className="qs-row"><div><h3>{e.member}</h3><p>{e.change}</p><p className="qs-muted">{new Date(e.at).toLocaleString('ar-EG-u-nu-latn',{dateStyle:'medium',timeStyle:'short'})}</p></div><span className="qs-badge demo">مسجّل محليًا</span></article>)}</div>}
    {accessLog.length>0&&<div className="qs-actions" style={{marginTop:14}}><button className="work-btn secondary" onClick={()=>{setAccessLog([]);try{localStorage.removeItem(accessLogKey)}catch{}setMsg('انمسح سجل تغييرات الوصول المحلي.')}}>مسح السجل المحلي</button></div>}
   </section>
  </div>}
 </WorkspaceShell>;
}
