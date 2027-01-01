import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=(f:string)=>readFileSync(new URL('../emails/'+f,import.meta.url),'utf8')
for(const name of ['merchant-welcome','customer-welcome']){
 test(name+' template renders safely',()=>{
  const html=read(name+'.html'),txt=read(name+'.txt')
  assert.match(html,/dir="rtl"/); assert.match(html,/قُرب/)
  assert.doesNotMatch(html,/<script|javascript:|\son\w+=/i)
  assert.ok(html.length<100_000,'under Gmail clipping limit')
  for(const v of ['{{name}}','{{store}}','{{action_url}}']){
   assert.ok(html.includes(v),name+' html has '+v)
   assert.ok(txt.includes(v),name+' txt has '+v)
  }
  const rendered=html.replaceAll('{{name}}','هيثم').replaceAll('{{store}}','مطعم الدار')
   .replaceAll('{{reward}}','وجبة مجانية').replaceAll('{{goal}}','6')
   .replaceAll('{{remaining}}','5').replaceAll('{{action_url}}','https://qurb-alpha.vercel.app/dashboard/')
  assert.doesNotMatch(rendered,/\{\{/)
  assert.match(rendered,/هيثم/); assert.match(rendered,/https:\/\/qurb-alpha\.vercel\.app/)
 })
}
