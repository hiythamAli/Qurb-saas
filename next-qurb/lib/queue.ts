import {read,change,uid} from './local'
import {service,validateQR} from './service'
import {cloud} from './cloud'
export type Station={user:string;merchant_id:string;branch_id:string;device_id:string;public_jwk:JsonWebKey;next:number}
export type Pending={request_id:string;sequence:number;action:'stamp'|'redeem';card_token:string;qr_jti?:string;wallet_id:string;program_id:string;quantity?:number;amount_minor?:number;reward_id?:string;pin?:string;happened_at:string;offline:boolean;error?:string;attempts?:number;last_error?:string;next_retry_at?:number;status?:'queued'|'syncing'|'blocked'}
export type SyncReport={synced:number;remaining:number;blocked:number;error?:string;offline?:boolean}
type Queue={next:number;items:Pending[]}
const key=(s:Station)=>'queue:'+s.user+':'+s.device_id
const locks=new Map<string,Promise<SyncReport>>()
// Staff PINs live in memory only — never persisted to IndexedDB.
const pinVault=new Map<string,string>()
export async function connectStation(shop:string,branch:string){
 const {data}=await (await cloud()).auth.getUser();if(!data.user)throw Error('سجّل الدخول أولًا')
 const id=await change<string>('device:'+data.user.id+':'+branch,v=>v||uid())
 const [device,keys]=await Promise.all([service('register_device',{merchant_id:shop,branch_id:branch,device_id:id}),service('keys')])
 const station:Station={user:data.user.id,merchant_id:shop,branch_id:branch,device_id:id,public_jwk:keys.public_jwk,next:device.next_sequence}
 await change('station',()=>station);return station
}
async function requestBackgroundSync(){
 try{const reg=await navigator.serviceWorker?.ready;await (reg as ServiceWorkerRegistration&{sync?:{register:(tag:string)=>Promise<void>}})?.sync?.register('qurb-scan-sync')}catch{}
}
export async function enqueue(s:Station,token:string,value:{quantity:number}|{amount_minor:number}|{reward_id:string;pin:string}){
 const now=Date.now();const claims=await validateQR(token,s.public_jwk,s.merchant_id,now)
 const wallet_id=claims.wallet_id||claims.sub,program_id=claims.program_id,qr_jti=claims.jti
 if(!wallet_id||!program_id)throw Error('رمز البطاقة لا يحمل معرّفات المحفظة والبرنامج')
 const action='reward_id' in value?'redeem':'stamp'
 let duplicate=false
 await change<Queue>(key(s),old=>{const q=old||{next:s.next,items:[]}
  if(qr_jti&&q.items.some(i=>i.qr_jti===qr_jti&&i.action===action)){duplicate=true;return q}
  const seq=Math.max(q.next,s.next),request_id=uid()
  const {pin,...rest}=value as {pin?:string}
  if(pin)pinVault.set(request_id,pin)
  return {next:seq+1,items:[...q.items,{action,request_id,sequence:seq,happened_at:new Date(now).toISOString(),offline:!navigator.onLine,card_token:token,qr_jti,wallet_id,program_id,status:'queued',attempts:0,...rest}]}})
 if(duplicate)throw Error('هالرمز انمسح وانحفظ قبل — ما بينختم مرتين.')
 void requestBackgroundSync()
}
export async function pending(s:Station){return ((await read<Queue>(key(s)))?.items||[]).slice().sort((a,b)=>a.sequence-b.sequence)}
const transient=(e:Error&{status?:number;code?:string})=>!e.status||e.status>=500||[401,408,409,425,429].includes(e.status)||/fetch|network|timeout|offline/i.test(e.message)
async function runSync(s:Station):Promise<SyncReport>{
 if(!navigator.onLine)return {synced:0,remaining:(await pending(s)).filter(i=>!i.error).length,blocked:(await pending(s)).filter(i=>i.error).length,offline:true}
 const {data}=await (await cloud()).auth.getSession()
 if(data.session?.user.id!==s.user)return {synced:0,remaining:(await pending(s)).length,blocked:0,error:'استعد جلسة الكاشير نفسه للمزامنة'}
 let synced=0
 for(const op of await pending(s)){
  if(op.error)continue
  if(op.next_retry_at&&op.next_retry_at>Date.now())break
  await change<Queue>(key(s),q=>({...q!,items:q!.items.map(i=>i.request_id===op.request_id?{...i,status:'syncing'}:i)}))
  try{
   const {error:_e,attempts:_a,last_error:_l,next_retry_at:_n,status:_st,pin:_p,...opBody}=op
   const pin=pinVault.get(op.request_id)
   if(op.action==='redeem'&&!pin)throw Object.assign(new Error('رمز الموظف مش محفوظ على الجهاز لأسباب أمنية — أعد مسح البطاقة والاستبدال.'),{status:400})
   await service(op.action,{...opBody,...(pin?{pin}:{}),token:op.card_token,ticket:op.card_token,qr_token:op.card_token,merchant_id:s.merchant_id,branch_id:s.branch_id,device_id:s.device_id})
   pinVault.delete(op.request_id)
  }catch(e){
   const err=e as Error&{status?:number;code?:string},attempts=(op.attempts||0)+1
   if(transient(err)){
    const delay=Math.min(5*60_000,2_000*2**Math.min(attempts-1,7))
    await change<Queue>(key(s),q=>({...q!,items:q!.items.map(i=>i.request_id===op.request_id?{...i,status:'queued',attempts,last_error:err.message,next_retry_at:Date.now()+delay}:i)}))
    const left=await pending(s);return {synced,remaining:left.filter(i=>!i.error).length,blocked:left.filter(i=>i.error).length,error:err.message}
   }
   await change<Queue>(key(s),q=>({...q!,items:q!.items.map(i=>i.request_id===op.request_id?{...i,status:'blocked',attempts,error:err.message,last_error:err.message,next_retry_at:undefined}:i)}))
   continue
  }
  synced++
  await change<Queue>(key(s),q=>({...q!,items:q!.items.filter(i=>i.request_id!==op.request_id)}))
 }
 const left=await pending(s)
 return {synced,remaining:left.filter(i=>!i.error).length,blocked:left.filter(i=>i.error).length}
}
export function sync(s:Station):Promise<SyncReport>{
 const k=key(s),old=locks.get(k);if(old)return old
 const p=runSync(s).finally(()=>locks.delete(k));locks.set(k,p);return p
}
export async function retryBlocked(s:Station){
 await change<Queue>(key(s),q=>q?{...q,items:q.items.map(i=>({...i,error:undefined,status:'queued',next_retry_at:undefined}))}:{next:s.next,items:[]})
 return sync(s)
}
