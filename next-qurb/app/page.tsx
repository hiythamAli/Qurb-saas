'use client';
import {useEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {AnimatePresence,animate,motion,useInView,useReducedMotion} from 'framer-motion';
import {Ticket,Stamp} from '@/features/studio/Artwork';
import {templates,fromTemplate,type Design} from '@/features/studio/catalog';
import './landing-v3.css';

const fmt=(n:number)=>new Intl.NumberFormat('ar-EG-u-nu-latn').format(Math.round(n));
const PLANS={cards:{name:'بطاقات الولاء',price:49},pos:{name:'كاشير + ولاء',price:129}} as const;
type PlanId=keyof typeof PLANS;
const EXTRA_BRANCH=29; // مقترح — يُعرض للمستخدم كمقترح

function QurbMark({size=40}:{size?:number}){return <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={{flex:'none'}}><rect width="64" height="64" rx="15" fill="#123d2e"/><g fill="none" stroke="#d7f0a5" strokeWidth="3.3"><rect x="11" y="11" width="42" height="42" rx="8"/><rect x="18.5" y="18.5" width="27" height="27" rx="6"/><rect x="26" y="26" width="12" height="12" rx="3.6"/></g></svg>}
function BellIcon({size=34,ring=false}:{size?:number;ring?:boolean}){
 return <motion.svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
  animate={ring?{rotate:[0,-14,12,-8,5,0]}:{rotate:0}} transition={{duration:.7}} style={{transformOrigin:'50% 12%'}}>
  <path d="M6 8.5a6 6 0 1 1 12 0c0 5 2 6.5 2 6.5H4S6 13.5 6 8.5Z"/><path d="M10.3 19a2 2 0 0 0 3.4 0"/></motion.svg>;
}
function Reveal({children,className='',delay=0}:{children:ReactNode;className?:string;delay?:number}){return <motion.div className={className} initial={{opacity:0,y:30}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.18}} transition={{duration:.7,delay,ease:[.22,1,.36,1]}}>{children}</motion.div>}
function Eyebrow({children,light=false}:{children:ReactNode;light?:boolean}){return <span className={'q3-eyebrow'+(light?' light':'')}>{children}</span>}
function Counter({to,suffix=''}:{to:number;suffix?:string}){
 const ref=useRef<HTMLSpanElement>(null);const inView=useInView(ref,{once:true,amount:.6});const [v,setV]=useState(0);const reduce=useReducedMotion();
 useEffect(()=>{if(!inView)return;if(reduce){setV(to);return}const c=animate(0,to,{duration:1.6,ease:[.22,1,.36,1],onUpdate:x=>setV(x)});return()=>c.stop()},[inView,to,reduce]);
 return <span ref={ref}><bdi dir="ltr">{fmt(v)}{suffix}</bdi></span>;
}
function Slider({label,value,min,max,step=1,unit,onChange}:{label:string;value:number;min:number;max:number;step?:number;unit:string;onChange:(n:number)=>void}){
 const pct=Math.max(0,Math.min(100,(value-min)/(max-min)*100));
 return <label className="q3-slider"><span className="q3-slider-head"><span>{label}</span><b className="q3-slider-value"><bdi dir="ltr">{fmt(value)}{unit==='%'?'%':''}</bdi>{unit!=='%'&&<span>{unit}</span>}</b></span>
 <input type="range" min={min} max={max} step={step} value={value} style={{'--fill':pct+'%'} as CSSProperties} onChange={e=>onChange(+e.target.value)} aria-label={label} aria-valuetext={`${fmt(value)} ${unit}`}/>
 <span className="q3-slider-ends" aria-hidden="true"><bdi dir="ltr">{fmt(min)}</bdi><bdi dir="ltr">{fmt(max)}</bdi></span></label>;
}
function Seg<T extends string>({options,value,onChange,label}:{options:{id:T;label:string}[];value:T;onChange:(v:T)=>void;label:string}){
 return <div className="q3-seg" role="group" aria-label={label}>{options.map(o=>
  <button key={o.id} type="button" aria-pressed={value===o.id} className={value===o.id?'on':''} onClick={()=>onChange(o.id)}>{o.label}</button>)}</div>;
}

/* ---------- القطاعات ---------- */
const sectors=[
 {id:'food',icon:'utensils',name:'مطاعم',hook:'الوجبة العاشرة بتخلّي الزبون يختارك قبل ما يجوع.',card:'مطعم الدار',goal:9,reward:'وجبة على حسابنا',offer:'خصم 20% اليوم من 3 لـ6 — قبل زحمة العشا',time:'العصر الهادئ',metric:'رجوع أسرع قبل وجبة الغدا'},
 {id:'cafe',icon:'coffee',name:'كافيهات',hook:'قهوة الصبح عادة، والعادة بتتثبّت بختم.',card:'قهوة الحي',goal:8,reward:'قهوتك علينا',offer:'نقاط مضاعفة على مشروبات الصبح لحد 11',time:'أول الدوام',metric:'زبون يومي بدل زبون صدفة'},
 {id:'bakery',icon:'croissant',name:'مخابز وحلويات',hook:'طلب الجمعة بيصير طلب كل أسبوع.',card:'حلويات البلد',goal:6,reward:'علبة صغيرة هدية',offer:'إلك قطعة زيادة مع طلبك اليوم',time:'قبل عطلة الأسبوع',metric:'طلبات عائلية متكررة'},
 {id:'salon',icon:'scissors',name:'صالونات',hook:'موعد الحلاقة الجاي بينحجز من البطاقة نفسها.',card:'صالون النور',goal:5,reward:'حلاقة مجانية',offer:'مرق شهر على آخر زيارة — مكانك محجوز الخميس؟',time:'أيام وسط الأسبوع',metric:'كراسي مليانة بأيام الركود'},
 {id:'retail',icon:'shopping-bag',name:'متاجر وسوبرماركت',hook:'نقاط على كل فاتورة، بدون ما توقّف الطابور.',card:'سوق الحارة',goal:10,reward:'خصم 30 شيكل',offer:'نقاطك قربت تخلص — استبدلها قبل السبت',time:'أول الشهر',metric:'سلة أكبر بكل زيارة'},
 {id:'pharmacy',icon:'pill',name:'صيدليات وعناية',hook:'تذكير لطيف قبل ما يخلص الدوا أو الكريم.',card:'صيدلية الشفا',goal:7,reward:'خصم على العناية',offer:'منتجك المعتاد صار عليه عرض هالأسبوع',time:'حسب دورة الشراء',metric:'رجوع بوقته، بدون إزعاج'},
];

