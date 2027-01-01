'use client'
import {useCallback,useEffect,useState} from 'react'
import {motion} from 'framer-motion'
import {Shell} from '@/components/shell'
import {Button} from '@/components/ui/button'
import {configured,cloud} from '@/lib/cloud'

type Req={id:string;merchant_name:string;contact:string;plan:string;branches:number;
 payment_method:string|null;payment_ref:string|null;amount_minor:number|null;currency:string;
 status:string;requested_at:string;active_until:string|null;note:string|null}
const methods:Record<string,string>={jawwal_pay:'جوال باي',bank_of_palestine:'بنك فلسطين',paypal:'PayPal'}
const labels:Record<string,string>={pending:'بانتظار المراجعة',active:'مفعّل',rejected:'مرفوض',expired:'منتهي'}

export default function Admin(){
 const [state,setState]=useState<'loading'|'denied'|'ready'|'error'>('loading')
 const [rows,setRows]=useState<Req[]>([]),[msg,setMsg]=useState(''),[busy,setBusy]=useState('')
 const load=useCallback(async()=>{
  if(!configured){setState('error');setMsg('ربط Supabase غير مهيّأ.');return}
  try{
   const sb=await cloud();const {data:{user}}=await sb.auth.getUser()
   if(!user){setState('denied');return}
   const {data:admin,error:aErr}=await sb.from('platform_admins').select('user_id').eq('user_id',user.id).maybeSingle()
   if(aErr||!admin){setState('denied');return}
   const {data,error}=await sb.from('subscription_requests').select('*').order('requested_at',{ascending:false})
   if(error)throw error
   setRows((data??[]) as Req[]);setState('ready')
  }catch(e){setState('error');setMsg((e as Error).message)}
 },[])
 useEffect(()=>{void load()},[load])
 async function act(r:Req,status:'active'|'rejected'){
  setBusy(r.id);setMsg('')
  try{
   const sb=await cloud();const {data:{user}}=await sb.auth.getUser()
   const until=new Date();until.setMonth(until.getMonth()+1)
   const {error}=await sb.from('subscription_requests').update({
    status,reviewed_by:user?.id,reviewed_at:new Date().toISOString(),
    active_until:status==='active'?until.toISOString():r.active_until}).eq('id',r.id)
   if(error)throw error
   setMsg(status==='active'?`تم تفعيل اشتراك ${r.merchant_name} لشهر.`:`تم رفض طلب ${r.merchant_name}.`)
   await load()
  }catch(e){setMsg((e as Error).message)}finally{setBusy('')}
 }
 return <Shell title="إدارة قُرب">
  {state==='loading'&&<p className="q-notice" role="status">جارٍ التحقق من صلاحيتك…</p>}
  {state==='denied'&&<div className="q-panel"><p>هذه الصفحة لصاحب المنصة فقط.</p>
   <p className="q-small">سجّل دخولك أولًا، ثم يُضاف معرّفك إلى جدول platform_admins من لوحة Supabase.</p>
   <a href="/auth/">تسجيل الدخول</a></div>}
  {state==='error'&&<p className="q-notice" role="alert">تعذّر التحميل: {msg}</p>}
  {state==='ready'&&<>
   <p className="q-notice">طلبات الاشتراك والدفع اليدوي: جوال باي، بنك فلسطين، أو PayPal. راجع وصول المبلغ ثم فعّل.</p>
   {msg&&<strong role="status">{msg}</strong>}
   {!rows.length&&<p className="q-panel">لا توجد طلبات اشتراك بعد.</p>}
   {rows.map((r,i)=><motion.article key={r.id} className="q-panel"
     initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{delay:i*0.05}}>
    <div className="q-row"><strong>{r.merchant_name}</strong><span>{labels[r.status]??r.status}</span></div>
    <p className="q-small">{r.contact} · باقة {r.plan} · {r.branches} فرع · {new Date(r.requested_at).toLocaleDateString('ar-u-nu-latn')}</p>
    <p className="q-small">الدفع: {r.payment_method?methods[r.payment_method]??r.payment_method:'غير محدد'}
     {r.payment_ref?` · مرجع ${r.payment_ref}`:''}
     {r.amount_minor!=null?` · ${(r.amount_minor/100).toFixed(2)} ${r.currency}`:''}</p>
    {r.active_until&&<p className="q-small">مفعّل حتى {new Date(r.active_until).toLocaleDateString('ar-u-nu-latn')}</p>}
    {r.status==='pending'&&<div className="q-row">
     <Button disabled={busy===r.id} onClick={()=>void act(r,'active')}>تفعيل شهر</Button>
     <Button variant="secondary" disabled={busy===r.id} onClick={()=>void act(r,'rejected')}>رفض</Button>
    </div>}
   </motion.article>)}
  </>}
 </Shell>
}
