'use client';
import {useEffect,useState} from 'react';
import {WorkspaceShell} from '@/components/workspace-shell';
import {Stamp} from '@/features/studio/Artwork';
import {configured} from '@/lib/cloud';
import '../workspace-sections.css';
type Branch={name:string;area:string;hours:string;radius:number;proximity:boolean};
const seed:Branch[]=[{name:'الفرع الرئيسي',area:'غزة — الرمال',hours:'09:00–22:00',radius:150,proximity:true}];
const slugify=(v:string)=>v.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,48);
const escapeHtml=(v:string)=>v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c] as string));
export default function Branches(){
 const [list,setList]=useState<Branch[]>(seed);const [form,setForm]=useState({name:'',area:'',hours:'09:00–22:00'});const [msg,setMsg]=useState('');
 const [editIndex,setEditIndex]=useState(-1);const [editForm,setEditForm]=useState<Branch|null>(null);
 const [qrIndex,setQrIndex]=useState(-1);const [qrImg,setQrImg]=useState('');const [qrLink,setQrLink]=useState('');
 useEffect(()=>{try{const r=localStorage.getItem('qurb/branches/v1');if(r)setList(JSON.parse(r))}catch{}},[]);
 const save=(v:Branch[])=>{setList(v);try{localStorage.setItem('qurb/branches/v1',JSON.stringify(v))}catch{}};
 const branchLink=(b:Branch)=>{
  let store='';try{store=slugify(JSON.parse(localStorage.getItem('qurb/profile/v1')||'{}').store||'')}catch{}
  const params=new URLSearchParams();if(store)params.set('store',store);params.set('branch',b.name);
  return location.origin+'/wallet/?'+params.toString();
 };
 async function showQr(i:number){
  if(qrIndex===i){setQrIndex(-1);setQrImg('');return}
  const link=branchLink(list[i]);setQrIndex(i);setQrLink(link);setQrImg('');
  try{const m=await import('qrcode');setQrImg(await m.default.toDataURL(link,{width:560,margin:2,color:{dark:'#123d2e',light:'#ffffff'}}))}
  catch{setMsg('ما قدرنا نولّد QR الفرع هلا — جرّب مرة ثانية.')}
 }
 async function saveQrPng(i:number){
  try{const m=await import('qrcode');const d=await m.default.toDataURL(branchLink(list[i]),{width:1024,margin:2,color:{dark:'#123d2e',light:'#ffffff'}});
   const a=document.createElement('a');a.href=d;a.download='qurb-branch-qr-'+(slugify(list[i].name)||('branch-'+(i+1)))+'.png';a.click();
   setMsg('نزلت صورة QR «'+list[i].name+'» بجودة عالية — جاهزة للطباعة عند الكاشير.')}
  catch{setMsg('ما قدرنا نجهّز صورة QR، جرّب الطباعة.')}
 }
 async function printQr(i:number){
  const b=list[i];
  try{const m=await import('qrcode');const d=await m.default.toDataURL(branchLink(b),{width:1024,margin:2,color:{dark:'#123d2e',light:'#ffffff'}});
   const w=window.open('','_blank','width=640,height=800');
   if(!w){setMsg('المتصفح منع نافذة الطباعة — اسمح بالنوافذ المنبثقة أو احفظ الصورة واطبعها.');return}
   w.document.write('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>QR '+escapeHtml(b.name)+'</title>'
    +'<style>body{font-family:system-ui,sans-serif;text-align:center;color:#123d2e;padding:40px 24px}h1{margin:0 0 6px;font-size:30px}p{color:#31594d;margin:4px 0 22px}img{width:340px;height:340px;border:10px solid #d7f0a5;border-radius:24px}small{display:block;margin-top:18px;color:#647367;word-break:break-all}</style></head><body>'
    +'<h1>'+escapeHtml(b.name)+'</h1><p>امسح الرمز وانضم لبطاقة الولاء وخد أول ختم</p>'
    +'<img src="'+d+'" alt="QR تسجيل الفرع"><small dir="ltr">'+escapeHtml(branchLink(b))+'</small>'
    +'<script>window.onload=function(){window.print()}<\/script></body></html>');
   w.document.close();setMsg('انفتحت صفحة طباعة QR «'+b.name+'».')}
  catch{setMsg('ما قدرنا نجهّز الطباعة، جرّب حفظ الصورة.')}
 }
 const startEdit=(i:number)=>{setEditIndex(i);setEditForm({...list[i]});setMsg('')};
 const saveEdit=()=>{if(editIndex<0||!editForm||!editForm.name.trim())return;
  save(list.map((x,j)=>j===editIndex?{...editForm,name:editForm.name.trim(),area:editForm.area.trim(),hours:editForm.hours.trim()||x.hours,radius:Math.max(50,Math.min(500,editForm.radius||150))}:x));
  if(qrIndex===editIndex){setQrIndex(-1);setQrImg('')}
  setMsg('انحفظ تعديل «'+editForm.name.trim()+'» على الجهاز.');setEditIndex(-1);setEditForm(null)};
 return <WorkspaceShell active="branches" title="الفروع" description="كل فرع له ساعات عمله ونطاق قرب و QR تسجيل خاص — والبطاقة وحدة لكل فروعك." training={!configured}
  actions={<span className="qs-badge demo">محفوظ على الجهاز · الربط السحابي لاحقًا</span>}>
  <div className="qs-banner"><Stamp id="shield-check" size={24}/><div><b>بصراحة: الفروع هون إعدادات محفوظة على جهازك.</b><p>ربطها بحساب المتجر وتنبيهات القرب الفعلية بيجي مع ربط الخادم. QR كل فرع بينولّد هلا من رابط تسجيل بيحمل اسم الفرع، وتسجيل العميل على فرع بعينه فعليًا بيتم مع ربط الحساب. الأسعار المقترحة للفرع الإضافي بيحددها صاحب المنصة.</p></div></div>
  <div className="qs-list" style={{marginTop:16}}>{list.map((b,i)=><section key={i} className="work-panel">
   <div className="qs-row" style={{border:0,padding:0,background:'transparent'}}>
   <div><h3>{b.name}</h3><p>📍 {b.area} · ساعات العمل {b.hours}</p><p>تنبيه القرب: {b.proximity?`مفعّل ضمن ${b.radius} متر`:'موقوف'} — الحساب على جهاز العميل، ما بتشوف موقعه.</p></div>
   <div className="qs-actions">
    <label className="qs-switch"><input type="checkbox" checked={b.proximity} onChange={e=>save(list.map((x,j)=>j===i?{...x,proximity:e.target.checked}:x))}/><i/>القرب</label>
    <input aria-label="نطاق القرب بالمتر" type="number" min={50} max={500} step={25} value={b.radius} onChange={e=>save(list.map((x,j)=>j===i?{...x,radius:Number(e.target.value)}:x))} style={{width:90}}/>
    <button className="work-btn secondary" aria-pressed={editIndex===i} onClick={()=>editIndex===i?(setEditIndex(-1),setEditForm(null)):startEdit(i)}>تعديل الفرع</button>
    <button className="work-btn secondary" aria-pressed={qrIndex===i} onClick={()=>showQr(i)}>QR الفرع</button>
    {i>0&&<button className="work-btn secondary" onClick={()=>{save(list.filter((_,j)=>j!==i));setEditIndex(-1);setEditForm(null);setQrIndex(-1);setQrImg('')}}>حذف</button>}
   </div></div>
   {editIndex===i&&editForm&&<div style={{marginTop:16,borderTop:'1px solid var(--w-line)',paddingTop:16}}>
    <h3>تعديل «{b.name}»</h3>
    <div className="qs-form" style={{marginTop:12}}>
     <label>اسم الفرع<input value={editForm.name} maxLength={50} onChange={e=>setEditForm({...editForm,name:e.target.value})}/></label>
     <label>المدينة / المنطقة<input value={editForm.area} maxLength={60} onChange={e=>setEditForm({...editForm,area:e.target.value})} placeholder="غزة — الرمال"/></label>
     <label>ساعات العمل<input value={editForm.hours} maxLength={30} onChange={e=>setEditForm({...editForm,hours:e.target.value})}/><small>بتتحكم بساعات إرسال الإشعارات.</small></label>
     <label>نطاق القرب بالمتر<input type="number" min={50} max={500} step={25} value={editForm.radius} onChange={e=>setEditForm({...editForm,radius:Number(e.target.value)})}/></label>
    </div>
    <div className="qs-actions" style={{marginTop:14,alignItems:'center'}}>
     <label className="qs-switch"><input type="checkbox" checked={editForm.proximity} onChange={e=>setEditForm({...editForm,proximity:e.target.checked})}/><i/>تنبيه القرب</label>
     <button className="work-btn primary" disabled={!editForm.name.trim()} onClick={saveEdit}>حفظ التعديل</button>
     <button className="work-btn secondary" onClick={()=>{setEditIndex(-1);setEditForm(null)}}>إلغاء</button>
    </div>
    <p className="qs-small" style={{marginTop:8}}>تغيير اسم الفرع بيغيّر رابط QR تبعه — اطبع QR جديد بعد التعديل.</p>
   </div>}
   {qrIndex===i&&<div style={{marginTop:16,borderTop:'1px solid var(--w-line)',paddingTop:16,display:'grid',justifyItems:'center',gap:10,textAlign:'center'}}>
    <h3>QR تسجيل «{b.name}»</h3>
    {qrImg?<img src={qrImg} alt={'رمز QR لتسجيل عملاء '+b.name} width={220} height={220} style={{border:'8px solid #d7f0a5',borderRadius:20,background:'#fff'}}/>
     :<p className="qs-muted">عم نولّد الرمز…</p>}
    <p className="qs-muted">امسح الرمز وانضم لبطاقة الولاء وخد أول ختم{b.area?' — '+b.area:''}</p>
    <small dir="ltr" style={{wordBreak:'break-all',color:'var(--w-muted)'}}>{qrLink}</small>
    <div className="qs-actions">
     <button className="work-btn primary" onClick={()=>printQr(i)}>طباعة QR الفرع</button>
     <button className="work-btn secondary" onClick={()=>saveQrPng(i)}>حفظ صورة PNG</button>
    </div>
    <p className="qs-small">الرابط بيحمل اسم الفرع، وربط تسجيل العميل بهالفرع فعليًا مع ربط حساب المتجر.</p>
   </div>}
  </section>)}</div>
  {msg&&<p className="qs-saved" role="status" style={{marginTop:12}}>{msg}</p>}
  <section className="work-panel" style={{marginTop:16}}><h2>إضافة فرع</h2>
   <div className="qs-form" style={{marginTop:12}}>
    <label>اسم الفرع<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="فرع خان يونس"/></label>
    <label>المدينة / المنطقة<input value={form.area} onChange={e=>setForm({...form,area:e.target.value})} placeholder="خان يونس — البلد"/></label>
    <label>ساعات العمل<input value={form.hours} onChange={e=>setForm({...form,hours:e.target.value})}/><small>بتتحكم بساعات إرسال الإشعارات.</small></label>
   </div>
   <div className="qs-actions" style={{marginTop:14}}><button className="work-btn primary" disabled={!form.name.trim()} onClick={()=>{save([...list,{...form,radius:150,proximity:true}]);setForm({name:'',area:'',hours:'09:00–22:00'});setMsg('انضاف الفرع وانحفظ على الجهاز. افتح QR الفرع لطباعته.')}}>إضافة الفرع</button></div>
  </section>
 </WorkspaceShell>;
}
