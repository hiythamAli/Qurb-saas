'use client'
import {useEffect,useState,useRef} from 'react'
import {Shell} from '@/components/shell'
import {Scanner} from '@/components/scanner'
import {members,act,demoEntries,balance} from '@/lib/demo'
import {configured} from '@/lib/cloud'
import {service} from '@/lib/service'
import {pending,enqueue,connectStation,sync,type Station,type Pending} from '@/lib/queue'
import {read} from '@/lib/local'
import type {Entry,Kind} from '@/features/loyalty/core'
export default function Cashier(){
 const [list,setList]=useState<Entry[]>([]),[card,cardSet]=useState('Q-4101'),[search,find]=useState(''),[quantity,qty]=useState(1),[amount,cost]=useState('5'),[message,msg]=useState(''),[online,net]=useState(true),[busy,wait]=useState(false),[station,stationSet]=useState<Station>(),[queue,setQueue]=useState<Pending[]>([]),lock=useRef(false)
 const training=!configured
 async function flush(s:Station){await sync(s);setQueue(await pending(s))}
 useEffect(()=>{demoEntries().then(setList).catch(()=>msg('تعذّر فتح سجل الجهاز'));read<Station>('station').then(s=>{if(configured&&s)stationSet(s)});const network=()=>net(navigator.onLine);network();window.addEventListener('online',network);window.addEventListener('offline',network);return()=>{window.removeEventListener('online',network);window.removeEventListener('offline',network)}},[])
 useEffect(()=>{if(station){if(online)flush(station).catch(e=>msg(e.message));else pending(station).then(setQueue)}},[station,online])
 async function run(fn:()=>Promise<void>){if(lock.current)return;lock.current=true;wait(true);msg('');try{await fn()}catch(e){msg((e as Error).message)}finally{wait(false);lock.current=false}}
 async function post(kind:Kind){
  if(training){if(!members.some(m=>m.id===card))throw Error('اختر بطاقة تدريب');setList(await act(card,kind,kind==='points'?Math.round(Number(amount)*100):quantity));msg('حُفظت العملية في سجل التدريب.')}
  else{if(!station)throw Error('اربط هذا الجهاز بالفرع أولًا');if(kind!=='stamp'&&kind!=='points')throw Error('تتطلب هذه العملية تأكيدًا من المالك');await enqueue(station,card,kind==='points'?{amount_minor:Math.round(Number(amount)*100)}:{quantity});setQueue(await pending(station));await flush(station);msg(online?'راجع حالة العمليات أدناه.':'حُفظت العملية بانتظار الاتصال.')}
  if(navigator.vibrate&&document.documentElement.dataset.mode!=='eco')navigator.vibrate(40)
 }
 const member=members.find(m=>m.id===card)
 return <Shell title="كاشير الفرع"><div className="q-row"><span className="q-status">{busy?'جارٍ التنفيذ':online?'متصل':'دون اتصال'}</span><span>{queue.filter(i=>!i.error).length} معلّقة</span></div><p className="q-notice">{training?'مساحة تدريب محلية · جرّب بطاقة من القائمة. أرصدة التدريب محفوظة على جهازك.':'تُعتمد الأختام بعد وصولها إلى سجل المتجر.'}</p>
 {!training&&!station&&<button onClick={()=>run(async()=>{const b=await service('bootstrap');const shop=b.merchants?.[0],branch=shop?.branches?.[0];if(!branch)throw Error('سجّل دخولك وأكمل إعداد الفرع');stationSet(await connectStation(shop.id,branch.id))})}>ربط هذا الجهاز بالفرع</button>}
 <div className="q-box"><Scanner onCode={s=>{cardSet(s);msg('تمت قراءة البطاقة')}}/>
 {training?<><label>بحث بالاسم أو كود البطاقة<input value={search} onChange={e=>find(e.target.value)}/></label><div className="q-row">{members.filter(m=>(m.id+m.name).includes(search)).map(m=><button className={m.id===card?'':'q-secondary'} key={m.id} onClick={()=>cardSet(m.id)}>{m.name} · {m.last}</button>)}</div></>:<label>رمز البطاقة الموقّع<input dir="ltr" onChange={e=>cardSet(e.target.value)}/></label>}
 <h2>{training?member?.name||'بطاقة غير معروفة':'عملية جديدة'}</h2>{training&&<p>الرصيد التدريبي {balance(list,card)}</p>}<div className="q-row"><label>عدد الأختام<input type="number" min="1" max="5" value={quantity} onChange={e=>qty(+e.target.value)}/></label><button disabled={busy} onClick={()=>run(()=>post('stamp'))}>إضافة ختم</button></div><div className="q-row"><label>مبلغ الفاتورة ₪<input type="number" min="0.01" step="0.01" value={amount} onChange={e=>cost(e.target.value)}/></label><button disabled={busy} onClick={()=>run(()=>post('points'))}>احتساب النقاط</button></div>{training&&<div className="q-row"><button disabled={busy} onClick={()=>run(()=>post('redeem'))}>استبدال ١٠ وحدات</button><button className="q-secondary" disabled={busy} onClick={()=>run(()=>post('undo'))}>تراجع خلال ٣٠ ثانية</button></div>}</div><p role="status">{message}</p><h2>آخر العمليات</h2>{training?list.slice().sort((a,b)=>b.at-a.at).slice(0,8).map(e=><p key={e.id}>{members.find(m=>m.id===e.member)?.name} · {e.delta>0?'+':''}{e.delta} · {new Date(e.at).toLocaleString('ar')}</p>):<><button onClick={()=>station&&run(()=>flush(station))}>مزامنة الآن</button>{queue.map(e=><p key={e.request_id}>{e.sequence} · {e.error||'بانتظار الاعتماد'}</p>)}</>}</Shell>
}
