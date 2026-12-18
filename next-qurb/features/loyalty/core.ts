export type Kind='stamp'|'points'|'redeem'|'undo'
export type Entry={id:string;member:string;at:number;kind:Kind;delta:number;target?:string;amount?:number}
export const rules={target:10,max:5,unit:500,undoMs:30000}
export function balance(entries:Entry[],member:string){return entries.reduce((n,e)=>n+(e.member===member?e.delta:0),0)}
export function apply(entries:Entry[],item:Entry,now:number){
 const previous=entries.find(e=>e.id===item.id)
 if(previous){if(JSON.stringify(previous)!==JSON.stringify(item))throw Error('تعارض الرقم التسلسلي');return entries}
 if(!Number.isSafeInteger(item.delta)||!Number.isFinite(item.at))throw Error('قيمة غير صالحة')
 if(item.kind==='stamp' && (item.delta<1 || item.delta>rules.max))throw Error('حد الأختام للعملية خمسة')
 if(item.kind==='points' && (!Number.isSafeInteger(item.amount)||item.amount!<rules.unit||item.delta!==Math.floor(item.amount!/rules.unit)))throw Error('راجع مبلغ الفاتورة')
 if(item.kind==='redeem' && (item.delta!==-rules.target||balance(entries,item.member)<rules.target))throw Error('الرصيد غير كافٍ')
 if(item.kind==='undo'){
  const source=entries.find(e=>e.id===item.target && e.member===item.member && e.kind!=='undo')
  if(!source||now-source.at>rules.undoMs||now<source.at||entries.some(e=>e.target===source.id)||item.delta!==-source.delta)throw Error('انتهت مهلة التراجع أو استُخدمت العملية')
 }
 if(balance(entries,item.member)+item.delta<0) throw Error('الرصيد غير كافٍ')
 return [...entries,item]
}
