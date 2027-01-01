'use client'
import {useEffect,useRef,useState} from 'react'

/** Camera QR scanner.
 *  Fix (2027-01-01, customer phone): the old flow called getUserMedia
 *  itself, attached the stream to a display:none <video>, called play(),
 *  then handed the same element to ZXing which tried to play it again —
 *  on several Android browsers play() rejects / the preview stays black
 *  and the camera "never opens". Now ZXing owns the stream via
 *  decodeFromConstraints after the preview box is actually visible,
 *  with a plain {video:true} fallback when the rear-camera constraint
 *  is rejected. */
export function Scanner({onCode,autoNext=true,square=false,label}:{onCode:(code:string)=>void,autoNext?:boolean,square?:boolean,label?:string}){
 const video=useRef<HTMLVideoElement>(null),callback=useRef(onCode);callback.current=onCode
 const auto=useRef(autoNext);auto.current=autoNext
 const controls=useRef<{stop:()=>void}|undefined>(undefined)
 const [active,setActive]=useState(false),[starting,setStarting]=useState(false),[message,setMessage]=useState(''),[preview,setPreview]=useState('')
 function stop(){try{controls.current?.stop()}catch{}controls.current=undefined;const v=video.current;if(v){const s=v.srcObject as MediaStream|null;s?.getTracks().forEach(t=>t.stop());v.srcObject=null}setActive(false);setStarting(false)}
 useEffect(()=>()=>stop(),[])
 async function start(){
  setMessage('');setPreview('')
  if(!window.isSecureContext){setMessage('الكاميرا بتشتغل بس على رابط آمن (https). افتح الموقع بالرابط الرسمي، أو ارفع صورة البطاقة.');return}
  if(!navigator.mediaDevices?.getUserMedia){setMessage('هالمتصفح ما بيدعم الكاميرا. ارفع صورة البطاقة أو أدخل الكود يدويًا.');return}
  setStarting(true);setActive(true)
  // Let the preview box render (visible) before ZXing attaches/plays.
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  const v=video.current
  if(!v){setStarting(false);setActive(false);return}
  v.muted=true;v.setAttribute('playsinline','true');v.setAttribute('muted','true')
  try{
   const {BrowserQRCodeReader}=await import('@zxing/browser')
   const reader=new BrowserQRCodeReader(undefined,{delayBetweenScanAttempts:250,delayBetweenScanSuccess:600})
   let last='',seen=0
   const onResult=(result:{getText:()=>string}|undefined)=>{
    const code=result?.getText()
    if(code&&(code!==last||Date.now()-seen>4000)){last=code;seen=Date.now();callback.current(code);if(!auto.current){setMessage('انقرأ الكود، وسكّرت الكاميرا.');stop()}}
   }
   try{
    controls.current=await reader.decodeFromConstraints({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:1280}},audio:false},v,onResult)
   }catch(e){
    const name=(e as Error)?.name||''
    if(name!=='OverconstrainedError'&&name!=='NotFoundError')throw e
    controls.current=await reader.decodeFromConstraints({video:true,audio:false},v,onResult)
   }
   setStarting(false);setMessage('وجّه الكاميرا على QR…')
  }catch(e){
   const name=(e as Error)?.name||''
   stop()
   setMessage(name==='NotAllowedError'?'ما انسمح للكاميرا. اسمح فيها من إعدادات المتصفح (قفل الرابط ← الأذونات ← الكاميرا) وجرّب تاني، أو ارفع صورة.'
    :name==='NotFoundError'||name==='OverconstrainedError'?'ما لقينا كاميرا بهالجهاز. ارفع صورة أو أدخل الكود يدويًا.'
    :name==='NotReadableError'?'الكاميرا مشغولة بتطبيق ثاني. سكّره وجرّب تاني، أو ارفع صورة.'
    :'تعذّر فتح الكاميرا. جرّب تاني، أو ارفع صورة، أو أدخل الكود يدويًا.')
  }
 }
 async function fromImage(file:File){
  if(!file.type.startsWith('image/')||file.size>10*1024*1024){setMessage('اختر صورة QR بحجم أقل من 10 ميجا.');return}
  const url=URL.createObjectURL(file);setPreview(url);setMessage('جارٍ قراءة QR من الصورة…')
  try{const {BrowserQRCodeReader}=await import('@zxing/browser');const result=await new BrowserQRCodeReader().decodeFromImageUrl(url);callback.current(result.getText());setMessage('انقرأ الكود من الصورة.')}
  catch{setMessage('ما قدرنا نقرأ QR من هاي الصورة. جرّب صورة أوضح، أو أدخل الكود يدويًا.')}
 }
 return <div>
  <div style={{display:'flex',flexWrap:'wrap',gap:8,justifyContent:'center'}}>
   <button type="button" className="work-btn primary" disabled={starting} onClick={()=>active?stop():void start()}>{starting?'جارٍ فتح الكاميرا…':active?'إغلاق الكاميرا':label||'📷 فتح الكاميرا للمسح'}</button>
   <label className="work-btn secondary" style={{cursor:'pointer'}}>رفع صورة<input type="file" accept="image/*" aria-label="رفع صورة لقراءة QR" style={{display:'none'}} onChange={e=>{const f=e.target.files?.[0];if(f)void fromImage(f);e.target.value=''}}/></label>
  </div>
  <div className={square?'q-scanner-square':undefined} style={square?{position:'relative',width:'min(320px,100%)',aspectRatio:'1',margin:'12px auto 0',borderRadius:24,overflow:'hidden',background:'#0d241a',display:active?'block':'none'}:{display:active?'block':'none'}}>
   <video ref={video} playsInline muted autoPlay style={square?{width:'100%',height:'100%',objectFit:'cover',display:'block'}:{display:'block',width:'100%',borderRadius:12,marginTop:10}}/>
   {square&&active&&<><span aria-hidden="true" style={{position:'absolute',inset:22,border:'3px solid rgba(215,240,165,.95)',borderRadius:20,boxShadow:'0 0 0 999px rgba(9,28,20,.28)',pointerEvents:'none'}}/><span aria-hidden="true" className="q-scan-line" style={{position:'absolute',insetInline:34,height:3,borderRadius:99,background:'#d7f0a5',boxShadow:'0 0 16px #d7f0a5',pointerEvents:'none'}}/></>}
   {starting&&<span role="status" style={{position:'absolute',inset:0,display:'grid',placeItems:'center',color:'#d7f0a5',fontWeight:700}}>جارٍ فتح الكاميرا…</span>}
  </div>
  {preview&&!active&&<img src={preview} alt="الصورة المرفوعة" style={{width:'100%',maxHeight:220,objectFit:'contain',borderRadius:12,marginTop:10}}/>}
  <p role="status">{message}</p>
 </div>
}
