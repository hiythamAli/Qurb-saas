'use client';
import {useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import {Stamp} from '@/features/studio/Artwork';
import '../app/workspace-v2.css';

export const NAV=[
 {id:'dashboard',title:'نظرة عامة',icon:'sparkles',href:'/dashboard/'},
 {id:'cashier',title:'الكاشير',icon:'scan-line',href:'/cashier/'},
 {id:'customers',title:'العملاء',icon:'person-standing',href:'/customers/'},
 {id:'notifications',title:'الإشعارات',icon:'alarm-clock',href:'/notifications/'},
 {id:'analytics',title:'التحليلات والتقارير',icon:'activity',href:'/analytics/'},
 {id:'studio',title:'استوديو البطاقات',icon:'palette',href:'/studio/'},
 {id:'automations',title:'الرسائل التلقائية',icon:'alarm-clock',href:'/automations/'},
 {id:'design',title:'التصميم',icon:'palette',href:'/design/'},
 {id:'branches',title:'الفروع',icon:'building',href:'/branches/'},
 {id:'staff',title:'الموظفون والصلاحيات',icon:'person-standing',href:'/staff/'},
 {id:'scan-log',title:'سجل المسح',icon:'scan-line',href:'/scan-log/'},
 {id:'settings',title:'الإعدادات',icon:'settings',href:'/settings/'},
 {id:'billing',title:'الاشتراك والفوترة',icon:'wallet-cards',href:'/billing/'},
 {id:'profile',title:'الملف الشخصي',icon:'person-standing',href:'/profile/'},
 {id:'wallet',title:'محفظة العميل',icon:'wallet-cards',href:'/wallet/'},
] as const;

const BOTTOM=[
 {id:'dashboard',title:'الرئيسية',icon:'sparkles',href:'/dashboard/'},
 {id:'customers',title:'العملاء',icon:'person-standing',href:'/customers/'},
 {id:'cashier',title:'الماسح',icon:'scan-line',href:'/cashier/'},
 {id:'notifications',title:'الإشعارات',icon:'alarm-clock',href:'/notifications/'},
] as const;

/** Mobile-only chrome: fixed full-width bottom nav (always visible) +
 *  side drawer that only opens from the menu button / «المزيد».
 *  Rendered through a portal to <body> so no transformed/filtered
 *  ancestor can break position:fixed (that made the bar scroll away). */
export function MobileChrome({active}:{active:string}){
 const [menu,setMenu]=useState(false),[mounted,setMounted]=useState(false);
 useEffect(()=>{setMounted(true)},[]);
 useEffect(()=>{
  const open=()=>setMenu(true);
  window.addEventListener('qurb:open-menu',open);
  return ()=>window.removeEventListener('qurb:open-menu',open);
 },[]);
 useEffect(()=>{
  if(!menu)return;
  const prev=document.body.style.overflow;
  document.body.style.overflow='hidden';
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setMenu(false)};
  window.addEventListener('keydown',key);
  return ()=>{document.body.style.overflow=prev;window.removeEventListener('keydown',key)};
 },[menu]);
 if(!mounted)return null;
 return createPortal(<div className="q-mobile-chrome" dir="rtl" lang="ar">
  <button type="button" aria-label="إغلاق القائمة" aria-hidden={!menu} tabIndex={menu?0:-1}
   className={'q-drawer-scrim'+(menu?' show':'')} onClick={()=>setMenu(false)}/>
  <aside className={'q-drawer'+(menu?' open':'')} aria-hidden={!menu} aria-label="قائمة الأقسام">
   <div className="q-drawer-head">
    <a className="q-drawer-brand" href="/" onClick={()=>setMenu(false)}>
     <svg width="36" height="36" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="15" fill="#d7f0a5"/><g fill="none" stroke="#123d2e" strokeWidth="3.3"><rect x="11" y="11" width="42" height="42" rx="8"/><rect x="18.5" y="18.5" width="27" height="27" rx="6"/><rect x="26" y="26" width="12" height="12" rx="3.6"/></g></svg>
     <strong>قُرب</strong>
    </a>
    <button type="button" className="q-drawer-close" aria-label="إغلاق القائمة" onClick={()=>setMenu(false)}>✕</button>
   </div>
   <nav aria-label="أقسام المنصة">
    {NAV.map(n=><a key={n.id} href={n.href} onClick={()=>setMenu(false)}
      aria-current={n.id===active?'page':undefined} className={n.id===active?'active':''}>
      <Stamp id={n.icon} size={21}/><span>{n.title}</span></a>)}
   </nav>
   <div className="q-drawer-foot">
    <a href="/auth/" onClick={()=>setMenu(false)}><Stamp id="key-round" size={20}/> الحساب</a>
    <a href="/" onClick={()=>setMenu(false)}><Stamp id="house" size={20}/> الموقع التعريفي</a>
   </div>
  </aside>
  <nav className="work-bottomnav" aria-label="التنقل السفلي">
   {BOTTOM.map(n=><a key={n.id} href={n.href}
     aria-current={n.id===active?'page':undefined}
     className={(n.id===active?'active ':'')+(n.id==='cashier'?'center':'')}>
     <span className="q-nav-ico"><Stamp id={n.icon} size={22}/></span><span>{n.title}</span></a>)}
   <button type="button" aria-label="فتح قائمة كل الأقسام" aria-expanded={menu}
    onClick={()=>setMenu(!menu)} className={menu?'active':''}>
    <span className="q-nav-ico"><Stamp id="menu" size={22}/></span><span>المزيد</span></button>
  </nav>
 </div>,document.body);
}
