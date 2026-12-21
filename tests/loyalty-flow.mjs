import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {catalog} from '../scripts/catalog.mjs'
const db=new DatabaseSync(':memory:')
for(const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())db.exec(readFileSync('drizzle/'+file,'utf8'))
const DB={prepare(sql){return{bind(...p){const q=db.prepare(sql);return{run:()=>({meta:q.run(...p)}),first:()=>q.get(...p),all:()=>({results:q.all(...p)})}}}},batch(arr){return arr.map(q=>q.run())}}
const origin='https://test.invalid',token=crypto.randomUUID()
const {default:w}=await import('../dist/server/index.js')
const req=(path,body,owner='one')=>w.fetch(new Request(origin+path,{method:body?'POST':'GET',headers:{Origin:origin,'Content-Type':'application/json','oai-authenticated-user-id':owner,'X-Ticket-Key':token},body:body&&JSON.stringify(body)}),{DB})
const api='/api/merchant'
const read=async()=>{const r=await req(api);assert.equal(r.status,200);return r.json()}
const save=async body=>req(api,{revision:(await read()).revision,...body})
assert.equal((await req(api,null,'')).status,401)
const id=(await read()).id
assert.notEqual((await (await req(api,null,'two')).json()).id,id)
const config={action:'configure',name:'مقهى',category:'قهوة',branchName:'الفرع الرئيسي',radius:500,lat:null,lon:null,logo:'',firstReward:'قهوة مجانية',firstTarget:6,initialTheme:'balad',initialStamp:'coffee',startTrial:true}
assert.equal((await save(config)).status,200)
assert.equal((await read()).subscription.active,'growth')
for(const t of catalog.art){
 const design={theme:t.id,stamp:t.stamp,color:'',logo:'',title:'',subtitle:''}
 assert.equal((await save({action:'design',design})).status,200,t.id)
}
const path='/api/ticket?shop='+id
for(let i=0;i<2;i++)assert.equal((await req(path,{action:'claim',accept:true})).status,200)
const shop=await read()
assert.equal(shop.members.length,1)
const op={action:'verifyVisit',operation:crypto.randomUUID(),id:shop.members[0].id}
assert.equal((await save(op)).status,200)
assert.equal((await save({...op,operation:crypto.randomUUID()})).status,409)
assert.equal((await read()).members[0].verifiedVisits,1)
const qr=await req(path+'&qr=1');assert.match(await qr.text(),/^<svg/)
db.exec('UPDATE subscription SET expires=0')
assert.equal((await read()).design.theme,'atlas')
assert.equal((await save({action:'design',design:shop.design})).status,403)
const ctx={window:{},document:{addEventListener(){}},Intl}
vm.runInNewContext(await (await req('/card-design.js')).text(),ctx)
const c=ctx.window.QurbCards
assert.equal(c.themes.length,35)
for(const theme of c.themes)assert.ok(c.render({theme:theme.id},{member:c.sampleMember}).includes('qc-'+theme.id))
assert.ok(c.editor({},{paid:true}).includes('data-symbol-filter'))
console.log('Passed merchant isolation, trial, 30 published designs, claim deduplication, repeat scan, QR, free restrictions and 35 renders.')
const scanner={};vm.runInNewContext(await (await req('/scan.js')).text(),scanner)
const qr2=await req(path+'&qr=1'),svg=await qr2.text(),dim=Number(svg.match(/viewBox="0 0 (\d+)/)[1])*6
const pixels=new Uint8ClampedArray(dim*dim*4).fill(255)
for(const [,x,y] of svg.matchAll(/M(\d+) (\d+)h1v1h-1z/g))for(let i=0;i<6;i++)for(let j=0;j<6;j++){
 const pos=((6*Number(y)+i)*dim+6*Number(x)+j)*4;pixels.fill(0,pos,pos+3)
}
assert.equal(scanner.jsQR(pixels,dim,dim).data,'QURB1:'+id+':'+op.id)
console.log('Fallback scanner decoded the generated customer QR.')
