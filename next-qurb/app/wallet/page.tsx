'use client'
import {useCallback,useEffect,useMemo,useRef,useState} from 'react'
import {Stamp,QurbMark} from '@/features/studio/Artwork'
import {configured,cloud} from '@/lib/cloud'
import {service,issueTicket} from '@/lib/service'
import {change,read} from '@/lib/local'
import {decodeClaim,claimOnce,claimUsed,type InvoiceClaim} from '@/lib/invoice'
import {Scanner} from '@/components/scanner'
import './wallet.css'

type Design={store:string;reward:string;goal:number;c1:string;c2:string;angle:number;shape:'circle'|'square';icon:string;stampColor:string;headline:string;button:string}
type DemoCard={id:string;joined:boolean;name:string;phone:string;store:string;reward:string;goal:number;c1:string;c2:string;icon:string;shape:'circle'|'square';stamps:number;redeemed:number;proximity:boolean;near:boolean;history:{at:number;label:string}[]}
type DemoState={name:string;phone:string;activeId:string;cards:DemoCard[];pendingClaim?:string}
type RealWallet={id:string;merchant_id?:string;merchant_name?:string;balance?:number;program?:{target?:number;mode?:string;name?:string}}
type InstallEvent=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>}
const fallback:Design={store:'مطعم الدار',reward:'وجبة مجانية',goal:6,c1:'#123d2e',c2:'#1f6a4a',angle:150,shape:'circle',icon:'coffee',stampColor:'#d7f0a5',headline:'اجمع أختامك وخد هديتك',button:'انضم وخد بطاقتي'}
const demoCard0:DemoCard={id:'demo-main',joined:false,name:'',phone:'',store:'',reward:'وجبة مجانية',goal:6,c1:'#123d2e',c2:'#1f6a4a',icon:'coffee',shape:'circle',stamps:0,redeemed:0,proximity:false,near:false,history:[]}
const demo0:DemoState={name:'',phone:'',activeId:'demo-main',cards:[demoCard0]}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const num=(n:number)=>new Intl.NumberFormat('ar-u-nu-latn').format(n)

