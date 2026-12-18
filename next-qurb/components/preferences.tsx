'use client'
import {useEffect,useState} from 'react'
export function Preferences(){
 const [mode,set]=useState('light')
 useEffect(()=>{set(localStorage.getItem('q-mode')||'light'); if('serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('/preview/qurb-sw.js').catch(()=>{})},[])
 useEffect(()=>{document.documentElement.dataset.mode=mode},[mode])
 return <button className="q-mode" aria-label="تغيير وضع العرض" onClick={()=>{const next=mode==='light'?'dark':mode==='dark'?'eco':'light';localStorage.setItem('q-mode',next);set(next)}}>{mode==='light'?'الوضع الداكن':mode==='dark'?'توفير الطاقة':'الوضع الفاتح'}</button>
}
