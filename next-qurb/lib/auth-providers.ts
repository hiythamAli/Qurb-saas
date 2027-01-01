// يفحص أي مزوّدي دخول مفعّلين فعليًا بالخادم قبل أي تحويل،
// عشان زر Google/Apple ما يودّي المستخدم لصفحة خطأ سودا لو المزوّد مطفي.
export type ProviderState={google:boolean;apple:boolean;email:boolean;checked:boolean}
let cache:Promise<ProviderState>|undefined
export function providerState():Promise<ProviderState>{
 return cache??=(async()=>{
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if(!url||!key)return{google:false,apple:false,email:false,checked:true}
  try{
   const r=await fetch(url+'/auth/v1/settings',{headers:{apikey:key}})
   if(!r.ok)throw new Error(String(r.status))
   const j=await r.json() as {external?:Record<string,boolean>}
   return{google:!!j.external?.google,apple:!!j.external?.apple,email:j.external?.email!==false,checked:true}
  }catch{return{google:false,apple:false,email:true,checked:false}}
 })()
}
export function friendlyAuthError(e:unknown):string{
 const m=(e as Error)?.message||''
 if(/invalid login credentials/i.test(m))return'البريد أو كلمة المرور غير صحيحة. تأكد وحاول مرة ثانية، أو أنشئ حسابًا جديدًا.'
 if(/already registered|already exists/i.test(m))return'هالبريد مسجّل من قبل. سجّل دخول بدل إنشاء حساب.'
 if(/password.*(least|short|weak)/i.test(m))return'كلمة المرور قصيرة. اختر 8 أحرف على الأقل.'
 if(/rate limit|too many/i.test(m))return'محاولات كثيرة بوقت قصير. انتظر دقيقة وحاول مرة ثانية.'
 if(/provider.*not enabled|unsupported provider/i.test(m))return'هالطريقة لسه مش مفعّلة. ادخل بالبريد وكلمة المرور.'
 if(/network|fetch/i.test(m))return'ما قدرنا نوصل للخادم. شيّك الإنترنت وحاول مرة ثانية.'
 return m||'صار خطأ غير متوقع. حاول مرة ثانية.'
}
// مزامنة ملف التاجر بين الجهاز وبيانات الحساب (user_metadata)
export function syncProfileToDevice(user:{email?:string;user_metadata?:Record<string,unknown>}|null|undefined){
 if(!user)return
 try{
  const prev=JSON.parse(localStorage.getItem('qurb/profile/v1')||'{}')
  const md=user.user_metadata||{}
  localStorage.setItem('qurb/profile/v1',JSON.stringify({...prev,
   owner:prev.owner||md.full_name||md.name||'',
   phone:prev.phone||md.phone||'',
   store:prev.store||md.business_name||'',
   email:user.email||prev.email||''}))
 }catch{}
}
