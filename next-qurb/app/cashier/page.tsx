'use client';
import {useEffect,useState,useRef} from 'react';
import {AnimatePresence,motion} from 'framer-motion';
import {WorkspaceShell,number,dateLabel,eventTitle,eventIcon} from '@/components/workspace-shell';
import {Scanner} from '@/components/scanner';
import {defaultAntiSpam,antiSpamLabels} from '@/lib/antispam';
import {Stamp} from '@/features/studio/Artwork';
import {members,act,demoEntries,balance} from '@/lib/demo';
import {configured,cloud} from '@/lib/cloud';
import {service} from '@/lib/service';
import {pending,enqueue,connectStation,sync,retryBlocked,type Station,type Pending,type SyncReport} from '@/lib/queue';
import {readInvoiceSettings,stampsForInvoice,invoiceModeLabel,encodeClaim,type InvoiceClaim} from '@/lib/invoice';
import {read} from '@/lib/local';
import {rules,type Entry, type Kind} from '@/features/loyalty/core';
import '../workspace-sections.css';

export default function Cashier(){
 const [list,setList]=useState<Entry[]>([]),[card,cardSet]=useState('Q-4101'),[search,find]=useState(''),[quantity,qty]=useState(1),[amount,cost]=useState('5'),[message,msg]=useState(''),[error,setError]=useState(false),[online,net]=useState(true),[busy,wait]=useState(false),[station,stationSet]=useState<Station>(),[queue,setQueue]=useState<Pending[]>([]),[mode,setMode]=useState<'stamp'|'points'>('stamp'),[clock,setClock]=useState(0),[loaded,setLoaded]=useState(false),[autoNext,setAutoNext]=useState(true),[manual,setManual]=useState(''),[syncing,setSyncing]=useState(false),[lastSync,setLastSync]=useState(''),[invItems,setInvItems]=useState(1),[invAmount,setInvAmount]=useState(35),[invNo,setInvNo]=useState(''),[invQr,setInvQr]=useState(''),[invMsg,setInvMsg]=useState(''),lock=useRef(false),stationRef=useRef<Station|undefined>(undefined);
 const training=!configured;
 async function flush(s:Station,retry=false){setSyncing(true);try{const r:SyncReport=retry?await retryBlocked(s):await sync(s);setQueue(await pending(s));
  if(r.synced)msg('رجع النت وتزامنت '+number(r.synced)+' عملية لحالها ✅');
  else if(r.error&&navigator.onLine){setError(true);msg('المزامنة واقفة مؤقتًا وبنعيدها لحالنا: '+r.error)}
  if(!r.remaining&&!r.blocked)setLastSync(new Date().toLocaleTimeString('ar-u-nu-latn'));return r}finally{setSyncing(false)}}
 useEffect(()=>{let active=true;setClock(Date.now());if(training)demoEntries().then(v=>{if(active){setList(v);setLoaded(true)}}).catch(()=>{if(active){setError(true);msg('تعذّر فتح سجل الجهاز')}});else{cardSet('');read<Station>('station').then(s=>{if(active&&s)stationSet(s)}).catch(()=>{if(active){setError(true);msg('تعذّر قراءة إعدادات الجهاز')}}).finally(()=>{if(active)setLoaded(true)});}
 try{const v=localStorage.getItem('qurb/cashier-auto-next/v1');if(v!==null)setAutoNext(v==='1')}catch{}
 const network=()=>net(navigator.onLine);network();window.addEventListener('online',network);window.addEventListener('offline',network);return()=>{active=false;window.removeEventListener('online',network);window.removeEventListener('offline',network)}},[training]);
 useEffect(()=>{stationRef.current=station;if(station){pending(station).then(setQueue).catch(()=>{});if(navigator.onLine)void flush(station)}},[station]);
 useEffect(()=>{const kick=()=>{net(navigator.onLine);const s=stationRef.current;if(s&&navigator.onLine)void flush(s)};
  const vis=()=>{if(document.visibilityState==='visible')kick()};
  const swMsg=(e:MessageEvent)=>{if(e.data?.type==='qurb-scan-sync')kick()};
  window.addEventListener('online',kick);window.addEventListener('focus',kick);window.addEventListener('pageshow',kick);document.addEventListener('visibilitychange',vis);navigator.serviceWorker?.addEventListener('message',swMsg);
  const t=setInterval(kick,30000);
  return()=>{window.removeEventListener('online',kick);window.removeEventListener('focus',kick);window.removeEventListener('pageshow',kick);document.removeEventListener('visibilitychange',vis);navigator.serviceWorker?.removeEventListener('message',swMsg);clearInterval(t)}},[]);
 const member=members.find(m=>m.id===card),total=training?balance(list,card):0,available=Math.floor(total/rules.target),progress=available?rules.target:total%rules.target;
 const last=list.slice().reverse().find(e=>e.member===card&&e.kind!=='undo'&&!list.some(x=>x.target===e.id)),undoRemaining=last?Math.max(0,Math.ceil((last.at+rules.undoMs-clock)/1000)):0;
 useEffect(()=>{if(!training||!last||undoRemaining<=0)return;const t=setInterval(()=>setClock(Date.now()),1000);return()=>clearInterval(t)},[training,last?.id,undoRemaining>0]);
 async function run(fn:()=>Promise<void>){if(lock.current)return;lock.current=true;wait(true);msg('');setError(false);try{await fn()}catch(e){setError(true);msg((e as Error).message)}finally{wait(false);lock.current=false}}
 async function post(kind:Kind){
  if(training){if(!members.some(m=>m.id===card))throw Error('اختر بطاقة تدريب');setList(await act(card,kind,kind==='points'?Math.round(Number(amount)*100):quantity));setClock(Date.now());msg(kind==='redeem'?'تم تسجيل الاستبدال في التدريب.':kind==='undo'?'تم التراجع عن العملية.':'حُفظت العملية في سجل التدريب.')}
  else{if(!station)throw Error('اربط هذا الجهاز بالفرع أولًا');if(kind!=='stamp'&&kind!=='points')throw Error('تتطلب هذه العملية تأكيدًا من المالك');await enqueue(station,card,kind==='points'?{amount_minor:Math.round(Number(amount)*100)}:{quantity});setQueue(await pending(station));await flush(station);msg(navigator.onLine?'انحفظت العملية وعم تتزامن.':'ما في نت — انحفظت العملية على الجهاز وبتتزامن لحالها أول ما يرجع.')}
  if(navigator.vibrate&&document.documentElement.dataset.mode!=='eco')navigator.vibrate(40);
 }
 function select(code:string){cardSet(code);setError(false);msg('');setClock(Date.now())}
 function toggleAutoNext(v:boolean){setAutoNext(v);try{localStorage.setItem('qurb/cashier-auto-next/v1',v?'1':'0')}catch{}}
 function manualEntry(){const q=manual.trim();if(!q){setError(true);msg('اكتب رقم العميل أو كود البطاقة أولًا.');return}
  if(training){const m=members.find(x=>x.id.toLowerCase()===q.toLowerCase()||x.last===q.replace(/\D/g,'')||x.name===q);if(!m){setError(true);msg('ما لقينا عميل بهالرقم/الكود في بطاقات التدريب.');return}select(m.id);msg('تم تحديد العميل يدويًا: '+m.name)}
  else{select(q);msg('تم إدخال الكود يدويًا. راجعه قبل اعتماد العملية.')}}
 async function makeInvoiceQr(){const cfg=readInvoiceSettings(),stamps=stampsForInvoice(cfg,invItems,invAmount);
  if(stamps<1){setInvMsg('هالفاتورة ما بتعطي ختم حسب قاعدة متجرك. زيد الأصناف/المبلغ أو عدّل القاعدة من الإعدادات.');setInvQr('');return}
  if(!training&&!station){setInvMsg('اربط هالجهاز بالفرع أولًا — رمز الفاتورة الحقيقي بينعمل على الخادم عشان ما يتزوّر.');setInvQr('');return}
  const now=Date.now(),claim:InvoiceClaim={v:training?1:2,token:crypto.randomUUID(),store:training?'مطعم الدار':'متجر قُرب',merchant_id:station?.merchant_id,branch_id:station?.branch_id,invoice:invNo.trim().slice(0,64)||('INV-'+new Date(now).toISOString().slice(0,10)+'-'+Math.floor(1000+Math.random()*9000)),items:invItems,amount:invAmount,stamps,mode:cfg.invoiceMode,issued_at:now,expires_at:now+Math.min(168,Math.max(1,cfg.invoiceExpiryHours))*3600000};
  if(!training){ // Server-issued single-use token: staff RLS insert; customer claim is verified against this row.
   try{const sb=await cloud();const {data:{user}}=await sb.auth.getUser();if(!user)throw Error('no-session');
    const {error}=await sb.from('invoice_tokens').insert({token:claim.token,merchant_id:station!.merchant_id,branch_id:station!.branch_id,invoice_no:claim.invoice,stamps:claim.stamps,expires_at:new Date(claim.expires_at).toISOString(),created_by:user.id});
    if(error)throw Error(error.message);
   }catch{setInvMsg('ما قدرنا نعمل رمز فاتورة آمن على الخادم هلا — ما عملنا QR. شيّك النت وجرّب تاني.');setInvQr('');return}
  }
  const url=location.origin+'/wallet/?'+(training?'demo=1&':'')+'claim='+encodeClaim(claim);
  const img=await (await import('qrcode')).toDataURL(url,{margin:2,width:420,color:{dark:'#123d2e',light:'#ffffff'}});
  setInvQr(img);setInvMsg('فاتورة '+claim.invoice+' · '+invoiceModeLabel(cfg.invoiceMode)+' · بتعطي '+number(stamps)+' ختم مرة وحدة بس.');}
 const pendingCount=queue.filter(i=>!i.error).length;
 const validAmount=Number.isFinite(Number(amount))&&Math.round(Number(amount)*100)>=(training?rules.unit:1);
 const canAct=loaded&&!busy&&(training?Boolean(member):Boolean(station&&card.trim()));
 const actions=<><span className={'work-network '+(online?'':'offline')}><i/>{online?'متصل':'دون اتصال'}</span><span className="work-queue-pill"><Stamp id="archive" size={17}/>{syncing?'عم تتزامن…':number(pendingCount)+' معلّقة'}</span></>;
 return <WorkspaceShell active="cashier" title="كاشير الفرع" description={training?'أضف ختمًا أو نقاطًا، واستبدل مكافأة بطاقة تدريبية.':'اختر بطاقة العميل واعتمد العملية وفق صلاحيات الفرع.'} training={training} actions={actions}>
  <div className="work-notice"><Stamp id={training?'badge-check':'lock-keyhole'} size={20}/><span>{training?'وضع التدريب: البيانات محلية ولا تُحسب ضمن أرصدة العملاء الحقيقيين.':'تُعتمد الأرصدة بعد وصول العمليات إلى سجل المتجر. العمليات المعلّقة ليست أرصدة معتمدة.'}</span></div>
  {!training&&!station&&<section className="work-panel work-connect"><div><h2>ربط الجهاز بالفرع</h2><p>اربط الجهاز أولًا للوصول إلى عمليات هذا الفرع.</p></div><button className="work-btn primary" disabled={busy} onClick={()=>run(async()=>{const b=await service('bootstrap');const shop=b.merchants?.[0],branch=shop?.branches?.[0];if(!branch)throw Error('سجّل دخولك وأكمل إعداد الفرع');stationSet(await connectStation(shop.id,branch.id))})}>ربط الجهاز</button></section>}
  <div className="work-cashier-grid"><section className="work-panel work-lookup"><div className="work-panel-head"><div><h2>تحديد العميل</h2><p>امسح بطاقة أو ابحث عنها.</p></div><span className="work-panel-icon"><Stamp id="scan-line"/></span></div>
   <div className="work-scan-area"><div className="work-scan-graphic" aria-hidden="true"><i/><i/><i/><i/><Stamp id="qr-code" size={59}/><span/></div><Scanner autoNext={autoNext} onCode={s=>{select(s);msg(autoNext?'تمت قراءة البطاقة — جاهز للبطاقة اللي بعدها.':'تمت قراءة البطاقة.')}}/></div>
<div style={{display:'grid',gap:10,marginTop:12}}>
    <label className="qs-switch"><input type="checkbox" checked={autoNext} onChange={e=>toggleAutoNext(e.target.checked)}/><i/>مسح البطاقة التالية تلقائيًا</label>
    <small>{autoNext?'الكاميرا بتضل مفتوحة وبتلقط البطاقة اللي بعدها لحالها.':'الكاميرا بتسكّر بعد كل بطاقة. الاختيار بينحفظ على هذا الجهاز.'}</small>
    <form onSubmit={e=>{e.preventDefault();manualEntry()}} style={{display:'flex',gap:8,flexWrap:'wrap'}}>
     <input dir="ltr" value={manual} onChange={e=>setManual(e.target.value)} placeholder={training?'رقم العميل أو كود البطاقة — مثال 4101':'رقم العميل أو رمز البطاقة'} aria-label="إدخال رقم العميل أو كود البطاقة يدويًا" style={{flex:'1 1 200px'}}/>
     <button type="submit" className="work-btn secondary">تحديد العميل يدويًا</button>
    </form>
   </div>
   {training?<><label className="work-search"><Stamp id="search" size={19}/><input value={search} onChange={e=>find(e.target.value)} placeholder="اسم العميل أو كود البطاقة" aria-label="بحث بالاسم أو كود البطاقة"/></label><div className="work-member-list">{members.filter(m=>(m.id+m.name).includes(search)).map((m,i)=><button key={m.id} className={m.id===card?'selected':''} aria-pressed={m.id===card} onClick={()=>select(m.id)}><span className={'work-customer-avatar tint-'+i}>{m.name[0]}</span><span><strong>{m.name}</strong><small dir="ltr">{m.id}</small></span><span className="work-member-end">{m.id===card?<Stamp id="badge-check" size={21}/>:<span dir="ltr">{number(balance(list,m.id))}</span>}</span></button>)}{!members.some(m=>(m.id+m.name).includes(search))&&<p className="work-empty">لا توجد بطاقة تطابق البحث.</p>}</div></>:<label>رمز البطاقة الموقّع<input dir="ltr" value={card} onChange={e=>select(e.target.value)} placeholder="امسح QR أو أدخل الرمز"/></label>}
  </section>
  <section className="work-panel work-transaction"><div className="work-panel-head"><div><h2>عملية الولاء</h2><p>{training?'أرصدتك التدريبية الحالية.':'تحقق من البطاقة قبل اعتماد العملية.'}</p></div><span className="work-panel-icon"><Stamp id="ticket"/></span></div>
   <AnimatePresence mode="wait"><motion.div key={training?card:'cloud'} initial={{opacity:0,y:12,scale:.985,filter:'blur(4px)'}} animate={{opacity:1,y:0,scale:1,filter:'blur(0px)'}} exit={{opacity:0,y:-8,scale:.99}} transition={{type:'spring',stiffness:340,damping:30}} className="work-client-card"><div className="work-client-info"><span className="work-client-avatar"><Stamp id={training?'wheat':'qr-code'} size={31}/></span><div><small>{training?'مخبز الحارة · بطاقة أختام':'بطاقة العميل'}</small><h3>{training?member?.name||'بطاقة غير معروفة':card?'تم إدخال الرمز':'بانتظار المسح'}</h3></div>{training&&member&&<span className="work-client-balance"><b>{number(total)}</b><small>الرصيد</small></span>}</div>
   {training&&member&&<><div className="work-cashier-stamps" aria-label={'التقدم '+progress+' من '+rules.target}>{Array.from({length:rules.target},(_,i)=><motion.span key={i} className={i<progress?'filled':''} initial={false} animate={i<progress?{scale:[.9,1.14,1],rotate:[0,-4,0]}:{scale:1}} transition={{duration:.38,ease:[.34,1.56,.64,1]}}><Stamp id={i===rules.target-1&&i>=progress?'gift':'wheat'} size={22}/></motion.span>)}</div><div className="work-client-footer"><span>{available?number(available)+' مكافأة جاهزة':'باقي '+number(rules.target-progress)+' ختم'}</span><span dir="ltr">{progress}/{rules.target}</span></div></>}
   </motion.div></AnimatePresence>
   <div className="work-operation-tabs" role="group" aria-label="نوع العملية"><button aria-pressed={mode==='stamp'} onClick={()=>setMode('stamp')}><Stamp id="badge-check"/> الأختام</button><button aria-pressed={mode==='points'} onClick={()=>setMode('points')}><Stamp id="coins"/> النقاط</button></div>
   {mode==='stamp'?<div className="work-operation-fields"><label>عدد الأختام</label><div className="work-quantity">{Array.from({length:rules.max},(_,i)=><button key={i+1} aria-pressed={quantity===i+1} onClick={()=>qty(i+1)}>{number(i+1)}</button>)}</div><motion.button whileTap={{scale:.98}} className="work-btn primary work-action-primary" disabled={!canAct} onClick={()=>run(()=>post('stamp'))}><Stamp id="badge-check" size={23}/>{busy?'جارٍ التنفيذ…':'إضافة '+number(quantity)+' ختم'}</motion.button></div>:<div className="work-operation-fields"><label>مبلغ الفاتورة<input type="number" min="0.01" step=".01" value={amount} onChange={e=>cost(e.target.value)} inputMode="decimal"/></label><small>{training?'قيمة تدريبية بوحدتين عشريتين، دون عملة فعلية.':'تحقق من العملة المعتمدة للمتجر قبل إدخال المبلغ.'}</small><motion.button whileTap={{scale:.98}} className="work-btn primary work-action-primary" disabled={!canAct||!validAmount} onClick={()=>run(()=>post('points'))}><Stamp id="coins" size={23}/> {busy?'جارٍ التنفيذ…':'احتساب النقاط'}</motion.button></div>}
   {training&&<div className="work-reward-actions"><button className="work-btn secondary" disabled={!canAct||available<1} onClick={()=>run(()=>post('redeem'))}><Stamp id="gift"/> استبدال مكافأة</button><button className="work-btn secondary" disabled={!canAct||undoRemaining<=0} onClick={()=>run(()=>post('undo'))}><Stamp id="timer-reset"/> تراجع {undoRemaining>0?'('+number(undoRemaining)+' ث)':''}</button></div>}
   <AnimatePresence>{message&&<motion.div role={error?'alert':'status'} initial={{opacity:0,y:10,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:-6}} transition={{type:'spring',stiffness:380,damping:28}} className={'work-operation-feedback '+(error?'error':'')}>{message}</motion.div>}</AnimatePresence>
  </section></div>
  <section className="work-panel"><div className="work-panel-head"><div><h2>QR ختم الفاتورة</h2><p>حطه على الفاتورة، والعميل بيمسحه وبيختم لحاله. إنت ما بتعمل شي، وكل فاتورة مرة وحدة بس.</p></div><span className="work-panel-icon"><Stamp id="qr-code"/></span></div>
   <div style={{display:'grid',gap:12}}>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:10}}>
     <label>رقم الفاتورة<input value={invNo} onChange={e=>setInvNo(e.target.value)} placeholder="تلقائي لو تركته فاضي"/></label>
     <label>عدد الأصناف/الوجبات<input type="number" min={1} max={100} value={invItems} onChange={e=>setInvItems(Math.max(1,Number(e.target.value)))}/></label>
     <label>مبلغ الفاتورة ₪<input type="number" min={0} step="0.5" value={invAmount} onChange={e=>setInvAmount(Math.max(0,Number(e.target.value)))}/></label>
    </div>
    <small>القاعدة من <a href="/settings/">الإعدادات</a>: {invoiceModeLabel(readInvoiceSettings().invoiceMode)} · هالفاتورة بتعطي {number(stampsForInvoice(readInvoiceSettings(),invItems,invAmount))} ختم.</small>
    <div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button className="work-btn primary" onClick={()=>void makeInvoiceQr()}>اعمل QR الفاتورة</button>{invQr&&<button className="work-btn secondary" onClick={()=>window.print()}>اطبعها مع الفاتورة</button>}</div>
    {invQr&&<div style={{textAlign:'center'}}><img src={invQr} width="220" height="220" alt="QR ختم الفاتورة" style={{border:'8px solid #eef4e6',borderRadius:20}}/><p><b>امسح وخد ختمك</b><br/><small>مرة وحدة بس — تصوير الفاتورة ما بيكرر الختم.</small></p></div>}
    {invMsg&&<p role="status">{invMsg}</p>}
   </div></section>
  <section className="work-panel work-history"><div className="work-panel-head"><div><h2>{training?'آخر عمليات الكاشير':'طابور المزامنة'}</h2><p>{training?'سجل آخر ثماني عمليات تدريبية.':'كل مسحة بتنحفظ على الجهاز أولًا، وبتتزامن لحالها أول ما يرجع النت.'+(lastSync?' آخر مزامنة كاملة: '+lastSync:'')}</p></div>{!training&&<button className="work-btn secondary" disabled={!station||!online||busy||syncing} onClick={()=>station&&run(async()=>{await flush(station,true)})}><Stamp id="timer-reset"/> {syncing?'عم تتزامن…':'مزامنة الآن'}</button>}</div>
   {training?<div className="work-table-wrap"><table className="work-table"><thead><tr><th>العميل</th><th>العملية</th><th>التغيير</th><th>التوقيت</th></tr></thead><tbody>{list.slice().sort((a,b)=>b.at-a.at).slice(0,8).map(e=><tr key={e.id}><td>{members.find(m=>m.id===e.member)?.name||e.member}</td><td><span className="work-history-kind"><Stamp id={eventIcon[e.kind]} size={18}/>{eventTitle[e.kind]}</span></td><td dir="ltr" className={e.delta>0?'work-positive':''}>{e.delta>0?'+':''}{number(e.delta)}</td><td>{dateLabel(e.at)}</td></tr>)}</tbody></table>{!list.length&&<p className="work-empty">لا توجد عمليات بعد.</p>}</div>:queue.length?<div className="work-table-wrap"><table className="work-table"><thead><tr><th>العملية</th><th>التوقيت</th><th>الحالة</th></tr></thead><tbody>{queue.map(e=><tr key={e.request_id}><td>{number(e.sequence)}</td><td>{dateLabel(new Date(e.happened_at).getTime())}</td><td>{e.error?'بدها مراجعة: '+e.error:e.status==='syncing'?'عم تتزامن هلا':online?'بانتظار المزامنة'+(e.attempts?' · محاولة '+number(e.attempts):''):'محفوظة أوفلاين — بتتزامن لما يرجع النت'}</td></tr>)}</tbody></table></div>:<p className="work-empty">لا توجد عمليات معلّقة.</p>}
  </section>
 <section className="work-panel"><div className="work-panel-head"><div><h2>الختم الذاتي محمي</h2><p>الزبون بيختم بنفسه، والنظام بيوقف السبام لحاله. إنت بس شوف الاستثناءات.</p></div></div><ul>{Object.values(antiSpamLabels).map(l=><li key={l}>{l}</li>)}<li>حد يومي: {defaultAntiSpam.dailyCap} ختم · انتظار {defaultAntiSpam.cooldownMinutes} دقيقة · نطاق {defaultAntiSpam.radiusMeters}م</li></ul></section></WorkspaceShell>
}
