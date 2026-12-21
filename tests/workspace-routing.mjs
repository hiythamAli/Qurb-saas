import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync('dist/server/index.js','utf8');
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const origin='https://example.invalid'
const get=(path,auth=false)=>worker.fetch(new Request(origin+path,{headers:auth?{'oai-authenticated-user-id':'synthetic-owner'}:{}}),{});
for(const [path,target] of [['/','/preview/'],['/landing.html','/preview/'],['/preview/dashboard/','/app'],['/preview/studio/','/app#design'],['/preview/cashier/','/app#stamp']]){
 const r=await get(path);assert.equal(r.status,302);assert.equal(r.headers.get('Location'),origin+target)
}
const privateResult=await get('/app');assert.equal(privateResult.status,302);assert.match(privateResult.headers.get('Location'),/signin-with-chatgpt/)
const real=await get('/app',true);assert.equal(real.status,200);assert.match(await real.text(),/workspace-live\.css/)
const style=await get('/workspace-live.css');assert.equal(style.status,200);assert.match(await style.text(),/q-dashboard-grid/)
const join=await get('/?join=synthetic');assert.equal(join.status,200);assert.match(await join.text(),/app\.js/)
console.log('Verified canonical routes, authenticated shell, customer entry and redesigned CSS.')
