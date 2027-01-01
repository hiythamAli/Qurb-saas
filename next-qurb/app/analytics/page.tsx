'use client';
import {toCsv} from '@/lib/csv';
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

type Source='cloud'|'local'|'illustrative';
const periods=[{value:7,label:'7 أيام'},{value:30,label:'30 يومًا'},{value:90,label:'3 أشهر'}];
const names=['سارة','أحمد','نور','ليان','يوسف','مريم','كريم','هبة','عمر','رنا','طارق','دينا'];

function illustrativeEntries(days:number,now:number):Entry[]{
 // Deterministic example shape only: lunch/evening peaks and a quiet afternoon.
 const hours=[8,9,10,11,12,13,14,15,16,17,18,19,20,21];
 const weights=[2,4,5,7,11,10,6,2,2,3,6,9,8,5];
 const rows:Entry[]=[];let seed=17;
 const rand=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
 for(let day=days-1;day>=0;day--){
  const visits=18+Math.floor(rand()*16)+(day%7===5?10:0);
  for(let i=0;i<visits;i++){
   let pick=rand()*weights.reduce((a,b)=>a+b,0),hour=12;
   for(let h=0;h<hours.length;h++){pick-=weights[h];if(pick<=0){hour=hours[h];break}}
   const at=new Date(now-day*86400000);at.setHours(hour,Math.floor(rand()*60),0,0);
   const member='demo-'+(1+Math.floor(rand()*72));
   rows.push({id:`ill-${day}-${i}`,member,at:at.getTime(),kind:'stamp',delta:1});
   if(rand()<.055)rows.push({id:`ill-r-${day}-${i}`,member,at:at.getTime()+60000,kind:'redeem',delta:-rules.target});
  }
 }
 return rows;
}
function cloudEntries(data:any):Entry[]{
 const candidates=[data?.entries,data?.events,data?.transactions,data?.ledger,data?.activity];
 const raw=candidates.find(Array.isArray);
 if(!raw)return [];
 return raw.map((r:any,i:number)=>({
  id:String(r.id||i),member:String(r.member||r.member_id||r.customer_id||r.wallet_id||''),
  at:new Date(r.at||r.created_at||r.happened_at||0).getTime(),
  kind:(r.kind||r.type||'stamp') as Entry['kind'],delta:Number(r.delta??r.quantity??1),
 })).filter((r:Entry)=>r.member&&Number.isFinite(r.at)&&r.at>0);
}

