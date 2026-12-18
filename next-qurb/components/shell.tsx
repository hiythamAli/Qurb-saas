export function Shell({title,children}:{title:string,children:React.ReactNode}){
 return <main className="q-shell"><header><a className="q-word" href="/preview/">قُرب</a><nav><a href="/preview/cashier/">الكاشير</a><a href="/preview/wallet/">بطاقتي</a><a href="/preview/studio/">الاستوديو</a><a href="/preview/dashboard/">التقارير</a></nav></header><section className="q-section"><h1>{title}</h1>{children}</section></main>
}
