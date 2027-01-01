'use client';
import {useEffect,useMemo,useState} from 'react';
import {WorkspaceShell,number} from '@/components/workspace-shell';
import {Stamp} from '@/features/studio/Artwork';
import {configured} from '@/lib/cloud';
import {IPhoneLockScreen} from '@/components/iphone-lock-screen';
import {templates,sectors,type Sector} from '@/features/studio/catalog';
import '../workspace-sections.css';
import './design.css';

type Pattern='none'|'dots'|'grid'|'waves';
type Shape='circle'|'square';
type Finish='matte'|'gloss'|'metallic';
type LogoMode='initial'|'monogram'|'icon'|'upload';
type Layout='grid'|'row'|'arc'|'overlap'|'steps'|'smile';
type ExpiryMode='none'|'days'|'date';
type CoverStyle='gradient'|'image'|'split'|'minimal';
type View='wallet'|'registration'|'after'|'notifications';
type D={store:string;reward:string;goal:number;color:string;c1:string;c2:string;angle:number;pattern:Pattern;icon:string;shape:Shape;finish:Finish;logoMode:LogoMode;monogram:string;logoBg:string;stampColor:string;layout:Layout;stampSource:'icon'|'logo'|'image';expiryMode:ExpiryMode;expiryDays:number;expiryDate:string;headline:string;button:string;fields:string[];requiredFields:string[];coverStyle:CoverStyle;coverOverlay:number;notifTitle:string;notifText:string;afterTitle:string;afterText:string;afterButton:string;instagram:string;facebook:string;whatsapp:string;website:string;english:boolean;headlineEn:string;buttonEn:string;afterTitleEn:string;afterTextEn:string;afterButtonEn:string;notifTitleEn:string;notifTextEn:string};

const defaults:D={store:'مطعم الدار',reward:'وجبة مجانية',goal:6,color:'#123d2e',c1:'#123d2e',c2:'#1f6a4a',angle:150,pattern:'dots',icon:'badge-check',shape:'circle',finish:'gloss',logoMode:'initial',monogram:'',logoBg:'#d7f0a5',stampColor:'#d7f0a5',layout:'grid',stampSource:'icon',expiryMode:'none',expiryDays:90,expiryDate:'',headline:'اجمع أختامك وخد هديتك',button:'انضم وخد أول ختم',fields:['الاسم','رقم الجوال'],requiredFields:['الاسم','رقم الجوال'],coverStyle:'gradient',coverOverlay:45,notifTitle:'مطعم الدار',notifText:'باقي لك ختم واحد على وجبتك المجانية!',afterTitle:'أهلًا فيك، بطاقتك بلشت!',afterText:'انضاف أول ختم لحسابك. كل زيارة بتقرّبك من هديتك — احفظ البطاقة بمحفظة جوالك وارجع لنا قريبًا.',afterButton:'افتح بطاقتي',instagram:'',facebook:'',whatsapp:'',website:'',english:false,headlineEn:'Collect stamps, get your reward',buttonEn:'Join and get your first stamp',afterTitleEn:'Welcome — your card has started!',afterTextEn:'Your first stamp is in. Every visit brings your reward closer — save the card to your phone wallet and come back soon.',afterButtonEn:'Open my card',notifTitleEn:'',notifTextEn:'One stamp left until your free reward!'};

const gradients:{name:string;c1:string;c2:string;angle:number}[]=[
 {name:'قُرب زمردي',c1:'#123d2e',c2:'#1f6a4a',angle:150},{name:'ليل الغابة',c1:'#0b241a',c2:'#123d2e',angle:135},
 {name:'زيتوني',c1:'#2e3b12',c2:'#6b7d3a',angle:140},{name:'ليموني فاتح',c1:'#d7f0a5',c2:'#8fbf6a',angle:150},
 {name:'ذهبي أسود',c1:'#17130b',c2:'#8a6d2f',angle:125},{name:'شمبين',c1:'#f3e5c3',c2:'#d9b45b',angle:140},
 {name:'نحاسي',c1:'#2b1608',c2:'#9a5a2a',angle:130},{name:'عنابي',c1:'#3d1220',c2:'#7a2340',angle:145},
 {name:'وردي معدني',c1:'#4a1d2b',c2:'#b76e79',angle:135},{name:'بنفسجي ملكي',c1:'#2a1230',c2:'#5b2a6e',angle:150},
 {name:'كحلي',c1:'#101c33',c2:'#35508f',angle:140},{name:'محيطي',c1:'#0a2e3f',c2:'#14707e',angle:135},
 {name:'فيروزي',c1:'#07332f',c2:'#0f766e',angle:145},{name:'حجري',c1:'#1c2420',c2:'#4a5d52',angle:150},
];

const presets:{name:string;hint:string;patch:Partial<D>}[]=[
 {name:'الزمردة الفاخرة',hint:'هوية قُرب · معدني · دائري',patch:{c1:'#123d2e',c2:'#1f6a4a',angle:150,pattern:'dots',icon:'gem',shape:'circle',finish:'metallic',stampColor:'#d7f0a5',layout:'arc'}},
 {name:'مقهى الصباح',hint:'دافئ · درجات صاعدة',patch:{c1:'#2b1608',c2:'#9a5a2a',angle:130,pattern:'dots',icon:'coffee',shape:'circle',finish:'matte',stampColor:'#f3e5c3',layout:'steps'}},
 {name:'الذهبي الأسود',hint:'فخم · شبكة · مربّع',patch:{c1:'#17130b',c2:'#8a6d2f',angle:125,pattern:'grid',icon:'crown',shape:'square',finish:'metallic',stampColor:'#d9b45b',layout:'grid'}},
 {name:'موج البحر',hint:'منعش · تموّجات · صف',patch:{c1:'#0a2e3f',c2:'#14707e',angle:135,pattern:'waves',icon:'waves',shape:'circle',finish:'gloss',stampColor:'#9fd8e8',layout:'row'}},
 {name:'وردة المساء',hint:'رومانسي · دائري',patch:{c1:'#4a1d2b',c2:'#b76e79',angle:135,pattern:'dots',icon:'rose',shape:'circle',finish:'gloss',stampColor:'#f2a7bb',layout:'grid'}},
 {name:'الليمون الطازج',hint:'فاتح · مربّع زمردي',patch:{c1:'#d7f0a5',c2:'#8fbf6a',angle:150,pattern:'grid',icon:'citrus',shape:'square',finish:'matte',stampColor:'#123d2e',layout:'steps'}},
 {name:'عنابي الملوك',hint:'عميق · مربّع',patch:{c1:'#3d1220',c2:'#7a2340',angle:145,pattern:'none',icon:'wine',shape:'square',finish:'metallic',stampColor:'#f3e5c3',layout:'arc'}},
 {name:'شمبين الاحتفال',hint:'فاتح ذهبي · تموّجات',patch:{c1:'#f3e5c3',c2:'#d9b45b',angle:140,pattern:'waves',icon:'sparkles',shape:'square',finish:'gloss',stampColor:'#123d2e',layout:'row'}},
];