/* ---------- الأسئلة ---------- */
const faq=[
 ['زبوني لازم ينزّل تطبيق؟','لا. يمسح الرمز، وبطاقته بتفتح على جواله مباشرة وبتضل محفوظة عنده.'],
 ['الكاشير عندي مضغوط، مين بيختم؟','الزبون نفسه. يمسح رمز على الطاولة أو الفاتورة، والنظام يتحقق ويختم تلقائيًا. الكاشير ما بيعمل شي.'],
 ['كيف بتمنعوا الزبون يسرق أختام؟','كل مسحة مرة وحدة، حد يومي، فترة انتظار بين ختمين، ولازم يكون داخل المحل. أي محاولة غريبة بتتوقف لحالها.'],
 ['كيف بدفع الاشتراك؟','عبر رابط فواتيري. بتدفع، وإحنا بنفعّل اشتراكك يدويًا وبنأكدلك على واتساب. أول 30 يوم مجانًا.'],
 ['الإنترنت عندي بيقطع، بيشتغل؟','الكاشير خفيف وبيحفظ العمليات، وبتتزامن أول ما يرجع الاتصال.'],
 ['بيانات زبايني لمين؟','إلك إنت بس. ما بنبيعها ولا بنشاركها، وبتقدر تصدّرها بأي وقت.'],
];

const compareRows:[string,string|boolean,string|boolean][]=[
 ['زباين وبطاقات بدون حد',true,true],
 ['بطاقة بهوية محلك وألوانك',true,true],
 ['ختم ذاتي بدون ما تشغّل الكاشير',true,true],
 ['عروض استرجاع الزباين الغايبين',true,true],
 ['تقارير الرجوع والساعات الهادئة',true,true],
 ['حماية من سرقة الأختام والتكرار',true,true],
 ['كاشير وطلبات من المتصفح',false,true],
 ['جرس استلام على جوال الزبون',false,true],
 ['مخزون وورديات وتقارير مبيعات',false,true],
 ['دعم أولوية على واتساب',false,true],
];

const hours=[8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23];
const traffic=[34,52,61,78,96,88,54,38,33,41,63,82,94,86,58,36];
const hourLabel=(h:number)=>fmt(h>12?h-12:h)+(h<12?' صباحًا':h===12?' ظهرًا':' مساءً');

/* ---------- اعرف زباينك (بيانات توضيحية) ---------- */
type Cust={name:string;seg:'returned'|'absent'|'near'|'loyal';last:number;visits:number;stamps:number;goal:number;spent:number};
const customers:Cust[]=[
 {name:'أحمد الشامي',seg:'returned',last:0,visits:14,stamps:7,goal:10,spent:486},
 {name:'سارة أبو عمر',seg:'loyal',last:1,visits:26,stamps:9,goal:10,spent:912},
 {name:'محمود النجار',seg:'absent',last:21,visits:8,stamps:4,goal:10,spent:264},
 {name:'ليان حداد',seg:'near',last:2,visits:11,stamps:9,goal:10,spent:398},
 {name:'يوسف القاضي',seg:'absent',last:34,visits:5,stamps:2,goal:10,spent:171},
 {name:'نور الدين سليم',seg:'returned',last:3,visits:17,stamps:6,goal:10,spent:603},
 {name:'ريم عودة',seg:'loyal',last:4,visits:31,stamps:8,goal:10,spent:1045},
 {name:'كريم بلال',seg:'near',last:6,visits:9,stamps:8,goal:10,spent:322},
];
const segLabel={returned:'رجع مؤخرًا',absent:'غايب',near:'قرب من مكافأة',loyal:'زبون دائم'} as const;

