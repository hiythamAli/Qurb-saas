import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const args=process.argv.slice(2).filter(x=>x!=='--strictPort').map(x=>x==='--host'?'--hostname':x)
const p=spawn(process.execPath,[fileURLToPath(new URL('../node_modules/next/dist/bin/next',import.meta.url)),'dev',...args],{stdio:'inherit'})
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>p.kill(signal))
p.on('exit',code=>process.exit(code??0))
