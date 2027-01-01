'use client';
import {useEffect,useMemo,useState} from 'react';
import {WorkspaceShell,number} from '@/components/workspace-shell';
import {Stamp} from '@/features/studio/Artwork';
import {configured} from '@/lib/cloud';
import {IPhoneLockScreen} from '@/components/iphone-lock-screen';
import {loadRealData} from '@/lib/realdata';
import {enqueue,readOutbox,clearOutbox,fillTemplate} from '@/lib/outbox';
import '../workspace-sections.css';
type Tab='customers'|'card'|'visits';
type Auto={id:string;tab:Tab;icon:string;title:string;desc:string;condition:string;text:string;valueLabel?:string;valueKind?:'days'|'visits'|'time';defaultValue?:number|string};
const defs:Auto[]=[
 {id:'nearby',tab:'customers',icon:'map-pin',title:'قرب الفرع',desc:'العميل صار قريب من محلك ومكافأته قربت.',condition:'ضمن نطاق الفرع (يُحسب على جهاز العميل)',text:'أهلًا {الاسم}، إنت قريب من {المتجر}. باقي لك {الأختام} على {المكافأة}.'},
 {id:'absence',tab:'customers',icon:'timer-reset',title:'بعد فترة غياب',desc:'عميل غاب عنك فترة طويلة — تذكير واحد مدروس.',condition:'غياب أكثر من 14 يوم (قابل للتعديل بالإشعارات)',text:'اشتقنالك يا {الاسم}. مرّ علينا في {المتجر} وخد ختمك الجاي.'},
 {id:'birthday',tab:'customers',icon:'gift',title:'عيد الميلاد',desc:'تهنئة صغيرة بتخلي العميل يحس إنك متذكّره.',condition:'بيوم عيد ميلاد العميل المسجّل',text:'كل عام وإنت بخير يا {الاسم}! لك مفاجأة عند {المتجر} هالأسبوع.'},
 {id:'new-stamp',tab:'card',icon:'badge-check',title:'ختم جديد',desc:'تأكيد فوري بعد كل ختم — العميل بيشوف تقدمه.',condition:'مباشرة بعد إضافة ختم',text:'انضاف ختمك يا {الاسم}. صار عندك تقدم جديد نحو {المكافأة}.'},
 {id:'complete',tab:'card',icon:'award',title:'اكتمال البطاقة واستلام المكافأة',desc:'البطاقة اكتملت أو المكافأة انستبدلت.',condition:'عند الاكتمال أو الاستبدال',text:'مبروك يا {الاسم}! مكافأتك {المكافأة} جاهزة عند {المتجر}.'},
 {id:'one-left',tab:'card',icon:'target',title:'باقي ختم واحد',desc:'أقوى لحظة رجوع: خطوة وحدة عن الهدية.',condition:'باقي ختم واحد على المكافأة',text:'يا {الاسم}، باقي لك ختم واحد بس على {المكافأة} في {المتجر}. قربت!'},
 {id:'first-visit',tab:'visits',icon:'sparkles',title:'بعد أول زيارة',desc:'ترحيب بيحوّل الزائر الأول لزبون دائم.',condition:'بعد أول ختم، بنفس اليوم',text:'أهلًا فيك عند {المتجر} يا {الاسم}. أول أختامك بلشت و{المكافأة} بتستناك.'},
 {id:'unclaimed',tab:'card',icon:'gift',title:'مكافأة لم تُستلم',desc:'البطاقة اكتملت والعميل لسه ما استلم هديته — ذكّره قبل ما ينسى.',condition:'مكافأة جاهزة وما انستبدلت بعد المدة المحددة',text:'يا {الاسم}، مكافأتك {المكافأة} لسه بتستناك عند {المتجر}. مرّ واستلمها!',valueLabel:'ذكّر بعد (أيام من اكتمال البطاقة)',valueKind:'days',defaultValue:3},
 {id:'expiring',tab:'card',icon:'alarm-clock',title:'قرب انتهاء البطاقة',desc:'تنبيه قبل ما تنتهي صلاحية البطاقة أو أختامها حتى ما يخسر العميل تقدمه.',condition:'قبل انتهاء الصلاحية بالمدة المحددة (بدها تاريخ انتهاء مسجّل على البطاقة)',text:'يا {الاسم}، بطاقتك عند {المتجر} قربت تنتهي وباقي لك {الأختام} على {المكافأة}. لحّق حالك!',valueLabel:'نبّه قبل الانتهاء بـ (أيام)',valueKind:'days',defaultValue:7},
 {id:'schedule',tab:'customers',icon:'alarm-clock',title:'مواعيد الإرسال',desc:'ساعة ثابتة كل يوم تنبعت فيها الرسائل المجدولة، بدل ما توصل بأوقات مزعجة.',condition:'يوميًا بالساعة المحددة (إعداد توقيت، مش رسالة لحالها)',text:'أهلًا {الاسم}، عندك جديد عند {المتجر} — مرّ علينا وخد ختمك نحو {المكافأة}.',valueLabel:'ساعة الإرسال اليومية',valueKind:'time',defaultValue:'10:00'},
 {id:'visit-n',tab:'visits',icon:'target',title:'بعد زيارة محددة',desc:'رسالة خاصة بعد ما يوصل العميل لعدد زيارات بتختاره إنت.',condition:'بعد الزيارة رقم المحدد بالضبط',text:'يا {الاسم}، هاي زيارتك المميزة عند {المتجر}! شكرًا لوفائك، و{المكافأة} قربت.',valueLabel:'رقم الزيارة',valueKind:'visits',defaultValue:5},
 {id:'regular-late',tab:'customers',icon:'timer-reset',title:'إذا تأخر عميل معتاد',desc:'زبون دائم تأخر عن عادته — تذكير شخصي قبل ما يروح لغيرك.',condition:'عميل معتاد (5 زيارات+) غاب أكثر من المدة المحددة',text:'اشتقنالك يا {الاسم}! إنت من أهل {المتجر}، مرّ علينا وخد ختمك نحو {المكافأة}.',valueLabel:'يعتبر متأخر بعد غياب (أيام)',valueKind:'days',defaultValue:10},
 {id:'min-visits',tab:'visits',icon:'badge-check',title:'الحد الأدنى للزيارات',desc:'مكافأة ولاء لما العميل يوصل لحد أدنى من الزيارات بتحدده.',condition:'لما توصل زيارات العميل للحد الأدنى المحدد',text:'مبروك يا {الاسم}! وصلت لحد الولاء عند {المتجر} ولك تقدير خاص منا.',valueLabel:'الحد الأدنى للزيارات',valueKind:'visits',defaultValue:10},
];
const tabs:{id:Tab;label:string}[]=[{id:'customers',label:'العملاء'},{id:'card',label:'البطاقة'},{id:'visits',label:'الزيارات'}];
type Entry={on:boolean;text:string;value?:number|string};
type State=Record<string,Entry>;
const seed:State=Object.fromEntries(defs.map(d=>[d.id,{on:d.id!=='birthday',text:d.text,value:d.defaultValue}]));
export default function Automations(){
 const [tab,setTab]=useState<Tab>('customers');const [state,setState]=useState<State>(seed);const [sel,setSel]=useState('nearby');const [msg,setMsg]=useState('');const [queue,setQueue]=useState(0);
 useEffect(()=>{setQueue(readOutbox().length)},[]);
 useEffect(()=>{try{const r=localStorage.getItem('qurb/automations/v1');if(r)setState({...seed,...JSON.parse(r)})}catch{}},[]);
 const up=(id:string,v:Partial<Entry>)=>{setState(s=>({...s,[id]:{...s[id],...v}}));setMsg('')};
 const save=()=>{try{localStorage.setItem('qurb/automations/v1',JSON.stringify(state));setMsg('انحفظت الأتمتة على الجهاز. الإرسال الفعلي لسه مش مفعّل.')}catch{setMsg('ما قدرنا نحفظ.')}};

 async function runNow(){
  try{
   const rd=await loadRealData();
   if(!rd){setMsg('سجّل دخولك واربط متجرك أولًا — ما في عملاء حقيقيين نشغّل عليهم الأتمتة.');return}
   const now=Date.now();const items:any[]=[];
   for(const c of rd.customers){
    const vars={'الاسم':c.name,'المتجر':rd.merchantName,'المكافأة':rd.rewardName,'الأختام':String(Math.max(0,rd.target-c.balance))};
    const add=(id:string)=>{if(state[id]?.on)items.push({kind:'auto:'+id,customerId:c.id,customerName:c.name,text:fillTemplate(state[id].text,vars)})};
    if(now-c.last>14*86400000)add('absence');
    if(c.balance===rd.target-1)add('one-left');
    if(c.balance>=rd.target)add('complete');
    if(c.visits===1&&now-c.last<86400000)add('first-visit');
    if(c.balance>=rd.target)add('unclaimed');
    if(c.visits===Number(state['visit-n']?.value||5))add('visit-n');
    if(c.visits>=5&&now-c.last>Number(state['regular-late']?.value||10)*86400000)add('regular-late');
    if(c.visits>=Number(state['min-visits']?.value||10))add('min-visits');
   }
   const res=enqueue(items,{weeklyCap:2});setQueue(res.total);
   setMsg('اشتغل فحص الأتمتة على عملائك الحقيقيين: '+res.added+' رسالة انحطت بالانتظار'+(res.skipped?'، و'+res.skipped+' انحذفت تكرار/حد أسبوعي':'')+'. القرب وعيد الميلاد والختم الجديد وقرب الانتهاء ومواعيد الإرسال بينفحصوا لحظيًا عند الحدث/بوقتهم، فما انحطوا بهذا الفحص. الإرسال الفعلي (Push) لسه مش مربوط.');
  }catch(e){setMsg('ما قدرنا نشغّل الفحص: '+(e as Error).message)}
 }
 const current=defs.find(d=>d.id===sel)!;
 const preview=useMemo(()=>state[sel].text.replaceAll('{الاسم}','سارة').replaceAll('{المتجر}','مطعم الدار').replaceAll('{المكافأة}','وجبة مجانية').replaceAll('{الأختام}','3'),[state,sel]);
 return <WorkspaceShell active="automations" title="الرسائل التلقائية" description="13 رسالة بتشتغل لحالها بوقتها الصح — بدون ما تشغّل الكاشير ولا تزعج زباينك." training={!configured}
  actions={<span className="qs-badge demo">إعدادات جاهزة · الإرسال غير مفعّل</span>}>
  <div className="qs-banner"><Stamp id="shield-check" size={24}/><div><b>بصراحة: الأتمتة هون إعدادات وقوالب ومعاينة.</b><p>الإرسال الفعلي بده ربط خادم الإشعارات. بس يتربط، نفس هاي القواعد بتشتغل — مع ساعات هدوء وحد إرسال يومي لكل عميل.</p></div></div>
  <div className="qs-tabs" role="group" aria-label="تبويبات الأتمتة" style={{marginTop:16}}>{tabs.map(t=><button key={t.id} aria-pressed={tab===t.id} onClick={()=>setTab(t.id)}>{t.label} ({number(defs.filter(d=>d.tab===t.id).length)})</button>)}</div>
  <div className="qs-grid"><div className="qs-stack">
   <div className="qs-list">{defs.filter(d=>d.tab===tab).map(d=><section key={d.id} className="work-panel qs-row">
    <div><h3><Stamp id={d.icon} size={20}/> {d.title}</h3><p>{d.desc}</p><p><b>الشرط:</b> {d.condition}{d.valueLabel?' — '+d.valueLabel+': '+(d.valueKind==='time'?String(state[d.id].value??d.defaultValue):number(Number(state[d.id].value??d.defaultValue))):''}</p>
     {d.valueLabel&&<label style={{display:'block',marginTop:8}}>{d.valueLabel}{d.valueKind==='time'
      ?<input type="time" value={String(state[d.id].value??d.defaultValue)} onChange={e=>up(d.id,{value:e.target.value})}/>
      :<input type="number" min="1" max={d.valueKind==='days'?90:100} value={Number(state[d.id].value??d.defaultValue)} onChange={e=>up(d.id,{value:Math.max(1,Number(e.target.value)||1)})}/>}</label>}
     <p className="qs-muted" style={{marginTop:6}}>معاينة: {state[d.id].text.replaceAll('{الاسم}','سارة').replaceAll('{المتجر}','مطعم الدار').replaceAll('{المكافأة}','وجبة مجانية').replaceAll('{الأختام}','3')}</p></div>
    <div className="qs-actions">
     <label className="qs-switch"><input type="checkbox" checked={state[d.id].on} onChange={e=>up(d.id,{on:e.target.checked})}/><i/>{state[d.id].on?'مفعّلة بالإعدادات':'موقوفة'}</label>
     <button className="work-btn secondary" onClick={()=>setSel(d.id)}>تعديل القالب</button>
    </div></section>)}</div>
   <section className="work-panel qs-template">
    <div className="work-panel-head"><div><h2>قالب «{current.title}»</h2><p>الشرط: {current.condition}</p></div><span className="qs-badge demo">إعدادات محفوظة على الجهاز · لم تُرسل</span></div>
    <label>نص الرسالة<textarea value={state[sel].text} maxLength={160} onChange={e=>up(sel,{text:e.target.value})}/><small>{number(state[sel].text.length)} / {number(160)} حرف</small></label>
    <div className="qs-actions"><button className="work-btn primary" onClick={save}>حفظ الأتمتة</button><button className="work-btn secondary" onClick={runNow}>شغّل فحص الأتمتة على عملائك</button>{queue>0&&<button className="work-btn secondary" onClick={()=>{clearOutbox();setQueue(0);setMsg('انمسحت قائمة الانتظار.')}}>مسح الانتظار ({number(queue)})</button>}{msg&&<span className="qs-saved" role="status">{msg}</span>}</div>
   </section>
  </div>
  <aside className="qs-phone"><h2>معاينة على جوال العميل</h2><p>هيك بتوصل رسالة «{current.title}» على شاشة قفل آيفون — توضيحية.</p>
   <IPhoneLockScreen title="قُرب · مطعم الدار" text={preview} icon={<Stamp id={current.icon} size={20}/>}/>
   <div className="qs-phone-meta"><div><span>الحالة</span><b>{state[sel].on?'مفعّلة بالإعدادات':'موقوفة'}</b></div><div><span>الإرسال الفعلي</span><b>غير مفعّل بعد — لم تُرسل</b></div>{current.valueLabel&&<div><span>{current.valueLabel}</span><b>{current.valueKind==='time'?String(state[sel].value??current.defaultValue):number(Number(state[sel].value??current.defaultValue))}</b></div>}</div>
  </aside></div>
 </WorkspaceShell>;
}
