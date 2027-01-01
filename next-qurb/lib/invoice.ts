export type InvoiceMode='invoice'|'item'|'amount'
export type InvoiceSettings={invoiceMode:InvoiceMode;amountPerStamp:number;maxStampsPerInvoice:number;invoiceExpiryHours:number}
export const defaultInvoiceSettings:InvoiceSettings={invoiceMode:'invoice',amountPerStamp:20,maxStampsPerInvoice:5,invoiceExpiryHours:24}
export type InvoiceClaim={v:1|2;token:string;store:string;merchant_id?:string;branch_id?:string;invoice:string;items:number;amount:number;stamps:number;mode:InvoiceMode;issued_at:number;expires_at:number}
const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,Number.isFinite(n)?n:min))
export function stampsForInvoice(s:InvoiceSettings,items:number,amount:number){
 const raw=s.invoiceMode==='item'?Math.floor(items):s.invoiceMode==='amount'?Math.floor(amount/Math.max(1,s.amountPerStamp)):1
 return Math.round(clamp(raw,0,clamp(s.maxStampsPerInvoice,1,20)))
}
export function invoiceModeLabel(m:InvoiceMode){return m==='item'?'ختم لكل صنف/وجبة':m==='amount'?'ختم لكل مبلغ':'ختم لكل فاتورة'}
export function encodeClaim(c:InvoiceClaim){
 const bytes=new TextEncoder().encode(JSON.stringify(c));let bin='';bytes.forEach(b=>bin+=String.fromCharCode(b))
 return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
}
export function decodeClaim(raw:string):InvoiceClaim{
 if(!raw||raw.length>4096)throw Error('رمز الفاتورة غير صالح.')
 let c:InvoiceClaim
 try{const bin=atob(raw.replace(/-/g,'+').replace(/_/g,'/'));c=JSON.parse(new TextDecoder().decode(Uint8Array.from(bin,x=>x.charCodeAt(0))))}catch{throw Error('رمز الفاتورة غير صالح.')}
 if((c.v!==1&&c.v!==2)||typeof c.token!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(c.token)||typeof c.store!=='string'||c.store.length>100||!Number.isFinite(c.stamps)||c.stamps<1||c.stamps>5||!Number.isFinite(c.expires_at))throw Error('رمز الفاتورة غير صالح.')
 if(c.expires_at<=Date.now())throw Error('انتهت صلاحية رمز هالفاتورة. اطلب فاتورة جديدة من المتجر.')
 return c
}
export function readInvoiceSettings():InvoiceSettings{
 try{const s=JSON.parse(localStorage.getItem('qurb/settings/v1')||'{}');return {...defaultInvoiceSettings,...s}}catch{return defaultInvoiceSettings}
}
// v2 claims are server-issued single-use tokens (invoice_tokens table);
// the payload fields are display-only, the server ignores client stamps/merchant.
const CLAIM_KEY='qurb/invoice-claims/v1'
export function claimOnce(token:string){
 let used:string[]=[];try{used=JSON.parse(localStorage.getItem(CLAIM_KEY)||'[]')}catch{}
 if(used.includes(token))return false
 used.push(token);try{localStorage.setItem(CLAIM_KEY,JSON.stringify(used.slice(-500)))}catch{}
 return true
}
export function claimUsed(token:string){try{return (JSON.parse(localStorage.getItem(CLAIM_KEY)||'[]') as string[]).includes(token)}catch{return false}}
