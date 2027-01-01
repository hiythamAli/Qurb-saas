'use client'
import {useState,useEffect} from 'react'
import {Shell} from '@/components/shell'
import {members,demoEntries,balance} from '@/lib/demo'
import {configured,cloud} from '@/lib/cloud'
import {service,issueTicket} from '@/lib/service'
import {change,read} from '@/lib/local'
export default function Wallet(){const [id,setId]=useState('Q-4101'),[count,setCount]=useState(0),[qr,setQR]=useState(''),[msg,message]=useState(''),[expires,until]=useState(0),[wallets,setWallets]=useState<{id:string}[]>([])
 useEffect(()=>{if(!configured)return;service('bootstrap').then(d=>{setWallets(d.wallets||[]);setId(d.wallets?.[0]?.id||'')}).catch(e=>message(e.message))},[])
 useEffect(()=>{let active=true;async function refresh(){
 let token=id
 if(!configured){const value=balance(await demoEntries(),id);if(active)setCount(value)}
 else{if(!id||id.startsWith('Q-'))return;const session=(await (await cloud()).auth.getSession()).data.session;if(!session)throw Error('سجّل دخولك لفتح البطاقة');const key='card:'+session.user.id+':'+id;const data=navigator.onLine?await issueTicket(id):await read<{card_token:string;expires_at:string;balance?:number}>(key);if(!data)throw Error('افتح البطاقة مرة أثناء الاتصال');if(navigator.onLine)await change(key,()=>data);const exp=JSON.parse(atob(data.card_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).exp*1000;if(active)until(exp);if(exp<=Date.now())throw Error('انتهت صلاحية رمز المسح. اتصل لتجديده.');token=data.card_token;if(active&&typeof data.balance==='number')setCount(data.balance)}
 const q=await (await import('qrcode')).toDataURL(token,{margin:3,width:280});if(active){setQR(q);message('')}
 }const load=()=>refresh().catch(e=>{if(active){message(e.message);setQR('')}});load();const timer=setInterval(load,60000);return()=>{active=false;clearInterval(timer)}},[id])
 return <Shell title="محفظتي">{!configured&&<p className="q-notice">بطاقات تدريب مرتبطة بالكاشير على هذا الجهاز.</p>}<label>اختر بطاقة<select value={id} onChange={e=>setId(e.target.value)}>{(configured?wallets.map(w=>({id:w.id,name:w.id})):members).map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label><article className="q-cardface"><small>{configured?'بطاقة العميل':'مخبز الحارة · بطاقة تدريب'}</small><h2>{configured?'اعرض الرمز للكاشير':members.find(m=>m.id===id)?.name}</h2>{configured?<p>الرصيد {count}</p>:<><p>الرصيد {count} · {Math.floor(count/10)} مكافآت متاحة</p><progress max={10} value={Math.min(count,10)}/></>}{qr&&<p><img src={qr} alt="رمز مسح البطاقة" width="200" height="200"/></p>}{expires>0&&<small>صالح حتى {new Date(expires).toLocaleTimeString('ar-u-nu-latn')}</small>}</article><p role="status">{msg}</p></Shell>}
