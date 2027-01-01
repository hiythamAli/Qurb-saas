'use client';
import {toCsv} from '@/lib/csv';
import {useEffect,useMemo,useState} from 'react';
import {motion} from 'framer-motion';
import {WorkspaceShell,number,dateLabel,eventTitle,eventIcon} from '@/components/workspace-shell';
import {Stamp} from '@/features/studio/Artwork';
import {demoEntries,members,balance} from '@/lib/demo';
import {configured} from '@/lib/cloud';
import {service} from '@/lib/service';
import {rules,type Entry} from '@/features/loyalty/core';
import '../workspace-sections.css';
type DayHours={enabled:boolean;allDay:boolean;open:string;close:string};
const dayNames=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const dayOrder=[6,0,1,2,3,4,5];
const defaultHours=():Record<number,DayHours>=>Object.fromEntries(dayOrder.map(d=>[d,{enabled:d!==5,allDay:false,open:'09:00',close:'22:00'}]));


type Shop={name:string;id:string;slug?:string};
const periods=[{value:1,label:'اليوم'},{value:7,label:'7 أيام'},{value:30,label:'30 يومًا'},{value:90,label:'3 أشهر'},{value:365,label:'سنة'}];
const ease=[.22,1,.36,1] as const;
const slugify=(v:string)=>v.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,48);
export default function Dashboard(){
 const [rows,setRows]=useState<Entry[]>([]),[days,setDays]=useState(30),[shops,setShops]=useState<Shop[]>([]),[msg,message]=useState(''),[loading,setLoading]=useState(true),[now,setNow]=useState(0),[saving,setSaving]=useState(false),[slug,setSlug]=useState('');
 useEffect(()=>{let alive=true;setNow(Date.now());async function load(){try{if(configured){const data=await service('bootstrap');if(alive)setShops(data.merchants||[])}else{const entries=await demoEntries();if(alive){setRows(entries);setNow(Date.now())}}}catch(e){if(alive)message((e as Error).message)}finally{if(alive)setLoading(false)}}void load();return()=>{alive=false}},[]);
 const [hours,setHours]=useState<Record<number,DayHours>>(defaultHours),[hoursSet,setHoursSet]=useState(false),[hoursOpen,setHoursOpen]=useState(false),[selDay,setSelDay]=useState(()=>new Date().getDay()),[qr,setQr]=useState(''),[enroll,setEnroll]=useState(''),[qrMsg,setQrMsg]=useState('');
 const [manualSteps,setManualSteps]=useState<Record<string,boolean>>({}),[localSteps,setLocalSteps]=useState({card:false,notification:false});
 useEffect(()=>{try{setManualSteps(JSON.parse(localStorage.getItem('qurb/first-steps/v1')||'{}'));
  setLocalSteps({card:!!(localStorage.getItem('qurb/onboarding/v1')||localStorage.getItem('qurb/design/v1')),
   notification:!!(localStorage.getItem('qurb/notification-settings/v1')||localStorage.getItem('qurb/notification-templates/v1'))})}catch{}},[]);
 function markStep(key:string,done:boolean){setManualSteps(prev=>{const next={...prev,[key]:done};try{localStorage.setItem('qurb/first-steps/v1',JSON.stringify(next))}catch{}return next})}
 useEffect(()=>{try{const r=localStorage.getItem('qurb/opening-hours/v1');if(r){setHours({...defaultHours(),...JSON.parse(r)});setHoursSet(true)}else setHoursOpen(true)}catch{}},[]);
 useEffect(()=>{let store='';try{store=slugify(JSON.parse(localStorage.getItem('qurb/profile/v1')||'{}').store||'')}catch{}const shop=shops[0];const params=new URLSearchParams();if(shop?.slug||store)params.set('store',shop?.slug||store);if(shop?.id)params.set('merchant_id',shop.id);const link=location.origin+'/wallet/'+(params.toString()?'?'+params.toString():'');setEnroll(link);let alive=true;import('qrcode').then(m=>m.default.toDataURL(link,{width:560,margin:2,color:{dark:'#123d2e',light:'#ffffff'}})).then(d=>{if(alive)setQr(d)}).catch(()=>{});return()=>{alive=false}},[shops]);
 const todayHours=hours[new Date().getDay()];
 const hoursLabel=(h?:DayHours)=>!h||!h.enabled?'مغلق اليوم':h.allDay?'مفتوح 24 ساعة':'من '+h.open+' إلى '+h.close;
 function saveHours(){try{localStorage.setItem('qurb/opening-hours/v1',JSON.stringify(hours));setHoursSet(true);setHoursOpen(false);setQrMsg('انحفظت ساعات العمل على هذا الجهاز (localStorage).')}catch{setQrMsg('ما قدرنا نحفظ ساعات العمل على الجهاز.')}}
 async function copyLink(){try{await navigator.clipboard.writeText(enroll);markStep('qr',true);setQrMsg('اننسخ رابط التسجيل.')}catch{setQrMsg('انسخ الرابط يدويًا: '+enroll)}}
 async function shareLink(){if(navigator.share){try{await navigator.share({title:'بطاقة ولاء متجرنا — قُرب',text:'سجّل بطاقة الولاء تبعتك من هون:',url:enroll});markStep('qr',true)}catch{}}else void copyLink()}
 async function savePng(){try{const m=await import('qrcode');const d=await m.default.toDataURL(enroll,{width:1024,margin:2,color:{dark:'#123d2e',light:'#ffffff'}});const a=document.createElement('a');a.href=d;a.download='qurb-qr-stand.png';a.click();markStep('qr',true);setQrMsg('نزلت صورة QR بجودة عالية.')}catch{setQrMsg('ما قدرنا نجهّز الصورة، جرّب الطباعة.')}}
 function printStand(pdf:boolean){markStep('qr',true);setQrMsg(pdf?'من نافذة الطباعة اختر «حفظ كـ PDF».':'');setTimeout(()=>window.print(),60)}

 const recent=useMemo(()=>rows.filter(r=>r.at>=now-days*86400000&&r.at<=now),[rows,days,now]),visits=recent.filter(r=>r.kind==='stamp'||r.kind==='points');
 const active=new Set(visits.map(r=>r.member)).size,repeat=members.filter(m=>new Set(visits.filter(e=>e.member===m.id).map(e=>new Date(e.at).toDateString())).size>=2).length;
 const rewards=recent.filter(r=>r.kind==='redeem').length,near=members.filter(m=>{const b=balance(rows,m.id);return b<rules.target&&b>=rules.target-2}),ready=members.filter(m=>balance(rows,m.id)>=rules.target);
 const buckets=useMemo(()=>{const n=days===1?6:days===7?7:days===30?10:days===90?9:12,span=days*86400000/n;return Array.from({length:n},(_,i)=>{const from=now-(n-i)*span,to=from+span;return {from,count:recent.filter(e=>(e.kind==='stamp'||e.kind==='points')&&e.at>=from&&(i===n-1?e.at<=to:e.at<to)).length,label:new Intl.DateTimeFormat('ar-u-nu-latn',days===1?{hour:'numeric'}:{day:'numeric',month:'short'}).format(from)}})},[days,now,recent]);
 const peak=Math.max(1,...buckets.map(b=>b.count));
 function exportCSV(){const blob=new Blob([toCsv([['بطاقة','عملية','رصيد العملية','التوقيت'],...recent.map(e=>[e.member,e.kind,e.delta,new Date(e.at).toISOString()])])],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='qurb-shift.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)}
 const firstSteps=[
  {key:'card',icon:'palette',title:'صمّم بطاقة الولاء',hint:'من الاستوديو: لونك وشعارك وهدف المكافأة.',href:'/studio/',cta:'افتح الاستوديو',auto:localSteps.card||shops.length>0},
  {key:'stamp',icon:'badge-check',title:'اعمل أول ختم',hint:'افتح الكاشير واختم أول بطاقة عميل.',href:'/cashier/',cta:'افتح الكاشير',auto:rows.some(r=>r.kind==='stamp'||r.kind==='points')},
  {key:'notification',icon:'sparkles',title:'جهّز أول إشعار',hint:'اكتب رسالة الترحيب واحفظها. بصراحة: الإرسال الفعلي (Push) لسه مش مفعّل.',href:'/notifications/',cta:'إعداد الإشعارات',auto:localSteps.notification},
  {key:'qr',icon:'qr-code',title:'اطبع أو شارك ستاند QR',hint:'من قسم ستاند QR تحت: طباعة أو نسخ الرابط أو مشاركة.',href:'#qurb-qr-stand',cta:'روح للستاند',auto:false},
 ].map(st=>({...st,done:st.key in manualSteps?!!manualSteps[st.key]:st.auto}));
 const stepsDone=firstSteps.filter(st=>st.done).length;
 const topStats=[{label:'عملاء زاروا',value:active,icon:'person-standing',detail:'عملاء مميزون في الفترة'},{label:'عمليات كسب',value:visits.length,icon:'badge-check',detail:'أختام ونقاط مسجلة'},{label:'عملاء عادوا',value:repeat,icon:'timer-reset',detail:'زيارتان في يومين مختلفين'},{label:'مكافآت مستبدلة',value:rewards,icon:'gift',detail:'عمليات استبدال مسجلة'}];
 return <WorkspaceShell active="dashboard" title="نظرة عامة على متجرك" description={configured?'تابع متاجرك وبرامج الولاء من مساحة واحدة.':'تابع نشاط برنامج الولاء وتقدّم عملائك. البيانات هنا تدريبية وتُحفظ على هذا الجهاز.'} training={!configured} actions={<><a className="work-btn secondary" href="/studio/"><Stamp id="palette" size={19}/> الاستوديو</a><a className="work-btn primary" href="/cashier/"><Stamp id="scan-line" size={20}/> فتح الكاشير</a></>}>
 {msg&&<div className="work-notice error" role="alert">{msg}</div>}
 <style>{`@media print{body *{visibility:hidden}#qurb-qr-stand,#qurb-qr-stand *{visibility:visible}#qurb-qr-stand{position:absolute;inset:0;margin:auto;box-shadow:none!important}.qurb-no-print{display:none!important}}`}</style>
 <section className="work-panel" style={{marginBottom:16}} aria-label="خطوات البداية">
  <div className="work-panel-head"><div><h2>خطوات البداية</h2><p>{stepsDone===4?'خلصت كل خطوات البداية، متجرك جاهز يستقبل زباينه.':'أربع خطوات وبرنامج الولاء تبعك بيشتغل فعليًا.'} التقدّم بينحفظ على هالجهاز، وبعض الخطوات بتنحسب تلقائيًا من سجلاته{configured?'':'(بيانات تدريب بالوضع الحالي)'}.</p></div><span className="work-panel-icon"><Stamp id="sparkles"/></span></div>
  <div role="progressbar" aria-valuenow={stepsDone} aria-valuemin={0} aria-valuemax={4} aria-label={'أنجزت '+stepsDone+' من 4 خطوات'} style={{height:12,borderRadius:99,background:'rgba(18,61,46,.12)',overflow:'hidden',margin:'6px 0 14px'}}>
   <div style={{height:'100%',width:(stepsDone/4*100)+'%',background:'linear-gradient(90deg,#123d2e,#d7f0a5)',borderRadius:99,transition:'width .5s'}}/>
  </div>
  <p style={{margin:'0 0 10px'}}><strong style={{color:'#123d2e'}}>{number(stepsDone)} من {number(4)}</strong> خطوات منجزة</p>
  <div className="qs-stack">{firstSteps.map((st,i)=><div className="qs-row" key={st.key} style={{padding:'12px 14px',opacity:st.done?.75:1}}>
   <span aria-hidden="true" style={{display:'grid',placeItems:'center',width:34,height:34,flex:'none',borderRadius:'50%',background:st.done?'#123d2e':'#d7f0a5',color:st.done?'#d7f0a5':'#123d2e',fontWeight:800}}>{st.done?'✓':number(i+1)}</span>
   <div style={{flex:1}}><strong style={{textDecoration:st.done?'line-through':'none'}}>{st.title}</strong>
    <p style={{margin:'2px 0 0'}}><small>{st.hint}{st.done&&st.auto&&!(st.key in manualSteps)?' · انحسبت تلقائيًا من هالجهاز.':''}</small></p></div>
   {!st.done&&<a className="work-btn primary" href={st.href}>{st.cta}</a>}
   <button type="button" className="work-btn secondary" aria-pressed={st.done} onClick={()=>markStep(st.key,!st.done)}>{st.done?'إلغاء الإنجاز':'علّمها منجزة'}</button>
  </div>)}</div>
 </section>
 <div className="work-dashboard-grid" style={{marginBottom:16}}>
  <section className="work-panel"><div className="work-panel-head"><div><h2>ساعات العمل</h2><p>{hoursSet?'اليوم ('+dayNames[new Date().getDay()]+'): '+hoursLabel(todayHours):'لسا ما حددت ساعات عملك.'} التوقيت: Asia/Gaza.</p></div><span className="work-panel-icon"><Stamp id="clock"/></span></div>
   <div className="qs-stack">{dayOrder.map(d=><div className="qs-row" key={d} style={{padding:'10px 14px'}}><strong>{dayNames[d]}{d===new Date().getDay()?' · اليوم':''}</strong><span dir={hours[d]?.enabled&&!hours[d]?.allDay?'ltr':undefined} className="q-num">{hours[d]?.enabled?(hours[d].allDay?'24 ساعة':hours[d].open+' – '+hours[d].close):'مغلق'}</span></div>)}</div>
   <button className="work-btn primary" style={{marginTop:14}} onClick={()=>setHoursOpen(true)}><Stamp id="clock" size={19}/> {hoursSet?'تعديل ساعات العمل':'تحديد ساعات العمل'}</button>
   <p><small>محفوظة على هذا الجهاز (localStorage) وبتتحكم لاحقًا بساعات إرسال الإشعارات بعد ربط الخادم — الإرسال الفعلي (Push) لسه مش مربوط.</small></p></section>
  <section className="work-panel" id="qurb-qr-stand"><div className="work-panel-head"><div><h2>ستاند QR للتسجيل</h2><p>حطه عند الكاشير — العميل بيمسح وبيعمل بطاقة الولاء لحاله.</p></div><span className="work-panel-icon"><Stamp id="qr-code"/></span></div>
   <div style={{display:'grid',justifyItems:'center',gap:10,textAlign:'center',padding:'8px 0'}}>
    {qr?<img src={qr} alt="رمز QR لتسجيل العملاء في برنامج الولاء" width={220} height={220} style={{borderRadius:18,border:'6px solid #123d2e',background:'#fff'}}/>:<p role="status">جارٍ تجهيز رمز QR…</p>}
    <strong style={{color:'#123d2e'}}>امسح وسجّل بطاقة الولاء</strong>
    <small dir="ltr" style={{wordBreak:'break-all'}}>{enroll}</small>
   </div>
   <div className="qs-actions qurb-no-print">
    <button className="work-btn primary" onClick={()=>printStand(false)}>طباعة الستاند</button>
    <button className="work-btn secondary" onClick={()=>printStand(true)}>حفظ PDF (طباعة)</button>
    <button className="work-btn secondary" onClick={savePng}>حفظ صورة QR</button>
    <button className="work-btn secondary" onClick={shareLink}>مشاركة</button>
    <button className="work-btn secondary" onClick={copyLink}>نسخ الرابط</button>
    <a className="work-btn secondary" href={enroll||'/wallet/'} target="_blank" rel="noreferrer">فتح صفحة التسجيل</a>
    <a className="work-btn secondary" href={'https://wa.me/?text='+encodeURIComponent('سجّل بطاقة الولاء تبعتك من هون: '+enroll)} target="_blank" rel="noreferrer">إرسال عبر واتساب</a>
   </div>
   {qrMsg&&<p className="qs-saved qurb-no-print" role="status" style={{marginTop:10}}>{qrMsg}</p>}
  </section>
 </div>

 {configured?<><section className="work-panel"><div className="work-panel-head"><div><h2>متاجرك</h2><p>المتاجر التي يتيحها حسابك.</p></div></div>{loading?<p role="status">جارٍ تحميل المتاجر...</p>:shops.length?shops.map(s=><div className="work-shop-row" key={s.id}><Stamp id="store"/><strong>{s.name}</strong><a className="work-btn secondary" href="/cashier/">فتح الكاشير</a></div>):<p>لم تُنشئ متجرًا بعد.</p>}</section><form className="work-panel work-setup" noValidate onSubmit={async e=>{e.preventDefault();if(saving)return;const f=new FormData(e.currentTarget);const name=String(f.get('name')||'').trim(),branch=String(f.get('branch')||'').trim(),reward=String(f.get('reward')||'').trim(),cleanSlug=slugify(slug);if(name.length<2)return message('اكتب اسم النشاط (حرفين على الأقل).');if(cleanSlug.length<3)return message('معرّف المتجر لازم يكون 3 أحرف إنجليزية أو أرقام على الأقل، مثل: zawaya-cafe');if(!branch)return message('اكتب اسم الفرع.');if(!reward)return message('اكتب اسم المكافأة الأولى، مثل: قهوة مجانية.');setSaving(true);message('');try{await service('create_merchant',{name,slug:cleanSlug,branch_name:branch,reward_name:reward,target:10,mode:'stamps'});location.reload()}catch(err){const m=(err as Error).message||'';message(/slug|unique|duplicate|already|taken/i.test(m)?'معرّف المتجر هذا مستخدم من قبل، جرّب معرّفًا ثانيًا.':/invalid|validation/i.test(m)?'في بيانات غير مقبولة، راجع الحقول: الاسم والفرع والمكافأة ومعرّف إنجليزي بحروف صغيرة وشرطات.':m||'صار خطأ أثناء إنشاء المتجر، حاول مرة ثانية.')}finally{setSaving(false)}}}><h2>إعداد متجر</h2><div className="work-form-grid"><label>اسم النشاط<input required name="name" placeholder="زوايا تراث"/></label><label>معرّف المتجر بالإنجليزية<input required name="slug" dir="ltr" value={slug} onChange={e=>setSlug(slugify(e.target.value))} placeholder="zawaya-cafe" autoCapitalize="none" autoCorrect="off"/><small>حروف إنجليزية صغيرة وأرقام وشرطات بس، بنظّفه لك تلقائيًا{slug?<> — معرّفك: <b dir="ltr">{slug}</b></>:null}</small></label><label>اسم الفرع<input required name="branch" placeholder="الفرع الرئيسي"/></label><label>المكافأة الأولى<input required name="reward" placeholder="قهوة مجانية"/></label></div><button className="work-btn primary" disabled={saving}>{saving?'جارٍ الإنشاء…':'إنشاء البرنامج'}</button></form></>:<>
 <section className="work-welcome"><div className="work-welcome-pattern" aria-hidden="true"/><div><div className="work-overline"><Stamp id="sparkles" size={18}/> فرص الولاء</div><h2>{loading?'جارٍ قراءة النشاط…':near.length?number(near.length)+' من عملائك قربوا من الهدية.':'تابع رحلة عملائك.'}</h2><p>{loading?'':near.length?'باقي ختم أو ختمان على مكافأتهم. تابع تقدّمهم من سجل العملاء.':'عندما يقترب أحد من هدفه، ستظهر فرص التواصل معه هنا.'}</p><a className="work-btn light" href="#customers">عرض تقدم العملاء</a></div><div className="work-welcome-ticket" aria-hidden="true"><span><Stamp id="gift" size={36}/></span><b>{number(ready.length)}</b><small>عملاء لديهم مكافأة جاهزة</small><div className="work-mini-stamps">{Array.from({length:5},(_,i)=><i key={i}><Stamp id={i===4?'gift':'wheat'} size={19}/></i>)}</div></div></section>
 <div className="work-toolbar"><div><h2>أداء برنامج الولاء</h2><p>إحصاءات من سجل الجهاز، حسب الفترة المختارة.</p></div><div className="work-periods" aria-label="الفترة">{periods.map(p=><button key={p.value} aria-pressed={days===p.value} onClick={()=>setDays(p.value)}>{p.label}</button>)}</div></div>
 <div className="work-kpis">{topStats.map((s,i)=><motion.article key={s.label} className="work-stat" initial={{opacity:0,y:18,scale:.97}} animate={{opacity:1,y:0,scale:1}} whileHover={{y:-4}} transition={{delay:i*.06,type:'spring',stiffness:300,damping:26}}><span className="work-stat-icon"><Stamp id={s.icon} size={23}/></span><span>{s.label}</span><strong>{loading?'—':number(s.value)}</strong><small>{s.detail}</small></motion.article>)}</div>
 <div className="work-dashboard-grid"><section className="work-panel work-chart"><div className="work-panel-head"><div><h2>نشاط الكسب</h2><p>عدد عمليات الأختام والنقاط في الفترة.</p></div><span className="work-chart-key"><i/> عمليات الكسب</span></div><div className="work-chart-total"><b>{number(visits.length)}</b><small>عملية في الفترة</small></div>{loading?<p role="status">جارٍ التحميل...</p>:<div className="work-chart-body" role="img" aria-label={'توزيع عمليات الكسب: '+buckets.map(b=>b.label+'، '+b.count).join('؛ ')}><div className="work-chart-axis">{[peak,Math.round(peak/2),0].map((v,i)=><span key={i}>{number(v)}</span>)}</div><div className="work-chart-bars">{buckets.map((b,i)=><div key={i} className="work-bar-column"><div className="work-bar-track"><motion.div title={b.label+' — '+b.count} initial={{height:0}} animate={{height:b.count/peak*100+'%'}} transition={{duration:.45,delay:i*.025,ease}} className="work-bar-fill">{b.count>0&&<span>{number(b.count)}</span>}</motion.div></div><small>{b.label}</small></div>)}</div></div>}</section>
 <section className="work-panel work-action-panel"><div className="work-panel-head"><div><h2>ماذا تفعل اليوم؟</h2><p>خطوات بناءً على رصيد التدريب.</p></div></div>{[{icon:'gift',title:'مكافآت جاهزة',n:ready.length,desc:'عملاء أكملوا الهدف',href:'/cashier/'},{icon:'badge-check',title:'قريب من المكافأة',n:near.length,desc:'بقي ختم أو ختمان',href:'#customers'},{icon:'pen-tool',title:'تخصيص بطاقتك',n:null,desc:'راجع هوية برنامج الولاء',href:'/studio/'}].map(a=><a className="work-action-row" key={a.title} href={a.href}><span className="work-action-icon"><Stamp id={a.icon}/></span><span><strong>{a.title}</strong><small>{a.desc}</small></span>{a.n!==null?<b>{number(a.n)}</b>:<span aria-hidden>‹</span>}</a>)}</section></div>
 <section className="work-panel" id="customers"><div className="work-panel-head"><div><h2>رحلة العملاء</h2><p>تقدّم كل بطاقة ومكافآتها المتاحة.</p></div><a className="work-btn secondary" href="/cashier/">فتح الكاشير</a></div><div className="work-table-wrap"><table className="work-table"><thead><tr><th>العميل</th><th>التقدّم نحو المكافأة</th><th>مكافآت متاحة</th><th>الحالة</th></tr></thead><tbody>{members.map((m,i)=>{const b=balance(rows,m.id),available=Math.floor(b/rules.target),progress=available?rules.target:b%rules.target;return <tr key={m.id}><td><div className="work-customer"><span className={'work-customer-avatar tint-'+i}>{m.name[0]}</span><div><strong>{m.name}</strong><small dir="ltr">{m.id}</small></div></div></td><td><div className="work-progress-row"><span className="work-progress"><i style={{width:progress/rules.target*100+'%'}}/></span><small dir="ltr">{progress}/{rules.target}</small></div></td><td>{number(available)}</td><td><span className={'work-tag '+(available?'ready':progress>=8?'near':'')}>{available?'جاهزة للاستلام':progress>=8?'قريب':'يجمع الأختام'}</span></td></tr>})}</tbody></table></div></section>
 <section className="work-panel"><div className="work-panel-head"><div><h2>آخر العمليات</h2><p>الأحدث في الفترة المحددة.</p></div><button className="work-btn secondary" onClick={exportCSV} disabled={!recent.length}><Stamp id="archive" size={18}/> تصدير CSV</button></div>{!recent.length?<p className="work-empty">لا توجد عمليات في هذه الفترة.</p>:<div className="work-table-wrap"><table className="work-table"><thead><tr><th>العميل</th><th>العملية</th><th>التغيير</th><th>التوقيت</th></tr></thead><tbody>{recent.slice().sort((a,b)=>b.at-a.at).slice(0,7).map(e=><tr key={e.id}><td>{members.find(m=>m.id===e.member)?.name||e.member}</td><td>{eventTitle[e.kind]}</td><td className={e.delta>0?'work-positive':''} dir="ltr">{e.delta>0?'+':''}{number(e.delta)}</td><td>{dateLabel(e.at)}</td></tr>)}</tbody></table></div>}</section>
 </>}
 {hoursOpen&&<div role="dialog" aria-modal="true" aria-label="ساعات العمل" className="hours-overlay" style={{position:'fixed',inset:0,zIndex:80,display:'grid',placeItems:'end center',padding:'12px 12px calc(88px + env(safe-area-inset-bottom))',background:'rgba(18,61,46,.45)',backdropFilter:'blur(10px)'}} onClick={()=>setHoursOpen(false)}>
  <div className="hours-sheet" onClick={e=>e.stopPropagation()} style={{width:'min(560px,100%)',maxHeight:'min(72dvh,620px)',overflowY:'auto',borderRadius:28,padding:'14px 18px 18px',color:'#123d2e',background:'linear-gradient(150deg,rgba(255,255,255,.92),rgba(215,240,165,.55))',border:'1px solid rgba(255,255,255,.7)',boxShadow:'inset 0 1px 0 #fff,0 30px 70px rgba(18,61,46,.35)',backdropFilter:'blur(20px) saturate(160%)'}}>
   <div className="hours-handle" aria-hidden="true"/><div className="work-panel-head"><div><h2>متى تفتحون؟</h2><p>أيام وساعات فتح متجرك — <bdi dir="ltr">Asia/Gaza</bdi>.</p></div><button className="work-btn secondary" aria-label="إغلاق" onClick={()=>setHoursOpen(false)}>إغلاق</button></div>
   <div className="hours-days" role="group" aria-label="أيام الأسبوع">
    {dayOrder.map(d=><button key={d} type="button" aria-pressed={selDay===d} onClick={()=>setSelDay(d)} className={'work-btn '+(selDay===d?'primary':'secondary')} style={{opacity:hours[d]?.enabled?1:.55}}>{dayNames[d]}{hours[d]?.enabled?'':' · مغلق'}</button>)}
   </div>
   <div className="qs-stack">
    <div className="qs-row"><div><h3>{dayNames[selDay]}</h3><p>{hours[selDay]?.enabled?'المتجر فاتح بهاليوم.':'المتجر مسكّر بهاليوم.'}</p></div>
     <label className="qs-switch"><input type="checkbox" checked={!!hours[selDay]?.enabled} onChange={e=>setHours(h=>({...h,[selDay]:{...h[selDay],enabled:e.target.checked}}))}/><i/>يوم عمل</label></div>
    <div className="qs-row"><div><h3>مفتوح 24 ساعة</h3><p>بدون وقت فتح وإغلاق لهاليوم.</p></div>
     <label className="qs-switch"><input type="checkbox" disabled={!hours[selDay]?.enabled} checked={!!hours[selDay]?.allDay} onChange={e=>setHours(h=>({...h,[selDay]:{...h[selDay],allDay:e.target.checked}}))}/><i/>24 ساعة</label></div>
    <div className="qs-form">
     <label>وقت الفتح<input type="time" dir="ltr" disabled={!hours[selDay]?.enabled||hours[selDay]?.allDay} value={hours[selDay]?.open||'09:00'} onChange={e=>setHours(h=>({...h,[selDay]:{...h[selDay],open:e.target.value}}))}/></label>
     <label>وقت الإغلاق<input type="time" dir="ltr" disabled={!hours[selDay]?.enabled||hours[selDay]?.allDay} value={hours[selDay]?.close||'22:00'} onChange={e=>setHours(h=>({...h,[selDay]:{...h[selDay],close:e.target.value}}))}/></label>
    </div>
    <button type="button" className="work-btn secondary" onClick={()=>setHours(h=>Object.fromEntries(dayOrder.map(d=>[d,h[d]?.enabled?{...h[d],open:h[selDay].open,close:h[selDay].close,allDay:h[selDay].allDay}:h[d]])))}>تطبيق هاي الساعات على كل أيام العمل</button>
    <p><small>بينحفظ على هذا الجهاز بس (localStorage). ربطه بحساب المتجر وإشعارات القرب بيجي مع الخادم.</small></p>
    <div className="qs-actions"><button className="work-btn primary" onClick={saveHours}>حفظ ساعات العمل</button><button className="work-btn secondary" onClick={()=>setHoursOpen(false)}>لاحقًا</button></div>
   </div>
  </div></div>}
 </WorkspaceShell>
}
