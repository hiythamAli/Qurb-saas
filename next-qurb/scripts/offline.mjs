import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
const routes=['/cashier/','/wallet/'];
const assets=new Set([...routes,'/qurb.webmanifest','/qurb-wallet.webmanifest','/brand/qurb-mark.svg','/brand/icon.svg','/app-icon-192.png','/app-icon-512.png'])
for(const route of routes){
 const html=readFileSync('out'+route+'index.html','utf8')
 for(const match of html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g))assets.add(match[1])
}
for(const a of assets){if(!existsSync('out'+a)&&!existsSync('out'+a+'index.html'))throw Error('Missing asset in out: '+a)}
const version=createHash('sha256').update([...assets].join()).digest('hex').slice(0,12)
const code=`

const cacheName='qurb-offline-${version}';
const resources=${JSON.stringify([...assets])};
const routes=${JSON.stringify(routes)};
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 for(const path of resources){const r=await fetch(new Request(path,{redirect:'error'}));if(!r.ok)throw Error('Asset unavailable');await cache.put(path,r)}
 await self.skipWaiting()
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('qurb-offline-')&&k!==cacheName)await caches.delete(k);
 await self.clients.claim()
})()));
self.addEventListener('sync',event=>{if(event.tag==='qurb-scan-sync')event.waitUntil((async()=>{for(const c of await self.clients.matchAll({type:'window',includeUncontrolled:true}))c.postMessage({type:'qurb-scan-sync'})})())});
self.addEventListener('fetch',event=>{
 const u=new URL(event.request.url);if(event.request.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith('/_next/static/')&&!routes.includes(u.pathname))return;
 event.respondWith((async()=>{const c=await caches.open(cacheName);if(u.pathname.startsWith('/_next/static/')){const cached=await c.match(event.request);if(cached)return cached}
 try{const r=await fetch(event.request);if(r.ok&&!r.redirected&&!u.search)await c.put(event.request,r.clone());return r}catch(e){return await c.match(u.pathname)||await c.match(event.request)||Response.error()}
 })())
});
`
writeFileSync('out/qurb-sw.js',code)
