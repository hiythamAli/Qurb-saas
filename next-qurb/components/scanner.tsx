'use client'
import {useEffect,useRef,useState} from 'react'
export function Scanner({onCode}:{onCode:(code:string)=>void}){
 const video=useRef<HTMLVideoElement>(null),callback=useRef(onCode);callback.current=onCode
 const [active,setActive]=useState(false),[message,setMessage]=useState('')
 useEffect(()=>{if(!active||!video.current)return;let stopped=false,controls:{stop:()=>void}|undefined,last='',seen=0
 import('@zxing/browser').then(async({BrowserQRCodeReader})=>{
  if(stopped||!video.current)return
  controls=await new BrowserQRCodeReader().decodeFromConstraints({video:{facingMode:{ideal:'environment'},width:{ideal:640}},audio:false},video.current,result=>{
   const code=result?.getText();if(!stopped&&code&&(code!==last||Date.now()-seen>4000)){last=code;seen=Date.now();callback.current(code)}
  });if(stopped)controls.stop()
 }).catch(()=>{if(!stopped){setMessage('تعذّر فتح الكاميرا. اسمح باستخدامها أو أدخل كود البطاقة.');setActive(false)}})
 return ()=>{stopped=true;controls?.stop()}
 },[active])
 return <div><button onClick={()=>{setMessage('');setActive(!active)}}>{active?'إغلاق الكاميرا':'فتح الكاميرا للمسح المتتابع'}</button>{active&&<video ref={video} playsInline muted/>}<p role="status">{message}</p></div>
}
