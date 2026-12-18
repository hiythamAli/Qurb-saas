import {apply,balance,rules,type Entry,type Kind} from '@/features/loyalty/core'
import {change,read,uid} from './local'
export const members=[{id:'Q-4101',name:'سلمى',last:'4101'},{id:'Q-4102',name:'آدم',last:'4102'},{id:'Q-4103',name:'نور',last:'4103'}]
const initial=():Entry[]=>members.flatMap((m,i)=>Array.from({length:[8,3,10][i]},(_,j)=>({id:m.id+j,member:m.id,at:Date.now()-(j+1)*86400000,kind:'stamp' as const,delta:1})))
export async function demoEntries(){return await read<Entry[]>('demo')??change<Entry[]>('demo',e=>e??initial())}
export async function act(member:string,kind:Kind,n=1){
 const now=Date.now();return change<Entry[]>('demo',data=>{
 const entries=data??initial(),target=entries.slice().reverse().find(e=>e.member===member&&e.kind!=='undo'&&!entries.some(x=>x.target===e.id));
 const delta=kind==='undo'?-(target?.delta||0):kind==='redeem'?-rules.target:kind==='points'?Math.floor(n/rules.unit):n
 return apply(entries,{id:uid(),at:now,kind,member,delta,...(kind==='points'?{amount:n}:{}),...(kind==='undo'?{target:target?.id}:{})},now)})
}
export {balance}
