import fs from 'node:fs'
const read=p=>fs.readFileSync('next-qurb/'+p,'utf8')
const sectors={cafe:['مقاهٍ','coffee'],bakery:['مخابز','bread'],beauty:['صالونات','scissors'],dining:['مطاعم','burger'],fitness:['رياضة','star'],fashion:['أزياء','bag'],books:['قرطاسية','book-open'],community:['مجتمعي','heart'],gifts:['هدايا','gift'],pharmacy:['صيدليات','leaf'],grocery:['بقالة','shopping-basket'],mobile:['جوالات','smartphone']}
const art=[...read('features/studio/catalog.ts').matchAll(/ t\('([^']+)','([^']+)','[^']+','(\w+)','(#[\da-f]+)','(#[\da-f]+)','(#[\da-f]+)'/gi)].map(([,id,label,sector,base,highlight,color])=>{
 const [detail,stamp]=sectors[sector]
 if(!fs.existsSync('next-qurb/public/tickets/'+id+'.svg'))throw Error(id)
 return {id,label,detail,base,highlight,color,stamp,art:'/preview/tickets/'+id+'.svg',title:'بطاقة الولاء',subtitle:'كل زيارة تقرّبك من مكافأتك.'}
})
const symbols={}
for(const {id,group} of JSON.parse(read('features/studio/stamps.json'))){
 if(!/^[a-z0-9-]+$/.test(id)||!fs.existsSync('next-qurb/node_modules/lucide-static/icons/'+id+'.svg'))continue
 const svg=read('node_modules/lucide-static/icons/'+id+'.svg').split(/<svg[^>]*>/)[1].split('</svg>')[0].trim()
 symbols[id]=[id.replaceAll('-',' '),svg,group]
}
if(art.length!==30||Object.keys(symbols).length<200)throw Error('Incomplete design catalog '+art.length)
export const catalog={art,symbols}
export const license=read('node_modules/lucide-static/LICENSE')
