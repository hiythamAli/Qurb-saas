'use client';
import {useEffect,useState} from 'react';
import {WorkspaceShell,dateLabel} from '@/components/workspace-shell';
import {Stamp} from '@/features/studio/Artwork';
import {configured} from '@/lib/cloud';
import {read} from '@/lib/local';
import {pending,sync,type Pending,type Station} from '@/lib/queue';
import '../workspace-sections.css';
export default function ScanLog(){
 const [items,setItems]=useState<Pending[]|null>(null);const [station,setStation]=useState<Station|undefined>();const [autoNext,setAutoNext]=useState<boolean|null>(null);
 useEffect(()=>{try{const v=localStorage.getItem('qurb/cashier-auto-next/v1');setAutoNext(v===null?true:v==='1')}catch{setAutoNext(true)}
  let st:Station|undefined;const load=async()=>{try{st=st||await read<Station>('station');setStation(st);if(st&&navigator.onLine)await sync(st);setItems(st?await pending(st):[])}catch{setItems(st?await pending(st).catch(()=>[]):[])}};
  void load();const kick=()=>void load();const vis=()=>{if(document.visibilityState==='visible')kick()};
  window.addEventListener('online',kick);window.addEventListener('focus',kick);document.addEventListener('visibilitychange',vis);const t=setInterval(kick,30000);
  return()=>{window.removeEventListener('online',kick);window.removeEventListener('focus',kick);document.removeEventListener('visibilitychange',vis);clearInterval(t)}},[]);
 return <WorkspaceShell active="scan-log" title="سجل المسح" description="كل عملية مسح وختم واستبدال — وشنو لسه بانتظار المزامنة لما النت يقطع." training={!configured}
  actions={<a className="work-btn secondary" href="/cashier/">فتح الكاشير والمسح</a>}>
  <div className="qs-banner"><Stamp id="shield-check" size={24}/><div><b>بصراحة: السجل هون بيقرأ عمليات هذا الجهاز المعلّقة فعليًا.</b><p>العمليات المُزامنة بتظهر بسجل الخادم بعد ربط الحساب. ما في أسماء أو أرقام عملاء معروضة هون حفاظًا على الخصوصية.</p></div></div>
  <section className="work-panel" style={{marginTop:16}}>
   <div className="work-panel-head"><div><h2>عمليات بانتظار المزامنة</h2><p>{station?'محطة كاشير مربوطة على هذا الجهاز.':'ما في محطة كاشير مربوطة على هذا الجهاز بعد.'}</p></div>
   <span className="qs-badge">{items===null?'جارٍ القراءة…':`${items.length} عملية معلّقة`}</span></div>
   {items!==null&&items.length===0&&<div className="qs-empty"><span><Stamp id="badge-check" size={34}/></span><h2>ما في عمليات معلّقة</h2><p>كل المسحات على هذا الجهاز مُزامنة، أو لسا ما صار مسح. امسح بطاقة عميل من الكاشير وبتظهر عمليته هون لو النت مقطوع.</p><a className="work-btn primary" href="/cashier/">فتح الكاشير</a></div>}
   {items!==null&&items.length>0&&<div className="work-table-wrap"><table className="work-table"><thead><tr><th>العملية</th><th>الوقت</th><th>الحالة</th><th>ملاحظة</th></tr></thead>
    <tbody>{items.map(op=><tr key={op.request_id}><td>{op.action==='redeem'?'استبدال مكافأة':'إضافة ختم'}</td><td>{dateLabel(new Date(op.happened_at).getTime())}</td><td>{op.error?'بدها مراجعة':op.status==='syncing'?'عم تتزامن هلا':'بانتظار المزامنة'}{op.offline?' · سُجّلت بدون نت':''}</td><td>{op.error||(op.attempts?'محاولة '+op.attempts+' · ':'')+'بتتزامن لحالها بس يرجع النت'}</td></tr>)}</tbody></table></div>}
  </section>
  <section className="work-panel" style={{marginTop:16}}><div className="work-panel-head"><div><h2>طريقة المسح على الكاشير</h2><p>مسح البطاقة التالية تلقائيًا: <b>{autoNext===null?'جارٍ القراءة…':autoNext?'مفعّل — الكاميرا بتضل مفتوحة للبطاقة اللي بعدها':'مطفي — الكاميرا بتسكّر بعد كل بطاقة'}</b> (اختيار محفوظ على هذا الجهاز).</p></div><a className="work-btn secondary" href="/cashier/">تغيير من الكاشير</a></div>
   <p>لو الكاميرا ما اشتغلت، الكاشير بيقبل رفع صورة البطاقة لقراءة QR منها، أو إدخال رقم/كود العميل يدويًا — وعمليته بتتسجل هون زي أي مسح.</p></section>
  <section className="work-panel" style={{marginTop:16}}><h2>حماية المسح</h2>
   <div className="qs-privacy" style={{marginTop:12}}>
    <article><b><Stamp id="shield-check" size={19}/> رمز لمرة وحدة</b><p>كل رمز بطاقة بينستخدم مرة وحدة — النسخ والتصوير ما بينفع.</p></article>
    <article><b><Stamp id="timer-reset" size={19}/> تهدئة وحد يومي</b><p>ختمين ورا بعض بسرعة بينرفضوا تلقائيًا.</p></article>
    <article><b><Stamp id="key-round" size={19}/> استبدال برمز PIN</b><p>المكافأة ما بتطلع إلا برمز الموظف.</p></article>
   </div></section>
 </WorkspaceShell>;
}
