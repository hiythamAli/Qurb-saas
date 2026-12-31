import {cloud} from './cloud'
export async function service(action:string,params:Record<string,unknown>={}){
 const sb=await cloud();const {data,error}=await sb.functions.invoke('cashier-ledger',{body:{...params,action}})
 if(error){let code='',message=error.message;try{const result=await error.context.json();message=result.error||message;code=result.code||''}catch{}throw Object.assign(new Error(message),{code,status:error.context?.status})}
 if(data?.error)throw Error(data.error)
 return data
}
// Deployed contract: `issue` returns balance/wallet_id/program_id/merchant_id only;
// the signed ticket comes from `issue_ticket` with those ids.
export async function issueTicket(wallet_id:string){
 const issued=await service('issue',{wallet_id})
 const ticket=await service('issue_ticket',{wallet_id:issued.wallet_id||wallet_id,merchant_id:issued.merchant_id,program_id:issued.program_id})
 return {...ticket,balance:issued.balance,wallet_id:issued.wallet_id||wallet_id,program_id:issued.program_id,merchant_id:issued.merchant_id}
}
export function parseQR(token:string){if(token.length>4096)throw Error('رمز طويل');const parts=token.split('.');if(parts.length!==3)throw Error('امسح رمز بطاقة قُرب');const decode=(p:string)=>Uint8Array.from(atob(p.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));return {header:JSON.parse(new TextDecoder().decode(decode(parts[0]))),claims:JSON.parse(new TextDecoder().decode(decode(parts[1]))),signature:decode(parts[2]),body:new TextEncoder().encode(parts[0]+'.'+parts[1])}}
export async function validateQR(token:string,jwk:JsonWebKey,shop:string,at=Date.now()){
 const {header,claims,signature,body}=parseQR(token);
 if(header.alg!=='ES256'||claims.iss!=='qurb'||claims.aud!=='qurb-cashier'||claims.merchant_id!==shop||typeof claims.sub!=='string'||!Number.isFinite(claims.exp)||!Number.isFinite(claims.iat)||claims.exp*1000<=at||claims.iat*1000>at+30000)throw Error('البطاقة غير صالحة لهذا المتجر أو انتهت صلاحيتها')
 const key=await crypto.subtle.importKey('jwk',jwk,{name:'ECDSA',namedCurve:'P-256'},false,['verify'])
 if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,signature,body))throw Error('تعذّر التحقق من توقيع البطاقة')
 return claims
}
