// Puts a scene together from its own file and the shared kit: `cd art && bun build.mjs tokyo`.
import {readFileSync,writeFileSync,existsSync} from 'fs';import {text} from './text.mjs'
export const palette=n=>readFileSync(`src/${n}.pal`,'utf8').split('\n').filter(l=>!l.startsWith('//')).join(' ').trim().split(/\s+/)
const palText=(n)=>{const P=palette(n);if(P.length>64)throw Error('palette '+P.length);return `// Every color there is, by ramp.\nconst PALETTE = table([\n${Array.from({length:Math.ceil(P.length/5)},(_,i)=>'  '+P.slice(i*5,i*5+5).map(c=>'['+[1,3,5].map(k=>parseInt(c.slice(k,k+2),16)).join(', ')+']').join(', ')+',').join('\n')}\n])\nconst COLORS = ${P.length}`}
if(import.meta.main)for(const n of process.argv.slice(2)){
 const s=readFileSync(`src/${n}.ts`,'utf8').replace(/^\/\/#include (\w+)$/gm,(_,k)=>readFileSync(`src/kit/${k}.ts`,'utf8').trimEnd()).replace('/*TEXT*/',()=>text).replace('/*PALETTE*/',()=>palText(n))
 writeFileSync(`../hooks/scenes/${n}.ts`,s)}
