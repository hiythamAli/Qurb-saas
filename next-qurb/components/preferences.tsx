'use client'
import {useEffect,useState} from 'react'
export function Preferences(){
 const [mode,set]=useState('light')
 useEffect(()=>{set(localStorage.getItem('q-mode')||'light');
  if('serviceWorker' in navigator && location.protocol==='https:'){
   // Force an update check every visit + reload once when a new SW
   // takes over, so phones never stay stuck on stale cached JS
   // (e.g. the old camera code) for up to 24h.
   const hadController=Boolean(navigator.serviceWorker.controller)
   navigator.serviceWorker.register('/qurb-sw.js').then(reg=>reg.update()).catch(()=>{})
   const onChange=()=>{if(hadController&&!sessionStorage.getItem('qurb-sw-reloaded')){sessionStorage.setItem('qurb-sw-reloaded','1');location.reload()}}
   navigator.serviceWorker.addEventListener('controllerchange',onChange)
   return()=>navigator.serviceWorker.removeEventListener('controllerchange',onChange)
  }},[])
 useEffect(()=>{document.documentElement.dataset.mode=mode},[mode])
 useEffect(()=>{
  const paint=(el:HTMLInputElement)=>{const min=Number(el.min||0),max=Number(el.max||100),v=Number(el.value);el.style.setProperty('--fill',(max>min?Math.max(0,Math.min(100,(v-min)/(max-min)*100)):0)+'%')};
  const scan=()=>document.querySelectorAll<HTMLInputElement>('input[type="range"]').forEach(paint);
  const on=(e:Event)=>{const t=e.target as HTMLElement;if(t instanceof HTMLInputElement&&t.type==='range')paint(t)};
  scan();document.addEventListener('input',on,true);document.addEventListener('change',on,true);
  const mo=new MutationObserver(scan);mo.observe(document.body,{childList:true,subtree:true});
  return()=>{document.removeEventListener('input',on,true);document.removeEventListener('change',on,true);mo.disconnect()};
 },[])
 return <button className="q-mode" aria-label="تغيير وضع العرض" onClick={()=>{const next=mode==='light'?'dark':mode==='dark'?'eco':'light';localStorage.setItem('q-mode',next);set(next)}}>{mode==='light'?'الوضع الداكن':mode==='dark'?'توفير الطاقة':'الوضع الفاتح'}</button>
}
