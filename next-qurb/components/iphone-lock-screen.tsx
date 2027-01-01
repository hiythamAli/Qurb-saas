'use client';
import {useEffect,useState} from 'react';
import type {CSSProperties,ReactNode} from 'react';

type Props={
 title:string;
 text:string;
 icon?:ReactNode;
 image?:string;
 imageAlt?:string;
 secondaryTitle?:string;
 secondaryText?:string;
 secondaryIcon?:ReactNode;
 background?:string;
 ink?:string;
 dir?:'rtl'|'ltr';
 nowLabel?:string;
 earlierLabel?:string;
};

/** iPhone-style lock-screen preview: Dynamic Island, live date/clock,
 *  glass notification cards, flashlight/camera shortcuts and home bar. */
export function IPhoneLockScreen({title,text,icon,image,imageAlt='',secondaryTitle,secondaryText,secondaryIcon,background,ink='#ffffff',dir='rtl',nowLabel='الآن',earlierLabel='قبل ساعة'}:Props){
 const [now,setNow]=useState<Date|null>(null);
 useEffect(()=>{
  const tick=()=>setNow(new Date());
  tick();
  const id=setInterval(tick,1000);
  return ()=>clearInterval(id);
 },[]);
 const shown=now??new Date(2027,0,1,9,41);
 const time=new Intl.DateTimeFormat('en-US-u-nu-latn',{hour:'numeric',minute:'2-digit',hour12:false}).format(shown);
 const date=new Intl.DateTimeFormat(dir==='ltr'?'en-US-u-nu-latn':'ar-u-nu-latn',{weekday:'long',day:'numeric',month:'long'}).format(shown);
 const style={background:background||'radial-gradient(120% 90% at 85% -10%,#2f7a55 0%,transparent 55%),radial-gradient(110% 80% at 0% 110%,#d7f0a54d 0%,transparent 50%),linear-gradient(165deg,#1d513b,#0d2a1e 72%)',color:ink} as CSSProperties;
 return <div className="iphone-lock" dir={dir} style={style} role="img" aria-label={dir==='ltr'?'iPhone lock screen notification preview':'معاينة إشعار على شاشة قفل آيفون'}>
  <span className="iphone-lock-glow" aria-hidden="true"/>
  <div className="iphone-lock-status" aria-hidden="true">
   <span dir="ltr">{time}</span>
   <span className="iphone-island"><i/></span>
   <span className="iphone-status-icons">
    <span className="iphone-signal"><i/><i/><i/><i/></span>
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M4.5 10.5a11 11 0 0 1 15 0"/><path d="M7.5 14a6.5 6.5 0 0 1 9 0"/><circle cx="12" cy="17.6" r="1.15" fill="currentColor" stroke="none"/></svg>
    <span className="iphone-battery"><i/></span>
   </span>
  </div>
  <div className="iphone-lock-clock">
   <svg className="iphone-lock-padlock" viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5Zm-3 8V7a3 3 0 1 1 6 0v3H9Z"/></svg>
   <small>{date}</small>
   <b dir="ltr">{time}</b>
  </div>
  <div className="iphone-lock-notifs">
   <div className="iphone-lock-notif">
    <span className="iphone-lock-app">{icon}</span>
    <div>
     <div className="iphone-lock-head"><b>{title}</b><small>{nowLabel}</small></div>
     <p>{text}</p>
     {image&&<img className="iphone-lock-img" src={image} alt={imageAlt}/>}
    </div>
   </div>
   {secondaryTitle&&secondaryText&&<div className="iphone-lock-notif dim">
    <span className="iphone-lock-app plain">{secondaryIcon}</span>
    <div>
     <div className="iphone-lock-head"><b>{secondaryTitle}</b><small>{earlierLabel}</small></div>
     <p>{secondaryText}</p>
    </div>
   </div>}
  </div>
  <div className="iphone-lock-actions" aria-hidden="true">
   <span><svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor"><path d="M9 2h6v3.2l1.8 2.3v12A2.5 2.5 0 0 1 14.3 22H9.7a2.5 2.5 0 0 1-2.5-2.5v-12L9 5.2V2Zm1.2 6.6 3.4 4.4h-2.1l1 4.6-3.9-5h2.2l-.6-4Z"/></svg></span>
   <span><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 8h3l1.6-2.4h6.8L17 8h3a1 1 0 0 1 1 1v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13.5" r="3.4"/></svg></span>
  </div>
  <span className="iphone-lock-bar" aria-hidden="true"/>
 </div>;
}
