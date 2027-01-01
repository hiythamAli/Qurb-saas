'use client';
import {useEffect,useMemo,useState} from 'react';
import {motion} from 'framer-motion';
import {WorkspaceShell,number} from '@/components/workspace-shell';
import {Stamp} from '@/features/studio/Artwork';
import {configured} from '@/lib/cloud';
import {IPhoneLockScreen} from '@/components/iphone-lock-screen';
import {loadRealData} from '@/lib/realdata';
import {enqueue,readOutbox,clearOutbox,fillTemplate} from '@/lib/outbox';
import '../workspace-sections.css';

type Kind='proximity'|'winback'|'quiet';
type Settings={
 proximity:boolean;radius:number;proximityText:string;
 winback:boolean;dormantDays:number;winbackText:string;
 quiet:boolean;quietFrom:string;quietTo:string;discount:number;quietText:string;
 frequencyCap:number;segment:Segment;
 allowedHoursOn:boolean;allowedFrom:string;allowedTo:string;
 stampText:string;rewardText:string;
};
type PageTab='compose'|'log'|'analytics'|'settings';
type CustomTemplate={id:string;name:string;text:string};
const readyTemplates:{name:string;text:string}[]=[
 {name:'ترحيب',text:'أهلًا فيك يا {الاسم} عند {المتجر}. بطاقتك بلشت، و{المكافأة} بتستناك.'},
 {name:'زيارة جديدة',text:'نوّرتنا يا {الاسم}! انضاف ختمك عند {المتجر}، وباقي لك {الأختام} على {المكافأة}.'},
 {name:'تذكير',text:'يا {الاسم}، باقي لك {الأختام} أختام على {المكافأة} في {المتجر}. مرّ علينا قريبًا.'},
];
const templatesKey='qurb/notification-templates/v1';
type Segment='all'|'lapsed'|'ready'|'new'|'regulars';
const segmentDefs:{id:Segment;label:string;hint:string;template:string}[]=[
 {id:'all',label:'كل العملاء',hint:'كل مين انضم لبطاقتك',template:'أهلًا {الاسم}، عندك جديد عند {المتجر} — مرّ علينا وخد ختمك نحو {المكافأة}.'},
 {id:'lapsed',label:'النايمين',hint:'غايبين أكثر من 14 يوم',template:'اشتقنالك يا {الاسم}. مرّ علينا في {المتجر} وخد ختمك الجاي نحو {المكافأة}.'},
 {id:'ready',label:'قربوا من الهدية',hint:'باقي لهم ختم أو ختمان',template:'يا {الاسم}، باقي لك {الأختام} أختام بس على {المكافأة} في {المتجر}. قربت!'},
 {id:'new',label:'الجدد',hint:'انضموا آخر 7 أيام',template:'أهلًا فيك يا {الاسم} عند {المتجر}. أول أختامك بلشت، و{المكافأة} بتستناك.'},
 {id:'regulars',label:'الزباين الدائمين',hint:'5 زيارات أو أكثر',template:'إنت من أهل المحل يا {الاسم}. لك تقدير خاص عند {المتجر} هالأسبوع.'},
];
const defaults:Settings={
 proximity:true,radius:150,proximityText:'أهلًا {الاسم}، إنت قريب من {المتجر}. باقي لك {الأختام} أختام على {المكافأة}.',
 winback:true,dormantDays:14,winbackText:'اشتقنالك يا {الاسم}. مرّ علينا في {المتجر} وخد ختمك الجاي نحو {المكافأة}.',
 quiet:true,quietFrom:'15:00',quietTo:'18:00',discount:20,quietText:'يا {الاسم}، لك خصم {الخصم}% اليوم في {المتجر} من {من} إلى {إلى}.',
 frequencyCap:2,segment:'all',
 allowedHoursOn:true,allowedFrom:'09:00',allowedTo:'21:00',
 stampText:'انضاف ختمك يا {الاسم}. باقي لك {الأختام} أختام على {المكافأة} عند {المتجر}.',
 rewardText:'مبروك يا {الاسم}! مكافأتك {المكافأة} جاهزة للاستلام عند {المتجر}.',
};
const storageKey='qurb/notification-settings/v1';
const scheduleKey='qurb/notification-schedule/v1';
const CHAR_LIMIT=160;
const variables=['{الاسم}','{المتجر}','{المكافأة}','{الأختام}','{الخصم}','{من}','{إلى}'];

