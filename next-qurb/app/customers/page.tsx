'use client';
import {useEffect,useMemo,useState} from 'react';
import {motion} from 'framer-motion';
import {WorkspaceShell,number} from '@/components/workspace-shell';
import {Stamp} from '@/features/studio/Artwork';
import {configured} from '@/lib/cloud';
import {service} from '@/lib/service';
import {demoEntries,members} from '@/lib/demo';
import {loadRealData} from '@/lib/realdata';
import {rules,type Entry} from '@/features/loyalty/core';
import '../workspace-sections.css';

type Customer={id:string;name:string;contact:string;balance:number;visits:number;rewards:number;last:number;joined:number};
type Segment='all'|'active'|'lapsed'|'ready'|'new'|'regulars';
const segments:{id:Segment;label:string;hint:string}[]=[
 {id:'all',label:'الكل',hint:'كل عملائك'},
 {id:'active',label:'نشطين',hint:'زاروا آخر 14 يوم'},
 {id:'lapsed',label:'نايمين',hint:'غايبين أكثر من 14 يوم'},
 {id:'ready',label:'جاهزين للمكافأة',hint:'رصيدهم وصل حد الهدية'},
 {id:'new',label:'جدد',hint:'انضموا آخر 7 أيام'},
 {id:'regulars',label:'زباين دائمين',hint:'5 زيارات أو أكثر'},
];
function inSegment(c:Customer,s:Segment,now:number){
 switch(s){
  case 'active':return now-c.last<=14*86400000;
  case 'lapsed':return now-c.last>14*86400000;
  case 'ready':return c.balance>=rules.target;
  case 'new':return now-c.joined<=7*86400000;
  case 'regulars':return c.visits>=5;
  default:return true;
 }
}
function fromEntries(rows:Entry[],names:Map<string,string>):Customer[]{
 const map=new Map<string,Customer>();
 for(const r of rows){
  const c=map.get(r.member)||{id:r.member,name:names.get(r.member)||r.member.slice(0,10),contact:'',balance:0,visits:0,rewards:0,last:0,joined:r.at};
  c.balance+=r.delta;if(r.kind==='stamp'||r.kind==='points')c.visits++;if(r.kind==='redeem')c.rewards++;
  c.last=Math.max(c.last,r.at);c.joined=Math.min(c.joined,r.at);map.set(r.member,c);
 }
 return [...map.values()];
}
function cloudCustomers(data:any):Customer[]{
 const raw=[data?.customers,data?.members,data?.wallets].find(Array.isArray);
 if(raw?.length)return raw.map((r:any,i:number)=>({
  id:String(r.id||r.wallet_id||i),name:String(r.name||r.customer_name||'عميل '+(i+1)),
  contact:String(r.phone||r.email||''),balance:Number(r.balance??r.stamps??0),
  visits:Number(r.visits??r.stamp_count??0),rewards:Number(r.rewards??r.redeemed??0),
  last:new Date(r.last_visit||r.updated_at||r.created_at||0).getTime()||0,
  joined:new Date(r.created_at||r.joined_at||0).getTime()||0,
 }));
 const entries=[data?.entries,data?.events,data?.transactions,data?.ledger].find(Array.isArray);
 if(entries?.length)return fromEntries(entries.map((r:any,i:number)=>({
  id:String(r.id||i),member:String(r.member||r.member_id||r.customer_id||r.wallet_id||''),
  at:new Date(r.at||r.created_at||r.happened_at||0).getTime(),
  kind:(r.kind||r.type||'stamp') as Entry['kind'],delta:Number(r.delta??1),
 })).filter((r:Entry)=>r.member&&r.at>0),new Map());
 return [];
}

