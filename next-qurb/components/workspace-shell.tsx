'use client';
import {useEffect,useState,type ReactNode} from 'react';
import {AnimatePresence,MotionConfig,motion} from 'framer-motion';
import {qurbSpring} from './motion';
import {Stamp} from '@/features/studio/Artwork';
import '../app/workspace-v2.css';

const navigation=[
 {id:'dashboard',title:'نظرة عامة',icon:'activity',href:'/preview/dashboard/'},
 {id:'cashier',title:'الكاشير',icon:'scan-line',href:'/preview/cashier/'},
 {id:'studio',title:'استوديو البطاقات',icon:'palette',href:'/preview/studio/'},
 {id:'wallet',title:'محفظة العميل',icon:'wallet-cards',href:'/preview/wallet/'},
] as const;
export function WorkspaceShell({active,title,description,training,actions,children}:{active:'dashboard'|'cashier',title:string,description:string,training:boolean,actions?:ReactNode,children:ReactNode}){
 const [eco,setEco]=useState(false),[menu,setMenu]=useState(false);
 useEffect(()=>{const doc=document.documentElement;const update=()=>setEco(doc.dataset.mode==='eco');update();const observer=new MutationObserver(update);observer.observe(doc,{attributes:true,attributeFilter:['data-mode']});return()=>observer.disconnect()},[]);
 return <MotionConfig reducedMotion={eco?'always':'user'}><main className="work-app" dir="rtl" lang="ar">
  <aside className={'work-sidebar '+(menu?'open':'')}><a className="work-brand" href="/preview/"><img src="/preview/brand/qurb-mark.svg" alt=""/><strong>قُرب</strong></a>
   <div className="work-shop"><span className="work-shop-icon"><Stamp id="store" size={24}/></span><div><strong>{training?'مخبز الحارة':'مساحة المتجر'}</strong><small>{training?'متجر تدريبي':'مساحة العمل'}</small></div></div>
   <nav aria-label="أقسام المنصة">{navigation.map(n=><a key={n.id} href={n.href} aria-current={n.id===active?'page':undefined} className={n.id===active?'active':''}><Stamp id={n.icon} size={21}/><span>{n.title}</span>{n.id===active&&<motion.i layoutId="work-active-nav" transition={qurbSpring}/>}</a>)}</nav>
   <div className="work-sidebar-bottom"><a href="/preview/auth/"><Stamp id="key-round" size={20}/> الحساب</a><a href="/preview/"><Stamp id="house" size={20}/> الموقع التعريفي</a><div className="work-sidebar-note">قُرب · مساحة العمل</div></div>
  </aside>
  <AnimatePresence>{menu&&<motion.button initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} aria-label="إغلاق القائمة" className="work-scrim" onClick={()=>setMenu(false)}/>}</AnimatePresence>
  <div className="work-main"><header className="work-topbar"><div className="work-topbar-name"><button className="work-mobile-menu" aria-label="فتح القائمة" aria-expanded={menu} onClick={()=>setMenu(!menu)}><Stamp id="menu" size={23}/></button><span className="work-path">مساحة العمل <span> / </span><b>{active==='dashboard'?'نظرة عامة':'الكاشير'}</b></span></div><div className="work-topbar-actions"><span className={'work-env '+(training?'training':'')}><i/>{training?'وضع التدريب':'مساحة المتجر'}</span><a className="work-avatar" href="/preview/auth/" aria-label="الحساب"><Stamp id="store" size={19}/></a></div></header>
  <motion.div className="work-content" initial={{opacity:0,y:16,filter:'blur(5px)'}} animate={{opacity:1,y:0,filter:'blur(0px)'}} transition={{duration:.5,ease:[.22,1,.36,1]}}><div className="work-page-heading"><div><h1>{title}</h1><p>{description}</p></div>{actions&&<div className="work-page-actions">{actions}</div>}</div>{children}</motion.div></div>
 </main></MotionConfig>
}
export const number=(value:number)=>new Intl.NumberFormat('ar',{maximumFractionDigits:2}).format(value);
export const dateLabel=(value:number)=>new Intl.DateTimeFormat('ar',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}).format(value);
export const eventTitle:{[key:string]:string}={stamp:'إضافة ختم',points:'احتساب نقاط',redeem:'استبدال مكافأة',undo:'تراجع عن عملية'};
export const eventIcon:{[key:string]:string}={stamp:'badge-check',points:'coins',redeem:'gift',undo:'timer-reset'};
