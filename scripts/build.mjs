import {catalog,license} from './catalog.mjs';
import fs from 'node:fs';
const assets = Object.fromEntries(fs.readdirSync('web').map(name => ['/'+name, fs.readFileSync('web/'+name,/\.(webp|png)$/.test(name)?'base64':'utf8')]));
assets['/card-design.js']='/* '+license+' */\nconst QurbCatalog='+JSON.stringify(catalog)+';\n'+assets['/card-design.js'];
assets['/scan.js']='/* '+fs.readFileSync('next-qurb/node_modules/jsqr/LICENSE','utf8').replaceAll('*/','* /')+' */\n'+fs.readFileSync('next-qurb/node_modules/jsqr/dist/jsQR.js','utf8');
assets['/'] = assets['/index.html'];
const qr = Object.fromEntries(fs.readdirSync('vendor').filter(name=>name.endsWith('.js')).map(name=>[
  name.slice(0,-3), '(module,exports,require)=>{'+fs.readFileSync('vendor/'+name,'utf8')+'\n}'
]));
const modules = '{'+Object.entries(qr).map(([name, body])=>JSON.stringify(name)+':'+body).join(',')+'}';
fs.mkdirSync('dist/server',{recursive:true});
fs.mkdirSync('dist/.openai',{recursive:true});
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
fs.writeFileSync('dist/server/index.js','const designIds='+JSON.stringify(catalog.art.map(x=>x.id))+';const symbolIds='+JSON.stringify(Object.keys(catalog.symbols))+';const assets='+JSON.stringify(assets)+';\nconst qrModules='+modules+';\n'+['workspace','whatsapp','checkout','rewards','push','index'].map(name => fs.readFileSync('worker/'+name+'.js','utf8')).join('\n'));

// Serve exported Next pages alongside existing merchant and customer entry points.
const exportRoot='next-qurb/out';
if(!fs.existsSync(exportRoot+'/index.html')) throw new Error('Build next-qurb before packaging the Site.');
const {gzipSync}=await import('node:zlib');
const exported={};
for(const name of fs.readdirSync(exportRoot,{recursive:true})){
 const file=exportRoot+'/'+name;
 if(!fs.statSync(file).isFile()||name.endsWith('.map')) continue;
 const ext=name.split('.').pop();
 const type={html:'text/html; charset=utf-8',js:'application/javascript',css:'text/css',json:'application/json',txt:'text/plain; charset=utf-8',svg:'image/svg+xml',woff2:'font/woff2',woff:'font/woff',webmanifest:'application/manifest+json',png:'image/png',webp:'image/webp',ico:'image/x-icon'}[ext];
 if(!type)continue;
 const compressed=gzipSync(fs.readFileSync(file));const path='/preview/'+name.replace(/(^|\/)index\.html$/,'$1');
 exported[path]=[type,compressed.toString('base64')];
}
fs.appendFileSync('dist/server/index.js','\nconst nextExport='+JSON.stringify(exported)+';\n');
