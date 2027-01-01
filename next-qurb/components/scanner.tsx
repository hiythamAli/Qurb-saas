'use client'
import {useEffect,useRef,useState} from 'react'
export function Scanner({onCode,autoNext=true,square=false,label}:{onCode:(code:string)=>void,autoNext?:boolean,square?:boolean,label?:string}){
 const video=useRef<HTMLVideoElement>(null),callback=useRef(onCode);callback.current=onCode
 const auto=useRef(autoNext);auto.current=autoNext
 const controls=useRef<{stop:()=>void}|undefined>(undefined),stream=useRef<MediaStream|undefined>(undefined)
 const [active,setActive]=useState(false),[starting,setStarting]=useState(false),[message,setMessage]=useState(''),[preview,setPreview]=useState('')
 function stop(){controls.current?.stop();controls.current=undefined;stream.current?.getTracks().forEach(t=>t.stop());stream.current=undefined;if(video.current)video.current.srcObject=null;setActive(false);setStarting(false)}
 useEffect(()=>()=>stop(),[])
 async function start(){
  setMessage('');setPreview('')
  if(!window.isSecureContext){setMessage('الكاميرا بتشتغل بس على رابط آمن (https). افتح الموقع بالرابط الرسمي، أو ارفع صورة البطاقة.');return}
  if(!navigator.mediaDevices?.getUserMedia){setMessage('هالمتصفح ما بيدعم الكاميرا. ارفع صورة البطاقة أو أدخل الكود يدويًا.');return}
  setStarting(true);setActive(true)
  try{
   const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
   stream.current=s
   const v=video.current;if(!v)throw new Error('no-video')
   v.srcObject=s;v.setAttribute('playsinline','true');await v.play()
   const {BrowserQRCodeReader}=await import('@zxing/browser')
   let last='',seen=0
   controls.current=await new BrowserQRCodeReader().decodeFromVideoElement(v,result=>{
    const code=result?.getText()
    if(code&&(code!==last||Date.now()-seen>4000)){last=code;seen=Date.now();callback.current(code);if(!auto.current){setMessage('انقرأت البطاقة، وسكّرت الكاميرا.');stop()}}
   })
   setStarting(false);setMessage('وجّه الكاميرا على QR البطاقة…')
  }catch(e){
   const name=(e as Error)?.name||''
   stop()
   setMessage(name==='NotAllowedError'?'ما انسمح للكاميرا. اسمح فيها من إعدادات المتصفح وجرّب تاني، أو ارفع صورة البطاقة.'
    :name==='NotFoundError'||name==='OverconstrainedError'?'ما لقينا كاميرا بهالجهاز. ارفع صورة البطاقة أو أدخل الكود يدويًا.'
    :'تعذّر فتح الكاميرا. جرّب تاني، أو ارفع صورة البطاقة، أو أدخل كود العميل يدويًا.')
  }
 }
 async function fromImage(file:File){
  if(!file.type.startsWith('image/')||file.size>10*1024*1024){setMessage('اختر صورة QR بحجم أقل من 10 ميجا.');return}
  const url=URL.createObjectURL(file);setPreview(url);setMessage('جارٍ قراءة QR من الصورة…')
  try{const {BrowserQRCodeReader}=await import('@zxing/browser');const result=await new BrowserQRCodeReader().decodeFromImageUrl(url);callback.current(result.getText());setMessage('انقرأ الكود من الصورة.')}
  catch{setMessage('ما قدرنا نقرأ QR من هاي الصورة. جرّب صورة أوضح، أو أدخل رقم/كود العميل يدويًا تحت.')}
 }
 return <div>
  <div style={{display:'flex',flexWrap:'wrap',gap:8,justifyContent:'center'}}>
   <button type="button" className="work-btn primary" disabled={starting} onClick={()=>active?stop():void start()}>{starting?'جارٍ فتح الكاميرا…':active?'إغلاق الكاميرا':label||'📷 فتح الكاميرا للمسح'}</button>
   <label className="work-btn secondary" style={{cursor:'pointer'}}>رفع صورة بطاقة<input type="file" accept="image/*" aria-label="رفع صورة بطاقة لقراءة QR" style={{display:'none'}} onChange={e=>{const f=e.target.files?.[0];if(f)void fromImage(f);e.target.value=''}}/></label>
  </div>
  <div className={square?'q-scanner-square':undefined} style={square?{position:'relative',width:'min(320px,100%)',aspectRatio:'1',margin:'12px auto 0',borderRadius:24,overflow:'hidden',background:'#0d241a',display:active?'block':'none'}:undefined}>
   <video ref={video} playsInline muted style={square?{width:'100%',height:'100%',objectFit:'cover',display:'block'}:{display:active?'block':'none',width:'100%',borderRadius:12,marginTop:10}}/>
   {square&&active&&<><span aria-hidden="true" style={{position:'absolute',inset:22,border:'3px solid rgba(215,240,165,.95)',borderRadius:20,boxShadow:'0 0 0 999px rgba(9,28,20,.28)',pointerEvents:'none'}}/><span aria-hidden="true" className="q-scan-line" style={{position:'absolute',insetInline:34,height:3,borderRadius:99,background:'#d7f0a5',boxShadow:'0 0 16px #d7f0a5',pointerEvents:'none'}}/></>}
  </div>
  {preview&&!active&&<img src={preview} alt="صورة البطاقة المرفوعة" style={{width:'100%',maxHeight:220,objectFit:'contain',borderRadius:12,marginTop:10}}/>}
  <p role="status">{message}</p>
 </div>
}
