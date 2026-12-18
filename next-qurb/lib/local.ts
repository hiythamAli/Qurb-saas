export function uid(){const b=crypto.getRandomValues(new Uint8Array(16));b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;const s=Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20)}
let db:Promise<IDBDatabase>|undefined
function open(){return db??=new Promise((resolve,reject)=>{const r=indexedDB.open('qurb-gaza-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('records');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
export async function read<T>(key:string):Promise<T|undefined>{
 const db=await open();return new Promise((resolve,reject)=>{const req=db.transaction('records').objectStore('records').get(key);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})
}
export async function change<T>(key:string,fn:(old:T|undefined)=>T):Promise<T>{
 const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction('records','readwrite'),store=tx.objectStore('records'),req=store.get(key);let result:T;req.onsuccess=()=>{try{result=fn(req.result);store.put(result,key)}catch(e){reject(e);tx.abort()}};tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error||Error('تعذّر حفظ العملية'));tx.onerror=()=>reject(tx.error)})
}
