'use client';
import {useEffect,useState} from 'react';
import QRCode from 'qrcode';
import {read,change,uid} from '@/lib/local';
import {Ticket,Stamp,QurbMark} from './Artwork';
import {fromTemplate,normalizeDesign,templates,sectors,types,modes,patterns,goals,library,stampGroups,tr,type Design,type Lang,type Sector,type Pattern,type Mode,type Kind} from './catalog';

type Version={id:string;at:number;design:Design};
const store='qurb/preview/studio/drafts/v1';
function validURL(value:string){
 try{const u=new URL(value,location.origin);return u.origin===location.origin&&(['https:','http:'].includes(u.protocol))&&(((u.pathname==='/wallet/'||u.pathname==='/wallet'||u.pathname==='/preview/wallet/'||u.pathname==='/preview/wallet')&&u.searchParams.has('join'))||u.pathname==='/'&&u.searchParams.has('join'))?u.href:'';}catch{return '';}
}
function resizeLogo(file:File):Promise<string>{
 return new Promise((resolve,reject)=>{
  if(!['image/png','image/webp','image/jpeg'].includes(file.type)||file.size>3*1024*1024)return reject(Error('file'));
  const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{
   try{const scale=Math.min(1,220/Math.max(img.naturalWidth,img.naturalHeight));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));const ctx=canvas.getContext('2d');if(!ctx)throw Error();ctx.drawImage(img,0,0,canvas.width,canvas.height);const data=canvas.toDataURL('image/webp',.82);if(data.length>150000)throw Error();resolve(data);}catch{reject(Error('file'));}finally{URL.revokeObjectURL(url);}
  };img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('file'))};img.src=url;
 });
}
export function Studio(){
 const [lang,setLang]=useState<Lang>('ar'),[design,setDesign]=useState<Design>(()=>fromTemplate(templates[0],'ar')),[sector,setSector]=useState<Sector|'all'>('all'),[group,setGroup]=useState('food'),[query,setQuery]=useState(''),[versions,setVersions]=useState<Version[]>([]),[message,setMessage]=useState(''),[saving,setSaving]=useState(false),[sample,setSample]=useState(4),[link,setLink]=useState(''),[qr,setQR]=useState(''),[copies,setCopies]=useState(6),[printReady,setPrintReady]=useState(false);
 const ar=lang==='ar', T=(a:string,b:string)=>ar?a:b;
 useEffect(()=>{let alive=true;try{const language=localStorage.getItem('qurb-lang')==='en'?'en':'ar';setLang(language);
 const params=new URLSearchParams(location.search);const selected=templates.find(t=>t.id===params.get('template'));const join=params.get('joinUrl');if(join&&validURL(join))setLink(validURL(join));
 read<Version[]>(store).then(raw=>{if(!alive)return;const saved=Array.isArray(raw)?raw:[];setVersions(saved);setDesign(selected?fromTemplate(selected,language):normalizeDesign(saved[0]?.design,language));}).catch(()=>{if(alive&&selected)setDesign(fromTemplate(selected,language))});
 }catch{}return ()=>{alive=false}},[]);
 useEffect(()=>{let alive=true;setQR('');setPrintReady(false);if(!link.trim()||!validURL(link))return;QRCode.toDataURL(validURL(link),{width:160,margin:3,errorCorrectionLevel:'M'}).then(data=>{if(alive)setQR(data)}).catch(()=>{});return()=>{alive=false}},[link]);
 function update<K extends keyof Design>(key:K,value:Design[K]){setDesign(prev=>({...prev,[key]:value}));setPrintReady(false);}
 async function save(){
  setSaving(true);try{const entry={id:uid(),at:Date.now(),design:normalizeDesign(design,lang)};const list=await change<Version[]>(store,old=>[entry,...(Array.isArray(old)?old:[])].slice(0,25));setVersions(list);setMessage(T('حُفظت نسخة على هذا الجهاز.','A version was saved on this device.'));}catch{setMessage(T('تعذّر حفظ النسخة على هذا الجهاز.','This device could not save the version.'));}finally{setSaving(false);}
 }
 const stamps=library.filter(s=>(query.trim()?s.id.includes(query.trim().toLowerCase()):s.group===group));
 const chooseLang=()=>{const next=ar?'en':'ar';setLang(next);try{localStorage.setItem('qurb-lang',next)}catch{}};
 async function print(){if(link.trim()&&!qr){setMessage(T('أدخل رابط انضمام صالحًا للمتجر قبل الطباعة.','Enter a valid shop enrolment link before printing.'));return;}setPrintReady(true);await new Promise(r=>setTimeout(r,80));window.print();}
 return <main className="q-page q-studio" dir={ar?'rtl':'ltr'} lang={lang}>
  <header className="q-studio-nav"><a className="q-logo" href="/"><QurbMark size={43}/><b>{T('قُرب','Qurb')}</b></a><a href="/dashboard/">{T('لوحة التاجر','Dashboard')}</a><button onClick={chooseLang}>{ar?'English':'العربية'}</button></header>
  <div className="q-studio-title"><div><div className="q-kicker">{T('استوديو البطاقات','Card studio')}</div><h1>{T('صمّم تذكرة متجرك.','Design your shop’s ticket.')}</h1><p>{T('اختر نقطة البداية، عدّل هوية البطاقة واحفظ نسختك على هذا الجهاز.','Pick a starting point, customize the artwork and save a version on this device.')}</p></div><button className="q-btn" disabled={saving} onClick={save}>{T('حفظ نسخة','Save version')}</button></div>
  <div className="q-editor-layout">
   <div className="q-editor-fields">
    <section className="q-panel"><h2>{T('قالب التذكرة','Ticket template')}</h2><label>{T('مجال النشاط','Business sector')}<select value={sector} onChange={e=>setSector(e.target.value as Sector|'all')}><option value="all">{T('كل الأنشطة','All sectors')}</option>{Object.entries(sectors).map(([key,v])=><option key={key} value={key}>{tr(v,lang)}</option>)}</select></label>
     <div className="q-template-picker">{templates.filter(t=>sector==='all'||t.sector===sector).map(t=><button key={t.id} aria-pressed={design.template===t.id} onClick={()=>{setDesign(fromTemplate(t,lang));setPrintReady(false)}}><img src={'/tickets/'+t.id+'.svg'} alt="" loading="lazy"/><span>{tr(t.title,lang)}</span></button>)}</div>
    </section>
    <section className="q-panel"><h2>{T('الهوية والمكافأة','Identity and reward')}</h2><div className="q-fields-grid"><label>{T('اسم المتجر','Shop name')}<input value={design.name} maxLength={48} onChange={e=>update('name',e.target.value)}/></label><label>{T('المكافأة','Reward')}<input value={design.reward} maxLength={68} onChange={e=>update('reward',e.target.value)}/></label><label>{T('نوع البطاقة','Card type')}<select value={design.type} onChange={e=>update('type',e.target.value as Kind)}>{Object.entries(types).map(([key,v])=><option key={key} value={key}>{tr(v,lang)}</option>)}</select></label><label>{T('لون المتجر','Shop color')}<input type="color" value={design.color} onChange={e=>update('color',e.target.value)}/></label><label>{T('خلفية البطاقة','Background')}<select value={design.pattern} onChange={e=>update('pattern',e.target.value as Pattern)}>{Object.entries(patterns).map(([key,v])=><option key={key} value={key}>{tr(v,lang)}</option>)}</select></label>
     <label>{T('شكل الشعار','Logo treatment')}<select value={design.mark} onChange={e=>{setDesign(d=>({...d,logo:'',mark:e.target.value}))}}><option value="monogram">{T('أول حرف من الاسم','Shop initial')}</option><option value="stamp">{T('رمز الختم','Selected stamp')}</option><option value="nest">{T('علامة قُرب','Qurb mark')}</option></select></label></div>
     <label>{T('رفع شعار المتجر','Upload shop logo')}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;try{update('logo',await resizeLogo(f));}catch{setMessage(T('اختر PNG أو JPG أو WebP حتى 3 ميغابايت.','Choose a PNG, JPG or WebP up to 3 MB.'));}}}/></label>{design.logo&&<button className="q-textbtn" onClick={()=>update('logo','')}>{T('إزالة الشعار','Remove logo')}</button>}
    </section>
    <section className="q-panel"><h2>{T('الأختام والتقدّم','Stamps and progress')}</h2><div className="q-fields-grid"><label>{T('الهدف','Goal')}<select value={design.goal} onChange={e=>update('goal',Number(e.target.value))}>{goals.map(g=><option key={g}>{g}</option>)}</select></label><label>{T('عرض الرصيد','Progress display')}<select value={design.mode} onChange={e=>update('mode',e.target.value as Mode)}>{Object.entries(modes).map(([key,v])=><option key={key} value={key}>{tr(v,lang)}</option>)}</select></label><label>{T('مجموعة الأختام','Stamp collection')}<select value={group} onChange={e=>{setGroup(e.target.value);setQuery('')}}>{Object.entries(stampGroups).map(([key,v])=><option key={key} value={key}>{tr(v,lang)}</option>)}</select></label><label>{T('بحث باسم الرمز بالإنجليزية','Search icon name in English')}<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="coffee"/></label></div><div className="q-stamp-picker">{stamps.map(s=><button key={s.id} title={s.id} aria-label={s.id} aria-pressed={design.stamp===s.id} onClick={()=>update('stamp',s.id)}><Stamp id={s.id}/></button>)}</div>{!stamps.length&&<p>{T('لا توجد رموز مطابقة.','No matching stamps.')}</p>}
    </section>
    <section className="q-panel"><h2>{T('النسخ المحفوظة','Saved versions')}</h2>{versions.length===0?<p>{T('احفظ أول نسخة لتتمكن من الرجوع إليها.','Save your first version to restore it later.')}</p>:<div className="q-versions">{versions.map(v=><div key={v.id}><span><b>{v.design.name}</b><small>{new Date(v.at).toLocaleString(ar?'ar-EG-u-nu-latn':'en-GB')}</small></span><button onClick={()=>{setDesign(normalizeDesign(v.design,lang));setMessage(T('استُعيدت النسخة للمعاينة.','Version restored to preview.'));}}>{T('استعادة','Restore')}</button></div>)}</div>}</section>
   </div>
   <aside className="q-editor-preview"><section className="q-preview"><div className="q-preview-top"><strong>{T('معاينة مباشرة','Live preview')}</strong><span>{T('بيانات تجريبية','Sample data')}</span></div><Ticket design={design} lang={lang} count={sample}/><label>{T('الرصيد التجريبي','Preview balance')}<input type="range" min="0" max={design.goal} value={Math.min(sample,design.goal)} onChange={e=>setSample(Number(e.target.value))}/></label></section>
    <section className="q-panel"><h2>{T('طباعة على A4','Print on A4')}</h2><p>{T('تخرج البطاقات برصيد فارغ. أضف رابط الانضمام إن أردت رمزًا قابلًا للمسح.','Printed tickets start empty. Add a shop enrolment link for a scannable QR.')}</p><label>{T('رابط الانضمام (اختياري)','Enrolment link (optional)')}<input type="url" dir="ltr" value={link} onChange={e=>setLink(e.target.value)} placeholder="https://…/wallet/?join=…"/></label><label>{T('بطاقات في الصفحة','Cards per page')}<select value={copies} onChange={e=>setCopies(Number(e.target.value))}>{[4,6,8].map(c=><option key={c}>{c}</option>)}</select></label><button className="q-btn" onClick={print}>{T('معاينة الطباعة','Open print preview')}</button></section>
   </aside>
  </div><p className="q-studio-status" role="status">{message}</p>
  {printReady&&<div className={'q-print q-print-'+copies}>{Array.from({length:copies},(_,i)=><div key={i}><Ticket design={design} lang={lang} qr={qr} compact/></div>)}</div>}
 </main>;
}