export default function Wallet(){
 const [design,setDesign]=useState<Design>(fallback)
 const [demoState,setDemoState]=useState<DemoState>(demo0)
 const demo=demoState.cards.find(c=>c.id===demoState.activeId)||demoState.cards[0]||demoCard0
 const [params,setParams]=useState({store:'',merchantId:'',branch:'',demo:false,claim:''})
 const [name,setName]=useState(''),[phone,setPhone]=useState('')
 const [wallets,setWallets]=useState<RealWallet[]>([]),[walletId,setWalletId]=useState('')
 const [signedIn,setSignedIn]=useState(false),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false)
 const [msg,setMsg]=useState(''),[qr,setQr]=useState(''),[expires,setExpires]=useState(0),[balance,setBalance]=useState<number|null>(null)
 const [installEvent,setInstallEvent]=useState<InstallEvent|null>(null),[standalone,setStandalone]=useState(false),[ios,setIos]=useState(false),[installMsg,setInstallMsg]=useState('')
 const [redeemOpen,setRedeemOpen]=useState(false),[open,setOpen]=useState(false),[notif,setNotif]=useState(''),[online,setOnline]=useState(true),[cachedAt,setCachedAt]=useState(0)
 const installRef=useRef<InstallEvent|null>(null)
 const real=wallets.find(w=>w.id===walletId)||wallets[0]
 const isReal=Boolean(real),joined=isReal||demo.joined
 const goal=Math.max(1,real?.program?.target||(demo.joined?demo.goal:design.goal)||6)
 const stamps=Math.max(0,Math.min(goal,isReal?(balance??real?.balance??0):demo.stamps))
 const ready=stamps>=goal,storeName=real?.merchant_name||demo.store||design.store,customerName=demoState.name||demo.name||'زبون قُرب',rewardName=demo.joined?demo.reward:design.reward
 const step=!joined?1:!standalone?2:ready?4:3

 useEffect(()=>{
  const q=new URLSearchParams(location.search)
  setParams({store:q.get('store')||'',merchantId:q.get('merchant_id')||'',branch:q.get('branch')||'',demo:q.get('demo')==='1',claim:q.get('claim')||''})
  try{const d=JSON.parse(localStorage.getItem('qurb/design/v1')||'null');if(d)setDesign({...fallback,...d,shape:d.shape==='square'?'square':'circle'})}catch{}
  try{const c=JSON.parse(localStorage.getItem('qurb/customer/v2')||localStorage.getItem('qurb/customer/v1')||'null');if(c){
   if(Array.isArray(c.cards)){setDemoState({...demo0,...c});setName(c.name||'');setPhone(c.phone||'')}
   else{const card={...demoCard0,...c};setDemoState({name:c.name||'',phone:c.phone||'',activeId:card.id,cards:[card]});setName(c.name||'');setPhone(c.phone||'')}
  }}catch{}
  const link=document.querySelector<HTMLLinkElement>('link[rel="manifest"]');if(link)link.href='/qurb-wallet.webmanifest'
  document.title='بطاقتي | قُرب'
  setStandalone(matchMedia('(display-mode: standalone)').matches||Boolean((navigator as Navigator&{standalone?:boolean}).standalone))
  setIos(/iphone|ipad|ipod/i.test(navigator.userAgent))
  const onPrompt=(e:Event)=>{e.preventDefault();installRef.current=e as InstallEvent;setInstallEvent(e as InstallEvent)}
  const onInstalled=()=>{setStandalone(true);setInstallEvent(null);setInstallMsg('تثبّتت البطاقة على شاشة جوالك.')}
  addEventListener('beforeinstallprompt',onPrompt);addEventListener('appinstalled',onInstalled)
  setOnline(navigator.onLine);const net=()=>setOnline(navigator.onLine);addEventListener('online',net);addEventListener('offline',net)
  return()=>{removeEventListener('beforeinstallprompt',onPrompt);removeEventListener('appinstalled',onInstalled);removeEventListener('online',net);removeEventListener('offline',net)}
 },[])

 const loadReal=useCallback(async()=>{
  try{const cached=JSON.parse(localStorage.getItem('qurb/real-wallets/v1')||'null');
   if(cached?.list?.length){setWallets(cached.list);setWalletId(cached.walletId||cached.list[0].id);setBalance(cached.list.find((w:RealWallet)=>w.id===cached.walletId)?.balance??cached.list[0].balance??null);setCachedAt(cached.at||0);setSignedIn(true)}
  }catch{}
  if(!configured||!navigator.onLine){setLoading(false);return}
  try{
   const session=(await (await cloud()).auth.getSession()).data.session
   setSignedIn(Boolean(session));if(!session){setLoading(false);return}
   let data=await service('bootstrap')
   const merchantId=new URLSearchParams(location.search).get('merchant_id')||''
   if(uuid.test(merchantId)&&!(data.wallets||[]).some((w:RealWallet)=>w.merchant_id===merchantId)){
    await service('enroll',{merchant_id:merchantId});data=await service('bootstrap');setMsg('انضممت للمتجر، وبطاقتك صارت جاهزة.')
   }
   const list=(data.wallets||[]) as RealWallet[];setWallets(list);setWalletId(prev=>list.some(w=>w.id===prev)?prev:list[0]?.id||'')
   try{localStorage.setItem('qurb/real-wallets/v1',JSON.stringify({at:Date.now(),list,walletId:list[0]?.id||''}))}catch{}
  }catch(e){if(!wallets.length)setMsg((e as Error).message||'ما قدرنا نحمّل بطاقتك.')}finally{setLoading(false)}
 },[])
 useEffect(()=>{void loadReal()},[loadReal])

 useEffect(()=>{
  if(!real)return;let active=true
  async function refresh(){
   try{
    const session=(await (await cloud()).auth.getSession()).data.session
    if(!session)throw Error('سجّل دخولك لفتح البطاقة')
    const key='card:'+session.user.id+':'+real!.id
    const data=navigator.onLine?await issueTicket(real!.id):await read<{card_token:string;balance?:number}>(key)
    if(!data)throw Error('افتح البطاقة مرة أثناء الاتصال عشان تشتغل بعدها بدون نت.')
    if(navigator.onLine)await change(key,()=>data)
    const exp=JSON.parse(atob(data.card_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).exp*1000
    if(exp<=Date.now()&&navigator.onLine)throw Error('انتهت صلاحية رمز المسح. اتصل بالنت لتجديده.')
    const img=await (await import('qrcode')).toDataURL(data.card_token,{margin:2,width:360,color:{dark:'#123d2e',light:'#ffffff'}})
    if(active){setQr(img);setExpires(exp);if(typeof data.balance==='number')setBalance(data.balance);if(exp<=Date.now())setMsg('إنت أوفلاين: بطاقاتك وأختامك ظاهرة من آخر مزامنة، ورمز الاستبدال بيتجدد لما يرجع النت.')}
   }catch(e){if(active)setMsg((e as Error).message)}
  }
  void refresh();const t=setInterval(refresh,60000);return()=>{active=false;clearInterval(t)}
 },[real?.id])

 useEffect(()=>{
  if(!demo.joined||isReal)return;let active=true
  import('qrcode').then(m=>m.default.toDataURL(location.origin+'/wallet/?demo=1&store='+encodeURIComponent(params.store||'demo')+'&card=demo',{margin:2,width:360,color:{dark:'#123d2e',light:'#ffffff'}})).then(d=>{if(active)setQr(d)}).catch(()=>{})
  return()=>{active=false}
 },[demo.joined,isReal,params.store])

 function saveState(next:DemoState){setDemoState(next);try{localStorage.setItem('qurb/customer/v2',JSON.stringify(next))}catch{}}
 function saveDemo(next:DemoCard){saveState({...demoState,name:next.name||demoState.name,phone:next.phone||demoState.phone,activeId:next.id,cards:demoState.cards.some(c=>c.id===next.id)?demoState.cards.map(c=>c.id===next.id?next:c):[...demoState.cards,next]})}
 async function join(e:React.FormEvent){
  e.preventDefault();setMsg('')
  if(name.trim().length<2)return setMsg('اكتب اسمك عشان نعرفك عند الكاشير.')
  if(phone.trim()&&phone.replace(/\D/g,'').length<7)return setMsg('رقم الجوال قصير، راجعه.')
  if(uuid.test(params.merchantId)&&configured&&!signedIn){
   const next='/wallet/?'+new URLSearchParams({store:params.store,merchant_id:params.merchantId,...(params.branch?{branch:params.branch}:{})}).toString()
   location.assign('/auth/?next='+encodeURIComponent(next));return
  }
  setBusy(true)
  try{
   if(uuid.test(params.merchantId)&&configured&&signedIn){await service('enroll',{merchant_id:params.merchantId});await loadReal();return}
   const existing=demoState.cards.find(c=>c.store===design.store)
   saveDemo({...(existing||demo),id:existing?.id||('store-'+design.store),joined:true,name:name.trim(),phone:phone.trim(),store:design.store,reward:design.reward,goal:design.goal,c1:design.c1,c2:design.c2,icon:design.icon,shape:design.shape,stamps:Math.max(existing?.stamps||0,1),history:[{at:Date.now(),label:'انضممت وخدت أول ختم'},...(existing?.history||[])]})
   setOpen(true);setMsg('أهلًا فيك! بطاقتك انعملت وأول ختم انضاف.')
  }catch(err){setMsg((err as Error).message||'ما كمل الانضمام، جرّب مرة ثانية.')}finally{setBusy(false)}
 }
 async function install(){
  const ev=installRef.current||installEvent
  if(ev){await ev.prompt();const choice=await ev.userChoice;setInstallMsg(choice.outcome==='accepted'?'تمام، البطاقة عم تتثبّت.':'ما تثبّتت هلا — بتقدر ترجع لهالزر أي وقت.');setInstallEvent(null);installRef.current=null;return}
  setInstallMsg(ios?'على آيفون: اضغط زر المشاركة ⤴ تحت، بعدين «إضافة إلى الشاشة الرئيسية».':'من قائمة المتصفح ⋮ اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».')
 }
 function addStamp(){
  if(demo.stamps>=goal)return;const s=demo.stamps+1
  saveDemo({...demo,stamps:s,history:[{at:Date.now(),label:s>=goal?'اكتملت البطاقة — مكافأتك جاهزة':'انضاف ختم زيارة'},...demo.history]})
  setMsg(s>=goal?'مبروك! مكافأتك جاهزة للاستبدال.':'انضاف ختم. باقي لك '+num(goal-s)+' على '+rewardName+'.')
 }
 function redeemDemo(){
  saveDemo({...demo,stamps:0,redeemed:demo.redeemed+1,history:[{at:Date.now(),label:'استبدلت مكافأتك: '+rewardName},...demo.history]})
  setRedeemOpen(false);setMsg('تم الاستبدال بالتجربة. بلّشت بطاقة جديدة من الصفر.')
 }
 async function proximity(on:boolean){
  if(!on){saveDemo({...demo,proximity:false,near:false});setNotif('توقّف تنبيه القرب.');return}
  saveDemo({...demo,proximity:true})
  if('Notification' in window&&Notification.permission==='default'){try{await Notification.requestPermission()}catch{}}
  if(!navigator.geolocation){setNotif('جهازك ما بيدعم تحديد الموقع. جرّب زر المحاكاة تحت.');return}
  navigator.geolocation.getCurrentPosition(
   ()=>setNotif('انحسب موقعك على جهازك بس. المتجر ما شافه، ولا بيوصله إلا «قريب / مش قريب».'),
   ()=>setNotif('ما أعطيت إذن الموقع. عادي — البطاقة بتشتغل بدونه، وجرّب المحاكاة تحت.'),
   {timeout:8000,maximumAge:60000})
 }
 function simulateNear(){
  const near=!demo.near;saveDemo({...demo,proximity:true,near})
  setNotif(near?'📍 إنت قريب من '+storeName+' — باقي لك '+num(Math.max(0,goal-stamps))+' أختام على '+rewardName+'.':'طلعت من نطاق المتجر، فتوقّف التنبيه تلقائيًا.')
  if(near&&'Notification' in window&&Notification.permission==='granted'){try{new Notification(storeName,{body:'باقي لك '+num(Math.max(0,goal-stamps))+' أختام على '+rewardName,icon:'/app-icon-192.png'})}catch{}}
 }
 function applyClaim(raw:string){
  let c:InvoiceClaim;try{c=decodeClaim(raw)}catch(e){setMsg((e as Error).message);return}
  if(claimUsed(c.token)){setMsg('هالفاتورة انختمت قبل — كل فاتورة مرة وحدة بس، وتصويرها ما بيكرر الختم.');return}
  if(!demo.joined&&!isReal){saveState({...demoState,pendingClaim:raw});setMsg('فاتورة '+c.store+' بتعطيك '+num(c.stamps)+' ختم. انضم أول وبنضيفهم لبطاقتها لحالهم.');return}
  if(isReal&&!navigator.onLine){saveState({...demoState,pendingClaim:raw});setMsg('ما في نت هلا — حفظنا ختم الفاتورة على جهازك وبيتزامن لحاله أول ما يرجع.');return}
  if(isReal){void service('claim_invoice',{token:c.token}).then(()=>{claimOnce(c.token);setMsg('انضاف ختم الفاتورة لبطاقة '+c.store+' ✅');void loadReal()}).catch(()=>setMsg('ختم الفاتورة الحقيقي لسا بده تفعيل الخادم. ما ضفنا شي وهمي لبطاقتك.'));return}
  if(!claimOnce(c.token)){setMsg('هالفاتورة انختمت قبل — مرة وحدة بس.');return}
  const existing=demoState.cards.find(x=>x.store===c.store)
  const base:DemoCard=existing||{...demoCard0,id:'store-'+c.store,joined:true,name:customerName,phone:demoState.phone,store:c.store,reward:'مكافأة '+c.store,goal:6,c1:'#7a3b12',c2:'#b96a25',icon:'coffee'}
  const nextStamps=Math.min(base.goal,base.stamps+c.stamps)
  saveState({...demoState,pendingClaim:undefined,activeId:base.id,cards:demoState.cards.some(x=>x.id===base.id)?demoState.cards.map(x=>x.id===base.id?{...base,stamps:nextStamps,history:[{at:Date.now(),label:'ختم فاتورة '+c.invoice+' · +'+num(c.stamps)},...base.history]}:x):[...demoState.cards,{...base,stamps:nextStamps,history:[{at:Date.now(),label:'انعملت بطاقة '+c.store+' وختم فاتورة '+c.invoice+' · +'+num(c.stamps)}]}]})
  setOpen(true);setMsg('انضاف '+num(c.stamps)+' ختم لبطاقة '+c.store+' لحاله ✅ هالفاتورة ما بتنختم مرة ثانية.')
 }
 useEffect(()=>{const raw=params.claim||demoState.pendingClaim;if(raw&&(demo.joined||isReal))applyClaim(raw)
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[params.claim,demo.joined,isReal])
 useEffect(()=>{const on=()=>{if(demoState.pendingClaim)applyClaim(demoState.pendingClaim)};addEventListener('online',on);return()=>removeEventListener('online',on)
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[demoState.pendingClaim,demo.joined,isReal])
 function addDemoStore(){
  const existing=demoState.cards.find(c=>c.store==='مخبز الحارة')
  if(existing){saveState({...demoState,activeId:existing.id});return}
  const card:DemoCard={...demoCard0,id:'store-bakery',joined:true,name:customerName,phone:demoState.phone,store:'مخبز الحارة',reward:'رغيف مجاني',goal:8,c1:'#7a3b12',c2:'#c07a2c',icon:'wheat',shape:'square',stamps:3,history:[{at:Date.now(),label:'انعملت بطاقة مخبز الحارة'}]}
  saveState({...demoState,activeId:card.id,cards:[...demoState.cards,card]});setMsg('انضافت بطاقة مخبز الحارة. كل متجر بطاقته لحال، ومسح فاتورته بيختارها لحاله.')
 }
 function scannedInvoice(code:string){
  let raw=code.trim()
  try{const u=new URL(raw);raw=u.searchParams.get('claim')||raw}catch{}
  if(!raw||raw===code&&!raw.includes('claim')){/* raw claim token */}
  applyClaim(raw)
 }
 const steps=['امسح وانضم','ثبّت البطاقة','امسح الفاتورة واختم','استبدل مكافأتك']
 const cardStyle=useMemo(()=>({background:`linear-gradient(${design.angle}deg,${demo.joined?demo.c1:design.c1},${demo.joined?demo.c2:design.c2})`}),[design,demo])

 return <main className="qw">
  <header className="qw-top"><a className="qw-brand" href="/"><QurbMark size={34}/>قُرب</a><span className="qw-badge">{isReal?'بطاقة حقيقية':'تجربة عميل'}</span></header>
  <ol className="qw-steps" aria-label="خطوات رحلة العميل">{steps.map((s,i)=><li key={s} className={step===i+1?'on':step>i+1?'done':''}><b>{num(i+1)}</b><span>{s}</span></li>)}</ol>
  {!online&&<p className="qw-offline" role="status">أوفلاين — بطاقاتك وأختامك محفوظة وظاهرة{cachedAt?' من آخر مزامنة '+new Date(cachedAt).toLocaleString('ar-u-nu-latn'):''}. أي ختم فاتورة بينحفظ وبيتزامن لما يرجع النت.</p>}
  {!joined?<section className="qw-panel">
   <p className="qw-kicker">{params.store||params.merchantId?'وصلت من رمز QR عند الكاونتر':'بطاقة ولاء بدون تطبيق'}</p>
   <h1>{design.headline}</h1>
   <p className="qw-lead">هاي بطاقة <b>{design.store}</b>: كل زيارة ختم، وبعد <b>{num(goal)} أختام</b> بتاخد <b>{design.reward}</b>. بدون ما تنزّل تطبيق من المتجر.</p>
   <div className="qw-mini-card" style={cardStyle}><span><Stamp id={design.icon} size={26}/></span><div><b>{design.store}</b><small>{design.reward} بعد {num(goal)} أختام</small></div><em>قُرب</em></div>
   <form className="qw-form" onSubmit={join}>
    <label>اسمك<input value={name} onChange={e=>setName(e.target.value)} autoComplete="name" placeholder="مثال: سلمى" required/></label>
    <label>رقم جوالك <small>(اختياري بالتجربة)</small><input value={phone} onChange={e=>setPhone(e.target.value)} autoComplete="tel" inputMode="tel" dir="ltr" placeholder="+970 59 000 0000"/></label>
    <button className="qw-primary" disabled={busy||loading}>{busy?'لحظة…':uuid.test(params.merchantId)&&configured&&!signedIn?'سجّل دخولك وانضم':design.button}</button>
   </form>
   <p className="qw-note">{uuid.test(params.merchantId)?'هاد رابط متجر حقيقي: بعد تسجيل الدخول بتنعمل بطاقتك بحسابك.':'هاي محاكاة واضحة لرحلة العميل على هالجهاز، عشان تشوف التجربة من أول مسحة لآخر استبدال.'}</p>
   {msg&&<p className="qw-msg" role="status">{msg}</p>}
  </section>:!open?<>
   <section className="qw-panel qw-my-cards"><h2>بطاقاتي</h2><p>بطاقات ولاء متاجرك. اضغط أي بطاقة عشان تفتح تذكرتها وأختامها.</p>
    <div className="qw-credit-grid">
     {isReal?wallets.map(w=><button key={w.id} className="qw-credit" onClick={()=>{setWalletId(w.id);setBalance(w.balance??null);setOpen(true)}}>
       <span className="qw-credit-top"><Stamp id="store" size={22}/><em>قُرب</em></span>
       <b>{w.merchant_name||'متجر قُرب'}</b>
       <span className="qw-credit-chip" aria-hidden="true"/>
       <small>الأختام <span dir="ltr">{num(w.balance||0)} / {num(w.program?.target||goal)}</span></small>
       <span className="qw-credit-bar"><i style={{width:Math.min(100,(w.balance||0)/Math.max(1,w.program?.target||goal)*100)+'%'}}/></span>
      </button>)
     :demoState.cards.filter(c=>c.joined).map(c=><button key={c.id} className="qw-credit" onClick={()=>{saveState({...demoState,activeId:c.id});setOpen(true)}} style={{background:`linear-gradient(140deg,${c.c1},${c.c2})`}}>
       <span className="qw-credit-top"><Stamp id={c.icon} size={22}/><em>قُرب</em></span>
       <b>{c.store}</b>
       <span className="qw-credit-chip" aria-hidden="true"/>
       <small>{c.reward} · الأختام <span dir="ltr">{num(c.stamps)} / {num(c.goal)}</span></small>
       <span className="qw-credit-bar"><i style={{width:(c.stamps/c.goal*100)+'%'}}/></span>
      </button>)}
    </div>
    {!isReal&&<button className="qw-secondary" onClick={addDemoStore}>جرّب بطاقة متجر ثاني</button>}
    {msg&&<p className="qw-msg" role="status">{msg}</p>}
   </section>
   <section className="qw-panel qw-install">
    <div><h2>{standalone?'البطاقة مثبّتة على جوالك ✅':'ثبّت بطاقاتك على شاشة جوالك'}</h2><p>{standalone?'افتحها من أيقونة قُرب، وبتشتغل حتى لو النت ضعيف.':'بدون متجر تطبيقات: أيقونة قُرب على الشاشة الرئيسية، وبطاقاتك بتفتح بضغطة.'}</p></div>
    {!standalone&&<button className="qw-primary" onClick={install}>إضافة للشاشة الرئيسية</button>}
    {installMsg&&<p className="qw-msg" role="status">{installMsg}</p>}
   </section>
  </>:<>
   <button className="qw-back" onClick={()=>setOpen(false)}>› كل بطاقاتي</button>
   <section className="qw-card qw-ticket" style={cardStyle} aria-label="بطاقة ولاء على شكل تذكرة">
    <div className="qw-card-head"><span className="qw-logo"><Stamp id={design.icon} size={25}/></span><div><b>{storeName}</b><small>بطاقة ولاء · {customerName}</small></div><em>قُرب</em></div>
    <div className="qw-route"><span>{storeName}</span><i>✈</i><span>{rewardName}</span></div>
    <h1>{ready?'مكافأتك جاهزة 🎉':rewardName}</h1>
    <p>{ready?'ورّي الرمز للكاشير واستبدلها هلا.':'باقي لك '+num(goal-stamps)+' '+(goal-stamps===1?'ختم واحد':'أختام')+' على مكافأتك.'}</p>
    <div className="qw-stamps" aria-label={num(stamps)+' من '+num(goal)+' أختام'}>
     {Array.from({length:goal},(_,i)=><span key={i} className={(i<stamps?'on ':'')+((demo.joined?demo.shape:design.shape)==='square'?'square':'')} style={i<stamps?{background:design.stampColor,color:'#123d2e',borderColor:design.stampColor}:{}}>{i<stamps?<Stamp id={demo.joined?demo.icon:design.icon} size={21}/>:i===goal-1?<Stamp id="gift" size={20}/>:<i>{num(i+1)}</i>}</span>)}
    </div>
    <div className="qw-progress"><i style={{width:(stamps/goal*100)+'%'}}/></div>
    <div className="qw-ticket-stub"><div><small>الراكب</small><b>{customerName}</b></div><div><small>المتجر</small><b>{storeName}</b></div><div><small>الأختام</small><b dir="ltr">{num(stamps)} / {num(goal)}</b></div><div className="qw-barcode" aria-hidden="true">{Array.from({length:28},(_,i)=><i key={i} style={{width:(i%4===0?3:i%3===0?1:2)+'px'}}/>)}</div></div>
   <div className="qw-ticket-scanner"><h2>امسح فاتورتك واختم لحالك</h2><p>وجّه الكاميرا المربعة على QR الفاتورة. بنختار بطاقة هالمتجر وبنضيف الختم مرة وحدة بس.</p>
    <Scanner square autoNext={false} label="📷 افتح ماسح الفاتورة" onCode={scannedInvoice}/></div>
   </section>
   <section className="qw-panel qw-install">
    <div><h2>{standalone?'البطاقة مثبّتة على جوالك ✅':'ثبّت البطاقة على شاشة جوالك'}</h2><p>{standalone?'افتحها من أيقونة قُرب، وبتشتغل حتى لو النت ضعيف.':'بدون متجر تطبيقات: أيقونة قُرب على الشاشة الرئيسية، وبطاقتك بتفتح بضغطة.'}</p></div>
    {!standalone&&<button className="qw-primary" onClick={install}>إضافة للشاشة الرئيسية</button>}
    {installMsg&&<p className="qw-msg" role="status">{installMsg}</p>}
   </section>
   <section className="qw-panel qw-qr">
    <h2>{ready?'رمز استبدال المكافأة':'رمزك عند الكاشير'}</h2>
    <p>{ready?'خلّي الكاشير يمسحه، وبيأكد الاستبدال برمزه.':'الختم الأساسي من QR الفاتورة: امسحه بجوالك وبيوصلك لحاله. هالرمز بس للاستبدال أو لو الكاشير احتاج يتحقق.'}</p>
    {qr?<img src={qr} width="220" height="220" alt="رمز QR لبطاقة الولاء"/>:<p className="qw-note">عم نجهّز الرمز…</p>}
    <small>{isReal&&expires?'صالح حتى '+new Date(expires).toLocaleTimeString('ar-u-nu-latn')+' وبيتجدد لحاله':'رمز تجريبي لعرض التجربة'}</small>
    {!isReal&&<div className="qw-actions">
     <button className="qw-primary" onClick={addStamp} disabled={ready}>{ready?'اكتملت الأختام':'محاكاة: مسحت QR الفاتورة وختمت لحالي'}</button>
     <button className="qw-secondary" onClick={()=>setRedeemOpen(true)} disabled={!ready}>استبدل مكافأتي</button>
    </div>}
    {isReal&&ready&&<p className="qw-note">الاستبدال الحقيقي بيتم عند الكاشير برمز الموظف، عشان ما حدا يسرق مكافأتك.</p>}
   </section>
   <section className="qw-panel">
    <div className="qw-row"><div><h2>تنبيه القرب</h2><p>لما تمرق جنب {storeName}، بنذكّرك بمكافأتك. الحساب على جهازك، والمتجر ما بيشوف موقعك أبدًا.</p></div>
    <label className="qw-switch"><input type="checkbox" checked={demo.proximity} onChange={e=>proximity(e.target.checked)}/><i/></label></div>
    {!isReal&&<button className="qw-secondary" onClick={simulateNear}>{demo.near?'محاكاة: طلعت من النطاق':'محاكاة: صرت قريب من المتجر'}</button>}
    {notif&&<p className="qw-msg" role="status">{notif}</p>}
   </section>
   {!isReal&&demo.history.length>0&&<section className="qw-panel"><h2>آخر نشاطك</h2><ul className="qw-history">{demo.history.slice(0,5).map((h,i)=><li key={h.at+'-'+i}><span>{h.label}</span><small>{new Date(h.at).toLocaleString('ar-u-nu-latn',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})}</small></li>)}</ul>
   <button className="qw-link" onClick={()=>{saveState(demo0);setQr('');setMsg('')}}>إعادة التجربة من أول مسحة</button></section>}
   {msg&&<p className="qw-msg qw-center" role="status">{msg}</p>}
  </>}
  {redeemOpen&&<div className="qw-modal" role="dialog" aria-modal="true" aria-label="تأكيد الاستبدال"><div>
   <span className="qw-gift"><Stamp id="gift" size={34}/></span><h2>تستبدل {rewardName}؟</h2>
   <p>بالحقيقي الكاشير بيمسح رمزك وبيأكد برمزه. بالتجربة، اضغط تأكيد وبنرجّع البطاقة للصفر.</p>
   <button className="qw-primary" onClick={redeemDemo}>تأكيد الاستبدال</button>
   <button className="qw-secondary" onClick={()=>setRedeemOpen(false)}>مش هلا</button>
  </div></div>}
  <footer className="qw-foot">قُرب · بطاقتك بمحفظة جوالك، بدون تطبيق من المتجر</footer>
 </main>
}
