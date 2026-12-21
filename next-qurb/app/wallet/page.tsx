'use client'
import {useEffect,useState} from 'react'
type Entry={id:string,name:string,updated:number,image:Blob}
function Card({entry,remove}:{entry:Entry,remove:()=>void}){
 const [url,set]=useState('')
 useEffect(()=>{const src=URL.createObjectURL(entry.image);set(src);return()=>URL.revokeObjectURL(src)},[entry])
 return <article>{url&&<img src={url} width="900" height="1230" alt={'بطاقة '+entry.name+' ورمز العضوية'} />}<p>محفوظة في {new Date(entry.updated).toLocaleDateString('ar-EG')} · الرصيد وقت الحفظ</p><div><a href={'/?join='+entry.id}>فتح البطاقة وتحديثها</a><button onClick={remove}>إزالة من الجهاز</button></div></article>
}
export default function Wallet(){
 const [items,set]=useState<Entry[]>([]),[message,status]=useState('جارٍ فتح المحفظة…')
 useEffect(()=>{const request=indexedDB.open('qurb-passes',1)
 request.onupgradeneeded=()=>request.result.createObjectStore('cards',{keyPath:'id'})
 request.onerror=()=>status('تعذّر الوصول إلى تخزين الجهاز.')
 request.onsuccess=()=>{const q=request.result.transaction('cards').objectStore('cards').getAll()
 q.onsuccess=()=>{set(q.result.sort((a,b)=>b.updated-a.updated));status('امسح رمز المتجر ثم اختر «حفظ بطاقتي» لتظهر هنا.');request.result.close()}}
 },[])
 function remove(id:string){if(!confirm('إزالة النسخة المحفوظة من هذا الجهاز؟ يبقى رصيدك لدى المتجر.'))return
 const r=indexedDB.open('qurb-passes',1);r.onsuccess=()=>{const t=r.result.transaction('cards','readwrite');t.objectStore('cards').delete(id);t.oncomplete=()=>{set(a=>a.filter(x=>x.id!==id));r.result.close()}}}
 return <main className="passbook"><a href="/preview/">قُرب</a><h1>محفظتي</h1>{!items.length?<p>{message}</p>:<><p>أظهر الرمز للكاشير حتى بدون إنترنت. افتح البطاقة عند الاتصال لمراجعة الرصيد واستلام المكافآت.</p><section>{items.map(entry=><Card key={entry.id} entry={entry} remove={()=>remove(entry.id)}/>)}</section></>}
 <style>{'.passbook{max-width:1100px;margin:auto;padding:36px 5%;line-height:1.65}.passbook h1{font-size:40px;margin:16px 0}.passbook section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:24px;margin-top:24px}.passbook article{max-width:430px}.passbook img{width:100%;height:auto;border-radius:26px}.passbook article div{display:flex;gap:14px;align-items:center;flex-wrap:wrap}.passbook article p{margin:12px 0}.passbook a{display:inline-flex;background:#123d2e;color:#e4ffbc;padding:10px 18px;border-radius:15px}.passbook button{min-height:44px}'}</style></main>
}
