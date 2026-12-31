import {read,change,uid} from './local'
import {service,validateQR} from './service'
import {cloud} from './cloud'
export type Station={user:string;merchant_id:string;branch_id:string;device_id:string;public_jwk:JsonWebKey;next:number}
export type Pending={request_id:string;sequence:number;action:'stamp'|'redeem';card_token:string;wallet_id:string;program_id:string;quantity?:number;amount_minor?:number;reward_id?:string;pin?:string;happened_at:string;offline:boolean;error?:string}
type Queue={next:number;items:Pending[]}
const key=(s:Station)=>'queue:'+s.user+':'+s.device_id
export async function connectStation(shop:string,branch:string){
 const {data}=await (await cloud()).auth.getUser();if(!data.user)throw Error('سجّل الدخول أولًا')
 const id=await change<string>('device:'+data.user.id+':'+branch,v=>v||uid())
 const [device,keys]=await Promise.all([service('register_device',{merchant_id:shop,branch_id:branch,device_id:id}),service('keys')])
 const station:Station={user:data.user.id,merchant_id:shop,branch_id:branch,device_id:id,public_jwk:keys.public_jwk,next:device.next_sequence}
 await change('station',()=>station);return station
}
export async function enqueue(s:Station,token:string,value:{quantity:number}|{amount_minor:number}|{reward_id:string;pin:string}){
 const now=Date.now();const claims=await validateQR(token,s.public_jwk,s.merchant_id,now)
 const wallet_id=claims.wallet_id||claims.sub,program_id=claims.program_id
 if(!wallet_id||!program_id)throw Error('رمز البطاقة لا يحمل معرّفات المحفظة والبرنامج')
 const action='reward_id' in value?'redeem':'stamp'
 await change<Queue>(key(s),old=>{const q=old||{next:s.next,items:[]},seq=Math.max(q.next,s.next);return {next:seq+1,items:[...q.items,{action,request_id:uid(),sequence:seq,happened_at:new Date(now).toISOString(),offline:!navigator.onLine,card_token:token,wallet_id,program_id,...value}]}})
}
export async function pending(s:Station){return (await read<Queue>(key(s)))?.items||[]}
export async function sync(s:Station){
 if(!navigator.onLine)return
 const {data}=await (await cloud()).auth.getSession();if(data.session?.user.id!==s.user)throw Error('استعد جلسة الكاشير نفسه للمزامنة')
 for(const op of await pending(s)){
  if(op.error)continue
  try{const {error:_e,...opBody}=op;await service(op.action,{...opBody,token:op.card_token,ticket:op.card_token,qr_token:op.card_token,merchant_id:s.merchant_id,branch_id:s.branch_id,device_id:s.device_id})}
  catch(e){const err=e as Error&{status?:number};if(!err.status||err.status>=500||[401,429].includes(err.status))throw err
   await change<Queue>(key(s),q=>({...q!,items:q!.items.map(i=>i.request_id===op.request_id?{...i,error:err.message}:i)}));continue}
  await change<Queue>(key(s),q=>({...q!,items:q!.items.filter(i=>i.request_id!==op.request_id)}))
 }
}
