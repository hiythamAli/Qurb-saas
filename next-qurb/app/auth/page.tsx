'use client'
import {useEffect,useState} from 'react'
export default function Auth(){
 const [signup,mode]=useState(false)
 useEffect(()=>mode(new URLSearchParams(location.search).has('new')),[])
 return <main className="gate"><section><a href="/preview/"><img alt="قُرب" width="56" height="56" src="/preview/brand/qurb-mark.svg"/></a>
 <div role="group" aria-label="نوع الدخول">{['تسجيل الدخول','إنشاء حساب'].map((label,i)=><button key={label} aria-pressed={signup===!!i} onClick={()=>mode(!!i)}>{label}</button>)}</div>
 <h1>{signup?'خلّينا نجهّز متجرك':'أهلًا بعودتك'}</h1>
 <p>{signup?'ابدأ تجربة 30 يومًا لمتجرك الجديد. اختر اسم النشاط، وأضف شعارك ومكافأتك أو أكملها لاحقًا.':'استخدم حساب ChatGPT المرتبط بمتجرك. إذا كنت مسجّلًا بالفعل ستفتح لوحة متجرك مباشرة.'}</p>
 <a className="enter" target="_top" href={signup?'/app?trial=1':'/app'}>{signup?'المتابعة بحساب ChatGPT':'الدخول بحساب ChatGPT'}</a>
 <a href="/preview/">العودة للموقع</a></section><aside><img alt="" src="/preview/tickets/balad.svg"/><img alt="" src="/preview/tickets/loom.svg"/><img alt="" src="/preview/tickets/olive.svg"/></aside>
 <style>{'.gate{min-height:100dvh;display:grid;grid-template-columns:1fr 1fr;background:#f6f4ea;color:#123d2e}.gate section{margin:auto;width:min(86%,420px);display:grid;gap:24px;padding:36px 0}.gate section div{display:flex;padding:5px;border-radius:18px;background:#e7eada}.gate button{flex:1;padding:12px;border-radius:14px;color:#123d2e}.gate [aria-pressed=true]{background:white;box-shadow:0 2px 9px #123d2e12}.gate h1{font-size:clamp(32px,4vw,48px);font-weight:700;line-height:1.3}.gate p{line-height:1.8;font-size:18px}.gate .enter{background:#123d2e;color:#d7f0a5;font-weight:bold;padding:17px;border-radius:18px;text-align:center}.gate aside{display:grid;place-content:center;overflow:hidden;background:#123d2e}.gate aside img{width:min(34vw,460px);border-radius:24px;transform:rotate(-10deg);box-shadow:0 22px 45px #0004}.gate aside img+img{margin-top:-9%;transform:rotate(7deg)}.gate aside img:last-child{transform:rotate(-5deg)}@media(max-width:760px){.gate{grid-template-columns:1fr}.gate aside{display:none}}'}</style></main>
}
