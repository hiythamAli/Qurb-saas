'use client'
import {useEffect,useState} from 'react'
import {Shell} from '@/components/shell'
import {Button} from '@/components/ui/button'
import {configured,cloud} from '@/lib/cloud'
import {providerState,friendlyAuthError,syncProfileToDevice,type ProviderState} from '@/lib/auth-providers'

type Mode='login'|'signup'|'forgot'|'reset'
const eyeBtn:React.CSSProperties={position:'absolute',insetInlineEnd:6,top:'50%',transform:'translateY(-50%)',display:'grid',placeItems:'center',width:38,height:38,border:0,borderRadius:12,background:'#d7f0a5',color:'#123d2e',cursor:'pointer'}
function Eye({open}:{open:boolean}){
 return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/>
  <circle cx="12" cy="12" r="3"/>{!open&&<path d="m2 2 20 20"/>}
 </svg>
}

export default function Auth(){
 const [mode,setMode]=useState<Mode>('login'),[message,msg]=useState(''),[busy,wait]=useState(false),[show,setShow]=useState(false),[providers,setProviders]=useState<ProviderState|null>(null)
 const create=mode==='signup'
 const nextPath=()=>{try{const n=new URLSearchParams(location.search).get('next')||'';return /^\/(?![/\\])[^\\\s]*$/.test(n)?n:''}catch{return ''}}
 // رابط استعادة كلمة المرور من البريد بيرجع لهون مع type=recovery بالرابط
 useEffect(()=>{if(location.hash.includes('type=recovery'))setMode('reset')
  const q=new URLSearchParams(location.search),h=new URLSearchParams(location.hash.slice(1))
  const err=q.get('error_description')||h.get('error_description')||q.get('error')||h.get('error')
  if(err)msg('ما كمل تسجيل الدخول الخارجي. ادخل بالبريد وكلمة المرور، هي الطريقة الشغالة هلا.')
  void providerState().then(setProviders)
  if(configured&&!location.hash.includes('type=recovery'))void cloud().then(async c=>{const {data}=await c.auth.getSession();if(data.session){syncProfileToDevice(data.session.user);location.replace(nextPath()||'/dashboard/')}}).catch(()=>{})},[])
 async function go(fn:()=>Promise<void>){wait(true);msg('');try{await fn()}catch(e){msg(friendlyAuthError(e))}finally{wait(false)}}
 function switchMode(m:Mode){setMode(m);msg('');setShow(false)}

 const passwordField=(label:string,autoComplete:string)=>
  <label>{label}
   <span style={{position:'relative',display:'block'}}>
    <input type={show?'text':'password'} name="password" minLength={8} autoComplete={autoComplete} required style={{paddingInlineEnd:52,width:'100%',boxSizing:'border-box'}}/>
    <button type="button" style={eyeBtn} aria-label={show?'إخفاء كلمة المرور':'إظهار كلمة المرور'} aria-pressed={show} onClick={()=>setShow(v=>!v)}><Eye open={show}/></button>
   </span>
  </label>

 return <Shell className="q-auth" title={mode==='signup'?'أنشئ حساب متجرك':mode==='forgot'?'نسيت كلمة المرور؟':mode==='reset'?'كلمة مرور جديدة':'أهلًا بعودتك'}>
  {mode!=='reset'&&<div className="q-row">
   <Button variant={mode==='login'?'primary':'secondary'} onClick={()=>switchMode('login')}>تسجيل الدخول</Button>
   <Button variant={create?'primary':'secondary'} onClick={()=>switchMode('signup')}>إنشاء حساب</Button>
  </div>}

  {mode==='forgot'
  ?<form className="q-form" onSubmit={e=>{e.preventDefault();const email=String(new FormData(e.currentTarget).get('email')||'').trim();void go(async()=>{
     if(!configured)throw Error('استعادة كلمة المرور لسه مش متاحة: حسابات المتجر السحابية بانتظار الربط، فما في بريد بيتبعت هلا.')
     const {error}=await (await cloud()).auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/auth/'})
     if(error)throw error
     msg('إذا هالبريد مسجّل عندنا، بيوصلك رابط لتعيين كلمة مرور جديدة. شيّك صندوق الوارد والمزعج (Spam).')
    })}}>
    <p>اكتب بريد حسابك ومنبعتلك رابط تعيين كلمة مرور جديدة.</p>
    <label>البريد الإلكتروني<input type="email" dir="ltr" name="email" autoComplete="email" required/></label>
    {!configured&&<p className="q-notice">بصراحة: التسجيل السحابي بانتظار ربط حسابات المتجر، فاستعادة كلمة المرور بالبريد لسه مش شغالة. بس يتربط الحساب بيشتغل هالرابط فورًا.</p>}
    <Button disabled={busy||!configured}>{busy?'جارٍ الإرسال…':'ابعت رابط الاستعادة'}</Button>
    <button type="button" onClick={()=>switchMode('login')} style={{background:'none',border:0,color:'#123d2e',fontWeight:700,cursor:'pointer',justifySelf:'start',padding:0}}>رجوع لتسجيل الدخول</button>
    <strong role="status">{message}</strong>
   </form>

  :mode==='reset'
  ?<form className="q-form" onSubmit={e=>{e.preventDefault();const password=String(new FormData(e.currentTarget).get('password')||'');void go(async()=>{
     const {error}=await (await cloud()).auth.updateUser({password})
     if(error)throw error
     msg('انحفظت كلمة المرور الجديدة. عم نحوّلك للوحة التحكم…')
     location.assign('/dashboard/')
    })}}>
    <p>وصلت من رابط الاستعادة. اختر كلمة مرور جديدة (8 أحرف على الأقل).</p>
    {passwordField('كلمة المرور الجديدة','new-password')}
    <Button disabled={busy||!configured}>{busy?'جارٍ الحفظ…':'حفظ كلمة المرور'}</Button>
    <strong role="status">{message}</strong>
   </form>

  :<form className="q-form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void go(async()=>{
     const auth=(await cloud()).auth
     const email=String(f.get('email')||'').trim(),password=String(f.get('password')||'')
     if(create){
      const fullName=String(f.get('fullName')||'').trim(),phone=String(f.get('phone')||'').trim(),business=String(f.get('business')||'').trim()
      const result=await auth.signUp({email,password,options:{data:{full_name:fullName,phone,business_name:business}}})
      if(result.error)throw result.error
      // نفس البيانات بملفك المحلي عشان الإعداد والداشبورد يعبّوها عنك لحد ما تتزامن مع الخادم
      try{const prev=JSON.parse(localStorage.getItem('qurb/profile/v1')||'{}');localStorage.setItem('qurb/profile/v1',JSON.stringify({...prev,owner:fullName,phone,store:business,email}))}catch{}
      syncProfileToDevice(result.data.user);if(result.data.session)location.assign(nextPath()||'/onboarding/');else msg('انعمل حسابك. راجع بريدك لتأكيد الحساب وبعدين سجّل دخول.')
     }else{
      const result=await auth.signInWithPassword({email,password})
      if(result.error)throw result.error
      syncProfileToDevice(result.data.user);if(result.data.session)location.assign(nextPath()||'/dashboard/');else msg('راجع بريدك لتأكيد الحساب.')
     }
    })}}>
    {create&&<>
     <label>اسمك الكامل<input name="fullName" autoComplete="name" required minLength={2} placeholder="مثال: هيثم علي"/></label>
     <label>رقم الهاتف<input type="tel" dir="ltr" name="phone" autoComplete="tel" required pattern="[+0-9][0-9 ()-]{6,}" placeholder="+970 59 000 0000"/></label>
     <label>اسم النشاط التجاري<input name="business" autoComplete="organization" required minLength={2} placeholder="مثال: مقهى زوايا"/></label>
    </>}
    <label>البريد الإلكتروني<input type="email" dir="ltr" name="email" autoComplete="email" required/></label>
    {passwordField('كلمة المرور',create?'new-password':'current-password')}
    {!create&&<button type="button" onClick={()=>switchMode('forgot')} style={{background:'none',border:0,color:'#123d2e',fontWeight:700,cursor:'pointer',justifySelf:'start',padding:0}}>نسيت كلمة المرور؟</button>}
    {create&&<><label><input required type="checkbox"/>أوافق على استخدام بيانات حسابي لإدارة برنامج الولاء.</label>
    <p><small>اسمك ورقمك واسم نشاطك بينحفظوا ببيانات حسابك، ونسخة منهم بملفك على هالجهاز عشان نعبّي الإعداد عنك.</small></p></>}
    <Button disabled={busy||!configured}>{busy?'لحظة…':create?'إنشاء حساب':'دخول'}</Button>
    <div className="q-row" aria-hidden="true" style={{alignItems:'center',gap:10}}><span style={{flex:1,height:1,background:'rgba(18,61,46,.18)'}}/><small>أو</small><span style={{flex:1,height:1,background:'rgba(18,61,46,.18)'}}/></div>
    {(['google','apple'] as const).map(provider=>{const on=providers?.[provider];return <Button key={provider} type="button" variant="secondary" disabled={busy||!configured} onClick={()=>go(async()=>{
      const st=providers??await providerState();setProviders(st)
      if(!st[provider]){msg(provider==='google'?'تسجيل Google لسه مش مفعّل على الخادم. ادخل بالبريد وكلمة المرور — شغال فورًا.':'تسجيل Apple لسه مش مفعّل (بيحتاج حساب مطوّر Apple). ادخل بالبريد وكلمة المرور.');return}
      const {error}=await (await cloud()).auth.signInWithOAuth({provider,options:{redirectTo:location.origin+(nextPath()||'/dashboard/')}});if(error)throw error
     })}>المتابعة عبر {provider==='google'?'Google':'Apple'}{providers&&!on?' · قريبًا':''}</Button>})}
    {!configured&&<p className="q-notice">التسجيل السحابي بانتظار ربط حسابات المتجر. يمكنك تجربة الكاشير ببيانات تدريب على هذا الجهاز.</p>}
    <strong role="status">{message}</strong>
    <a href="/dashboard/">تجربة لوحة التحكم الجديدة</a><a href="/cashier/">تجربة الكاشير</a><a href="/design/">التصميم</a>
   </form>}
 </Shell>
}
