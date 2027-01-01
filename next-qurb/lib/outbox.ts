// Notification outbox: real queue logic (dedupe, frequency cap, quiet hours)
// stored on-device. Actual push sending is NOT connected yet — entries stay
// "pending" and are labeled as such in the UI. When a push server is wired,
// it drains this same queue shape.
export type Queued={id:string;kind:string;customerId:string;customerName:string;text:string;at:number;status:'pending'}
const KEY='qurb/outbox/v1'
export function readOutbox():Queued[]{try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch{return[]}}
function write(rows:Queued[]){try{localStorage.setItem(KEY,JSON.stringify(rows.slice(-500)))}catch{}}
export function clearOutbox(){write([])}
export function inQuietHours(now=new Date(),from='22:00',to='08:00'){
 const mins=now.getHours()*60+now.getMinutes()
 const f=from.split(':').map(Number),t=to.split(':').map(Number)
 const start=f[0]*60+f[1],end=t[0]*60+t[1]
 return start<=end?mins>=start&&mins<end:mins>=start||mins<end
}
export function enqueue(items:Omit<Queued,'id'|'at'|'status'>[],opts:{weeklyCap?:number}={}){
 const now=Date.now(),week=7*86400000,cap=opts.weeklyCap??2
 const rows=readOutbox()
 const seen=new Set(rows.map(r=>r.kind+':'+r.customerId+':'+new Date(r.at).toDateString()))
 let added=0,skipped=0
 for(const item of items){
  const dedupe=item.kind+':'+item.customerId+':'+new Date(now).toDateString()
  const recent=rows.filter(r=>r.customerId===item.customerId&&now-r.at<week).length
  if(seen.has(dedupe)||recent>=cap){skipped++;continue}
  rows.push({...item,id:Math.random().toString(36).slice(2)+now.toString(36),at:now,status:'pending'})
  seen.add(dedupe);added++
 }
 write(rows)
 return {added,skipped,total:rows.length,quiet:inQuietHours()}
}
export function fillTemplate(text:string,vars:Record<string,string>){
 let out=text;for(const [k,v] of Object.entries(vars))out=out.replaceAll('{'+k+'}',v);return out
}
