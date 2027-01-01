// Anti-spam rules for customer self-scan stamps. Pure logic, evaluated
// server-side in production; the cashier only sees exceptions.
export type StampAttempt={at:number;lat?:number;lng?:number;deviceId?:string;tokenId?:string};
export type AntiSpamConfig={dailyCap:number;cooldownMinutes:number;radiusMeters:number;storeLat?:number;storeLng?:number};
export const defaultAntiSpam:AntiSpamConfig={dailyCap:2,cooldownMinutes:120,radiusMeters:150};
function meters(a:StampAttempt,c:AntiSpamConfig){if(a.lat==null||a.lng==null||c.storeLat==null||c.storeLng==null)return null;const R=6371000,d=(x:number)=>x*Math.PI/180;const h=Math.sin(d(a.lat-c.storeLat)/2)**2+Math.cos(d(c.storeLat))*Math.cos(d(a.lat))*Math.sin(d(a.lng-c.storeLng)/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
export function evaluateStamp(attempt:StampAttempt,history:StampAttempt[],config:AntiSpamConfig=defaultAntiSpam):{ok:boolean;reason?:string}{
 if(attempt.tokenId&&history.some(h=>h.tokenId===attempt.tokenId))return{ok:false,reason:'duplicate_token'};
 const day=new Date(attempt.at).toDateString();
 if(history.filter(h=>new Date(h.at).toDateString()===day).length>=config.dailyCap)return{ok:false,reason:'daily_cap'};
 const last=history[history.length-1];
 if(last&&attempt.at-last.at<config.cooldownMinutes*60000)return{ok:false,reason:'cooldown'};
 const dist=meters(attempt,config);
 if(dist!=null&&dist>config.radiusMeters)return{ok:false,reason:'outside_store'};
 return{ok:true};
}
export const antiSpamLabels:Record<string,string>={duplicate_token:'رمز مكرر — كل مسحة مرة وحدة',daily_cap:'حد يومي للأختام',cooldown:'فترة انتظار بين ختمين',outside_store:'خارج نطاق المحل'};