export default function Customers(){
 const [rows,setRows]=useState<Customer[]>([]);const [loading,setLoading]=useState(true);
 const [source,setSource]=useState<'cloud'|'local'|'empty'>('empty');const [note,setNote]=useState('');
 const [query,setQuery]=useState('');const [segment,setSegment]=useState<Segment>('all');
 const [sort,setSort]=useState<'last'|'visits'|'balance'>('last');const [now,setNow]=useState(0);const [copied,setCopied]=useState('');
 const [walletOpened,setWalletOpened]=useState<Record<string,number>>({});
 useEffect(()=>{let alive=true;const started=Date.now();setNow(started);
  // فتح المحفظة (ويب) ما إله تتبّع خادم بعد؛ منقرأ بس أي سجل محلي على هالجهاز إن وجد، والباقي «غير معروف» بدون تخمين.
  try{const raw=localStorage.getItem('qurb/wallet-opened/v1');if(raw)setWalletOpened(JSON.parse(raw))}catch{}
  async function load(){
   try{
    if(configured){
     const rd=await loadRealData().catch(()=>null);if(!alive)return;
     const real=rd?rd.customers:[];const noShop=!rd;
     if(real.length){setRows(real);setSource('cloud')}
     else{setRows([]);setSource('empty');setNote(noShop?'سجّل دخولك واربط متجرك أولًا لتشوف عملاءك الحقيقيين.':'لسه ما في عملاء مسجّلين عندك. أول ما يمسح زبون ستاند الـ QR وينضم، بيظهر هون برصيده وزياراته الحقيقية.')}
    }else{
     const entries=await demoEntries();if(!alive)return;
     setRows(fromEntries(entries,new Map(members.map(m=>[m.id,m.name]))));setSource('local');
     setNote('هاي عملاء التدريب على هذا الجهاز. بس تربط حسابك السحابي بيظهروا عملاء متجرك الحقيقيين هون.');
    }
   }catch(e){if(alive){setRows([]);setSource('empty');setNote('ما قدرنا نقرأ العملاء هلا: '+(e as Error).message)}}
   finally{if(alive)setLoading(false)}
  }
  void load();return()=>{alive=false}
 },[]);
 const counts=useMemo(()=>Object.fromEntries(segments.map(s=>[s.id,rows.filter(c=>inSegment(c,s.id,now)).length])),[rows,now]);
 const visible=useMemo(()=>rows
  .filter(c=>inSegment(c,segment,now))
  .filter(c=>!query.trim()||(c.name+' '+c.contact+' '+c.id).toLowerCase().includes(query.trim().toLowerCase()))
  .sort((a,b)=>sort==='visits'?b.visits-a.visits:sort==='balance'?b.balance-a.balance:b.last-a.last),
 [rows,segment,query,sort,now]);
 function exportCSV(){
  const head=['الاسم','التواصل','الرصيد','الزيارات','المكافآت','آخر زيارة','فتح المحفظة (ويب)','المصدر'];
  const label=source==='cloud'?'بيانات متجرك الحقيقية':'بيانات تدريب محلية';
  const lines=[head,...visible.map(c=>[c.name,c.contact,c.balance,c.visits,c.rewards,c.last?new Date(c.last).toISOString().slice(0,10):'',walletOpened[c.id]?new Date(walletOpened[c.id]).toISOString().slice(0,10)+' (محلي)':'غير معروف',label])];
  const blob=new Blob(['\uFEFF'+lines.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\n')],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='qurb-customers.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500);
 }
 const knownOpened=rows.filter(c=>walletOpened[c.id]).length;
 const totalVisits=rows.reduce((n,c)=>n+c.visits,0),totalRewards=rows.reduce((n,c)=>n+c.rewards,0);
 const stats=[
  {label:'كل العملاء',value:rows.length,hint:'مسجّلين ببطاقتك'},
  {label:'نشطين (14 يوم)',value:counts.active||0,hint:'زاروا مؤخرًا'},
  {label:'نايمين',value:counts.lapsed||0,hint:'غايبين أكثر من 14 يوم'},
  {label:'جاهزين للمكافأة',value:counts.ready||0,hint:'رصيدهم وصل حد الهدية'},
  {label:'جدد (7 أيام)',value:counts.new||0,hint:'انضموا هالأسبوع'},
  {label:'زباين دائمين',value:counts.regulars||0,hint:'5 زيارات أو أكثر'},
  {label:'مجموع الزيارات',value:totalVisits,hint:'أختام/نقاط مسجلة'},
  {label:'متوسط زيارات العميل',value:rows.length?Math.round(totalVisits/rows.length*10)/10:0,hint:'مجموع الزيارات ÷ العملاء'},
  {label:'مكافآت مستبدلة',value:totalRewards,hint:'عمليات استبدال مسجلة'},
  {label:'فتحوا المحفظة (معروف)',value:knownOpened,hint:'من سجل هالجهاز المحلي بس'},
 ];
 const enroll=typeof location!=='undefined'?location.origin+'/wallet/':'';
 const status=(c:Customer)=>c.balance>=rules.target?{label:'جاهز للمكافأة',cls:'ready'}:now-c.last>14*86400000?{label:'نايم',cls:'near'}:{label:'نشط',cls:''};
 return <WorkspaceShell active="customers" title="العملاء" description="كل مين انضم لبطاقتك، رصيده وآخر زيارة — وفلترهم حسب حالتهم." training={!configured}
  actions={<><span className={'qs-badge '+(source==='cloud'?'':'demo')}>{source==='cloud'?'بيانات متجرك الحقيقية':source==='local'?'عملاء تدريب محليين':'لا عملاء بعد'}</span>
   <button className="work-btn secondary" disabled={!visible.length} onClick={exportCSV}><Stamp id="archive" size={18}/> تصدير CSV</button></>}>
  {note&&<div className="qs-banner" role="note"><Stamp id="shield-check" size={24}/><div><b>{source==='local'?'وضع التدريب':'قائمة العملاء'}</b><p>{note}</p></div></div>}

  <details className="work-panel" style={{marginBottom:16}}>
   <summary style={{cursor:'pointer',fontWeight:800,color:'#123d2e',fontSize:18}}>إحصاءات العملاء <small style={{fontWeight:400}}>— {source==='cloud'?'من بيانات متجرك الحقيقية':'من بيانات التدريب على هالجهاز'}، اضغط للفتح/الإغلاق</small></summary>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:10,marginTop:14}}>
    {stats.map(st=><div key={st.label} style={{background:'#d7f0a5',borderRadius:16,padding:'12px 14px',color:'#123d2e'}}>
     <small>{st.label}</small><div style={{fontSize:26,fontWeight:800,lineHeight:1.2}}>{number(st.value)}</div><small>{st.hint}</small></div>)}
   </div>
   <p style={{marginTop:12}}><small>بصراحة عن «فتح المحفظة»: ما في تتبّع خادم لفتح محفظة الويب بعد، فالمعروف هون بس اللي انسجّل محليًا على هالجهاز ({number(knownOpened)} من {number(rows.length)}). الباقي «غير معروف» — مش صفر ومش تخمين.</small></p>
  </details>

  <div className="qs-segments" role="group" aria-label="شرائح العملاء">
   {segments.map(s=><button key={s.id} aria-pressed={segment===s.id} className={segment===s.id?'picked':''} onClick={()=>setSegment(s.id)}>
    <b>{s.label}</b><span>{number(counts[s.id]||0)}</span><small>{s.hint}</small></button>)}
  </div>

  <section className="work-panel">
   <div className="qs-customer-tools">
    <label className="work-search"><Stamp id="scan-line" size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="ابحث بالاسم أو الرقم أو المعرّف…" aria-label="بحث العملاء"/></label>
    <label className="qs-sort">ترتيب حسب<select value={sort} onChange={e=>setSort(e.target.value as typeof sort)}>
     <option value="last">آخر زيارة</option><option value="visits">عدد الزيارات</option><option value="balance">الرصيد</option></select></label>
   </div>
   {loading?<p className="work-empty" role="status">جارٍ تحميل العملاء…</p>
   :!rows.length?<div className="qs-empty">
     <span><Stamp id="person-standing" size={34}/></span>
     <h2>لسه ما عندك عملاء</h2>
     <p>حط ستاند الـ QR على الكاونتر أو ابعت رابط الانضمام لزباينك. أول ما يمسحوا وينضموا، بيظهروا هون برصيدهم وزياراتهم.</p>
     <div className="qs-actions" style={{justifyContent:'center'}}>
      <a className="work-btn primary" href="/onboarding/">جهّز ستاند الـ QR</a>
      <button className="work-btn secondary" onClick={()=>{navigator.clipboard?.writeText(enroll);setCopied('اننسخ رابط الانضمام.')}}>نسخ رابط الانضمام</button>
     </div>{copied&&<p className="qs-saved" role="status">{copied}</p>}
    </div>
   :!visible.length?<p className="work-empty">ما في عملاء بهاي الشريحة أو البحث. جرّب شريحة ثانية.</p>
   :<div className="work-table-wrap"><table className="work-table"><thead><tr><th>العميل</th><th>الحالة</th><th>الرصيد</th><th>زيارات</th><th>مكافآت</th><th>آخر زيارة</th><th title="ما في تتبّع خادم لفتح محفظة الويب بعد؛ المعروض سجل محلي على هالجهاز إن وجد، وغيره غير معروف">فتح المحفظة (ويب)</th></tr></thead><tbody>
     {visible.map((c,i)=>{const st=status(c);return <motion.tr key={c.id} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{delay:Math.min(i,10)*.04}}>
      <td><div className="work-customer"><span className={'work-customer-avatar tint-'+(i%3)}>{c.name[0]||'؟'}</span><div><strong>{c.name}</strong>{c.contact&&<small dir="ltr">{c.contact}</small>}</div></div></td>
      <td><span className={'work-tag '+st.cls}>{st.label}</span></td>
      <td><div className="work-progress-row"><b>{number(c.balance)}</b><span className="work-progress"><i style={{width:Math.min(100,c.balance/rules.target*100)+'%'}}/></span><small>/ {number(rules.target)}</small></div></td>
      <td>{number(c.visits)}</td><td>{number(c.rewards)}</td>
      <td>{c.last?new Intl.DateTimeFormat('ar-u-nu-latn',{day:'numeric',month:'short'}).format(c.last):'—'}</td>
      <td>{walletOpened[c.id]?<span title="مسجّل محليًا على هالجهاز بس">{new Intl.DateTimeFormat('ar-u-nu-latn',{day:'numeric',month:'short'}).format(walletOpened[c.id])} <small>(محلي)</small></span>:<span className="qs-muted" title="ما في تتبّع خادم لفتح المحفظة بعد">غير معروف</span>}</td></motion.tr>})}
    </tbody></table></div>}
  </section>
 </WorkspaceShell>
}
