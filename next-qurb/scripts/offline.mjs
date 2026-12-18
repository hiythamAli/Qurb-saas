import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
const routes=['/cashier/','/wallet/'];
const files=readdirSync('out',{recursive:true}).map(String)
const assets=new Set(routes.map(x=>'/preview'+x))
for(const route of routes){
 const html=readFileSync('out'+route+'index.html','utf8')
 for(const match of html.matchAll(/(?:src|href)="(\/preview\/_next\/static\/[^"]+)"/g))assets.add(match[1])
}
const version=createHash('sha256').update([...assets].join()).digest('hex').slice(0,12)
const code=`

const cacheName='qurb-offline-${version}';
const resources=${JSON.stringify([...assets])};
const routes=${JSON.stringify(routes.map(x=>'/preview'+x))};
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 for(const path of resources){const r=await fetch(new Request(path,{redirect:'error'}));if(!r.ok)throw Error('Asset unavailable');await cache.put(path,r)}
 await self.skipWaiting()
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('qurb-offline-')&&k!==cacheName)await caches.delete(k);
 await self.clients.claim()
})()));
self.addEventListener('fetch',event=>{
 const u=new URL(event.request.url);if(event.request.method!=='GET'||u.origin!==location.origin||u.search||!u.pathname.startsWith('/preview/_next/static/')&&!routes.includes(u.pathname))return;
 event.respondWith((async()=>{const c=await caches.open(cacheName);if(u.pathname.startsWith('/preview/_next/static/')){const cached=await c.match(event.request);if(cached)return cached}
 try{const r=await fetch(event.request);if(r.ok&&!r.redirected)await c.put(event.request,r.clone());return r}catch(e){return await c.match(event.request)||Response.error()}
 })())
});
`
writeFileSync('out/qurb-sw.js',code)
