'use client';
import {useEffect,useState} from 'react';
import {WorkspaceShell,number} from '@/components/workspace-shell';
import {Stamp} from '@/features/studio/Artwork';
import {configured} from '@/lib/cloud';
import '../workspace-sections.css';
type S={
 // إدارة النشاط
 workFrom:string;workTo:string;workDays:string;branchesCount:number;linkedCashiers:number;cashierPin:boolean;
 // بطاقة العميل
 program:'stamps'|'points'|'balance';goal:number;welcome:number;cooldownHours:number;dailyCap:number;
 combine:boolean;showNumber:boolean;pointsPerVisit:number;pointsReward:number;referral:boolean;referralReward:number;
 invoiceMode:'invoice'|'item'|'amount';amountPerStamp:number;maxStampsPerInvoice:number;invoiceExpiryHours:number;
 // التنبيهات والعروض
 manyStampsAlert:boolean;manyStampsThreshold:number;offersAtScan:boolean;offerCooldownHours:number;
 proximityAlerts:boolean;proximityFrom:string;proximityTo:string;quietFrom:string;quietTo:string;
 // التطبيق والحساب
 statsPeriod:'24h'|'7d'|'30d'|'90d';
};
const defaults:S={
 workFrom:'09:00',workTo:'22:00',workDays:'sat-thu',branchesCount:1,linkedCashiers:1,cashierPin:true,
 program:'stamps',goal:6,welcome:1,cooldownHours:2,dailyCap:2,
 combine:false,showNumber:false,pointsPerVisit:10,pointsReward:100,referral:false,referralReward:1,invoiceMode:'invoice',amountPerStamp:20,maxStampsPerInvoice:5,invoiceExpiryHours:24,
 manyStampsAlert:true,manyStampsThreshold:4,offersAtScan:true,offerCooldownHours:24,
 proximityAlerts:true,proximityFrom:'10:00',proximityTo:'21:00',quietFrom:'22:00',quietTo:'09:00',
 statsPeriod:'24h',
};
export default function Settings(){
 const [s,setS]=useState<S>(defaults);const [msg,setMsg]=useState('');
 useEffect(()=>{try{const r=localStorage.getItem('qurb/settings/v1');if(r){const p=JSON.parse(r);setS({...defaults,...p,statsPeriod:p.statsPeriod||(p.statsDays?`${p.statsDays}d`:'24h')})}}catch{}},[]);
 // كل تغيير بينحفظ فورًا على الجهاز
 const up=<K extends keyof S>(k:K,v:S[K])=>{const next={...s,[k]:v};setS(next);
  try{localStorage.setItem('qurb/settings/v1',JSON.stringify(next));setMsg('انحفظ على الجهاز ✓ تطبيقها على الخادم مع ربط الحساب.')}catch{setMsg('ما قدرنا نحفظ على الجهاز.')}};
 const save=()=>{try{localStorage.setItem('qurb/settings/v1',JSON.stringify(s));setMsg('انحفظت كل الإعدادات على الجهاز. فرضها على الخادم بيتم مع ربط الحساب.')}catch{setMsg('ما قدرنا نحفظ.')}};
 const Group=({title,hint,children}:{title:string;hint:string;children:React.ReactNode})=>
  <section className="work-panel"><h2>{title}</h2><p className="qs-muted" style={{marginTop:4}}>{hint}</p><div style={{marginTop:14}}>{children}</div></section>;
 const Toggle=({label,hint,checked,onChange}:{label:string;hint?:string;checked:boolean;onChange:(v:boolean)=>void})=>
  <label className="qs-switch" style={{display:'flex',justifyContent:'space-between',gap:12,padding:'10px 0',borderTop:'1px solid var(--w-line)'}}>
   <span>{label}{hint&&<small className="qs-muted" style={{display:'block',fontWeight:400}}>{hint}</small>}</span>
   <input type="checkbox" checked={checked} onChange={e=>onChange(e.target.checked)}/><i/></label>;
 return <WorkspaceShell active="settings" title="الإعدادات" description="كل إعدادات نشاطك وبطاقة عميلك وتنبيهاتك وحسابك بمكان واحد — بدون ما تشغّل الكاشير." training={!configured}
  actions={<span className="qs-badge demo">بينحفظ على الجهاز فورًا</span>}>
  <div className="qs-banner"><Stamp id="shield-check" size={24}/><div><b>بصراحة: هاي الإعدادات بتنحفظ على جهازك هلا، وكل مفتاح بتغيّره بينحفظ فورًا.</b><p>فرضها على الخادم (حد الأختام، التهدئة، منع التكرار، أوقات التنبيهات) بيتم مع ربط الحساب — قواعد الحماية الأساسية شغالة أصلًا بمسار الختم.</p></div></div>
  <div className="qs-stack" style={{marginTop:16}}>

   <Group title="إدارة النشاط" hint="ساعات العمل والفروع والموظفون والكاشيرات المرتبطة بنشاطك.">
    <div className="qs-form">
     <label>ساعات العمل — من<input type="time" value={s.workFrom} onChange={e=>up('workFrom',e.target.value)}/></label>
     <label>إلى<input type="time" value={s.workTo} onChange={e=>up('workTo',e.target.value)}/><small>بتظهر للعميل على صفحة التسجيل وبطاقته.</small></label>
     <label>أيام العمل<select value={s.workDays} onChange={e=>up('workDays',e.target.value)}>
      <option value="all">كل أيام الأسبوع</option><option value="sat-thu">السبت – الخميس</option>
      <option value="sun-thu">الأحد – الخميس</option><option value="fri-off">كل الأيام ما عدا الجمعة</option></select></label>
     <label>عدد الفروع<input type="number" min={1} max={20} value={s.branchesCount} onChange={e=>up('branchesCount',Math.max(1,Number(e.target.value)))}/><small>تفاصيل كل فرع من صفحة الفروع.</small></label>
     <label>الكاشيرات المرتبطة<input type="number" min={0} max={50} value={s.linkedCashiers} onChange={e=>up('linkedCashiers',Math.max(0,Number(e.target.value)))}/><small>أجهزة/حسابات كاشير مرتبطة بنشاطك للمسح والختم.</small></label>
    </div>
    <Toggle label="رمز PIN للكاشير" hint="الكاشير بيدخّل رمز قصير قبل الختم — حماية من ختم بدون إذن." checked={s.cashierPin} onChange={v=>up('cashierPin',v)}/>
    <div className="qs-actions" style={{marginTop:12}}>
     <a className="work-btn secondary" href="/branches/">الفروع وساعات العمل</a>
     <a className="work-btn secondary" href="/staff/">الموظفون والصلاحيات</a>
     <a className="work-btn secondary" href="/cashier/">الكاشير والمسح</a></div>
   </Group>

   <Group title="بطاقة العميل" hint="برنامج الولاء وشكل البطاقة بيد العميل: الرقم، التجميع، النقاط، والإحالات.">
    <div className="qs-form">
     <label>برنامج الولاء<select value={s.program} onChange={e=>up('program',e.target.value as S['program'])}>
      <option value="stamps">أختام</option><option value="points">نقاط</option><option value="balance">رصيد مسبق</option></select>
      <small>الرصيد المسبق: العميل بيدفع مقدمًا وبيتابع رصيده.</small></label>
     <label>هدف المكافأة<input type="number" min={2} max={50} value={s.goal} onChange={e=>up('goal',Number(e.target.value))}/><small>أختام لاستبدال المكافأة.</small></label>
     <label>أختام ترحيبية عند التسجيل<input type="number" min={0} max={5} value={s.welcome} onChange={e=>up('welcome',Number(e.target.value))}/></label>
     <label>التهدئة بين ختمين (ساعات)<input type="number" min={0} max={24} value={s.cooldownHours} onChange={e=>up('cooldownHours',Number(e.target.value))}/><small>منع ختمين بوقت قصير — حماية من التلاعب.</small></label>
     <label>حد الأختام اليومي<input type="number" min={1} max={10} value={s.dailyCap} onChange={e=>up('dailyCap',Number(e.target.value))}/></label>
     <label>رقم العميل على البطاقة<select value={s.showNumber?'shown':'hidden'} onChange={e=>up('showNumber',e.target.value==='shown')}>
      <option value="hidden">مخفي</option><option value="shown">ظاهر</option></select>
      <small>المخفي بيحمي خصوصية العميل؛ الظاهر بيسهّل البحث عند الكاشير.</small></label>
     <label>نقاط المكافأة — نقاط كل زيارة<input type="number" min={0} max={1000} value={s.pointsPerVisit} onChange={e=>up('pointsPerVisit',Number(e.target.value))}/></label>
     <label>نقاط استبدال المكافأة<input type="number" min={1} max={100000} value={s.pointsReward} onChange={e=>up('pointsReward',Number(e.target.value))}/>
      <small>يعني العميل بيحتاج {number(s.pointsPerVisit>0?Math.ceil(s.pointsReward/s.pointsPerVisit):0)} زيارة تقريبًا للمكافأة بالنقاط.</small></label>
     <label>مكافأة الإحالة (أختام)<input type="number" min={0} max={5} value={s.referralReward} onChange={e=>up('referralReward',Number(e.target.value))}/><small>للداعي والمدعو عند أول ختم.</small></label>
    </div>
    <div className="qs-form" style={{marginTop:14}}>
     <label>ختم الفاتورة الذاتي<select value={s.invoiceMode} onChange={e=>up('invoiceMode',e.target.value as S['invoiceMode'])}>
      <option value="invoice">ختم واحد لكل فاتورة</option><option value="item">ختم لكل صنف/وجبة</option><option value="amount">ختم لكل مبلغ</option></select>
      <small>QR على الفاتورة، العميل بيمسحه وبيختم لحاله. الكاشير ما بيعمل شي، وكل فاتورة مرة وحدة بس.</small></label>
     {s.invoiceMode==='amount'&&<label>كل كم ₪ ختم؟<input type="number" min={1} max={1000} value={s.amountPerStamp} onChange={e=>up('amountPerStamp',Math.max(1,Number(e.target.value)))}/><small>مثال: فاتورة 60 وكل 20 ختم = 3 أختام.</small></label>}
     <label>أقصى أختام من فاتورة وحدة<input type="number" min={1} max={5} value={s.maxStampsPerInvoice} onChange={e=>up('maxStampsPerInvoice',Math.min(5,Math.max(1,Number(e.target.value))))}/><small>سقف حماية حتى لو الأصناف أو المبلغ كبار.</small></label>
     <label>صلاحية QR الفاتورة (ساعات)<input type="number" min={1} max={72} value={s.invoiceExpiryHours} onChange={e=>up('invoiceExpiryHours',Math.min(72,Math.max(1,Number(e.target.value))))}/><small>بعدها الرمز بيبطل يشتغل، وتصويره ما بينفع.</small></label>
    </div>
    <div style={{marginTop:6}}>
     <Toggle label="تجميع المكافآت" hint="العميل بيقدر يجمّع أكثر من مكافأة ويستبدلهم مرة وحدة، بدل ما تضيع عليه." checked={s.combine} onChange={v=>up('combine',v)}/>
     <Toggle label="الإحالات (ادعُ صاحبك وخد ختم)" hint="رابط دعوة لكل عميل، والمكافأة بعد أول زيارة فعلية للمدعو." checked={s.referral} onChange={v=>up('referral',v)}/>
    </div>
   </Group>

   <Group title="التنبيهات والعروض" hint="متى مننبّه عميلك ومتى منسكت — بدون إزعاج وبدون سبام.">
    <Toggle label="تنبيه كثرة الأختام" hint="لما العميل يقرّب من المكافأة، مننبّهه يرجع يكملها قبل ما ينسى." checked={s.manyStampsAlert} onChange={v=>up('manyStampsAlert',v)}/>
    {s.manyStampsAlert&&<div className="qs-form" style={{margin:'4px 0 8px'}}>
     <label>ننبّهه عند وصوله لـ (أختام)<input type="number" min={1} max={50} value={s.manyStampsThreshold} onChange={e=>up('manyStampsThreshold',Number(e.target.value))}/>
      <small>مثال: {number(s.manyStampsThreshold)} من {number(s.goal)} أختام — «باقي لك شوي على هديتك».</small></label></div>}
    <Toggle label="العروض عند المسح" hint="عرض بيظهر للعميل لحظة الختم عند الكاشير." checked={s.offersAtScan} onChange={v=>up('offersAtScan',v)}/>
    {s.offersAtScan&&<div className="qs-form" style={{margin:'4px 0 8px'}}>
     <label>ما نكرر العرض قبل (ساعات)<select value={s.offerCooldownHours} onChange={e=>up('offerCooldownHours',Number(e.target.value))}>
      <option value={24}>24 ساعة</option><option value={48}>48 ساعة</option><option value={72}>72 ساعة</option><option value={168}>أسبوع</option></select>
      <small>الافتراضي 24 ساعة — نفس العميل ما بيشوف نفس العرض مرتين بيوم واحد.</small></label></div>}
    <Toggle label="تنبيهات القرب" hint="لما العميل يمرّ قرب محلك، تذكير خفيف ببطاقته وأختامه." checked={s.proximityAlerts} onChange={v=>up('proximityAlerts',v)}/>
    {s.proximityAlerts&&<div className="qs-form" style={{margin:'4px 0 8px'}}>
     <label>أوقات تنبيهات القرب — من<input type="time" value={s.proximityFrom} onChange={e=>up('proximityFrom',e.target.value)}/></label>
     <label>إلى<input type="time" value={s.proximityTo} onChange={e=>up('proximityTo',e.target.value)}/><small>خارج هالأوقات ما في تنبيه قرب، حتى لو مرّ جنب المحل.</small></label></div>}
    <div className="qs-form" style={{marginTop:8}}>
     <label>ساعات الهدوء — ممنوع الإرسال من<input type="time" value={s.quietFrom} onChange={e=>up('quietFrom',e.target.value)}/></label>
     <label>إلى<input type="time" value={s.quietTo} onChange={e=>up('quietTo',e.target.value)}/><small>ما منزعج زباينك بالليل، مهما كان التنبيه.</small></label>
    </div>
    <div className="qs-actions" style={{marginTop:12}}><a className="work-btn secondary" href="/notifications/">إعدادات الإشعارات</a><a className="work-btn secondary" href="/automations/">الرسائل التلقائية</a></div>
   </Group>

   <Group title="التطبيق والحساب" hint="فترة الإحصاءات الافتراضية وملفك الشخصي وأمان حسابك.">
    <div className="qs-form">
     <label>فترة الإحصاءات الافتراضية<select value={s.statsPeriod} onChange={e=>up('statsPeriod',e.target.value as S['statsPeriod'])}>
      <option value="24h">آخر 24 ساعة</option><option value="7d">آخر 7 أيام</option>
      <option value="30d">آخر 30 يوم</option><option value="90d">آخر 90 يوم</option></select>
      <small>هيك بتفتح صفحة الإحصاءات كل مرة.</small></label>
    </div>
    <div className="qs-actions" style={{marginTop:12}}>
     <a className="work-btn secondary" href="/profile/">الملف الشخصي والأمان</a>
     <a className="work-btn secondary" href="/billing/">الاشتراك والفوترة</a></div>
   </Group>

   <div className="qs-actions"><button className="work-btn primary" onClick={save}>حفظ الإعدادات</button>{msg&&<span className="qs-saved" role="status">{msg}</span>}</div>
  </div>
 </WorkspaceShell>;
}
