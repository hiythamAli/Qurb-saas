'use client';
import type {CSSProperties} from 'react';
import {AnimatePresence,motion,useReducedMotion} from 'framer-motion';
import {type Design,type Lang,tr,types,templates} from './catalog';
import {stampIcons} from './stamp-icons';

export function Stamp({id,size=22}:{id:string;size?:number}){
 const inner=stampIcons[id]||stampIcons.sparkles||'<circle cx="12" cy="12" r="9"/>';
 return <svg className="q-symbol" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{__html:inner}}/>;
}
export function QurbMark({size=43}:{size?:number}){
 return <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={{flex:'none',display:'block'}}><rect width="64" height="64" rx="15" fill="#123d2e"/><g fill="none" stroke="#d7f0a5" strokeWidth="3.3"><rect x="11" y="11" width="42" height="42" rx="8"/><rect x="18.5" y="18.5" width="27" height="27" rx="6"/><rect x="26" y="26" width="12" height="12" rx="3.6"/></g></svg>;
}
function contrast(hex:string){const rgb=hex.match(/^#([a-f0-9]{6})$/i)?.[1];if(!rgb)return '#fff';const c=[0,2,4].map(i=>parseInt(rgb.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]>.179?'#102018':'#fff'}
export function Ticket({design:d,lang='ar',count=0,cut=false,compact=false,serial,qr,couponHidden=false}:{design:Design;lang?:Lang;count?:number;cut?:boolean;compact?:boolean;serial?:string;qr?:string;couponHidden?:boolean}){
 const template=templates.find(x=>x.id===d.template)||templates[0],reduced=useReducedMotion();
 const ar=lang==='ar',n=(value:number)=>new Intl.NumberFormat(ar?'ar-EG-u-nu-latn':'en').format(value),filled=Math.max(0,Math.min(count,d.goal)),ready=filled===d.goal,detached=cut&&ready;
 const style={'--ticket-ink':d.color,'--ticket-paper':template.paper,'--accent':template.accent,'--ticket-contrast':contrast(d.color),'--progress':filled/d.goal*100+'%','--stamp-cols':d.goal===6?3:d.goal===8?4:d.goal===12?6:5} as CSSProperties;
 return <article className={'q-ticket q-ticket-v2 q-pattern-'+d.pattern+(detached?' torn':'')+(compact?' compact':'')} style={style} dir={ar?'rtl':'ltr'}>
  <div className="q-ticket-head">
   {d.pattern==='original'&&<img className="q-ticket-art" src={'/tickets/'+template.id+'.svg'} alt="" decoding="async"/>}
   <div className="q-ticket-overlay"/><div className="q-ticket-id"><span className="q-ticket-mark">{d.logo?<img src={d.logo} alt=""/>:d.mark==='nest'?<QurbMark size={43}/>:d.mark==='stamp'?<Stamp id={d.stamp} size={23}/>:Array.from(d.name.trim())[0]}</span><span>{d.name}<small>{ar?'برنامج الولاء':'Loyalty program'}</small></span></div>
   <div className="q-ticket-title"><strong>{d.reward}</strong><small>{tr(types[d.type],lang)} · {ar?'تذكرة رقمية':'Digital ticket'}</small></div>
  </div>
  <div className="q-ticket-middle">
   <div className="q-ticket-row"><strong>{ready?(ar?'مكافأتك جاهزة':'Reward ready'):(ar?'رحلتك نحو الهدية':'Your reward journey')}</strong><span dir="ltr">{n(filled)} / {n(d.goal)}</span></div>
   {d.mode==='seals'?<div className="q-stamps">{Array.from({length:d.goal},(_,i)=><span key={i} className={'q-seal '+(i<filled?'on':'')} aria-label={(ar?'ختم ':'Stamp ')+n(i+1)+(i<filled?(ar?' مكتسب':' earned'):'')}><motion.span key={i<filled?'earned':'empty'} initial={i<filled&&!reduced?{scale:1.5,rotate:-15,opacity:.2}:false} animate={{scale:1,rotate:0,opacity:1}} transition={{type:'spring',stiffness:430,damping:16}}>{i===d.goal-1&&i>=filled?<Stamp id="gift" size={20}/>:d.logo?<img src={d.logo} alt=""/>:<Stamp id={d.stamp} size={23}/>}</motion.span></span>)}</div>:
   d.mode==='bar'?<div className="q-meter"><i/></div>:d.mode==='steps'?<div className="q-steps">{Array.from({length:d.goal},(_,i)=><i key={i} className={i<filled?'on':''}/>)}</div>:
   d.mode==='ring'?<div className="q-ring"><b>{n(Math.round(filled/d.goal*100))}%</b></div>:<div className="q-counter"><Stamp id={d.stamp}/><b>{n(filled)}</b><span>/ {n(d.goal)}</span></div>}
   <div className="q-ticket-progress"><motion.i initial={false} animate={{width:filled/d.goal*100+'%'}}/></div>
  </div>
  <AnimatePresence initial={false}>{!couponHidden&&<motion.div className="q-ticket-stub" initial={false} animate={detached?{y:12,rotate:ar?-3:3}:{y:0,rotate:0}} exit={{height:0,opacity:0,y:18,paddingTop:0,paddingBottom:0}} transition={{duration:reduced?0:.4}}>
    <div className="q-stub-copy"><span className="q-stub-title"><Stamp id={detached?'gift':ready?'scissors':'lock-keyhole'} size={15}/>{detached?(ar?'جاهزة للاستلام':'Ready to collect'):(ar?'قسيمة المكافأة':'Reward coupon')}</span><small>{serial?<b dir="ltr">{serial}</b>:ready?(ar?'اكتمل الهدف':'Goal completed'):(ar?'تفتح بعد اكتمال الأختام':'Unlocks after final stamp')}</small></div>
    {qr?<img src={qr} width="44" height="44" alt={ar?'رمز الانضمام للمتجر':'Shop enrolment QR code'}/>:<span className="q-barcode" aria-hidden="true"/>}
  </motion.div>}</AnimatePresence>
 </article>;
}