export default function Analytics(){
 const [days,setDays]=useState(30),[rows,setRows]=useState<Entry[]>([]),[source,setSource]=useState<Source>('illustrative');
 const [loading,setLoading]=useState(true),[note,setNote]=useState(''),[now,setNow]=useState(0);
 useEffect(()=>{let alive=true;const started=Date.now();setNow(started);
  async function load(){
   try{
    if(configured){
     const rd=await loadRealData().catch(()=>null);const real=rd?rd.entries:[];
     if(!alive)return;
     if(rd){setRows(real);setSource('cloud');if(!real.length)setNote('لسه ما في عمليات مسجّلة بمتجرك. أول ختم بينضاف من الكاشير بيظهر هون بأرقام حقيقية.')}
     else{setRows(illustrativeEntries(90,started));setSource('illustrative');setNote('سجّل دخولك واربط متجرك لتشوف أرقامك الحقيقية. الرسوم تحت مثال توضيحي لشكل التقرير، مش أرقام متجرك.')}
    }else{
     const local=await demoEntries();if(!alive)return;
     setRows(local);setSource('local');setNote('هاي أرقام سجل التدريب المحلي على هذا الجهاز، وبتتغير لما تستخدم الكاشير التدريبي.');
    }
   }catch(e){if(alive){setRows(illustrativeEntries(90,started));setSource('illustrative');setNote('ما قدرنا نقرأ بيانات حقيقية هلا، فالمعروض مثال توضيحي موسوم بوضوح. '+(e as Error).message)}}
   finally{if(alive)setLoading(false)}
  }
  void load();return()=>{alive=false}
 },[]);
 const recent=useMemo(()=>rows.filter(r=>r.at>=now-days*86400000&&r.at<=now),[rows,days,now]);
 const earns=recent.filter(r=>r.kind==='stamp'||r.kind==='points');
 const stamps=earns.reduce((n,r)=>n+Math.max(0,r.delta),0);
 const rewards=recent.filter(r=>r.kind==='redeem').length;
 const byMember=useMemo(()=>{const map=new Map<string,Entry[]>();earns.forEach(r=>map.set(r.member,[...(map.get(r.member)||[]),r]));return map},[earns]);
 const active=byMember.size;
 const returning=[...byMember.values()].filter(list=>new Set(list.map(r=>new Date(r.at).toDateString())).size>=2).length;
 const returnRate=active?Math.round(returning/active*100):0;
 const hours=useMemo(()=>Array.from({length:14},(_,i)=>{const hour=i+8;return {hour,count:earns.filter(r=>new Date(r.at).getHours()===hour).length}}),[earns]);
 const peakHour=Math.max(1,...hours.map(h=>h.count));
 const quietWindow=useMemo(()=>{let best={from:15,total:Infinity};for(let i=0;i<=hours.length-3;i++){const total=hours.slice(i,i+3).reduce((n,h)=>n+h.count,0);if(total<best.total)best={from:hours[i].hour,total}}return best},[hours]);
 const quietHours=new Set([quietWindow.from,quietWindow.from+1,quietWindow.from+2]);
 const top=useMemo(()=>[...byMember.entries()].map(([id,list])=>({id,visits:new Set(list.map(r=>new Date(r.at).toDateString())).size,stamps:list.reduce((n,r)=>n+Math.max(0,r.delta),0),last:Math.max(...list.map(r=>r.at))})).sort((a,b)=>b.visits-a.visits||b.stamps-a.stamps).slice(0,6),[byMember]);
 const dormant=useMemo(()=>{const cutoff=now-14*86400000;const all=new Map<string,number>();rows.filter(r=>r.kind==='stamp'||r.kind==='points').forEach(r=>all.set(r.member,Math.max(all.get(r.member)||0,r.at)));return [...all.values()].filter(at=>at<cutoff).length},[rows,now]);
 const near=useMemo(()=>{const balances=new Map<string,number>();rows.forEach(r=>balances.set(r.member,(balances.get(r.member)||0)+r.delta));return [...balances.values()].filter(b=>b>=rules.target-2&&b<rules.target).length},[rows]);
 const sourceLabel=source==='cloud'?'بيانات متجرك الحقيقية':source==='local'?'بيانات تدريب محلية':'مثال توضيحي — مش أرقام متجرك';
 const kpis=[
  {icon:'person-standing',label:'عملاء نشطين',value:active,detail:'زاروا مرة على الأقل بالفترة'},
  {icon:'timer-reset',label:'عملاء رجعوا',value:returning,detail:number(returnRate)+'% من النشطين رجعوا بيوم ثاني'},
  {icon:'badge-check',label:'أختام انكسبت',value:stamps,detail:'عمليات كسب مسجّلة بالفترة'},
  {icon:'gift',label:'مكافآت استُبدلت',value:rewards,detail:'هدايا وصلت لعملائك'},
 ];
 function exportCSV(){
  const lines=[['المؤشر','القيمة','المصدر'],['عملاء نشطين',active,sourceLabel],['عملاء رجعوا',returning,sourceLabel],['نسبة الرجوع %',returnRate,sourceLabel],['أختام',stamps,sourceLabel],['مكافآت مستبدلة',rewards,sourceLabel],['أهدأ 3 ساعات',`${quietWindow.from}:00-${quietWindow.from+3}:00`,sourceLabel]];
  const blob=new Blob([toCsv(lines)],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='qurb-analytics.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500);
 }
 const hourLabel=(h:number)=>new Intl.DateTimeFormat('ar-u-nu-latn',{hour:'numeric'}).format(new Date(2026,0,1,h));
 const memberName=(id:string,i:number)=>members.find(m=>m.id===id)?.name||(source==='illustrative'?names[i%names.length]+' (مثال)':id.slice(0,8));
 return <WorkspaceShell active="analytics" title="التحليلات والتقارير" description="مين رجع، كم ختم انكسب، ومتى محلك بيهدأ — عشان تعرف وين الفرصة." training={!configured}
  actions={<><span className={'qs-badge '+(source==='illustrative'?'demo':'')}>{sourceLabel}</span><button className="work-btn secondary" onClick={exportCSV}><Stamp id="archive" size={18}/> تصدير CSV</button></>}>
  {note&&<div className="qs-banner" role="note"><Stamp id="shield-check" size={24}/><div><b>{sourceLabel}</b><p>{note}</p></div></div>}
  <div className="work-toolbar"><div><h2>أداء الولاء</h2><p>{loading?'جارٍ تجهيز التقرير…':'آخر '+number(days)+' يوم.'}</p></div>
   <div className="work-periods" aria-label="الفترة">{periods.map(p=><button key={p.value} aria-pressed={days===p.value} onClick={()=>setDays(p.value)}>{p.label}</button>)}</div></div>

  <div className="qs-kpis">{kpis.map((k,i)=><motion.article key={k.label} className="work-stat" initial={{opacity:0,y:18,scale:.97}} animate={{opacity:1,y:0,scale:1}} whileHover={{y:-4}} transition={{delay:i*.06,type:'spring',stiffness:300,damping:26}}>
   <span className="work-stat-icon"><Stamp id={k.icon} size={23}/></span><span>{k.label}</span><strong>{loading?'—':number(k.value)}</strong><small>{k.detail}</small></motion.article>)}</div>

  <div className="qs-grid"><div className="qs-stack">
   <section className="work-panel"><div className="work-panel-head"><div><h2>ساعات الزيارة والساعات الهادية</h2><p>الأعمدة الفاتحة هي أهدأ 3 ساعات متتالية بالفترة — هاي فرصتك لعرض يرجّع الناس.</p></div><span className="qs-badge">{hourLabel(quietWindow.from)} – {hourLabel(quietWindow.from+3)}</span></div>
    <div className="qs-chart" role="img" aria-label={'زيارات كل ساعة: '+hours.map(h=>hourLabel(h.hour)+'، '+h.count).join('؛ ')}>
     {hours.map(h=><div key={h.hour} className={'qs-hour '+(quietHours.has(h.hour)?'quiet':'')} title={hourLabel(h.hour)+' — '+number(h.count)+' زيارة'}><b>{h.count?number(h.count):''}</b><i style={{height:Math.max(2,h.count/peakHour*100)+'%'}}/><small>{hourLabel(h.hour)}</small></div>)}
    </div>
    <div className="qs-legend"><span><i/> زيارات</span><span className="quiet"><i/> أهدأ 3 ساعات</span><span>{sourceLabel}</span></div>
   </section>

   <section className="work-panel"><div className="work-panel-head"><div><h2>رحلة العميل</h2><p>من أول زيارة لحد المكافأة.</p></div></div>
    <div className="qs-funnel">
     {[{label:'زاروا',value:active},{label:'رجعوا بيوم ثاني',value:returning},{label:'قربوا من الهدية',value:near},{label:'استبدلوا مكافأة',value:rewards}].map((row,i)=><div className="qs-funnel-row" key={row.label}><span>{row.label}</span><div className="qs-funnel-track"><motion.i initial={{width:0}} animate={{width:(active?Math.min(100,row.value/active*100):0)+'%'}} transition={{delay:i*.08,duration:.55}}/></div><b>{number(row.value)}</b></div>)}
    </div>
   </section>

   <section className="work-panel"><div className="work-panel-head"><div><h2>أكثر العملاء رجوعًا</h2><p>{source==='illustrative'?'أسماء مثال لتوضيح شكل التقرير.':'حسب أيام الزيارة المختلفة بالفترة.'}</p></div></div>
    {!top.length?<p className="work-empty">لا توجد زيارات بهاي الفترة بعد.</p>:<div className="work-table-wrap"><table className="work-table"><thead><tr><th>العميل</th><th>أيام زيارة</th><th>أختام</th><th>آخر زيارة</th></tr></thead><tbody>
     {top.map((row,i)=><tr key={row.id}><td><div className="work-customer"><span className={'work-customer-avatar tint-'+(i%3)}>{memberName(row.id,i)[0]}</span><strong>{memberName(row.id,i)}</strong></div></td><td>{number(row.visits)}</td><td>{number(row.stamps)}</td><td>{new Intl.DateTimeFormat('ar-u-nu-latn',{day:'numeric',month:'short'}).format(row.last)}</td></tr>)}
    </tbody></table></div>}
   </section>
  </div>

  <aside className="work-panel"><div className="work-panel-head"><div><h2>شو تعمل بهالأرقام؟</h2><p>اقتراحات عملية، وإنت بتقرر.</p></div><span className="work-panel-icon"><Stamp id="sparkles"/></span></div>
   <div className="qs-insight"><span><Stamp id="moon-star" size={21}/></span><div><b>املأ {hourLabel(quietWindow.from)} – {hourLabel(quietWindow.from+3)}</b><p>هاي أهدأ ساعاتك. جرّب عرضًا قصيرًا بهالوقت بدل خصم طول اليوم.</p><a className="work-btn secondary" style={{marginTop:10}} href="/notifications/">جهّز عرض الساعات الهادية</a></div></div>
   <div className="qs-insight"><span><Stamp id="timer-reset" size={21}/></span><div><b>{number(dormant)} عميل نايم</b><p>ما زاروا من أكثر من 14 يوم. تذكير واحد محترم ممكن يرجّع جزء منهم.</p><a className="work-btn secondary" style={{marginTop:10}} href="/notifications/">راجع إعداد الاسترجاع</a></div></div>
   <div className="qs-insight"><span><Stamp id="gift" size={21}/></span><div><b>{number(near)} قربوا من الهدية</b><p>باقي لهم ختم أو ختمان. تنبيه القرب بيذكّرهم لما يكونوا حوالين المحل.</p><a className="work-btn secondary" style={{marginTop:10}} href="/notifications/">راجع تنبيه القرب</a></div></div>
   <div className="qs-insight"><span><Stamp id="shield-check" size={21}/></span><div><b>مصدر الأرقام</b><p>{source==='cloud'?'من سجل عمليات متجرك الحقيقي.':source==='local'?'من سجل التدريب على هذا الجهاز.':'مثال توضيحي لشكل التقرير.'}</p></div></div>
  </aside></div>
 </WorkspaceShell>
}