const icons=['coffee','croissant','cake','cookie','pizza','hamburger','utensils','chef-hat','ice-cream-cone','cup-soda','bean','milk','egg','popcorn','candy','apple','cherry','grape','citrus','carrot','wheat','leaf','sprout','flower','rose','clover','shopping-bag','store','tag','gift','wallet','credit-card','ticket','coins','percent','badge-percent','receipt','package','truck','briefcase','scissors','brush','palette','shirt','glasses','diamond','gem','crown','ribbon','heart','hand-heart','star','sparkles','wand-sparkles','flame','moon','sun','waves','mountain','rainbow','snowflake','cat','dog','rabbit','bird','fish','dumbbell','trophy','medal','award','badge-check','target','book-open','graduation-cap','car','bike','plane','house','lamp','sofa','key-round','umbrella','music','camera','headphones','gamepad-2','smartphone','watch','shield-check','qr-code','compass','globe','anchor','sailboat','tent','feather','origami','hexagon','orbit','eclipse','signature'];
const patterns:{id:Pattern;label:string}[]=[{id:'none',label:'بدون'},{id:'dots',label:'نقاط'},{id:'grid',label:'شبكة'},{id:'waves',label:'تموّجات'}];
const shapes:{id:Shape;label:string}[]=[{id:'circle',label:'دائرة'},{id:'square',label:'مربّع'}];
const finishes:{id:Finish;label:string;hint:string}[]=[{id:'matte',label:'مطفي',hint:'هادئ بلا لمعة'},{id:'gloss',label:'لامع',hint:'انعكاس زجاجي'},{id:'metallic',label:'معدني',hint:'بريق يتحرك'}];
const layouts:{id:Layout;label:string;hint:string}[]=[{id:'grid',label:'صفان',hint:'صفّين متوازنين'},{id:'row',label:'صف واحد',hint:'كل الأختام بخط واحد'},{id:'arc',label:'قوس',hint:'منحنى فوق المكافأة'},{id:'overlap',label:'متداخل',hint:'أختام فوق بعضها'},{id:'steps',label:'درج',hint:'صعود درجة درجة'},{id:'smile',label:'ابتسامة',hint:'منحنى مبتسم'}];
const stampColors=[{name:'ليموني قُرب',c:'#d7f0a5'},{name:'زمردي',c:'#123d2e'},{name:'ذهبي',c:'#d9b45b'},{name:'أبيض دافئ',c:'#fffefa'},{name:'نعناعي',c:'#8fe3c0'},{name:'سماوي',c:'#9fd8e8'},{name:'وردي',c:'#f2a7bb'},{name:'مرجاني',c:'#ff8a5c'},{name:'بنفسجي',c:'#c4a7e8'}];
const views:{id:View;label:string;icon:string}[]=[{id:'wallet',label:'المحفظة',icon:'wallet-cards'},{id:'registration',label:'التسجيل',icon:'user-plus'},{id:'after',label:'بعد التسجيل',icon:'badge-check'},{id:'notifications',label:'الإشعار',icon:'alarm-clock'}];
const fieldLabelsEn:Record<string,string>={'الاسم':'Name','رقم الجوال':'Mobile number','البريد':'Email','تاريخ الميلاد':'Date of birth','الجنس':'Gender','المدينة / المنطقة':'City / area','كيف عرفت عنا؟':'How did you hear about us?','ملاحظات':'Notes'};
const coverStyles:{id:CoverStyle;label:string;hint:string}[]=[{id:'gradient',label:'تدرّج',hint:'هوية البطاقة'},{id:'image',label:'صورة غلاف',hint:'صورتك بعرض كامل'},{id:'split',label:'مقسوم',hint:'صورة + نص'},{id:'minimal',label:'بسيط',hint:'فاتح وهادئ'}];

type FieldMeta={type:string;placeholder:string;hint?:string;options?:string[]};
const fieldCatalog:Record<string,FieldMeta>={
 'الاسم':{type:'text',placeholder:'اسم العميل',hint:'دائمًا ظاهر وإلزامي — ما بينطفي'},
 'رقم الجوال':{type:'tel',placeholder:'05x xxx xxxx',hint:'مفتاح البطاقة والإشعارات'},
 'البريد':{type:'email',placeholder:'name@mail.com'},
 'تاريخ الميلاد':{type:'date',placeholder:'',hint:'بيفعّل أتمتة عيد الميلاد'},
 'الجنس':{type:'select',placeholder:'اختر…',options:['ذكر','أنثى','أفضّل عدم الذكر']},
 'المدينة / المنطقة':{type:'text',placeholder:'مثال: غزة — الرمال'},
 'كيف عرفت عنا؟':{type:'select',placeholder:'اختر…',options:['صديق','إنستغرام','مررت بالمحل','إعلان','غير ذلك']},
 'ملاحظات':{type:'textarea',placeholder:'أي شي بتحب نعرفه؟'},
};