export default function Home(){
 const reduce=useReducedMotion();
 /* hero stamp demo */
 const [count,setCount]=useState(7);
 const template=templates.find(t=>t.id==='balad')||templates[0];
 const design:Design={...fromTemplate(template,'ar'),name:'مطعم الدار',reward:'وجبة على حسابنا',type:'stamps',mode:'seals',goal:10,stamp:'coffee',mark:'stamp'};
 const floats=[
  {icon:'badge-check',title:'ختم جديد',body:'أحمد ختم بنفسه — الكاشير ما تحرك',cls:'f1'},
  {icon:'gift',title:'زبون رجع',body:'بعد 14 يوم غياب، رجّعه عرض العصر',cls:'f2'},
  {icon:'clock',title:'الساعة الهادئة',body:'العرض انبعت 3:00 — الطاولات عم تتملى',cls:'f3'},
 ];

 const [orderReady,setOrderReady]=useState(false);

 /* sectors */
 const [sector,setSector]=useState(sectors[0]);

 /* know your customers */
 const [custSeg,setCustSeg]=useState<'all'|Cust['seg']>('all');
 const [custSearch,setCustSearch]=useState('');
 const [sentOffers,setSentOffers]=useState<Set<string>>(new Set());
 const shownCustomers=customers.filter(c=>(custSeg==='all'||c.seg===custSeg)&&c.name.includes(custSearch.trim()));

 /* return report */
 const [reportPeriod,setReportPeriod]=useState<'week'|'month'>('month');
 const report=reportPeriod==='month'
  ?{bars:[42,55,48,67,74,61,88,79,96,84,103,112],labels:['أ1','أ2','أ3','أ4'],returned:233,rate:25,revenue:8155,absentBack:64}
  :{bars:[18,24,21,32,38,29,44],labels:['السبت','الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة'],returned:61,rate:23,revenue:2135,absentBack:17};
 const reportMax=Math.max(...report.bars);

 /* win-back simulator */
 const [absent,setAbsent]=useState(14);const [discount,setDiscount]=useState(20);
 const [audience,setAudience]=useState(180);const [ticket,setTicket]=useState(35);
 const [when,setWhen]=useState<'morning'|'quiet'|'evening'>('quiet');
 const [offerType,setOfferType]=useState<'discount'|'gift'|'points'>('discount');
 const [sent,setSent]=useState(0);
 const returnRate=Math.min(65,Math.round((absent<=10?38:absent<=20?30:absent<=35?22:15)
   +(offerType==='discount'?discount*.45:offerType==='gift'?9:5)
   +(when==='quiet'?6:when==='morning'?2:0)));
 const expectedReturns=Math.round(audience*returnRate/100);
 const expectedRevenue=expectedReturns*ticket*(offerType==='discount'?1-discount/200:1);
 const offerText=offerType==='discount'?`إلك خصم ${fmt(discount)}% اليوم ${when==='quiet'?'من 3 لـ6':when==='morning'?'لحد 11 الصبح':'هالمسا'}.`
  :offerType==='gift'?'إلك هدية صغيرة مع طلبك الجاي، على حسابنا.'
  :'نقاطك مضاعفة اليوم — كل ختم بيحسب ختمين.';

 /* quiet hours */
 const [winStart,setWinStart]=useState(14);const [uplift,setUplift]=useState(true);
 const winIdx=hours.indexOf(winStart);
 const winAvg=Math.round(traffic.slice(winIdx,winIdx+3).reduce((a,b)=>a+b,0)/3);
 const peak=Math.max(...traffic);
 const fillGain=Math.round((peak-winAvg)*.45);

 /* quiz */
 const [q1,setQ1]=useState('');const [q2,setQ2]=useState(0);const [q3,setQ3]=useState(0);
 const [qTicket,setQTicket]=useState(35);
 const quizDone=!!q1&&q2>0&&q3>0;
 const recPlan:PlanId=q1==='happy'?'cards':'pos';
 const recBranches=q3===3?4:q3===2?2:1;
 const recCost=PLANS[recPlan].price+(recBranches-1)*EXTRA_BRANCH;
 const extraRevenue=q2*30*qTicket*.07;
 const netGain=extraRevenue-recCost;

 /* pricing */
 const [yearly,setYearly]=useState(false);
 const [calcPlan,setCalcPlan]=useState<PlanId>('pos');
 const [branches,setBranches]=useState(2);
 const calcMonthly=PLANS[calcPlan].price+(branches-1)*EXTRA_BRANCH;
 const priceFor=(p:PlanId)=>yearly?Math.round(PLANS[p].price*10/12):PLANS[p].price;

 /* faq */
 const [openFaq,setOpenFaq]=useState(0);

 return <main className="q3" dir="rtl" lang="ar">
 <header className="q3-nav"><a className="q3-brand" href="/"><QurbMark/><strong>قُرب</strong></a>
  <nav><a href="#sectors">القطاعات</a><a href="#demo">جرّب بنفسك</a><a href="#quiz">شو بيناسبك؟</a><a href="#pricing">الأسعار</a><a href="#faq">الأسئلة</a></nav>
  <div className="q3-nav-actions"><a className="q3-sign" href="/auth/">دخول المتجر</a><a className="q3-cta" href="/auth/">ابدأ مجانًا</a></div></header>

 {/* ---------- HERO ---------- */}
 <section className="q3-hero">
  <div className="q3-hero-copy">
   <Reveal><Eyebrow>ولاء الحيّ · بدون تطبيق · بدون ضغط على الكاشير</Eyebrow>
   <h1>قُرب بيخلّي<br/><span>زباينك يرجعون</span></h1>
   <p>بطاقة ولاء على جوال زبونك، بيختم بنفسه وهو واقف عندك، وبيتذكرك كل ما مرّ من جنب محلك. وإنت بتشوف مين رجع، ومين عم يبعد، وبتتحرك قبل ما تخسره.</p>
   <div className="q3-actions"><a className="q3-cta big" href="/auth/">جرّب 30 يوم مجانًا</a><a className="q3-ghost" href="#demo">شوف التجربة ↓</a></div>
   <small>بدون بطاقة بنكية · إلغاء بأي وقت · بيانات زباينك إلك</small></Reveal>
   <Reveal delay={.15}><div className="q3-hero-stats">
    <div><b><Counter to={233}/></b><span>زبون رجع هالشهر*</span></div>
    <div><b><Counter to={25} suffix="%"/></b><span>نسبة الرجوع*</span></div>
    <div><b><Counter to={0}/></b><span>تطبيقات بينزّلها الزبون</span></div>
   </div><small className="q3-fine">*أرقام توضيحية لشكل التقرير.</small></Reveal>
  </div>

  <Reveal className="q3-stage">
   <div className="q3-glow" aria-hidden="true"/>
   <div className="q3-duo">
    <div className="q3-phone q3-card-a"><div className="q3-phone-top"><span>بطاقة الولاء</span><QurbMark size={26}/></div>
     <Ticket design={design} lang="ar" count={count}/>
     <div className="q3-progress" aria-hidden="true"><i style={{width:(count*10)+'%'}}/></div>
     <p className="q3-stamp-note" aria-live="polite">{count>=10?'اكتملت البطاقة — الوجبة على حساب المحل':`باقي ${fmt(10-count)} ${10-count===1?'ختم':'أختام'} على وجبتك`}</p>
     <button type="button" className="q3-stamp-btn" onClick={()=>setCount(c=>c>=10?7:c+1)}>
      {count>=10?'وجبتك علينا! اضغط للإعادة':'امسح وخد ختمك'}</button>
     <AnimatePresence>{count>=10&&!reduce&&<div className="q3-burst" aria-hidden="true">
      {Array.from({length:14}).map((_,i)=><motion.span key={i}
        initial={{opacity:1,x:0,y:0,scale:1}}
        animate={{opacity:0,x:Math.cos(i/14*Math.PI*2)*(70+(i%3)*26),y:Math.sin(i/14*Math.PI*2)*(70+(i%4)*20)-30,scale:.4}}
        exit={{opacity:0}} transition={{duration:.9,ease:'easeOut'}}/>)}</div>}</AnimatePresence>
    </div>
    <div className="q3-pos-card q3-card-b">
     <div className="q3-phone-top"><span>الكاشير · طلب {fmt(128)}</span><span className={'q3-order-chip'+(orderReady?' ready':'')}>{orderReady?'جاهز للاستلام':'عم يتحضّر'}</span></div>
     <ul className="q3-order-items">
      <li><span>شاورما دجاج ×{fmt(2)}</span><b>{fmt(36)} ₪</b></li>
      <li><span>بطاطا مقلية</span><b>{fmt(12)} ₪</b></li>
      <li><span>عصير ليمون</span><b>{fmt(8)} ₪</b></li>
      <li className="total"><span>المجموع</span><b>{fmt(56)} ₪</b></li>
     </ul>
     <p className="q3-order-note"><Stamp id="qr-code" size={18}/> رمز الختم انطبع على الإيصال — الزبون بيختم بنفسه.</p>
     <button type="button" className={'q3-bell-btn'+(orderReady?' ready':'')} aria-pressed={orderReady}
       onClick={()=>setOrderReady(r=>!r)}>
      <BellIcon size={24} ring={orderReady}/>
      {orderReady?'الجرس رنّ على جوال أحمد':'رنّ جرس الاستلام'}</button>
    </div>
   </div>
   <div className="q3-floats">{floats.slice(0,2).map((f,i)=>
    <motion.div key={f.title} className={'q3-float '+f.cls}
      animate={reduce?undefined:{y:[0,-9,0]}} transition={{duration:4.2+i*.7,repeat:Infinity,ease:'easeInOut',delay:i*.5}}>
     <span className="q3-float-icon"><Stamp id={f.icon} size={22}/></span>
     <div><b>{f.title}</b><p>{f.body}</p></div>
    </motion.div>)}</div>
  </Reveal>
 </section>

 <div className="q3-marquee" aria-hidden="true"><div>
  {['مطاعم','كافيهات','مخابز','صالونات','سوبرماركت','حلويات','صيدليات','متاجر الحي'].concat(['مطاعم','كافيهات','مخابز','صالونات','سوبرماركت','حلويات','صيدليات','متاجر الحي']).map((w,i)=><span key={i}>{w} ✦</span>)}
 </div></div>

 {/* ---------- HOW ---------- */}
 <section className="q3-section" id="story"><Reveal><Eyebrow>كيف بيشتغل</Eyebrow>
  <h2>طلب واحد، <span>وعلاقة بتبدأ</span></h2></Reveal>
  <div className="q3-story">
   {[{icon:<Stamp id="receipt" size={44}/>,t:'الإيصال بيحكي',b:'أحمد دفع، وعلى إيصاله رمز صغير. مسحه بجواله — بدون تطبيق وبدون تسجيل.'},
     {icon:<span className="q3-story-bell"><BellIcon size={42}/></span>,t:'الجرس بيرنّ',b:'طلبه جهز؟ جرس بيرنّ على جواله، وختمه بينضاف بنفس اللحظة. الكاشير ما نادى حدا.'},
     {icon:<Stamp id="wallet" size={44}/>,t:'البطاقة بالمحفظة',b:'بطاقته سكنت محفظة جواله. كل زيارة بتقرّبه من مكافأته، وبيتذكرك كل ما مرق من جنبك.'}].map((st,i)=>
   <Reveal key={st.t} delay={i*.12} className="q3-step"><div className="q3-step-num">{fmt(i+1)}</div>{st.icon}<h3>{st.t}</h3><p>{st.b}</p>{i<2&&<span className="q3-step-arrow" aria-hidden="true">←</span>}</Reveal>)}
  </div></section>

 {/* ---------- SECTORS ---------- */}
 <section className="q3-section q3-tight" id="sectors"><Reveal><Eyebrow>القطاعات</Eyebrow>
  <h2>مهما كان محلك، <span>زبونك بيرجع</span></h2>
  <p className="q3-lead">اختر قطاعك وشوف شكل البطاقة والعرض اللي بيناسبه.</p></Reveal>
  <Reveal><div className="q3-tabs" role="tablist" aria-label="القطاعات">
   {sectors.map(s=><button key={s.id} role="tab" aria-selected={sector.id===s.id} type="button"
     className={sector.id===s.id?'on':''} onClick={()=>setSector(s)}><Stamp id={s.icon} size={20}/>{s.name}</button>)}
  </div></Reveal>
  <AnimatePresence mode="wait"><motion.div key={sector.id} className="q3-sector"
    initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-12}} transition={{duration:.4,ease:[.22,1,.36,1]}}>
   <div className="q3-sector-copy"><h3>{sector.hook}</h3>
    <ul>
     <li><b>المكافأة:</b> {sector.reward} بعد {fmt(sector.goal)} أختام</li>
     <li><b>عرض الرجوع:</b> «{sector.offer}»</li>
     <li><b>أحسن وقت:</b> {sector.time}</li>
     <li><b>النتيجة:</b> {sector.metric}</li>
    </ul>
    <a className="q3-cta" href="/auth/">ابدأ كـ{sector.name}</a></div>
   <div className="q3-sector-card"><div className="q3-sector-card-top"><span>{sector.card}</span><QurbMark size={30}/></div>
    <p className="q3-sector-reward">{sector.reward}</p>
    <div className="q3-dots">{Array.from({length:sector.goal}).map((_,i)=>
      <motion.span key={i} className={i<sector.goal-2?'filled':''}
        initial={{scale:0}} animate={{scale:1}} transition={{delay:.08*i,type:'spring',stiffness:320,damping:18}}>
        <Stamp id={sector.icon} size={18}/></motion.span>)}</div>
    <small>باقي ختمين على مكافأتك</small></div>
  </motion.div></AnimatePresence>
 </section>

 {/* ---------- KNOW YOUR CUSTOMERS ---------- */}
 <section className="q3-section q3-tight" id="customers"><Reveal><Eyebrow>اعرف زباينك</Eyebrow>
  <h2>كل زبون إله <span>قصة عندك</span></h2>
  <p className="q3-lead">مين رجع، مين غاب، ومين باقيله ختم على مكافأته — بلوحة وحدة، وبتتحرك بضغطة. جرّب تصفّي وتبحث:</p></Reveal>
  <Reveal className="q3-cust">
   <div className="q3-cust-tools">
    <Seg label="تصفية الزباين" value={custSeg} onChange={setCustSeg}
     options={[{id:'all',label:'الكل'},{id:'returned',label:'رجعوا'},{id:'absent',label:'غايبين'},{id:'near',label:'قربوا من مكافأة'},{id:'loyal',label:'دائمين'}]}/>
    <label className="q3-search"><Stamp id="search" size={19}/>
     <input type="search" value={custSearch} onChange={e=>setCustSearch(e.target.value)} placeholder="ابحث باسم الزبون…" aria-label="ابحث باسم الزبون"/></label>
   </div>
   <div className="q3-table-wrap q3-cust-wrap"><table className="q3-table q3-cust-table">
    <thead><tr><th>الزبون</th><th>الحالة</th><th>آخر زيارة</th><th>زياراته</th><th>أختامه</th><th>صرف عندك</th><th></th></tr></thead>
    <tbody>{shownCustomers.map(c=><tr key={c.name}>
     <td><span className="q3-cust-name"><i>{c.name[0]}</i>{c.name}</span></td>
     <td><span className={'q3-chip '+c.seg}>{segLabel[c.seg]}</span></td>
     <td>{c.last===0?'اليوم':c.last===1?'إمبارح':`قبل ${fmt(c.last)} يوم`}</td>
     <td>{fmt(c.visits)}</td>
     <td><span className="q3-mini-progress" aria-label={`${fmt(c.stamps)} من ${fmt(c.goal)} أختام`}><i style={{width:(c.stamps/c.goal*100)+'%'}}/></span>{fmt(c.stamps)}/{fmt(c.goal)}</td>
     <td>{fmt(c.spent)} ₪</td>
     <td><button type="button" className={'q3-offer-btn'+(sentOffers.has(c.name)?' sent':'')}
       disabled={sentOffers.has(c.name)}
       onClick={()=>setSentOffers(prev=>new Set(prev).add(c.name))}>
       {sentOffers.has(c.name)?'انبعت ✓':'ابعت عرض'}</button></td>
    </tr>)}
    {shownCustomers.length===0&&<tr><td colSpan={7} className="q3-cust-empty">ما في زبون بهالاسم ضمن هالتصفية.</td></tr>}
    </tbody></table></div>
   <p className="q3-cust-foot">عم تعرض {fmt(shownCustomers.length)} من {fmt(customers.length)} زباين — بيانات توضيحية لشكل اللوحة. بيانات زباينك الحقيقية إلك وحدك.</p>
  </Reveal>
 </section>

 {/* ---------- WIN-BACK SIMULATOR ---------- */}
 <section className="q3-section q3-dark" id="demo"><Reveal><Eyebrow light>تجربة تفاعلية</Eyebrow>
  <h2>رجّع الغايبين، <span>بضغطة وحدة</span></h2>
  <p className="q3-lead">حرّك الإعدادات وشوف كيف بيتغيّر العرض ونتيجته المتوقعة — قبل ما تبعت أي شي لزباينك الحقيقيين.</p></Reveal>
  <div className="q3-sim">
   <Reveal className="q3-panel">
    <Slider label="غابوا من" value={absent} min={3} max={45} unit="يوم" onChange={setAbsent}/>
    <Slider label="عدد الزباين الغايبين" value={audience} min={20} max={500} step={10} unit="زبون" onChange={setAudience}/>
    <Slider label="متوسط الفاتورة" value={ticket} min={10} max={120} step={5} unit="₪" onChange={setTicket}/>
    {offerType==='discount'&&<Slider label="قيمة الخصم" value={discount} min={5} max={40} step={5} unit="%" onChange={setDiscount}/>}
    <span className="q3-field-label">نوع العرض</span>
    <Seg label="نوع العرض" value={offerType} onChange={setOfferType}
      options={[{id:'discount',label:'خصم'},{id:'gift',label:'هدية'},{id:'points',label:'نقاط مضاعفة'}]}/>
    <span className="q3-field-label">وقت الإرسال</span>
    <Seg label="وقت الإرسال" value={when} onChange={setWhen}
      options={[{id:'morning',label:'الصبح'},{id:'quiet',label:'الساعات الهادئة'},{id:'evening',label:'المسا'}]}/>
    <button type="button" className="q3-cta big q3-send" onClick={()=>setSent(s=>s+1)}>
      {sent?'ابعت مرة تانية':'ابعت العرض'}</button>
    <small className="q3-fine light">محاكاة توضيحية — النسب تقديرية وبتتغيّر حسب محلك وزباينك.</small>
   </Reveal>
   <Reveal delay={.12} className="q3-sim-out">
    <div className="q3-notif-phone">
     <div className="q3-notif-head"><span>{hourLabel(when==='quiet'?15:when==='morning'?10:19)}</span><small>على جوال زبونك</small></div>
     <AnimatePresence mode="wait"><motion.div key={offerText+sent} className="q3-notif"
       initial={{opacity:0,y:-26,scale:.96}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:10}}
       transition={{type:'spring',stiffness:260,damping:24}}>
      <QurbMark size={44}/><div><b>مطعم الدار</b><p>يا أحمد، غبت عنا {fmt(absent)} يوم. {offerText}</p></div><small>الآن</small>
     </motion.div></AnimatePresence>
     {sent>0&&<motion.p className="q3-sent-note" initial={{opacity:0}} animate={{opacity:1}}>
       انبعت لـ{fmt(audience)} زبون على بطاقاتهم — بدون رسائل مزعجة وبدون تكلفة إضافية.</motion.p>}
    </div>
    <div className="q3-sim-stats">
     <div><b>{fmt(returnRate)}%</b><span>نسبة رجوع متوقعة</span></div>
     <div><b>{sent?<Counter key={sent} to={expectedReturns}/>:fmt(expectedReturns)}</b><span>زبون بيرجع تقريبًا</span></div>
     <div><b>{fmt(expectedRevenue)} ₪</b><span>إيراد تقديري من الرجعة</span></div>
    </div>
   </Reveal>
  </div>

  {/* quiet hours chart */}
  <Reveal className="q3-chart-wrap">
   <div className="q3-chart-head"><div><h3>ساعاتك الهادئة كنز مخفي</h3>
    <p>اضغط أي ساعة لتحديد نافذة العرض (3 ساعات). الأعمدة الفاتحة: حركة محلك، والليموني: الزيادة المتوقعة مع عرض قُرب.</p></div>
    <button type="button" aria-pressed={uplift} className={'q3-toggle'+(uplift?' on':'')} onClick={()=>setUplift(u=>!u)}>
     <i/>عرض الساعات الهادئة</button></div>
   <div className="q3-chart" role="group" aria-label="رسم حركة المحل بالساعة">
    {hours.map((h,i)=>{const inWin=i>=winIdx&&i<winIdx+3;const boost=uplift&&inWin?Math.round((peak-traffic[i])*.45):0;
     return <button key={h} type="button" className={'q3-bar'+(inWin?' in-win':'')}
       aria-label={`${hourLabel(h)} — حركة ${fmt(traffic[i])}%`} aria-pressed={h===winStart}
       onClick={()=>setWinStart(hours[Math.min(i,hours.length-3)])}>
      <span className="q3-bar-stack">
       {boost>0&&<motion.i className="boost" initial={{height:0}} animate={{height:boost+'%'}} transition={{duration:.6,ease:[.22,1,.36,1]}}/>}
       <motion.i className="base" initial={{height:0}} whileInView={{height:traffic[i]+'%'}} viewport={{once:true}} transition={{duration:.7,delay:i*.03}}/></span>
      <small>{fmt(h>12?h-12:h)}</small></button>})}
   </div>
   <div className="q3-chart-stats">
    <p>نافذة العرض: <b>{hourLabel(winStart)} – {hourLabel(winStart+3)}</b></p>
    <p>حركة النافذة: <b>{fmt(winAvg)}%</b> من الذروة</p>
    <p>زيادة متوقعة: <b>+{fmt(fillGain)}%</b> طلبات بالنافذة*</p>
   </div>
   <div className="q3-quiet-offer"><Stamp id="gift" size={26}/>
    <p>العرض المقترح لهالنافذة: <b>خصم 20% من {hourLabel(winStart)} لـ{hourLabel(winStart+3)}</b> — بينبعت بس للزباين اللي بيجوك عادة بهالوقت.</p>
    <a className="q3-cta" href="/auth/">فعّله بمحلك</a></div>
   <small className="q3-fine light">*تقدير توضيحي. قُرب بيقترح النافذة من بيانات محلك الفعلية بعد ما تبدأ.</small>
  </Reveal>
 </section>

 {/* ---------- CASHIER / SAFETY ---------- */}
 <section className="q3-section" id="cashier"><Reveal><Eyebrow>الحماية</Eyebrow>
  <h2>الكاشير ما بيعمل شي.<br/><span>النظام بيعمل كل شي.</span></h2>
  <p className="q3-lead">ما بدك موظف زيادة، ولا ضغط على المحاسب. الزبون بيختم بنفسه، والذكاء بيحرس الباب.</p></Reveal>
  <div className="q3-rules">
   {[['map-pin','داخل المحل بس','الختم بيشتغل ضمن نطاق محلك، وموقع الزبون ما بيوصلك أبدًا.'],
     ['shield-check','كل مسحة مرة وحدة','الرمز بينحرق بعد أول استخدام، ما بينعاد ولا بيتنسخ.'],
     ['clock','حد يومي وفترة انتظار','ما في زبون بيجمع عشر أختام بيوم واحد.'],
     ['sparkles','كشف التكرار والغرابة','أي محاولة سبام بتتوقف لحالها، وبتوصلك ملاحظة بس.']].map(([icon,t,b],i)=>
   <Reveal key={t} delay={i*.1} className="q3-rule"><Stamp id={icon} size={34}/><h3>{t}</h3><p>{b}</p></Reveal>)}
  </div>
  <Reveal className="q3-report">
   <div className="q3-report-head"><div><h3>تقرير الرجوع</h3>
    <p>شوف أثر العروض والأختام على رجعة زباينك، فترة بعد فترة.</p></div>
    <div className="q3-billing q3-report-toggle" role="group" aria-label="فترة التقرير">
     <button type="button" aria-pressed={reportPeriod==='week'} className={reportPeriod==='week'?'on':''} onClick={()=>setReportPeriod('week')}>أسبوع</button>
     <button type="button" aria-pressed={reportPeriod==='month'} className={reportPeriod==='month'?'on':''} onClick={()=>setReportPeriod('month')}>شهر</button>
    </div></div>
   <div className="q3-report-body">
    <div className="q3-report-chart" aria-label="رسم رجوع الزباين">
     {report.bars.map((v,i)=><div key={reportPeriod+i} className="q3-report-bar">
      <motion.i initial={{height:0}} animate={{height:(v/reportMax*100)+'%'}} transition={{duration:.6,delay:i*.04,ease:[.22,1,.36,1]}}/>
      {reportPeriod==='week'&&<small>{report.labels[i]}</small>}</div>)}
    </div>
    <div className="q3-report-metrics">
     <div><b><Counter key={reportPeriod+'a'} to={report.returned}/></b><span>زبون رجع</span></div>
     <div><b><Counter key={reportPeriod+'b'} to={report.rate} suffix="%"/></b><span>نسبة الرجوع</span></div>
     <div><b><Counter key={reportPeriod+'c'} to={report.absentBack}/></b><span>غايب رجّعته العروض</span></div>
     <div><b>{fmt(report.revenue)} ₪</b><span>إيراد من زيارات الرجوع*</span></div>
    </div>
   </div>
   <small className="q3-fine">*أرقام توضيحية لشكل التقرير اللي بتشوفه بلوحتك.</small>
  </Reveal>
 </section>

 {/* ---------- QUIZ ---------- */}
 <section className="q3-section q3-tight" id="quiz"><Reveal><Eyebrow>اختبار سريع</Eyebrow>
  <h2>شو بيناسب محلك؟ <span>3 أسئلة بس</span></h2></Reveal>
  <Reveal className="q3-quiz">
   <div className="q3-quiz-q"><h3><i>1</i>عندك كاشير حاليًا؟</h3>
    <div className="q3-opts">{[['happy','عندي ومرتاح معه'],['pressed','عندي بس بيضغطني وقت الزحمة'],['none','ما عندي كاشير']].map(([id,l])=>
     <button key={id} type="button" aria-pressed={q1===id} className={q1===id?'on':''} onClick={()=>setQ1(id)}>{l}</button>)}</div></div>
   <div className="q3-quiz-q"><h3><i>2</i>كم زبون بيمرق عندك باليوم تقريبًا؟</h3>
    <div className="q3-opts">{[[30,'لحد 50'],[80,'50 – 150'],[180,'أكتر من 150']].map(([v,l])=>
     <button key={v} type="button" aria-pressed={q2===v} className={q2===v?'on':''} onClick={()=>setQ2(v as number)}>{l}</button>)}</div></div>
   <div className="q3-quiz-q"><h3><i>3</i>كم فرع عندك؟</h3>
    <div className="q3-opts">{[[1,'فرع واحد'],[2,'فرعين أو تلاتة'],[3,'أربعة وفوق']].map(([v,l])=>
     <button key={v} type="button" aria-pressed={q3===v} className={q3===v?'on':''} onClick={()=>setQ3(v as number)}>{l}</button>)}</div></div>
   <Slider label="متوسط فاتورة الزبون" value={qTicket} min={10} max={120} step={5} unit="₪" onChange={setQTicket}/>
   <AnimatePresence>{quizDone&&<motion.div className="q3-quiz-result"
     initial={{opacity:0,y:22}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:.5,ease:[.22,1,.36,1]}}>
    <div><small>توصيتنا إلك</small><h3>{PLANS[recPlan].name}</h3>
     <p>{recPlan==='cards'?'كاشيرك شغال ومرتاح — ضيف الولاء فوقه بدون ما تغيّر شي بشغلك.'
       :'نظام واحد للكاشير والولاء بيخفف الضغط وقت الزحمة وبيخلي الختم تلقائي مع كل فاتورة.'}
      {recBranches>1?` مع ${fmt(recBranches)} فروع على نفس الحساب.`:''}</p>
     <a className="q3-cta" href="/auth/">ابدأ مجانًا 30 يوم</a></div>
    <div className="q3-quiz-math">
     <p><span>تكلفة شهرية تقديرية</span><b>{fmt(recCost)} ₪</b></p>
     <p><span>إيراد إضافي متوقع من الرجوع*</span><b>+{fmt(extraRevenue)} ₪ / شهر</b></p>
     <p className="net"><span>الصافي التقديري</span><b>{netGain>=0?'+':'−'}{fmt(Math.abs(netGain))} ₪ / شهر</b></p>
     <small>*تقدير على أساس زيادة رجوع 7% من مبيعاتك الحالية. النتيجة الفعلية بتتغيّر حسب محلك.</small>
    </div></motion.div>}</AnimatePresence>
   {!quizDone&&<p className="q3-quiz-hint">جاوب الأسئلة التلاتة وبتطلعلك التوصية مع حساب التوفير.</p>}
  </Reveal>
 </section>

 {/* ---------- PRICING ---------- */}
 <section className="q3-section" id="pricing"><Reveal><Eyebrow>الأسعار</Eyebrow>
  <h2>سعر واحد. <span>كل شي مشمول.</span></h2>
  <div className="q3-billing" role="group" aria-label="دورة الدفع">
   <button type="button" aria-pressed={!yearly} className={!yearly?'on':''} onClick={()=>setYearly(false)}>شهري</button>
   <button type="button" aria-pressed={yearly} className={yearly?'on':''} onClick={()=>setYearly(true)}>سنوي <em>شهران مجانًا</em></button>
  </div></Reveal>
  <div className="q3-plans">
   {(Object.keys(PLANS) as PlanId[]).map((id,i)=>{const featured=id==='pos';return (
   <Reveal key={id} delay={i*.12} className={'q3-plan'+(featured?' featured':'')}>
    {featured&&<span className="q3-badge">الأكثر طلبًا</span>}
    <h3>{PLANS[id].name}</h3><p>{featured?'نظام واحد لمحلك كله':'مع كاشيرك الحالي'}</p>
    <div className="q3-price"><AnimatePresence mode="wait"><motion.b key={priceFor(id)}
      initial={{opacity:0,y:14}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-14}} transition={{duration:.3}}>
      {fmt(priceFor(id))}</motion.b></AnimatePresence><span>₪ / شهر</span></div>
    <small className="q3-plan-note">{yearly?`تُدفع ${fmt(PLANS[id].price*10)} ₪ مرة بالسنة — شهران مجانًا (مقترح)`:'تُدفع شهريًا، وإلغاء بأي وقت'}</small>
    <ul>{(featured
      ?['كل مزايا البطاقات','كاشير وطلبات من المتصفح','جرس استلام على الجوال','مخزون وورديات','دعم أولوية واتساب']
      :['زباين بدون حد','بطاقة بهوية محلك','ختم ذاتي بدون كاشير','عروض استرجاع الزباين','تقارير الرجوع']).map(f=><li key={f}>{f}</li>)}</ul>
    <a className="q3-cta" href="/auth/">ابدأ مجانًا</a>
   </Reveal>)})}
  </div>

  <Reveal className="q3-calc">
   <div><h3>حاسبة الفروع</h3><p>الفرع الأول مشمول بالخطة. كل فرع إضافي {fmt(EXTRA_BRANCH)} ₪/شهر (سعر مقترح).</p>
    <Seg label="الخطة" value={calcPlan} onChange={setCalcPlan}
      options={[{id:'cards',label:'بطاقات الولاء'},{id:'pos',label:'كاشير + ولاء'}]}/></div>
   <div className="q3-calc-body">
    <Slider label="عدد الفروع" value={branches} min={1} max={10} unit="فرع" onChange={setBranches}/>
    <div className="q3-calc-out">
     <p><span>شهريًا</span><b>{fmt(calcMonthly)} ₪</b></p>
     <p><span>سنويًا (شهران مجانًا)</span><b>{fmt(calcMonthly*10)} ₪</b></p>
     <p><span>توفيرك بالسنوي</span><b className="save">{fmt(calcMonthly*2)} ₪</b></p>
    </div></div>
  </Reveal>

  <Reveal className="q3-table-wrap"><table className="q3-table">
   <thead><tr><th>المزية</th><th>بطاقات الولاء<br/><small>{fmt(priceFor('cards'))} ₪/شهر</small></th><th>كاشير + ولاء<br/><small>{fmt(priceFor('pos'))} ₪/شهر</small></th></tr></thead>
   <tbody>{compareRows.map(([f,a,b])=><tr key={f}><td>{f}</td>
    {[a,b].map((v,i)=><td key={i}>{v===true?<span className="yes" aria-label="مشمول">✓</span>:v===false?<span className="no" aria-label="غير مشمول">—</span>:v}</td>)}
   </tr>)}</tbody></table></Reveal>
  <p className="q3-pay">الدفع عبر <b>رابط فواتيري</b> — بتدفع وبنفعّل اشتراكك يدويًا وبنأكدلك على واتساب. أول 30 يوم مجانًا، بدون بطاقة بنكية.</p>
 </section>

 {/* ---------- FAQ ---------- */}
 <section className="q3-section q3-tight" id="faq"><Reveal><Eyebrow>الأسئلة</Eyebrow><h2>قبل ما تبدأ</h2></Reveal>
  <div className="q3-faq">{faq.map(([q,a],i)=><div key={q} className={'q3-faq-item'+(openFaq===i?' open':'')}>
   <button type="button" aria-expanded={openFaq===i} onClick={()=>setOpenFaq(openFaq===i?-1:i)}>
    {q}<span aria-hidden="true">+</span></button>
   <AnimatePresence initial={false}>{openFaq===i&&<motion.div className="q3-faq-body"
     initial={{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={{height:0,opacity:0}}
     transition={{duration:.38,ease:[.22,1,.36,1]}}><p>{a}</p></motion.div>}</AnimatePresence>
  </div>)}</div>
 </section>

 <footer className="q3-footer"><Reveal><QurbMark size={52}/>
  <h2>زباينك أقرب مما بتفكر.</h2>
  <p>جهّز بطاقتك بثلاث دقائق، وخلي أول زبون يختم اليوم.</p>
  <a className="q3-cta big" href="/auth/">ابدأ مجانًا اليوم</a>
  <div className="q3-foot-links"><a href="/dashboard/">لوحة التحكم</a><a href="/cashier/">الكاشير</a><a href="/wallet/?demo=1">تجربة العميل</a><a href="#pricing">الأسعار</a><a href="/privacy/">الخصوصية</a><a href="/terms/">الشروط</a></div>
  <small>قُرب — ولاء الحيّ، صُنع لمحلات غزة وفلسطين.</small></Reveal>
 </footer>
 </main>
}
