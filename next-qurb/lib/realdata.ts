import {cloud,configured} from './cloud'
import {service} from './service'
import type {Entry} from '@/features/loyalty/core'

// Real merchant data via Supabase RLS: staff can select wallets + ledger_events
// for their merchant (see supabase/migrations/202612150001_core.sql policies
// wallet_read / event_read). Bootstrap only identifies the merchant/program.
export type RealCustomer={id:string;name:string;contact:string;balance:number;visits:number;rewards:number;last:number;joined:number}
export type RealData={merchantId:string;merchantName:string;target:number;rewardName:string;customers:RealCustomer[];entries:Entry[]}

export async function loadRealData():Promise<RealData|null>{
 if(!configured)return null
 const boot=await service('bootstrap')
 const merchant=(boot?.merchants||[])[0]
 if(!merchant)return null
 const sb=await cloud()
 const [{data:wallets,error:we},{data:events,error:ee}]=await Promise.all([
  sb.from('wallets').select('id,user_id,joined_at,active').eq('merchant_id',merchant.id).eq('active',true).limit(2000),
  sb.from('ledger_events').select('id,wallet_id,kind,delta,occurred_at,posted_at').eq('merchant_id',merchant.id).order('posted_at',{ascending:true}).limit(10000),
 ])
 if(we)throw Error(we.message); if(ee)throw Error(ee.message)
 const entries:Entry[]=(events||[]).map((r:any)=>({
  id:String(r.id),member:String(r.wallet_id),
  at:new Date(r.occurred_at||r.posted_at).getTime(),
  kind:(r.kind==='redeem'?'redeem':r.kind==='undo'?'undo':'stamp') as Entry['kind'],
  delta:Number(r.delta||0),
 })).filter(e=>Number.isFinite(e.at)&&e.at>0)
 const byWallet=new Map<string,Entry[]>()
 entries.forEach(e=>byWallet.set(e.member,[...(byWallet.get(e.member)||[]),e]))
 const customers:RealCustomer[]=(wallets||[]).map((w:any,i:number)=>{
  const list=byWallet.get(w.id)||[]
  const joined=new Date(w.joined_at).getTime()||0
  return {
   id:String(w.id),
   // No customer PII table exists yet; show a short card code, never invent names.
   name:'بطاقة '+(i+1)+' · '+String(w.id).slice(0,6),
   contact:'',
   balance:Math.max(0,list.reduce((n,e)=>n+e.delta,0)),
   visits:list.filter(e=>e.kind==='stamp').length,
   rewards:list.filter(e=>e.kind==='redeem').length,
   last:list.length?Math.max(...list.map(e=>e.at)):joined,
   joined,
  }
 })
 const program=(merchant.programs||[])[0]
 const reward=(merchant.rewards||[])[0]
 return {merchantId:merchant.id,merchantName:merchant.name||'',target:Number(program?.target||reward?.cost||10),rewardName:reward?.name||'المكافأة',customers,entries}
}
