'use client';
import {useEffect,useMemo,useState} from 'react';
import {motion,AnimatePresence} from 'framer-motion';
import QRCode from 'qrcode';
import {Stamp} from '@/features/studio/Artwork';
import {sectors,templates,library} from '@/features/studio/catalog';
import {configured} from '@/lib/cloud';
import {service} from '@/lib/service';
import '../workspace-v2.css';
import './onboarding.css';

const sectorIcons:Record<string,string>={cafe:'coffee',bakery:'croissant',grocery:'shopping-basket',dining:'utensils',fashion:'shirt',beauty:'flower-2',pharmacy:'leaf',mobile:'smartphone',books:'book-open',fitness:'dumbbell',gifts:'gift',community:'house'};
const colors=['#123d2e','#603421','#733d32','#273e63','#733b52','#175760','#83451c','#2b5936','#424884'];
const slugify=(v:string)=>v.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40);

export default function Onboarding(){
 const [step,setStep]=useState(1);
 const [sector,setSector]=useState('cafe');
 const [name,setName]=useState('');const [slug,setSlug]=useState('');
 const [branch,setBranch]=useState('الفرع الرئيسي');const [reward,setReward]=useState('مكافأة مجانية');
 const [kind,setKind]=useState<'stamps'|'points'>('stamps');
 const [goal,setGoal]=useState(10);const [earn,setEarn]=useState(1);const [threshold,setThreshold]=useState(100);
 const [color,setColor]=useState('#123d2e');const [icon,setIcon]=useState('coffee');
 const [qr,setQr]=useState('');const [merchantId,setMerchantId]=useState('');const [busy,setBusy]=useState(false);const [msg,setMsg]=useState('');const [done,setDone]=useState(false);
 const preset=useMemo(()=>templates.find(t=>t.sector===sector)||templates[0],[sector]);
 const enroll=typeof location!=='undefined'?`${location.origin}/wallet/?store=${slug||'store'}${merchantId?'&merchant_id='+merchantId:''}`:'';
 useEffect(()=>{if(step===3&&enroll)QRCode.toDataURL(enroll,{width:360,margin:1,color:{dark:'#123d2e',light:'#ffffff'}}).then(setQr).catch(()=>{})},[step,enroll]);
 function pickSector(id:string){setSector(id);const t=templates.find(x=>x.sector===id);if(t){setColor(t.color);setIcon(t.stamp);setGoal(t.goal)}}
 function next(){setMsg('');
  if(step===1){if(name.trim().length<2)return setMsg('اكتب اسم النشاط (حرفين على الأقل).');if(slug.length<3)return setMsg('معرّف المتجر لازم 3 أحرف إنجليزية أو أرقام على الأقل، مثل: zawaya-cafe');if(!branch.trim())return setMsg('اكتب اسم الفرع.')}
  if(step===2&&!reward.trim())return setMsg('اكتب اسم المكافأة الأولى.');
  setStep(step+1)}
 async function finish(){setBusy(true);setMsg('');
  const design={sector,name:name.trim(),slug,branch:branch.trim(),reward:reward.trim(),kind,goal,earn,threshold,color,icon,at:Date.now()};
  try{localStorage.setItem('qurb/onboarding/v1',JSON.stringify(design))}catch{}
  try{
   if(configured){const created=await service('create_merchant',{name:design.name,slug,branch_name:design.branch,reward_name:design.reward,target:kind==='stamps'?goal:threshold,mode:kind});if(created?.merchant_id)setMerchantId(created.merchant_id);setDone(true);setMsg('انعمل متجرك وبطاقتك. حط الـ QR على الكاونتر وخلّي زباينك يمسحوه.')}
   else{setDone(true);setMsg('انحفظ تصميمك على هذا الجهاز (وضع تدريب). بس يتربط حسابك السحابي بينعمل المتجر فعليًا بنفس الإعدادات.')}
  }catch(e){const m=(e as Error).message||'';setMsg(/slug|unique|duplicate|already|taken/i.test(m)?'معرّف المتجر مستخدم من قبل — ارجع خطوة وغيّره.':m||'صار خطأ، حاول مرة ثانية.')}
  finally{setBusy(false)}}
 const icons=library.filter(x=>['coffee','croissant','utensils','shopping-basket','shirt','flower-2','leaf','smartphone','book-open','dumbbell','gift','house','badge-check','coins','sparkles','citrus','wheat','soup'].includes(x.id));
 const preview=<div className="ob-phone" aria-label="معاينة البطاقة">
   <div className="ob-card" style={{background:`linear-gradient(150deg,${color},#102d21)`}}>
    <div className="ob-card-head"><span><Stamp id={icon} size={24}/></span><div><b>{name||preset.title[0]}</b><small>{branch||'الفرع الرئيسي'}</small></div><em>قُرب</em></div>
    {kind==='stamps'
     ?<div className="ob-stamps">{Array.from({length:goal},(_,i)=><span key={i} className={i<3?'filled':''}><Stamp id={icon} size={19}/></span>)}</div>
     :<div className="ob-points"><b>40</b><small>من {threshold} نقطة</small><div><i style={{width:'40%'}}/></div></div>}
    <p>{kind==='stamps'?`اجمع ${goal} أختام وخد: ${reward||'مكافأتك'}`:`كل عملية بتكسبك ${earn} نقطة — ${threshold} نقطة = ${reward||'مكافأتك'}`}</p>
   </div>
   <small className="ob-preview-note">معاينة حية — هيك بيشوفها عميلك على جواله، بدون تطبيق.</small>
 </div>;
 return <main className="ob-app" dir="rtl" lang="ar">
  <header className="ob-head"><a href="/" className="ob-brand"><svg width="38" height="38" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="15" fill="#d7f0a5"/><g fill="none" stroke="#123d2e" strokeWidth="3.3"><rect x="11" y="11" width="42" height="42" rx="8"/><rect x="18.5" y="18.5" width="27" height="27" rx="6"/><rect x="26" y="26" width="12" height="12" rx="3.6"/></g></svg><strong>قُرب</strong></a>
   <ol className="ob-steps">{['نشاطك','بطاقتك','الإطلاق'].map((label,i)=><li key={label} className={step===i+1?'now':step>i+1?'done':''}><span>{step>i+1?'✓':i+1}</span>{label}</li>)}</ol>
   <a className="ob-skip" href="/dashboard/">تخطّي للوحة التحكم</a></header>

  <AnimatePresence mode="wait"><motion.section key={step} className="ob-body" initial={{opacity:0,y:18,filter:'blur(4px)'}} animate={{opacity:1,y:0,filter:'blur(0)'}} exit={{opacity:0,y:-10}} transition={{duration:.35,ease:[.22,1,.36,1]}}>
  {step===1&&<><h1>شو نوع نشاطك؟</h1><p className="ob-sub">بنجهّز لك بطاقة على ذوق نشاطك من أول لحظة — بتقدر تعدّل كل شي بعدين.</p>
   <div className="ob-grid">{Object.entries(sectors).map(([id,label])=><button key={id} type="button" aria-pressed={sector===id} className={sector===id?'picked':''} onClick={()=>pickSector(id)}><Stamp id={sectorIcons[id]||'store'} size={27}/><span>{label[0]}</span></button>)}</div>
   <div className="ob-fields">
    <label>اسم النشاط<input value={name} onChange={e=>setName(e.target.value)} placeholder="زوايا تراث"/></label>
    <label>معرّف المتجر بالإنجليزية<input dir="ltr" value={slug} onChange={e=>setSlug(slugify(e.target.value))} placeholder="zawaya-cafe" autoCapitalize="none" autoCorrect="off"/><small>بنظّفه لك تلقائيًا{slug?<> — معرّفك: <b dir="ltr">{slug}</b></>:null}</small></label>
    <label>اسم الفرع<input value={branch} onChange={e=>setBranch(e.target.value)} placeholder="الفرع الرئيسي"/></label>
   </div></>}

  {step===2&&<><h1>صمّم بطاقتك</h1><p className="ob-sub">أختام ولا نقاط؟ اختار، والمعاينة بتتحدث وانت بتعدّل.</p>
   <div className="ob-split"><div className="ob-controls">
    <div className="ob-kinds">
     <button type="button" aria-pressed={kind==='stamps'} className={kind==='stamps'?'picked':''} onClick={()=>setKind('stamps')}><Stamp id="badge-check" size={26}/><b>أختام</b><small>كل زيارة ختم، وبعد عدد معيّن مكافأة. الأبسط للمقاهي والمطاعم.</small></button>
     <button type="button" aria-pressed={kind==='points'} className={kind==='points'?'picked':''} onClick={()=>setKind('points')}><Stamp id="coins" size={26}/><b>نقاط</b><small>نقاط على كل عملية، بتنصرف عند حد معيّن. منيحة لما الأسعار بتختلف.</small></button>
    </div>
    {kind==='stamps'
     ?<label>عدد الأختام للمكافأة<select value={goal} onChange={e=>setGoal(Number(e.target.value))}>{[6,8,10,12,15].map(g=><option key={g} value={g}>{g} أختام</option>)}</select></label>
     :<div className="ob-fields two"><label>نقاط لكل عملية<input type="number" min="1" max="100" value={earn} onChange={e=>setEarn(Math.max(1,Number(e.target.value)||1))}/></label><label>حد المكافأة (نقطة)<input type="number" min="10" step="10" value={threshold} onChange={e=>setThreshold(Math.max(10,Number(e.target.value)||100))}/></label></div>}
    <label>المكافأة الأولى<input value={reward} onChange={e=>setReward(e.target.value)} placeholder="قهوة مجانية"/></label>
    <div><b className="ob-label">لون البطاقة</b><div className="ob-colors">{colors.map(c=><button key={c} type="button" aria-label={'لون '+c} aria-pressed={color===c} className={color===c?'picked':''} style={{background:c}} onClick={()=>setColor(c)}/>)}<label className="ob-custom">لونك<input type="color" value={color} onChange={e=>setColor(e.target.value)}/></label></div></div>
    <div><b className="ob-label">أيقونة الختم</b><div className="ob-icons">{icons.map(x=><button key={x.id} type="button" aria-label={x.id} aria-pressed={icon===x.id} className={icon===x.id?'picked':''} onClick={()=>setIcon(x.id)}><Stamp id={x.id} size={22}/></button>)}</div></div>
   </div>{preview}</div></>}

  {step===3&&<><h1>جاهز للإطلاق</h1><p className="ob-sub">اطبع هالستاند وحطه على الكاونتر. العميل بيمسح، بينضم بثواني، وبياخد أول ختم — الكاشير ما بيعمل شي زيادة.</p>
   <div className="ob-split"><div className="ob-stand">
     <div className="ob-stand-card" style={{borderColor:color}}><span className="ob-stand-logo" style={{background:color}}><Stamp id={icon} size={26}/></span>
      <h2>{name||preset.title[0]}</h2><p>امسح واجمع {kind==='stamps'?'أختامك':'نقاطك'} نحو <b>{reward}</b></p>
      {qr?<img src={qr} alt="رمز QR للانضمام" width="220" height="220"/>:<div className="ob-qr-wait">جارٍ تجهيز الرمز…</div>}
      <small dir="ltr">{enroll}</small><em>قُرب · بدون تطبيق</em></div>
     <div className="ob-actions"><button className="work-btn secondary" onClick={()=>window.print()}>طباعة الستاند</button>
      <button className="work-btn secondary" onClick={()=>{navigator.clipboard?.writeText(enroll);setMsg('اننسخ رابط الانضمام.')}}>نسخ رابط الانضمام</button></div>
    </div>{preview}</div>
   {done&&<div className="ob-done"><Stamp id="badge-check" size={24}/><div><b>خلصنا 🎉</b><p>{msg}</p></div><a className="work-btn primary" href="/dashboard/">افتح لوحة التحكم</a></div>}
  </>}
  </motion.section></AnimatePresence>

  {msg&&!done&&<p className="ob-msg" role="status">{msg}</p>}
  <footer className="ob-foot">
   {step>1?<button className="work-btn secondary" onClick={()=>{setMsg('');setStep(step-1)}}>رجوع</button>:<span/>}
   {step<3
    ?<button className="work-btn primary" onClick={next}>التالي</button>
    :done?<a className="work-btn primary" href="/customers/">شوف عملاءك</a>
    :<button className="work-btn primary" disabled={busy} onClick={finish}>{busy?'جارٍ الإنشاء…':configured?'أنشئ المتجر والبطاقة':'احفظ التصميم (تدريب)'}</button>}
  </footer>
 </main>
}
