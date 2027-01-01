'use client'
import {useEffect,useRef,useState} from 'react'

/** Camera QR scanner — Android-hardened (2027-01-01, second report:
 *  camera still would not open on the customer's Android phone).
 *
 *  Root causes addressed:
 *  1. The previous flow `await`ed a dynamic import of ZXing and two
 *     animation frames BEFORE calling getUserMedia, so the permission
 *     request no longer ran inside the tap gesture. Several Android
 *     browsers (and in-app WebViews) then silently refuse / never show
 *     the prompt. Now getUserMedia is called synchronously in the
 *     click handler, before any await.
 *  2. Square 1280x1280 ideal constraints made some Android cameras
 *     pick a bad mode / stall. Now only facingMode:'environment'
 *     (ideal), with a plain {video:true} fallback.
 *  3. Decoding no longer depends on ZXing owning the stream: we
 *     attach + play the stream ourselves, then decode with the native
 *     BarcodeDetector when available (Android Chrome), falling back
 *     to ZXing decodeFromVideoElement on the already-playing video.
 *  4. Every failure now shows the real error name in the message so
 *     the next report is diagnosable instead of "doesn't work". */
type Detector={detect:(s:CanvasImageSource)=>Promise<{rawValue:string}[]>}
export function Scanner({onCode,autoNext=true,square=false,label}:{onCode:(code:string)=>void,autoNext?:boolean,square?:boolean,label?:string}){
 const video=useRef<HTMLVideoElement>(null),callback=useRef(onCode);callback.current=onCode
 const auto=useRef(autoNext);auto.current=autoNext
 const controls=useRef<{stop:()=>void}|undefined>(undefined)
 const streamRef=useRef<MediaStream|null>(null),timer=useRef<ReturnType<typeof setInterval>|undefined>(undefined)
 const [active,setActive]=useState(false),[starting,setStarting]=useState(false),[message,setMessage]=useState(''),[preview,setPreview]=useState('')
 function stop(){
  try{controls.current?.stop()}catch{}controls.current=undefined
  if(timer.current)clearInterval(timer.current);timer.current=undefined
  streamRef.current?.getTracks().forEach(t=>t.stop());streamRef.current=null
  const v=video.current;if(v)v.srcObject=null
  setActive(false);setStarting(false)
 }
 useEffect(()=>()=>stop(),[])
 function emit(code:string,last:{v:string,t:number}){
  if(code&&(code!==last.v||Date.now()-last.t>4000)){last.v=code;last.t=Date.now();callback.current(code);if(!auto.current){setMessage('انقرأ الكود، وسكّرت الكاميرا.');stop()}}
 }
 function start(){
  setMessage('');setPreview('')
  if(!window.isSecureContext){setMessage('الكاميرا بتشتغل بس على رابط آمن (https). افتح الموقع بالرابط الرسمي، أو ارفع صورة البطاقة.');return}
  if(!navigator.mediaDevices?.getUserMedia){setMessage('هالمتصفح ما بيدعم الكاميرا. ارفع صورة البطاقة أو أدخل الكود يدويًا.');return}
  setStarting(true);setActive(true)
  // IMPORTANT: call getUserMedia synchronously inside the tap handler,
  // before any await/dynamic import, so Android shows the prompt.
  const request=navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
  void (async()=>{
   let stream:MediaStream
   try{stream=await request}
   catch(e){
    const name=(e as Error)?.name||''
    if(name==='OverconstrainedError'||name==='NotFoundError'){
     try{stream=await navigator.mediaDevices.getUserMedia({video:true,audio:false})}
     catch(e2){fail(e2);return}
    }else{fail(e);return}
   }
   streamRef.current=stream
   // Wait one frame so the preview box is visible, then attach+play.
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
   const v=video.current
   if(!v){stop();return}
   v.muted=true;v.setAttribute('playsinline','true');v.setAttribute('muted','true')
   v.srcObject=stream
   try{
    await Promise.race([v.play(),new Promise((_,rej)=>setTimeout(()=>rej(new Error('play-timeout')),6000))])
   }catch(e){
    // Some Androids reject play() yet start via autoplay once metadata
    // loads; only give up if no frames arrive shortly after.
    await new Promise(r=>setTimeout(r,800))
    if(v.readyState<2||v.videoWidth===0){fail(e);return}
   }
   setStarting(false);setMessage('وجّه الكاميرا على QR…')
   const last={v:'',t:0}
   const BD=(window as unknown as {BarcodeDetector?:new(o:{formats:string[]})=>Detector}).BarcodeDetector
   if(BD){
    try{
     const detector=new BD({formats:['qr_code']})
     timer.current=setInterval(()=>{if(v.readyState>=2)detector.detect(v).then(rs=>{if(rs[0]?.rawValue)emit(rs[0].rawValue,last)}).catch(()=>{})},300)
     return
    }catch{/* fall through to ZXing */}
   }
   try{
    const {BrowserQRCodeReader}=await import('@zxing/browser')
    const reader=new BrowserQRCodeReader(undefined,{delayBetweenScanAttempts:250,delayBetweenScanSuccess:600})
    controls.current=await reader.decodeFromVideoElement(v,result=>{const code=result?.getText();if(code)emit(code,last)})
   }catch(e){
    // Camera preview is live but decoding failed to start: say so,
    // keep preview open, image upload remains as fallback.
    setMessage('الكاميرا فتحت بس قارئ QR ما اشتغل ('+((e as Error)?.name||'خطأ')+'). ارفع صورة QR أو جرّب تاني.')
   }
  })()
 }
 function fail(e:unknown){
  const name=(e as Error)?.name||''
  stop()
  setMessage(name==='NotAllowedError'?'ما انسمح للكاميرا. اسمح فيها من إعدادات المتصفح (قفل الرابط ← الأذونات ← الكاميرا) وجرّب تاني، أو ارفع صورة.'
   :name==='NotFoundError'||name==='OverconstrainedError'?'ما لقينا كاميرا بهالجهاز. ارفع صورة أو أدخل الكود يدويًا.'
   :name==='NotReadableError'||name==='AbortError'?'الكاميرا مشغولة بتطبيق ثاني. سكّره وجرّب تاني، أو ارفع صورة.'
   :'تعذّر فتح الكاميرا ('+(name||'خطأ غير معروف')+'). جرّب تاني، أو ارفع صورة، أو أدخل الكود يدويًا.')
 }
 async function fromImage(file:File){
  if(!file.type.startsWith('image/')||file.size>10*1024*1024){setMessage('اختر صورة QR بحجم أقل من 10 ميجا.');return}
  const url=URL.createObjectURL(file);setPreview(url);setMessage('جارٍ قراءة QR من الصورة…')
  try{const {BrowserQRCodeReader}=await import('@zxing/browser');const result=await new BrowserQRCodeReader().decodeFromImageUrl(url);callback.current(result.getText());setMessage('انقرأ الكود من الصورة.')}
  catch{setMessage('ما قدرنا نقرأ QR من هاي الصورة. جرّب صورة أوضح، أو أدخل الكود يدويًا.')}
 }
 return <div>
  <div style={{display:'flex',flexWrap:'wrap',gap:8,justifyContent:'center'}}>
   <button type="button" className="work-btn primary" disabled={starting} onClick={()=>active?stop():start()}>{starting?'جارٍ فتح الكاميرا…':active?'إغلاق الكاميرا':label||'📷 فتح الكاميرا للمسح'}</button>
   <label className="work-btn secondary" style={{cursor:'pointer'}}>رفع صورة<input type="file" accept="image/*" aria-label="رفع صورة لقراءة QR" style={{display:'none'}} onChange={e=>{const f=e.target.files?.[0];if(f)void fromImage(f);e.target.value=''}}/></label>
  </div>
  <div className={square?'q-scanner-square':undefined} style={square?{position:'relative',width:'min(320px,100%)',aspectRatio:'1',margin:'12px auto 0',borderRadius:24,overflow:'hidden',background:'#0d241a',display:active?'block':'none'}:{position:'relative',display:active?'block':'none'}}>
   <video ref={video} playsInline muted autoPlay style={square?{width:'100%',height:'100%',objectFit:'cover',display:'block'}:{display:'block',width:'100%',borderRadius:12,marginTop:10}}/>
   {square&&active&&<><span aria-hidden="true" style={{position:'absolute',inset:22,border:'3px solid rgba(215,240,165,.95)',borderRadius:20,boxShadow:'0 0 0 999px rgba(9,28,20,.28)',pointerEvents:'none'}}/><span aria-hidden="true" className="q-scan-line" style={{position:'absolute',insetInline:34,height:3,borderRadius:99,background:'#d7f0a5',boxShadow:'0 0 16px #d7f0a5',pointerEvents:'none'}}/></>}
   {starting&&<span role="status" style={{position:'absolute',inset:0,display:'grid',placeItems:'center',color:'#d7f0a5',fontWeight:700}}>جارٍ فتح الكاميرا…</span>}
  </div>
  {preview&&!active&&<img src={preview} alt="الصورة المرفوعة" style={{width:'100%',maxHeight:220,objectFit:'contain',borderRadius:12,marginTop:10}}/>}
  <p role="status">{message}</p>
 </div>
}
