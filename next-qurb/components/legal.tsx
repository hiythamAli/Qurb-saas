import type {ReactNode} from 'react'

export function QurbMark({size=38}:{size?:number}){
 return <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={{flex:'none'}}><rect width="64" height="64" rx="15" fill="#123d2e"/><g fill="none" stroke="#d7f0a5" strokeWidth="3.3"><rect x="11" y="11" width="42" height="42" rx="8"/><rect x="18.5" y="18.5" width="27" height="27" rx="6"/><rect x="26" y="26" width="12" height="12" rx="3.6"/></g></svg>
}

export function LegalPage({title,intro,updated,children,otherHref,otherLabel}:{title:string;intro:string;updated:string;children:ReactNode;otherHref:string;otherLabel:string}){
 return <main className="legal-page">
  <header className="legal-nav">
   <a className="legal-brand" href="/"><QurbMark/><strong>قُرب</strong></a>
   <nav><a href="/">الرئيسية</a><a href="/auth/">تسجيل الدخول</a></nav>
  </header>
  <article className="legal-card">
   <p className="legal-eyebrow">قُرب — ولاء الحيّ</p>
   <h1>{title}</h1>
   <p className="legal-intro">{intro}</p>
   <p className="legal-updated">آخر تحديث: <bdi dir="ltr">{updated}</bdi></p>
   {children}
   <footer className="legal-foot">
    <a href={otherHref}>{otherLabel}</a>
    <a href="/">رجوع للرئيسية</a>
   </footer>
  </article>
 </main>
}

export function LegalSection({title,children}:{title:string;children:ReactNode}){
 return <section className="legal-section"><h2>{title}</h2>{children}</section>
}