function lum(hex:string){const m=hex.match(/^#([a-f0-9]{6})$/i)?.[1];if(!m)return 0;const c=[0,2,4].map(i=>parseInt(m.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]}
const pick=<T,>(a:T[])=>a[Math.floor(Math.random()*a.length)];

export default function Design(){
 const [view,setView]=useState<View>('wallet');
 const [d,setD]=useState<D>(defaults);
 const [msg,setMsg]=useState('');const [dirty,setDirty]=useState(false);
 const [flipped,setFlipped]=useState(false);const [iconQuery,setIconQuery]=useState('');
 const [logoImg,setLogoImg]=useState('');const [coverImg,setCoverImg]=useState('');
 const [stampEmptyImg,setStampEmptyImg]=useState('');const [stampFullImg,setStampFullImg]=useState('');
 const [uploadErr,setUploadErr]=useState('');const [newField,setNewField]=useState('');
 const [notifImg,setNotifImg]=useState('');const [sector,setSector]=useState<Sector|'all'>('all');const [previewLang,setPreviewLang]=useState<'ar'|'en'>('ar');

 useEffect(()=>{try{const r=localStorage.getItem('qurb/design/v1');if(r){const p=JSON.parse(r);const rename=(f:string)=>f==='البريد الإلكتروني'?'البريد':f==='عيد الميلاد'?'تاريخ الميلاد':f;const fields=[...new Set(['الاسم',...(p.fields||defaults.fields).map(rename)])];const requiredFields=[...new Set(['الاسم',...(p.requiredFields||[]).map(rename)])];setD({...defaults,...p,fields,requiredFields,layout:p.layout==='ring'?'arc':(p.layout||defaults.layout),stampSource:p.stampSource==='image'?'icon':(p.stampSource||defaults.stampSource),shape:p.shape==='square'||p.shape==='squircle'?'square':'circle',c1:p.c1||p.color||defaults.c1})}}catch{}},[]);
 const patch=(p:Partial<D>)=>{setD(x=>{const n={...x,...p};n.color=n.c1;return n});setDirty(true);setMsg('')};
 const up=<K extends keyof D>(k:K,v:D[K])=>patch({[k]:v} as Partial<D>);
 const save=()=>{try{localStorage.setItem('qurb/design/v1',JSON.stringify(d));setDirty(false);setMsg('انحفظ على جهازك.'+((logoImg||coverImg||stampEmptyImg||stampFullImg||notifImg)?' الصور المرفوعة (شعار/غلاف/أختام/إشعار) للمعاينة بس وما انحفظت.':'')+' النشر الفعلي مع ربط حساب المتجر.')}catch{setMsg('ما قدرنا نحفظ على الجهاز.')}};
 const shuffle=()=>{const g=pick(gradients);patch({c1:g.c1,c2:g.c2,angle:pick([110,125,135,145,150,160,200,320]),pattern:pick(patterns).id,icon:pick(icons),shape:pick(shapes).id,finish:pick(finishes).id,stampColor:pick(stampColors).c,layout:pick(layouts).id,coverStyle:pick(coverStyles).id})};
 const reset=()=>patch({...defaults,store:d.store,reward:d.reward,goal:d.goal,expiryMode:d.expiryMode,expiryDays:d.expiryDays,expiryDate:d.expiryDate,headline:d.headline,button:d.button,notifTitle:d.notifTitle,notifText:d.notifText,afterTitle:d.afterTitle,afterText:d.afterText,afterButton:d.afterButton,instagram:d.instagram,facebook:d.facebook,whatsapp:d.whatsapp,website:d.website,english:d.english,headlineEn:d.headlineEn,buttonEn:d.buttonEn,afterTitleEn:d.afterTitleEn,afterTextEn:d.afterTextEn,afterButtonEn:d.afterButtonEn,notifTitleEn:d.notifTitleEn,notifTextEn:d.notifTextEn,fields:d.fields,requiredFields:d.requiredFields});

 const readImage=(file:File|undefined,apply:(url:string)=>void)=>{
   if(!file)return;
   if(!['image/png','image/jpeg','image/webp'].includes(file.type)){setUploadErr('الملف مش صورة آمنة. اختر PNG أو JPG أو WebP.');return}
   if(file.size>3*1024*1024){setUploadErr('الصورة أكبر من 3 ميجا. صغّرها وجرّب تاني.');return}
   const r=new FileReader();r.onload=()=>{apply(String(r.result));setUploadErr('');setDirty(true)};r.onerror=()=>setUploadErr('ما قدرنا نقرأ الصورة.');r.readAsDataURL(file);
 };

 const toggleField=(f:string)=>{if(f==='الاسم')return;const on=d.fields.includes(f);patch({fields:on?d.fields.filter(x=>x!==f):[...d.fields,f],requiredFields:on?d.requiredFields.filter(x=>x!==f):d.requiredFields})};
 const toggleRequired=(f:string)=>{if(f==='الاسم')return;up('requiredFields',d.requiredFields.includes(f)?d.requiredFields.filter(x=>x!==f):[...d.requiredFields,f])};
 const moveField=(f:string,dir:-1|1)=>{const a=[...d.fields],i=a.indexOf(f),j=i+dir;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];up('fields',a)};
 const addCustomField=()=>{const f=newField.trim();if(!f||d.fields.includes(f))return;patch({fields:[...d.fields,f]});setNewField('')};
 const removeField=(f:string)=>patch({fields:d.fields.filter(x=>x!==f),requiredFields:d.requiredFields.filter(x=>x!==f)});

 const light=(lum(d.c1)+lum(d.c2))/2>.32;
 const ink=light?'#123d2e':'#f6f4ea';const sub=light?'#123d2eb8':'#f6f4eab8';
 const stampInk=lum(d.stampColor)>.3?'#123d2e':'#ffffff';
 const grad=`linear-gradient(${d.angle}deg,${d.c1},${d.c2})`;
 const mono=(d.logoMode==='monogram'&&d.monogram.trim()?d.monogram.trim():Array.from(d.store.trim())[0]||'ق').slice(0,3);
 const filled=Math.min(3,d.goal);const cols=Math.ceil(d.goal/2);
 const en=d.english&&previewLang==='en';
 const logoInk=lum(d.logoBg)>.3?'#123d2e':'#ffffff';
 const pickText=(ar:string,enText:string)=>en&&enText.trim()?enText:ar;
 const socials=[{label:'إنستغرام',labelEn:'Instagram',value:d.instagram.trim()},{label:'فيسبوك',labelEn:'Facebook',value:d.facebook.trim()},{label:'واتساب',labelEn:'WhatsApp',value:d.whatsapp.trim()},{label:'الموقع',labelEn:'Website',value:d.website.trim()}].filter(x=>x.value);
 const socialRow=socials.length?<div className="dz-socials" aria-label={en?'Social links':'روابط التواصل'}>{socials.map(x=><span key={x.label} className="dz-social-chip"><b>{en?x.labelEn:x.label}</b><small dir="ltr">{x.value}</small></span>)}</div>:null;
 const shownIcons=useMemo(()=>iconQuery.trim()?icons.filter(i=>i.includes(iconQuery.trim().toLowerCase())):icons,[iconQuery]);
 const expiryLabel=d.expiryMode==='days'?`الأختام بتنتهي بعد ${number(d.expiryDays)} يوم من كسبها`
   :d.expiryMode==='date'&&d.expiryDate?`الأختام بتنتهي بتاريخ ${new Intl.DateTimeFormat('ar-u-nu-latn',{dateStyle:'medium'}).format(new Date(d.expiryDate+'T12:00:00'))}`:'';
 const expiryPast=d.expiryMode==='date'&&!!d.expiryDate&&new Date(d.expiryDate+'T23:59:59').getTime()<Date.now();

 const vars={'--dz-ink':ink,'--dz-sub':sub,'--dz-stamp':d.stampColor,'--dz-stamp-ink':stampInk,'--dz-stamp-soft':d.stampColor+'66'} as React.CSSProperties;
 const cardStyle={...vars,background:grad} as React.CSSProperties;
 const layers=<><span className="dz-motif" aria-hidden="true"><i/><i/><i/></span><span className={`dz-pattern dz-pattern-${d.pattern}`} aria-hidden="true"/><span className={`dz-finish dz-finish-${d.finish}`} aria-hidden="true"/></>;
 const logoInner=d.logoMode==='upload'&&logoImg?<img src={logoImg} alt="شعار مرفوع للمعاينة"/>:d.logoMode==='icon'?<Stamp id={d.icon} size={22}/>:<b>{mono}</b>;
 const logoTile=(cls='')=><span className={`dz-logo ${cls}${d.logoMode==='upload'&&logoImg?' has-img':''}`} style={{background:d.logoBg,color:logoInk}}>{logoInner}</span>;

 const stampEl=(i:number,style?:React.CSSProperties)=>{
   const on=i<filled;const useImg=d.stampSource==='image';
   const img=useImg?(on?stampFullImg:stampEmptyImg):'';
   return <i key={i} style={style} className={`dz-stamp dz-shape-${d.shape}${on?' on':''}${img?' has-img':''}`}>
     {img?<img className="dz-stamp-img full" src={img} alt={on?'ختم ممتلئ بصورتك':'ختم فارغ بصورتك'}/>
       :on?(d.stampSource==='logo'&&logoImg?<img className="dz-stamp-img" src={logoImg} alt=""/>:<Stamp id={d.icon} size={17}/>)
       :i===d.goal-1?<Stamp id="gift" size={16}/>:<em>{number(i+1)}</em>}
   </i>;
 };
 const stampsBlock=
   d.layout==='arc'?<div className="dz-stamps-arc">
      {Array.from({length:d.goal},(_,i)=>{const a=Math.PI-(d.goal===1?Math.PI/2:(i/(d.goal-1))*Math.PI);return stampEl(i,{left:`${50+44*Math.cos(a)}%`,top:`${82-64*Math.sin(a)}%`})})}
      <span className="dz-arc-center"><Stamp id="gift" size={16}/><b dir="ltr">{number(filled)}/{number(d.goal)}</b></span></div>
   :d.layout==='smile'?<div className="dz-stamps-smile">
      {Array.from({length:d.goal},(_,i)=>{const t=d.goal===1?.5:i/(d.goal-1);return stampEl(i,{left:`${7+t*86}%`,top:`${16+Math.pow(t-.5,2)*4*58}%`})})}</div>
   :d.layout==='overlap'?<div className="dz-stamps-overlap">{Array.from({length:d.goal},(_,i)=>stampEl(i,{zIndex:i+1}))}</div>
   :d.layout==='steps'?<div className="dz-stamps-stepsrow">{Array.from({length:d.goal},(_,i)=>stampEl(i,{transform:`translateY(${-Math.min(i,7)*5}px)`}))}</div>
   :d.layout==='row'?<div className="dz-stamps-row">{Array.from({length:d.goal},(_,i)=>stampEl(i))}</div>
   :<div className="dz-stamps" style={{gridTemplateColumns:`repeat(${cols},minmax(0,1fr))`}}>
      {Array.from({length:d.goal},(_,i)=>stampEl(i))}</div>;
 const layoutMini=(id:Layout)=>{
   const pts=Array.from({length:6},(_,i)=>{
     if(id==='grid')return{x:22+(i%3)*28,y:i<3?30:70};
     if(id==='row')return{x:9+i*16.4,y:50};
     if(id==='arc'){const a=Math.PI-(i/5)*Math.PI;return{x:50+42*Math.cos(a),y:82-60*Math.sin(a)}}
     if(id==='overlap')return{x:16+i*13.6,y:50};
     if(id==='steps')return{x:11+i*15.6,y:80-i*12};
     const t=i/5;return{x:8+t*84,y:24+Math.pow(t-.5,2)*4*52};
   });
   return <span className={`dz-mini dz-mini-${id}`} aria-hidden="true">{pts.map((pt,i)=><i key={i} className={i<3?'on':''} style={{left:`${pt.x}%`,top:`${pt.y}%`,zIndex:i+1}}/>)}</span>;
 };

 const cardFront=<div className="dz-card" style={cardStyle}>{layers}
   <div className="dz-card-top">{logoTile()}<span className="dz-card-store"><b>{d.store||'اسم نشاطك'}</b><small>بطاقة ولاء · قُرب</small></span><span className="dz-card-chip"><Stamp id="nfc" size={18}/></span></div>
   {stampsBlock}
   <div className="dz-card-foot"><span>المكافأة: <b>{d.reward||'هديتك'}</b></span><span dir="ltr">{number(filled)} / {number(d.goal)}</span></div>
   <div className="dz-progress"><i style={{width:`${filled/d.goal*100}%`}}/></div>
   {expiryLabel&&<p className="dz-expiry-line"><Stamp id="clock" size={13}/> {expiryLabel}</p>}
 </div>;

 const cardBack=<div className="dz-card dz-card-back" style={cardStyle}>{layers}
   <div className="dz-card-top">{logoTile()}<span className="dz-card-store"><b>{d.store||'اسم نشاطك'}</b><small>امسح عند الكاشير لإضافة ختم</small></span></div>
   <div className="dz-back-row"><span className="dz-qr" aria-hidden="true">{Array.from({length:49},(_,i)=><i key={i} className={(i*7+i*i+3)%5<2?'on':''}/>)}</span>
     <span className="dz-back-meta"><b dir="ltr">QRB · •••• 2027</b><small>رمز توضيحي للمعاينة — الرمز الفعلي بينولد لكل عميل بعد ربط الحساب.{expiryLabel?` ${expiryLabel}.`:''}</small><span className="dz-barcode" aria-hidden="true"/></span></div>
   <div className="dz-card-foot"><span>{d.reward} بعد {number(d.goal)} أختام</span><span>قُرب</span></div>
 </div>;

 const fieldRow=(f:string)=>{
   const included=d.fields.includes(f),required=d.requiredFields.includes(f),custom=!fieldCatalog[f];
   return <div key={f} className={`dz-field-row${included?' included':''}`}>
     <label className="dz-field-check"><input type="checkbox" checked={included} disabled={f==='الاسم'} onChange={()=>toggleField(f)}/><span><b>{f}{f==='الاسم'?' *':''}</b>{fieldCatalog[f]?.hint&&<small>{fieldCatalog[f].hint}</small>}{custom&&<small>حقل مخصص</small>}</span></label>
     {included&&<span className="dz-field-tools">
       <button aria-pressed={required} disabled={f==='الاسم'} onClick={()=>toggleRequired(f)} title={f==='الاسم'?'الاسم دائمًا إلزامي':'إلزامي عند التسجيل'}>{f==='الاسم'?'دائمًا إلزامي *':required?'إلزامي *':'اختياري'}</button>
       <button onClick={()=>moveField(f,-1)} aria-label={`نقل ${f} لأعلى`}>↑</button>
       <button onClick={()=>moveField(f,1)} aria-label={`نقل ${f} لأسفل`}>↓</button>
       {custom&&<button onClick={()=>removeField(f)} aria-label={`حذف ${f}`}>حذف</button>}
     </span>}
   </div>;
 };

 const regFieldInput=(f:string)=>{
   const meta=fieldCatalog[f]||{type:'text',placeholder:f};const req=d.requiredFields.includes(f);
   return <label key={f}>{en?(fieldLabelsEn[f]||f):f}{req&&<em className="dz-req"> *</em>}
     {meta.type==='select'?<select disabled defaultValue=""><option value="">{meta.placeholder}</option>{meta.options?.map(o=><option key={o}>{o}</option>)}</select>
     :meta.type==='textarea'?<textarea disabled placeholder={meta.placeholder} rows={2}/>
     :<input disabled type={meta.type} placeholder={meta.placeholder}/>}</label>;
 };

 const coverArt=coverImg
   ?<><img className="dz-cover-img" src={coverImg} alt="صورة غلاف للمعاينة"/><span className="dz-cover-shade" style={{background:`linear-gradient(180deg,transparent,#0b241a${Math.round(d.coverOverlay*2.55).toString(16).padStart(2,'0')})`}}/></>
   :<>{layers}<span className="dz-cover-mono">{mono}</span></>;

 const regHead=d.coverStyle==='minimal'
   ?<div className="dz-reg-minimal">{logoTile()}<div><h3>{pickText(d.headline||'اجمع أختامك وخد هديتك',d.headlineEn)}</h3><p>{d.store} · {d.reward} بعد {number(d.goal)} أختام</p></div></div>
   :d.coverStyle==='split'
   ?<div className="dz-reg-split" style={cardStyle}><span className="dz-reg-split-art">{coverArt}</span>
      <span className="dz-reg-split-text">{logoTile()}<h3>{pickText(d.headline||'اجمع أختامك وخد هديتك',d.headlineEn)}</h3><p>{d.store} · {d.reward}</p></span></div>
   :<div className={`dz-reg-head${d.coverStyle==='image'?' dz-reg-cover':''}`} style={cardStyle}>{coverArt}
      <span className="dz-reg-head-inner">{logoTile('big')}<h3>{pickText(d.headline||'اجمع أختامك وخد هديتك',d.headlineEn)}</h3>
      <p>{d.store} · {d.reward} بعد {number(d.goal)} أختام</p>
      <span className="dz-reg-stamps">{Array.from({length:Math.min(d.goal,6)},(_,i)=>stampEl(i))}</span></span></div>;

 return <WorkspaceShell active="design" title="استوديو تصميم البطاقة" description="بطاقة ولاء فاخرة بهوية قُرب ومحلك — أختام وغلاف وتسجيل وإشعار، والمعاينة فورية." training={!configured}
  actions={<><span className="qs-badge demo">محفوظ على الجهاز فقط</span></>}>
  <div className="qs-banner"><Stamp id="shield-check" size={24}/><div><b>بصراحة: التصميم بينحفظ على جهازك بس، والصور المرفوعة للمعاينة فقط.</b><p>ما بينرفع شي ولا بيننشر على بطاقات العملاء إلا مع ربط حساب المتجر. كل المعاينات توضيحية، وتطبيق انتهاء الأختام فعليًا بيتم مع الحساب.</p></div></div>

  <div className="dz-toolbar">
   <button className="work-btn primary" onClick={shuffle}><Stamp id="sparkles" size={18}/> خلّط لي تصميم</button>
   <button className="work-btn secondary" onClick={reset}><Stamp id="timer-reset" size={18}/> إعادة لهوية قُرب</button>
   <button className="work-btn secondary" onClick={save}><Stamp id="check" size={18}/> حفظ على الجهاز</button>
   {dirty&&<span className="dz-dirty" role="status">في تعديلات لسه ما انحفظت</span>}
   {msg&&<span className="qs-saved" role="status">{msg}</span>}
  </div>
  {uploadErr&&<p className="dz-upload-err" role="alert">{uploadErr}</p>}

  <section className="dz-gallery" aria-label="معرض قوالب جاهزة">
   <div className="dz-gallery-head"><h2>قوالب جاهزة</h2><small>نقرة بتطبّق الستايل كامل: ألوان وشكل ولون وتخطيط الأختام — اسم محلك ومكافأتك بيضلوا.</small></div>
   <div className="dz-gallery-row">{presets.map(p=><button key={p.name} className="dz-preset" onClick={()=>patch(p.patch)} aria-label={`تطبيق قالب ${p.name}`}>
     <span className="dz-preset-card" style={{background:`linear-gradient(${p.patch.angle}deg,${p.patch.c1},${p.patch.c2})`,'--dz-stamp':p.patch.stampColor,'--dz-stamp-ink':lum(p.patch.stampColor||'#d7f0a5')>.3?'#123d2e':'#fff'} as React.CSSProperties}>
       <span className={`dz-pattern dz-pattern-${p.patch.pattern}`}/><span className={`dz-finish dz-finish-${p.patch.finish}`}/>
       <span className="dz-preset-stamps">{[0,1,2,3].map(i=><i key={i} className={`dz-stamp dz-shape-${p.patch.shape}${i<2?' on':''}`}>{i<2&&<Stamp id={p.patch.icon||'gift'} size={13}/>}</i>)}</span>
     </span><b>{p.name}</b><small>{p.hint}</small></button>)}
   </div>
  </section>

  <section className="dz-gallery" aria-label="قوالب الاستوديو حسب النشاط">
   <div className="dz-gallery-head"><h2>قوالب حسب نشاطك</h2><small>قوالب الاستوديو اندمجت هنا: اختر نشاطك واضغط قالب، وبيتطبّق على بطاقة الكريدت كارد فوق معاينتها. اسم محلك ومكافأتك بيضلوا.</small></div>
   <div className="dz-seg" role="group" aria-label="تصفية القوالب حسب النشاط">
    <button aria-pressed={sector==='all'} onClick={()=>setSector('all')}>الكل</button>
    {(Object.keys(sectors) as Sector[]).map(k=><button key={k} aria-pressed={sector===k} onClick={()=>setSector(k)}>{sectors[k][0]}</button>)}
   </div>
   <div className="dz-gallery-row">{templates.filter(t=>sector==='all'||t.sector===sector).map(t=><button key={t.id} className="dz-preset" aria-label={`تطبيق قالب ${t.title[0]}`}
     onClick={()=>patch({c1:t.color,c2:t.accent,angle:140,icon:t.stamp,goal:t.goal,stampColor:t.paper,logoBg:t.paper,pattern:'dots',finish:'gloss'})}>
     <span className="dz-preset-card" style={{background:`linear-gradient(140deg,${t.color},${t.accent})`,'--dz-stamp':t.paper,'--dz-stamp-ink':t.color} as React.CSSProperties}>
       <span className="dz-preset-stamps">{[0,1,2,3].map(i=><i key={i} className={`dz-stamp dz-shape-${d.shape}${i<2?' on':''}`}>{i<2&&<Stamp id={t.stamp} size={13}/>}</i>)}</span>
     </span><b>{t.title[0]}</b><small>{sectors[t.sector][0]} · {number(t.goal)} أختام</small></button>)}
   </div>
  </section>

  <div className="dz-layout">
   <section className="work-panel dz-controls">
    <div className="dz-section"><h2><span>1</span> هوية البطاقة وقواعدها</h2>
     <div className="qs-form">
      <label>اسم النشاط<input value={d.store} maxLength={40} onChange={e=>up('store',e.target.value)}/></label>
      <label>المكافأة<input value={d.reward} maxLength={40} onChange={e=>up('reward',e.target.value)}/></label>
     </div>
     <label className="dz-range">عدد الأختام للمكافأة <output><bdi dir="ltr">{number(d.goal)}</bdi></output>
      <input type="range" min={3} max={15} step={1} value={d.goal} onChange={e=>up('goal',Number(e.target.value))}/></label>

     <p className="dz-label">انتهاء الأختام</p>
     <div className="dz-seg" role="group" aria-label="انتهاء الأختام">
      {([['none','بدون انتهاء'],['days','بعد مدة'],['date','بتاريخ محدد']] as [ExpiryMode,string][]).map(([id,label])=><button key={id} aria-pressed={d.expiryMode===id} onClick={()=>up('expiryMode',id)}>{label}</button>)}
     </div>
     {d.expiryMode==='days'&&<div className="dz-expiry-days" role="group" aria-label="مدة الانتهاء">
       {[30,60,90,180,365].map(n=><button key={n} aria-pressed={d.expiryDays===n} onClick={()=>up('expiryDays',n)}>{number(n)} يوم</button>)}</div>}
     {d.expiryMode==='date'&&<label className="dz-mono-input">تاريخ الانتهاء<input type="date" value={d.expiryDate} onChange={e=>up('expiryDate',e.target.value)}/></label>}
     {expiryLabel&&<p className={`dz-expiry-note${expiryPast?' warn':''}`}><Stamp id="clock" size={15}/> {expiryLabel}{expiryPast?' — هالتاريخ مرّ! اختر تاريخ جاي.':''} بيظهر على البطاقة للعميل، والتطبيق الفعلي مع ربط الحساب.</p>}

     <p className="dz-label">شعار البطاقة</p>
     <div className="dz-seg" role="group" aria-label="نوع الشعار">
      {([['initial','الحرف الأول'],['monogram','مونوغرام'],['icon','أيقونة الختم'],['upload','شعارك المرفوع']] as [LogoMode,string][]).map(([id,label])=><button key={id} aria-pressed={d.logoMode===id} onClick={()=>up('logoMode',id)}>{label}</button>)}
     </div>
     {d.logoMode==='monogram'&&<label className="dz-mono-input">حروف المونوغرام (لحد 3)<input value={d.monogram} maxLength={3} placeholder={Array.from(d.store.trim())[0]||'ق'} onChange={e=>up('monogram',e.target.value)}/></label>}
     {d.logoMode==='upload'&&<div className="dz-upload">
       <label className="dz-upload-btn"><Stamp id="camera" size={18}/> {logoImg?'غيّر صورة الشعار':'ارفع صورة الشعار'}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{readImage(e.target.files?.[0],url=>{setLogoImg(url);up('logoMode','upload')});e.target.value=''}}/></label>
       {logoImg&&<button className="work-btn secondary" onClick={()=>{setLogoImg('');patch({logoMode:'initial',stampSource:'icon'})}}>إزالة</button>}
       <small>معاينة فورية على البطاقة والتسجيل والإشعار — الصورة ما بتنحفظ ولا بتنرفع بهالمرحلة. الأفضل مربعة وبخلفية شفافة أو فاتحة.</small>
     </div>}
     <div className="dz-logo-preview" style={vars}>{logoTile('big')}<small>هيك بيظهر شعارك على البطاقة وصفحة التسجيل والإشعار.</small></div>
     <p className="dz-label">لون خلفية الشعار</p>
     <div className="dz-stamp-colors" role="group" aria-label="لون خلفية الشعار">
      {stampColors.map(s=><button key={s.c} aria-pressed={d.logoBg===s.c} aria-label={`خلفية شعار ${s.name}`} title={s.name} style={{background:s.c}} onClick={()=>up('logoBg',s.c)}/>)}
      <label className="dz-stamp-custom" title="لون مخصص"><input type="color" value={d.logoBg} onChange={e=>up('logoBg',e.target.value)}/><span>مخصص</span></label>
      <code dir="ltr">{d.logoBg}</code>
     </div>
     <small className="qs-small">بيتلوّن مربع الشعار على البطاقة والتسجيل وبعد التسجيل والإشعار، ولون الحرف/الأيقونة بيتبدّل تلقائيًا عشان يضل مقروء. مع شعار مرفوع بخلفية شفافة، هاللون بيظهر وراه.</small>
    </div>

    <div className="dz-section"><h2><span>2</span> تدرّج الألوان</h2>
     <div className="dz-gradients">{gradients.map(g=><button key={g.name} aria-pressed={d.c1===g.c1&&d.c2===g.c2} aria-label={`تدرج ${g.name}`} title={g.name}
       style={{background:`linear-gradient(${g.angle}deg,${g.c1},${g.c2})`}} onClick={()=>patch({c1:g.c1,c2:g.c2,angle:g.angle})}><small>{g.name}</small></button>)}</div>
     <div className="dz-custom">
      <label>اللون الأول<span className="dz-color"><input type="color" value={d.c1} onChange={e=>up('c1',e.target.value)}/><code dir="ltr">{d.c1}</code></span></label>
      <label>اللون الثاني<span className="dz-color"><input type="color" value={d.c2} onChange={e=>up('c2',e.target.value)}/><code dir="ltr">{d.c2}</code></span></label>
      <button className="work-btn secondary dz-swap" onClick={()=>patch({c1:d.c2,c2:d.c1})}>اعكس اللونين</button>
     </div>
     <label className="dz-range">زاوية التدرّج <output dir="ltr">{number(d.angle)}°</output>
      <input type="range" min={0} max={360} step={5} value={d.angle} onChange={e=>up('angle',Number(e.target.value))}/></label>
    </div>

    <div className="dz-section"><h2><span>3</span> النقشة واللمسة</h2>
     <p className="dz-label">نقشة الخلفية</p>
     <div className="dz-patterns" role="group" aria-label="نقشة الخلفية">{patterns.map(p=><button key={p.id} aria-pressed={d.pattern===p.id} onClick={()=>up('pattern',p.id)}>
       <span className="dz-pattern-thumb" style={{background:grad}}><span className={`dz-pattern dz-pattern-${p.id}`}/></span>{p.label}</button>)}</div>
     <p className="dz-label">لمسة البطاقة</p>
     <div className="dz-seg" role="group" aria-label="لمسة البطاقة">{finishes.map(f=><button key={f.id} aria-pressed={d.finish===f.id} onClick={()=>up('finish',f.id)}><b>{f.label}</b><small>{f.hint}</small></button>)}</div>
    </div>

    <div className="dz-section" style={vars}><h2><span>4</span> الأختام: شكل ولون وتخطيط</h2>
     <p className="dz-label">شكل الختم</p>
     <div className="dz-shapes" role="group" aria-label="شكل الختم">{shapes.map(s=><button key={s.id} aria-pressed={d.shape===s.id} onClick={()=>up('shape',s.id)}>
       <i className={`dz-stamp dz-shape-${s.id} on`}>{d.stampSource==='image'&&stampFullImg?<img className="dz-stamp-img full" src={stampFullImg} alt=""/>:d.stampSource==='logo'&&logoImg?<img className="dz-stamp-img" src={logoImg} alt=""/>:<Stamp id={d.icon} size={16}/>}</i>{s.label}</button>)}</div>
     <p className="dz-label">لون الختم المكتسب</p>
     <div className="dz-stamp-colors" role="group" aria-label="لون الختم">
      {stampColors.map(s=><button key={s.c} aria-pressed={d.stampColor===s.c} aria-label={`لون ختم ${s.name}`} title={s.name} style={{background:s.c}} onClick={()=>up('stampColor',s.c)}/>)}
      <label className="dz-stamp-custom" title="لون مخصص"><input type="color" value={d.stampColor} onChange={e=>up('stampColor',e.target.value)}/><span>مخصص</span></label>
     </div>
     <p className="dz-label">تخطيط الأختام على البطاقة</p>
     <div className="dz-layouts" role="group" aria-label="تخطيط الأختام">{layouts.map(l=><button key={l.id} className="dz-layout-btn" aria-pressed={d.layout===l.id} onClick={()=>up('layout',l.id)}>{layoutMini(l.id)}<b>{l.label}</b><small>{l.hint}</small></button>)}</div>
     <p className="dz-label">محتوى الختم</p>
     <div className="dz-seg" role="group" aria-label="محتوى الختم">
      <button aria-pressed={d.stampSource==='icon'} onClick={()=>up('stampSource','icon')}>الأيقونة المختارة</button>
      <button aria-pressed={d.stampSource==='logo'} disabled={!logoImg} onClick={()=>up('stampSource','logo')}>صورة شعاري{logoImg?'':' (ارفع شعار أول)'}</button>
      <button aria-pressed={d.stampSource==='image'} disabled={!stampEmptyImg&&!stampFullImg} onClick={()=>up('stampSource','image')}>صورتي قبل / بعد{(stampEmptyImg||stampFullImg)?'':' (ارفع صورة أول)'}</button>
     </div>
     <p className="dz-label">صورة الختم قبل الزيارة وبعدها</p>
     <div className="dz-stamp-uploads">
      {([{label:'صورة قبل الزيارة',sub:'ختم فارغ — قبل ما يكسبه العميل',img:stampEmptyImg,set:setStampEmptyImg,other:stampFullImg},
         {label:'صورة بعد الزيارة',sub:'ختم ممتلئ — بعد ما يكسبه العميل',img:stampFullImg,set:setStampFullImg,other:stampEmptyImg}] as const).map(u=>
       <div key={u.label} className="dz-stamp-upload">
        <span className="dz-stamp-thumb">{u.img?<img src={u.img} alt={`معاينة ${u.label}`}/>:<Stamp id="camera" size={22}/>}</span>
        <span className="dz-stamp-upload-text"><b>{u.label}</b><small>{u.sub}</small></span>
        <span className="dz-stamp-upload-actions">
         <label className="dz-upload-btn"><Stamp id="camera" size={16}/> {u.img?'غيّر الصورة':'ارفع صورة'}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{readImage(e.target.files?.[0],url=>{u.set(url);up('stampSource','image');setView('wallet')});e.target.value=''}}/></label>
         {u.img&&<button className="work-btn secondary" onClick={()=>{u.set('');if(!u.other&&d.stampSource==='image')up('stampSource','icon');setDirty(true)}}>إزالة</button>}
        </span>
       </div>)}
     </div>
     <p className="qs-small">الأفضل PNG بخلفية شفافة ومربعة، عشان الختم يندمج مع لون بطاقتك بدون مربع أبيض حوله. المعاينة فورية على البطاقة (الفارغ والممتلئ)، والصور ما بتنحفظ ولا بتنرفع بهالمرحلة — بتنربط مع حساب المتجر.</p>
     <p className="dz-label">أيقونة الختم <small>({number(icons.length)} أيقونة)</small></p>
     <label className="dz-icon-search"><Stamp id="search" size={17}/><input value={iconQuery} placeholder="ابحث بالإنجليزية… coffee, gift, heart" onChange={e=>setIconQuery(e.target.value)}/></label>
     <div className="dz-icons" role="group" aria-label="أيقونات الختم">
      {shownIcons.map(id=><button key={id} aria-pressed={d.icon===id} aria-label={`أيقونة ${id}`} title={id} onClick={()=>patch({icon:id,stampSource:'icon'})}><Stamp id={id} size={21}/></button>)}
      {!shownIcons.length&&<p className="qs-small">ما لقينا أيقونة بهالاسم. جرّب كلمة ثانية.</p>}
     </div>
    </div>

    <div className="dz-section"><h2><span>5</span> صفحة التسجيل: غلاف وحقول</h2>
     <p className="dz-label">نصوص العنوان وزر الانضمام</p>
     <div className="qs-form">
      <label>عنوان صفحة التسجيل<input value={d.headline} maxLength={60} onChange={e=>up('headline',e.target.value)}/></label>
      <label>نص زر الانضمام<input value={d.button} maxLength={40} onChange={e=>up('button',e.target.value)}/></label>
     </div>
     <small className="qs-small">نص الزر بيظهر بمعاينة التسجيل، ولونه بيتبع تدرّج بطاقتك تلقائيًا. الشعار بينضبط من قسم «هوية البطاقة» فوق وبيظهر هون كمان.</small>
     <p className="dz-label">نصوص ما بعد التسجيل</p>
     <div className="qs-form">
      <label>عنوان الترحيب<input value={d.afterTitle} maxLength={60} onChange={e=>up('afterTitle',e.target.value)}/></label>
      <label>نص زر ما بعد التسجيل<input value={d.afterButton} maxLength={40} onChange={e=>up('afterButton',e.target.value)}/></label>
     </div>
     <label className="dz-textarea">نص الترحيب بعد التسجيل<textarea value={d.afterText} maxLength={220} onChange={e=>up('afterText',e.target.value)}/><small>{number(d.afterText.length)} / {number(220)} حرف — بيظهر للعميل مباشرة بعد ما ينضم، مع أول ختم وروابط التواصل.</small></label>
     <div className="qs-actions" style={{marginTop:10}}><button className="work-btn secondary" onClick={()=>setView('after')}>عاين شاشة ما بعد التسجيل</button></div>

     <p className="dz-label">روابط التواصل الاجتماعي</p>
     <div className="qs-form">
      <label>إنستغرام<input dir="ltr" value={d.instagram} maxLength={60} placeholder="@yourstore" onChange={e=>up('instagram',e.target.value)}/></label>
      <label>فيسبوك<input dir="ltr" value={d.facebook} maxLength={80} placeholder="facebook.com/yourstore" onChange={e=>up('facebook',e.target.value)}/></label>
      <label>واتساب<input dir="ltr" value={d.whatsapp} maxLength={30} placeholder="+970 5x xxx xxxx" onChange={e=>up('whatsapp',e.target.value)}/></label>
      <label>الموقع الإلكتروني<input dir="ltr" value={d.website} maxLength={80} placeholder="yourstore.com" onChange={e=>up('website',e.target.value)}/></label>
     </div>
     <small className="qs-small">اترك أي خانة فاضية وما بتظهر. الروابط المعبّأة بتظهر بشاشة ما بعد التسجيل وتحت زر الانضمام بصفحة التسجيل — بالمعاينة هون كنص، وبتصير روابط فعلية مع نشر صفحة التسجيل.</small>

     <p className="dz-label">النسخة الإنجليزية</p>
     <label className="qs-switch"><input type="checkbox" checked={d.english} onChange={e=>{up('english',e.target.checked);if(!e.target.checked)setPreviewLang('ar')}}/><i/>تفعيل نصوص إنجليزية لصفحة التسجيل وما بعدها والإشعار</label>
     {d.english&&<>
      <div className="qs-form" style={{marginTop:12}}>
       <label>Registration headline<input dir="ltr" value={d.headlineEn} maxLength={60} onChange={e=>up('headlineEn',e.target.value)}/></label>
       <label>Join button<input dir="ltr" value={d.buttonEn} maxLength={40} onChange={e=>up('buttonEn',e.target.value)}/></label>
       <label>Welcome title<input dir="ltr" value={d.afterTitleEn} maxLength={60} onChange={e=>up('afterTitleEn',e.target.value)}/></label>
       <label>After-registration button<input dir="ltr" value={d.afterButtonEn} maxLength={40} onChange={e=>up('afterButtonEn',e.target.value)}/></label>
      </div>
      <label className="dz-textarea">Welcome text<textarea dir="ltr" value={d.afterTextEn} maxLength={220} onChange={e=>up('afterTextEn',e.target.value)}/><small>{number(d.afterTextEn.length)} / {number(220)} — English notification title/text are in the notification section below. Empty English fields fall back to Arabic in the preview.</small></label>
      <div className="qs-actions" style={{marginTop:10}}><button className="work-btn secondary" aria-pressed={previewLang==='en'} onClick={()=>setPreviewLang(previewLang==='en'?'ar':'en')}>{previewLang==='en'?'عاين بالعربي':'Preview in English'}</button></div>
     </>}
     <p className="dz-label">ستايل الغلاف</p>
     <div className="dz-seg" role="group" aria-label="ستايل الغلاف">{coverStyles.map(c=><button key={c.id} aria-pressed={d.coverStyle===c.id} onClick={()=>{up('coverStyle',c.id);setView('registration')}}><b>{c.label}</b><small>{c.hint}</small></button>)}</div>
     <div className="dz-upload">
       <label className="dz-upload-btn"><Stamp id="camera" size={18}/> {coverImg?'غيّر صورة الغلاف':'ارفع صورة غلاف'}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{readImage(e.target.files?.[0],url=>{setCoverImg(url);if(d.coverStyle==='gradient'||d.coverStyle==='minimal')up('coverStyle','image');setView('registration')});e.target.value=''}}/></label>
       {coverImg&&<button className="work-btn secondary" onClick={()=>setCoverImg('')}>إزالة</button>}
       <small>صورة محلك أو منتجك — معاينة فقط، ما بتنحفظ ولا بتنرفع. بدون صورة، الغلاف بيستخدم تدرّج بطاقتك وحرف محلك.</small>
     </div>
     {coverImg&&<label className="dz-range">تعتيم الغلاف لقراءة النص <output><bdi dir="ltr">{number(d.coverOverlay)}%</bdi></output>
       <input type="range" min={0} max={85} step={5} value={d.coverOverlay} onChange={e=>up('coverOverlay',Number(e.target.value))}/></label>}

     <p className="dz-label">حقول التسجيل <small>— اختر، رتّب، وحدد الإلزامي</small></p>
     <div className="dz-fields-manager">
      {Object.keys(fieldCatalog).map(fieldRow)}
      {d.fields.filter(f=>!fieldCatalog[f]).map(fieldRow)}
     </div>
     <div className="dz-add-field">
      <input value={newField} maxLength={30} placeholder="حقل مخصص… مثال: الحي، أو كود الخصم" onChange={e=>setNewField(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')addCustomField()}}/>
      <button className="work-btn secondary" onClick={addCustomField} disabled={!newField.trim()}>أضف الحقل</button>
     </div>
     <p className="qs-small">الاسم دائمًا ظاهر وإلزامي وما بينطفي. باقي الحقول (رقم الجوال، البريد، تاريخ الميلاد، الجنس…) بتتشغّل وبتنطفي وبتتحدد إلزاميتها من هون. كل ما قلّت الحقول والإلزامي منها، زاد الانضمام، وترتيبها هون هو ترتيبها بالمعاينة.</p>
    </div>

    <div className="dz-section"><h2><span>6</span> الإشعار</h2>
     <label className="dz-mono-input" style={{maxWidth:'none'}}>عنوان الإشعار<input value={d.notifTitle} maxLength={40} onChange={e=>up('notifTitle',e.target.value)}/></label>
     <label className="dz-textarea">نص الإشعار<textarea value={d.notifText} maxLength={160} onChange={e=>up('notifText',e.target.value)}/><small>{number(d.notifText.length)} / {number(160)} حرف — هيك بيظهر على شاشة القفل.</small></label>
     {d.english&&<>
      <label className="dz-mono-input" style={{maxWidth:'none'}}>Notification title (English)<input dir="ltr" value={d.notifTitleEn} maxLength={40} placeholder={d.store} onChange={e=>up('notifTitleEn',e.target.value)}/></label>
      <label className="dz-textarea">Notification text (English)<textarea dir="ltr" value={d.notifTextEn} maxLength={160} onChange={e=>up('notifTextEn',e.target.value)}/><small>{number(d.notifTextEn.length)} / {number(160)} — shown when previewing in English.</small></label>
     </>}
     <p className="dz-label">صورة قالب الإشعار</p>
     <div className="dz-upload">
       {notifImg&&<img className="dz-notif-thumb" src={notifImg} alt="معاينة صورة قالب الإشعار"/>}
       <label className="dz-upload-btn"><Stamp id="camera" size={18}/> {notifImg?'غيّر صورة الإشعار':'ارفع صورة للإشعار'}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{readImage(e.target.files?.[0],url=>{setNotifImg(url);setView('notifications')});e.target.value=''}}/></label>
       {notifImg&&<button className="work-btn secondary" onClick={()=>setNotifImg('')}>إزالة</button>}
       <small>صورة عرض/منتج بتظهر تحت نص الإشعار بشاشة القفل بالمعاينة. معاينة فقط — ما بتنحفظ ولا بتنرفع بهالمرحلة، وربطها بالإرسال الفعلي مع خادم الإشعارات.</small>
     </div>
    </div>

    <div className="qs-actions"><button className="work-btn primary" onClick={save}>حفظ التصميم على الجهاز</button>
     {dirty&&<span className="dz-dirty">تعديلات غير محفوظة</span>}{msg&&<span className="qs-saved" role="status">{msg}</span>}</div>
   </section>

   <aside className="dz-preview">
    <div className="dz-viewtabs" role="group" aria-label="نوع المعاينة">{views.map(v=><button key={v.id} aria-pressed={view===v.id} onClick={()=>setView(v.id)}><Stamp id={v.icon} size={17}/>{v.label}</button>)}</div>
    {d.english&&<div className="dz-langtabs" role="group" aria-label="لغة المعاينة">
     <button aria-pressed={previewLang==='ar'} onClick={()=>setPreviewLang('ar')}>العربية</button>
     <button aria-pressed={previewLang==='en'} onClick={()=>setPreviewLang('en')}>English</button>
    </div>}

    {view==='wallet'&&<>
     <div className="dz-phone"><div className="dz-phone-notch"/><div className="dz-phone-status"><span dir="ltr">9:41</span><span>المحفظة</span><Stamp id="wifi" size={15}/></div>
      <div className="dz-wallet-stack"><span className="dz-peek peek-2"/><span className="dz-peek peek-1"/>
       <button className={`dz-flip${flipped?' flipped':''}`} onClick={()=>setFlipped(f=>!f)} aria-label={flipped?'إظهار وجه البطاقة':'إظهار ظهر البطاقة'}>
        <span className="dz-flip-inner"><span className="dz-face">{cardFront}</span><span className="dz-face dz-face-back">{cardBack}</span></span>
       </button>
      </div>
      <div className="dz-wallet-meta"><div><small>أختامك</small><b>{number(filled)} من {number(d.goal)}</b></div><div><small>المكافأة</small><b>{d.reward||'—'}</b></div>
       <div><small>{expiryLabel?'الانتهاء':'باقي'}</small><b>{d.expiryMode==='days'?`${number(d.expiryDays)} يوم`:d.expiryMode==='date'&&d.expiryDate?new Intl.DateTimeFormat('ar-u-nu-latn',{day:'numeric',month:'short'}).format(new Date(d.expiryDate+'T12:00:00')):`${number(d.goal-filled)} أختام`}</b></div></div>
      <button className="dz-flip-btn" onClick={()=>setFlipped(f=>!f)}><Stamp id="timer-reset" size={16}/> {flipped?'شوف الوجه':'اقلب البطاقة — شوف الظهر والرمز'}</button>
     </div>
     <p className="dz-note">معاينة توضيحية لمحفظة العميل. انقر البطاقة لقلبها.</p>
    </>}

    {view==='registration'&&<>
     <div className="dz-phone dz-phone-light" dir={en?'ltr':'rtl'}><div className="dz-phone-notch dark"/><div className="dz-phone-status dark"><span dir="ltr">9:41</span><span>{en?'Registration':'التسجيل'}</span><Stamp id="wifi" size={15}/></div>
      {regHead}
      <div className="dz-reg-form" style={vars}>
       {d.fields.length?d.fields.map(regFieldInput):<p className="qs-small">بدون بيانات — انضمام بنقرة وحدة.</p>}
       <button className="dz-reg-btn" disabled style={{background:grad,color:ink}}>{pickText(d.button||'انضم',d.buttonEn)}</button>
       <small>{en?'First stamp free when you join · No app needed, the card lives in your phone wallet.':'أول ختم هدية عند الانضمام · بدون تطبيق، البطاقة بتنحفظ بمحفظة الجوال.'}{!en&&expiryLabel?` ${expiryLabel}.`:''}</small>
       {socialRow}
      </div>
     </div>
     <p className="dz-note">معاينة توضيحية — صفحة التسجيل والغلاف بيننشروا مع ربط حساب المتجر.</p>
    </>}

    {view==='after'&&<>
     <div className="dz-phone dz-phone-light" dir={en?'ltr':'rtl'}><div className="dz-phone-notch dark"/><div className="dz-phone-status dark"><span dir="ltr">9:41</span><span>{en?'Welcome':'أهلًا فيك'}</span><Stamp id="wifi" size={15}/></div>
      <div className="dz-after" style={vars}>
       <span className="dz-after-check" style={{background:d.logoBg,color:logoInk}}><Stamp id="check" size={30}/></span>
       {logoTile('big')}
       <h3>{pickText(d.afterTitle||'أهلًا فيك، بطاقتك بلشت!',d.afterTitleEn)}</h3>
       <p>{pickText(d.afterText,d.afterTextEn)}</p>
       <span className="dz-reg-stamps dz-after-stamps">{Array.from({length:Math.min(d.goal,6)},(_,i)=>stampEl(i))}</span>
       <small>{en?`First stamp added · ${d.reward} after ${d.goal} stamps`:`انضاف أول ختم · ${d.reward} بعد ${number(d.goal)} أختام`}{!en&&expiryLabel?` · ${expiryLabel}`:''}</small>
       <button className="dz-reg-btn" disabled style={{background:grad,color:ink}}>{pickText(d.afterButton||'افتح بطاقتي',d.afterButtonEn)}</button>
       {socialRow}
      </div>
     </div>
     <p className="dz-note">معاينة توضيحية لشاشة ما بعد التسجيل — بتظهر للعميل بعد الانضمام مع نشر صفحة التسجيل وربط الحساب.</p>
    </>}

    {view==='notifications'&&<>
     <IPhoneLockScreen dir={en?'ltr':'rtl'} background={grad} ink={ink}
      title={pickText(d.notifTitle||d.store,d.notifTitleEn)} text={pickText(d.notifText,d.notifTextEn)}
      icon={logoInner} image={notifImg||undefined} imageAlt={en?'Notification image preview':'معاينة صورة قالب الإشعار'}
      secondaryTitle={d.store} secondaryText={`انضاف ختم جديد لبطاقتك. ${d.reward} صارت أقرب!`}
      secondaryIcon={<Stamp id="gift" size={19}/>} nowLabel={en?'now':'الآن'} earlierLabel={en?'1h ago':'قبل ساعة'}/>
     <p className="dz-note">معاينة توضيحية لشاشة قفل آيفون — الإرسال الفعلي مع ربط الحساب وتفعيل الإشعارات.</p>
    </>}
   </aside>
  </div>
 </WorkspaceShell>;
}