export default function Notifications(){
 const [settings,setSettings]=useState<Settings>(defaults);
 const [selected,setSelected]=useState<Kind>('proximity');
 const [saved,setSaved]=useState('');const [queue,setQueue]=useState(0);const [queueMsg,setQueueMsg]=useState('');
 const [pageTab,setPageTab]=useState<PageTab>('compose');const [templates,setTemplates]=useState<CustomTemplate[]>([]);
 const [tplName,setTplName]=useState('');const [tplText,setTplText]=useState('');const [editId,setEditId]=useState('');
 const [outboxRows,setOutboxRows]=useState<ReturnType<typeof readOutbox>>([]);
 const [scheduleOn,setScheduleOn]=useState(false);const [scheduleAt,setScheduleAt]=useState('');
 const [scheduleMap,setScheduleMap]=useState<Record<string,string>>({});
 useEffect(()=>{const r=readOutbox();setQueue(r.length);setOutboxRows(r);
  try{const raw=localStorage.getItem(scheduleKey);if(raw){const m=JSON.parse(raw) as Record<string,string>;const ids=new Set(r.map(x=>x.id));setScheduleMap(Object.fromEntries(Object.entries(m).filter(([id])=>ids.has(id))))}}catch{}},[]);
 useEffect(()=>{try{const raw=localStorage.getItem(templatesKey);if(raw)setTemplates(JSON.parse(raw))}catch{}},[]);
 useEffect(()=>{try{const raw=localStorage.getItem(storageKey);if(raw)setSettings({...defaults,...JSON.parse(raw)})}catch{}},[]);
 const update=<K extends keyof Settings>(key:K,value:Settings[K])=>{setSettings(s=>({...s,[key]:value}));setSaved('')};
 const textKey={proximity:'proximityText',winback:'winbackText',quiet:'quietText'}[selected] as 'proximityText'|'winbackText'|'quietText';
 const preview=useMemo(()=>settings[textKey]
  .replaceAll('{الاسم}','سارة').replaceAll('{المتجر}','مطعم الدار')
  .replaceAll('{المكافأة}','وجبة مجانية').replaceAll('{الأختام}','3')
  .replaceAll('{الخصم}',number(settings.discount))
  .replaceAll('{من}',settings.quietFrom).replaceAll('{إلى}',settings.quietTo),[settings,textKey]);
 const cards=[
  {id:'proximity' as Kind,icon:'map-pin',title:'تنبيه القرب',desc:'لما العميل يكون قريب من محلك، توصله تذكرة لطيفة إن مكافأته قربت.',enabled:settings.proximity,
   fields:<div className="qs-fields"><label className="qs-range">نطاق القرب <output><bdi dir="ltr">{number(settings.radius)}</bdi> متر</output><input type="range" min="50" max="500" step="25" value={settings.radius} onChange={e=>update('radius',Number(e.target.value))}/><small>الحساب على جهاز العميل، وبيتعطّل تلقائيًا خارج النطاق.</small></label><label>حالة العميل عندك<input value="موجود / غير موجود فقط" readOnly/><small>ما بتشوف موقعه ولا خريطته أبدًا.</small></label></div>},
  {id:'winback' as Kind,icon:'timer-reset',title:'استرجاع النايمين',desc:'العميل اللي غاب فترة طويلة بيوصله تذكير واحد مدروس، مش إزعاج يومي.',enabled:settings.winback,
   fields:<div className="qs-fields"><label>يعتبر نايم بعد<input type="number" min="3" max="90" value={settings.dormantDays} onChange={e=>update('dormantDays',Number(e.target.value))}/><small>أيام بدون زيارة مسجّلة.</small></label><label>حد الإرسال الأسبوعي<input type="number" min="1" max="7" value={settings.frequencyCap} onChange={e=>update('frequencyCap',Number(e.target.value))}/><small>سقف لكل عميل حتى ما ينزعج.</small></label></div>},
  {id:'quiet' as Kind,icon:'moon-star',title:'عروض الساعات الهادية',desc:'حوّل أهدأ ساعاتك لزيارات: عرض قصير للعملاء اللي ممكن يرجعوا بهالوقت.',enabled:settings.quiet,
   fields:<div className="qs-fields"><label>من الساعة<input type="time" value={settings.quietFrom} onChange={e=>update('quietFrom',e.target.value)}/></label><label>إلى الساعة<input type="time" value={settings.quietTo} onChange={e=>update('quietTo',e.target.value)}/></label><label>الخصم %<input type="number" min="1" max="90" value={settings.discount} onChange={e=>update('discount',Number(e.target.value))}/><small>إنت بتقرر الخصم، وقُرب بيقترح التوقيت.</small></label></div>},
 ];

 const scheduledDate=scheduleOn&&scheduleAt?new Date(scheduleAt):null;
 const scheduleValid=!scheduleOn||(!!scheduledDate&&!isNaN(scheduledDate.getTime())&&scheduledDate.getTime()>Date.now());
 const scheduleLabel=scheduledDate&&!isNaN(scheduledDate.getTime())?scheduledDate.toLocaleString('ar-EG-u-nu-latn',{dateStyle:'medium',timeStyle:'short'}):'';
 async function prepareQueue(){
  if(settings[textKey].length>CHAR_LIMIT){setQueueMsg('نص الرسالة أطول من '+number(CHAR_LIMIT)+' حرف — قصّره قبل تجهيز القائمة.');return}
  if(scheduleOn&&!scheduleValid){setQueueMsg('اختر وقت جدولة بالمستقبل أولًا — ما انجهّزت أي قائمة.');return}
  try{
   const rd=await loadRealData();
   if(!rd){setQueueMsg('سجّل دخولك واربط متجرك أولًا — ما في عملاء حقيقيين نجهّز لهم قائمة.');return}
   const now=Date.now();
   const inSeg=(c:any)=>settings.segment==='all'?true:settings.segment==='lapsed'?now-c.last>settings.dormantDays*86400000:settings.segment==='ready'?c.balance>=rd.target-2&&c.balance<rd.target:settings.segment==='new'?now-c.joined<=7*86400000:c.visits>=5;
   const targets=rd.customers.filter(inSeg);
   const prevIds=new Set(readOutbox().map(r=>r.id));
   const res=enqueue(targets.map(c=>({kind:selected+':'+settings.segment,customerId:c.id,customerName:c.name,
    text:fillTemplate(settings[textKey],{'الاسم':c.name,'المتجر':rd.merchantName,'المكافأة':rd.rewardName,'الأختام':String(Math.max(0,rd.target-c.balance)),'الخصم':String(settings.discount),'من':settings.quietFrom,'إلى':settings.quietTo})})),
    {weeklyCap:settings.frequencyCap});
   const rowsNow=readOutbox();
   if(scheduleOn&&scheduledDate){const fresh=rowsNow.filter(r=>!prevIds.has(r.id));
    if(fresh.length){const next={...scheduleMap};fresh.forEach(r=>{next[r.id]=scheduledDate.toISOString()});
     setScheduleMap(next);try{localStorage.setItem(scheduleKey,JSON.stringify(next))}catch{}}}
   setQueue(res.total);setOutboxRows(rowsNow);
   setQueueMsg('انجهّزت قائمة الإرسال: '+res.added+' رسالة جديدة بالانتظار'+(res.skipped?'، وانحذف '+res.skipped+' مكرر/فوق الحد الأسبوعي':'')+(scheduleOn?' — مجدولة لـ '+scheduleLabel+' ومحفوظة مع القائمة على هذا الجهاز':'')+(res.quiet?' — وهلا بساعات الهدوء، فما بينبعت شي قبل الصبح':'')+'. الإرسال الفعلي (Push) لسه مش مربوط، فالرسائل محفوظة بالانتظار ومش مبعوتة، والجدولة ما رح تبعتها لحالها هلا.');
  }catch(e){setQueueMsg('ما قدرنا نجهّز القائمة: '+(e as Error).message)}
 }
 const clearQueue=()=>{clearOutbox();setQueue(0);setOutboxRows([]);setScheduleMap({});try{localStorage.removeItem(scheduleKey)}catch{}};
 function save(){try{localStorage.setItem(storageKey,JSON.stringify(settings));localStorage.setItem(templatesKey,JSON.stringify(templates));setSaved('انحفظت الإعدادات على هذا الجهاز. الإرسال الفعلي لسه مش مفعّل.')}catch{setSaved('ما قدرنا نحفظ على هذا الجهاز.')}}
 const saveTemplate=()=>{if(!tplName.trim()||!tplText.trim()){setSaved('اكتب اسم القالب ونصه أولًا.');return}
  setTemplates(t=>editId?t.map(x=>x.id===editId?{...x,name:tplName.trim(),text:tplText.trim()}:x):[...t,{id:Date.now().toString(36),name:tplName.trim(),text:tplText.trim()}]);
  setTplName('');setTplText('');setEditId('');setSaved('انضاف القالب — اضغط حفظ الإعدادات لتثبيته على الجهاز.')};
 const fillPreview=(t:string)=>t.replaceAll('{الاسم}','سارة').replaceAll('{المتجر}','مطعم الدار').replaceAll('{المكافأة}','وجبة مجانية').replaceAll('{الأختام}','3');
 return <WorkspaceShell active="notifications" title="الإشعارات" description="رجّع زباينك بتنبيهات قرب واسترجاع وعروض ساعات هادية — بدون ما تشغّل الكاشير." training={!configured}
  actions={<span className="qs-badge demo">معاينة إعدادات · الإرسال غير مفعّل</span>}>
  <div className="qs-banner" role="note"><Stamp id="shield-check" size={24}/><div><b>بصراحة: هاي الإعدادات والمعاينة جاهزة، والإرسال الفعلي لسه بده ربط خادم الإشعارات.</b><p>ما في أي رسالة رح تنبعت من هاي الصفحة هلا. بنجهّز القواعد والقوالب، وبس يتربط الإرسال بتشتغل نفس الإعدادات.</p></div></div>

  <div className="qs-tabs" role="group" aria-label="أقسام الإشعارات" style={{marginTop:16}}>
   {([['compose','رسالة جديدة'],['log','السجل'],['analytics','التحليل'],['settings','الإعدادات']] as [PageTab,string][]).map(([id,label])=><button key={id} aria-pressed={pageTab===id} onClick={()=>setPageTab(id)}>{label}{id==='log'&&queue>0?' ('+number(queue)+')':''}</button>)}
  </div>
  {pageTab==='compose'&&<div className="qs-grid"><div className="qs-stack">
   <div className="qs-cards">{cards.map((card,i)=><motion.section key={card.id} className="work-panel qs-card" initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} transition={{delay:i*.07,type:'spring',stiffness:280,damping:26}}>
    <div className="qs-card-head"><span className="qs-icon"><Stamp id={card.icon} size={25}/></span><span className={'qs-badge '+(card.enabled?'':'off')}>{card.enabled?'مفعّل بالإعدادات':'موقوف'}</span></div>
    <h2>{card.title}</h2><p className="qs-muted">{card.desc}</p>
    <div style={{marginTop:16}}><label className="qs-switch"><input type="checkbox" checked={card.enabled} onChange={e=>update(card.id,e.target.checked)}/><i/>{card.enabled?'شغّال':'موقوف'}</label></div>
    {card.fields}
    <button className="work-btn secondary" style={{marginTop:16}} onClick={()=>setSelected(card.id)}>معاينة قالب {card.title}</button>
   </motion.section>)}</div>

   <section className="work-panel"><div className="work-panel-head"><div><h2>لمين تبعت؟</h2><p>اختار الشريحة، وقُرب بيقترح قالبًا مناسبًا لها. العدد الفعلي بيظهر بس يتربط الإرسال وقائمة العملاء.</p></div><span className="qs-badge demo">اختيار محفوظ · الإرسال غير مفعّل</span></div>
    <div className="qs-segments" role="group" aria-label="شريحة الإرسال">{segmentDefs.map(sg=><button key={sg.id} aria-pressed={settings.segment===sg.id} className={settings.segment===sg.id?'picked':''} onClick={()=>update('segment',sg.id)}><b>{sg.label}</b><small>{sg.hint}</small></button>)}</div>
    <div className="qs-actions" style={{marginTop:14}}><button className="work-btn secondary" onClick={()=>update(textKey,segmentDefs.find(sg=>sg.id===settings.segment)!.template)}>استخدم قالب «{segmentDefs.find(sg=>sg.id===settings.segment)?.label}»</button>
    <a className="work-btn secondary" href="/customers/">شوف الشرائح بقائمة العملاء</a></div>
   </section>

   <section className="work-panel qs-template">
    <div className="work-panel-head"><div><h2>قالب الرسالة</h2><p>عدّل النص، واضغط أي متغيّر لإضافته. المعاينة على الجوال بتتحدث فورًا.</p></div><span className="qs-badge demo">نص توضيحي قابل للتعديل</span></div>
    <div className="work-periods" role="group" aria-label="نوع القالب">{cards.map(c=><button key={c.id} aria-pressed={selected===c.id} onClick={()=>setSelected(c.id)}>{c.title}</button>)}</div>
    <label>نص الإشعار<textarea value={settings[textKey]} maxLength={CHAR_LIMIT} onChange={e=>update(textKey,e.target.value)}/><small style={settings[textKey].length>=CHAR_LIMIT?{color:'#b3402a',fontWeight:800}:settings[textKey].length>=CHAR_LIMIT-20?{color:'#8a6d2f',fontWeight:700}:undefined}>{number(settings[textKey].length)} / {number(CHAR_LIMIT)} حرف — باقي {number(Math.max(0,CHAR_LIMIT-settings[textKey].length))}{settings[textKey].length>CHAR_LIMIT?' — النص المحفوظ أطول من الحد، قصّره قبل الإرسال':settings[textKey].length>=CHAR_LIMIT?' — وصلت للحد':''}. القصير بيوصّل أسرع وبيزعج أقل.</small></label>
    <div className="qs-vars">{variables.map(v=><button key={v} type="button" onClick={()=>update(textKey,(settings[textKey]+' '+v).slice(0,CHAR_LIMIT))}>{v}</button>)}</div>
    <div style={{marginTop:16}}>
     <label className="qs-switch"><input type="checkbox" checked={scheduleOn} onChange={e=>setScheduleOn(e.target.checked)}/><i/>جدولة لوقت لاحق بدل التجهيز الفوري</label>
     {scheduleOn&&<div className="qs-fields">
      <label>تاريخ ووقت الإرسال المجدول<input type="datetime-local" value={scheduleAt} min={new Date(Date.now()+60000-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16)} onChange={e=>setScheduleAt(e.target.value)}/>
      <small>{scheduleAt?(scheduleValid?'مجدولة لـ '+scheduleLabel+'.':'هالوقت مرّ — اختر وقت بالمستقبل.'):'اختر الوقت، وبعدها جهّز القائمة.'}</small></label>
     </div>}
     <p className="qs-muted" style={{marginTop:8}}>الجدولة بتنحفظ مع رسائل قائمة الانتظار على هذا الجهاز وبتظهر بالسجل. الإرسال الفعلي (Push) لسه مش مربوط، فما في شي رح ينبعت تلقائيًا بالوقت المجدول هلا.</p>
    </div>
    <div className="qs-actions"><button className="work-btn primary" onClick={save}>حفظ الإعدادات</button><button className="work-btn secondary" onClick={prepareQueue}>{scheduleOn?'جهّز القائمة وجدولها':'جهّز قائمة الإرسال من عملائك الحقيقيين'}</button>{queue>0&&<button className="work-btn secondary" onClick={()=>{clearQueue();setQueueMsg('انمسحت قائمة الانتظار وجدولتها.')}}>مسح الانتظار ({number(queue)})</button>}{saved&&<span className="qs-saved" role="status">{saved}</span>}{queueMsg&&<span className="qs-saved" role="status">{queueMsg}</span>}</div>
   </section>

   <section className="work-panel"><div className="work-panel-head"><div><h2>خصوصية القرب</h2><p>هاي القاعدة ثابتة ومش خيار تسويقي.</p></div></div>
    <div className="qs-privacy">
     <article><b><Stamp id="smartphone" size={20}/> الحساب على جهاز العميل</b><p>المسافة بتنحسب على جواله، وما بينبعت موقعه للمتجر.</p></article>
     <article><b><Stamp id="shield-check" size={20}/> موجود / غير موجود بس</b><p>التاجر ما بيشوف خريطة ولا إحداثيات ولا مسار العميل.</p></article>
     <article><b><Stamp id="moon-star" size={20}/> بيوقف لحاله</b><p>خارج النطاق أو بدون إذن العميل، ما في تنبيه قرب.</p></article>
    </div>
   </section>
  </div>

  <aside className="qs-phone" aria-label="معاينة الإشعار على جوال العميل">
   <h2>هيك بيشوفها العميل</h2><p>شاشة قفل آيفون بساعتها الحقيقية — معاينة توضيحية باسم ومتجر مثال، مش رسالة حقيقية.</p>
   <motion.div key={selected+preview} initial={{opacity:0,y:-14,scale:.98}} animate={{opacity:1,y:0,scale:1}} transition={{type:'spring',stiffness:320,damping:26}}>
    <IPhoneLockScreen title="قُرب · مطعم الدار" text={preview} icon={<Stamp id="gift" size={20}/>}/>
   </motion.div>
   <div className="qs-phone-meta">
    <div><span>الشريحة</span><b>{segmentDefs.find(sg=>sg.id===settings.segment)?.label}</b></div>
    <div><span>النوع</span><b>{cards.find(c=>c.id===selected)?.title}</b></div>
    <div><span>الحالة</span><b>{settings[selected]?'مفعّل بالإعدادات':'موقوف'}</b></div>
    <div><span>التوقيت</span><b>{scheduleOn?(scheduleLabel?'مجدولة: '+scheduleLabel:'جدولة — اختر الوقت'):'عند تجهيز القائمة'}</b></div>
    <div><span>الإرسال الفعلي</span><b>غير مربوط بعد</b></div>
    <div><span>إذن العميل</span><b>لازم قبل أي إشعار</b></div>
   </div>
  </aside></div>}
  {pageTab==='log'&&<section className="work-panel" style={{marginTop:16}}>
   <div className="work-panel-head"><div><h2>سجل الانتظار</h2><p>رسائل انجهّزت من عملائك الحقيقيين ومحفوظة على هذا الجهاز. الإرسال الفعلي (Push) لسه مش مربوط، فكلها بالانتظار ومش مبعوتة.</p></div><span className="qs-badge demo">{number(outboxRows.length)} بالانتظار · غير مبعوتة</span></div>
   {outboxRows.length===0?<p className="qs-muted">ما في رسائل بالانتظار هلا. جهّز قائمة من تبويب «رسالة جديدة».</p>:
   <div className="qs-list">{[...outboxRows].reverse().slice(0,50).map(r=><article key={r.id} className="qs-row"><div><h3>{r.customerName}</h3><p>{r.text}</p><p className="qs-muted">{r.kind} · انجهّزت {new Date(r.at).toLocaleString('ar-EG-u-nu-latn')}{scheduleMap[r.id]?' · مجدولة لـ '+new Date(scheduleMap[r.id]).toLocaleString('ar-EG-u-nu-latn',{dateStyle:'medium',timeStyle:'short'}):''}</p></div><span className="qs-badge demo">{scheduleMap[r.id]?'مجدولة · لم تُرسل':'بالانتظار · لم تُرسل'}</span></article>)}</div>}
   {queue>0&&<div className="qs-actions" style={{marginTop:14}}><button className="work-btn secondary" onClick={clearQueue}>مسح الانتظار ({number(queue)})</button></div>}
  </section>}
  {pageTab==='analytics'&&<section className="work-panel" style={{marginTop:16}}>
   <div className="work-panel-head"><div><h2>تحليل الإشعارات</h2><p>أرقام حقيقية من قائمة الانتظار على هذا الجهاز بس. ما في إرسال فعلي بعد، فما في أرقام فتح أو وصول نعرضها.</p></div><span className="qs-badge demo">الإرسال غير مفعّل</span></div>
   <div className="qs-privacy">
    <article><b>{number(outboxRows.length)}</b><p>رسالة بالانتظار (غير مبعوتة)</p></article>
    <article><b>{number(new Set(outboxRows.map(r=>r.customerId)).size)}</b><p>عميل مستهدف بالقائمة</p></article>
    <article><b>{number(outboxRows.filter(r=>scheduleMap[r.id]).length)}</b><p>رسالة مجدولة لوقت لاحق (غير مبعوتة)</p></article>
    <article><b>{number(settings.frequencyCap)}</b><p>الحد الأسبوعي لكل عميل بالإعدادات</p></article>
   </div>
   {outboxRows.length>0&&<div className="qs-list" style={{marginTop:14}}>{Object.entries(outboxRows.reduce<Record<string,number>>((a,r)=>{a[r.kind]=(a[r.kind]||0)+1;return a},{})).map(([kind,n])=><article key={kind} className="qs-row"><div><h3>{kind}</h3></div><span className="qs-badge">{number(n)} بالانتظار</span></article>)}</div>}
  </section>}
  {pageTab==='settings'&&<div className="qs-stack" style={{marginTop:16}}>
   <section className="work-panel">
    <div className="work-panel-head"><div><h2>تنبيه القرب</h2><p>لما العميل يقرب من فرعك. الحساب على جهازه، وما بتشوف موقعه أبدًا.</p></div><span className={'qs-badge '+(settings.proximity?'':'off')}>{settings.proximity?'مفعّل بالإعدادات':'موقوف'}</span></div>
    <label className="qs-switch"><input type="checkbox" checked={settings.proximity} onChange={e=>update('proximity',e.target.checked)}/><i/>{settings.proximity?'شغّال':'موقوف'}</label>
    <div className="qs-fields">
     <label className="qs-range">نطاق القرب المتقدم <output><bdi dir="ltr">{number(settings.radius)}</bdi> متر</output><input type="range" min="50" max="1000" step="10" value={settings.radius} onChange={e=>update('radius',Number(e.target.value))}/><small>نطاق أوسع = تنبيه أبكر، بس ممكن يزعج أكثر.</small></label>
     <label>النطاق بالمتر (دقيق)<input type="number" min="50" max="1000" step="10" value={settings.radius} onChange={e=>update('radius',Math.max(50,Math.min(1000,Number(e.target.value)||50)))}/></label>
    </div>
    <div className="qs-actions" style={{marginTop:12}}><a className="work-btn secondary" href="/branches/">مواقع الفروع</a><span className="qs-muted">حدّد موقع كل فرع من صفحة الفروع حتى يشتغل التنبيه صح.</span></div>
    <div style={{marginTop:16}}><label className="qs-switch"><input type="checkbox" checked={settings.allowedHoursOn} onChange={e=>update('allowedHoursOn',e.target.checked)}/><i/>ساعات مسموحة للإرسال بس</label></div>
    {settings.allowedHoursOn&&<div className="qs-fields"><label>من الساعة<input type="time" value={settings.allowedFrom} onChange={e=>update('allowedFrom',e.target.value)}/></label><label>إلى الساعة<input type="time" value={settings.allowedTo} onChange={e=>update('allowedTo',e.target.value)}/></label></div>}
    <p className="qs-muted" style={{marginTop:8}}>خارج هاي الساعات ما بينبعت تنبيه قرب — بس يتربط الإرسال الفعلي.</p>
    <div className="qs-actions" style={{marginTop:12}}><button className="work-btn primary" onClick={save}>حفظ إعدادات القرب</button>{saved&&<span className="qs-saved" role="status">{saved}</span>}</div>
   </section>
   <section className="work-panel qs-template">
    <div className="work-panel-head"><div><h2>رسائل البطاقة</h2><p>النصوص اللي بتوصل العميل مع الختم والمكافأة. قصيرة وواضحة.</p></div><span className="qs-badge demo">إعدادات · الإرسال غير مفعّل</span></div>
    <label>رسالة الختم<textarea value={settings.stampText} maxLength={120} onChange={e=>update('stampText',e.target.value)}/><small>{number(settings.stampText.length)} / {number(120)} حرف</small></label>
    <p className="qs-muted">معاينة: {fillPreview(settings.stampText)}</p>
    <label style={{marginTop:12}}>رسالة المكافأة<textarea value={settings.rewardText} maxLength={120} onChange={e=>update('rewardText',e.target.value)}/><small>{number(settings.rewardText.length)} / {number(120)} حرف</small></label>
    <p className="qs-muted">معاينة: {fillPreview(settings.rewardText)}</p>
    <div className="qs-vars">{variables.map(v=><span key={v} className="qs-badge">{v}</span>)}</div>
    <div className="qs-actions" style={{marginTop:12}}><button className="work-btn primary" onClick={save}>حفظ رسائل البطاقة</button>{saved&&<span className="qs-saved" role="status">{saved}</span>}</div>
   </section>
   <section className="work-panel">
    <div className="work-panel-head"><div><h2>القوالب</h2><p>قوالب جاهزة للاستخدام فورًا، وقوالبك الخاصة المحفوظة على هذا الجهاز.</p></div></div>
    <h3>قوالب جاهزة</h3>
    <div className="qs-list">{readyTemplates.map(t=><article key={t.name} className="qs-row"><div><h3>{t.name}</h3><p>{t.text}</p><p className="qs-muted">معاينة: {fillPreview(t.text)}</p></div>
     <div className="qs-actions"><button className="work-btn secondary" onClick={()=>{update(textKey,t.text.slice(0,CHAR_LIMIT));setPageTab('compose')}}>استخدمه برسالة جديدة</button>
     <button className="work-btn secondary" onClick={()=>{setTplName(t.name);setTplText(t.text);setEditId('')}}>انسخه لقوالبي</button></div></article>)}</div>
    <h3 style={{marginTop:18}}>قوالبي الخاصة ({number(templates.length)})</h3>
    {templates.length===0?<p className="qs-muted">لسه ما عندك قوالب خاصة. أضف أول قالب تحت.</p>:
    <div className="qs-list">{templates.map(t=><article key={t.id} className="qs-row"><div><h3>{t.name}</h3><p>{t.text}</p></div>
     <div className="qs-actions"><button className="work-btn secondary" onClick={()=>{update(textKey,t.text.slice(0,CHAR_LIMIT));setPageTab('compose')}}>استخدمه</button>
     <button className="work-btn secondary" onClick={()=>{setEditId(t.id);setTplName(t.name);setTplText(t.text)}}>تعديل</button>
     <button className="work-btn secondary" onClick={()=>{setTemplates(x=>x.filter(y=>y.id!==t.id));setSaved('انحذف القالب — اضغط حفظ لتثبيت الحذف على الجهاز.')}}>حذف</button></div></article>)}</div>}
    <div className="qs-fields" style={{marginTop:14}}>
     <label>اسم القالب<input value={tplName} maxLength={40} onChange={e=>setTplName(e.target.value)} placeholder="مثال: عرض الجمعة"/></label>
     <label>نص القالب<textarea value={tplText} maxLength={CHAR_LIMIT} onChange={e=>setTplText(e.target.value)} placeholder="أهلًا {الاسم}…"/><small>{number(tplText.length)} / {number(CHAR_LIMIT)} حرف — نفس حد رسالة الإرسال</small></label>
    </div>
    <div className="qs-actions" style={{marginTop:12}}><button className="work-btn primary" onClick={saveTemplate}>{editId?'حفظ تعديل القالب':'إضافة قالب'}</button>
    {editId&&<button className="work-btn secondary" onClick={()=>{setEditId('');setTplName('');setTplText('')}}>إلغاء التعديل</button>}
    <button className="work-btn secondary" onClick={save}>حفظ القوالب على الجهاز</button>{saved&&<span className="qs-saved" role="status">{saved}</span>}</div>
   </section>
   <section className="work-panel">
    <div className="work-panel-head"><div><h2>الرسائل التلقائية</h2><p>قواعد بتشتغل لحالها: قرب، غياب، عيد ميلاد، ختم جديد وأكثر — كل وحدة بشرطها وقالبها.</p></div><a className="work-btn primary" href="/automations/">افتح التلقائية</a></div>
   </section>
  </div>}
 </WorkspaceShell>
}
