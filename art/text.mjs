// The letters and words every scene writes with.
import {readFileSync} from 'fs'
const G=JSON.parse(readFileSync(new URL("./glyphs.json",import.meta.url),"utf8"))
const F={'0':".###. #...# #...# #...# #...# #...# .###.",'1':"..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.",'2':".###. #...# ....# ..##. .#... #.... #####",'3':".###. #...# ....# ..##. ....# #...# .###.",'4':"...#. ..##. .#.#. #..#. ##### ...#. ...#.",'5':"##### #.... ####. ....# ....# #...# .###.",'6':".###. #.... #.... ####. #...# #...# .###.",'7':"##### ....# ...#. ...#. ..#.. ..#.. ..#..",'8':".###. #...# #...# .###. #...# #...# .###.",'9':".###. #...# #...# .#### ....# ....# .###.",
'-':"..... ..... ..... .###. ..... ..... .....",'%':"##..# ##..# ...#. ..#.. .#... #..## #..##",'$':"..#.. .#### #.#.. .###. ..#.# ####. ..#..",':':"..... ..#.. ..#.. ..... ..#.. ..#.. .....",
A:".###. #...# #...# ##### #...# #...# #...#",B:"####. #...# #...# ####. #...# #...# ####.",C:".###. #...# #.... #.... #.... #...# .###.",D:"####. #...# #...# #...# #...# #...# ####.",E:"##### #.... #.... ####. #.... #.... #####",F:"##### #.... #.... ####. #.... #.... #....",H:"#...# #...# #...# ##### #...# #...# #...#",I:".###. ..#.. ..#.. ..#.. ..#.. ..#.. .###.",K:"#...# #..#. #.#.. ##... #.#.. #..#. #...#",L:"#.... #.... #.... #.... #.... #.... #####",M:"#...# ##.## #.#.# #.#.# #...# #...# #...#",N:"#...# ##..# ##..# #.#.# #..## #..## #...#",G:".###. #...# #.... #.### #...# #...# .###.",P:"####. #...# #...# ####. #.... #.... #....",R:"####. #...# #...# ####. #.#.. #..#. #...#",S:".#### #.... #.... .###. ....# ....# ####.",T:"##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..",U:"#...# #...# #...# #...# #...# #...# .###.",V:"#...# #...# #...# #...# #...# .#.#. ..#..",W:"#...# #...# #...# #.#.# #.#.# ##.## #...#",X:"#...# #...# .#.#. ..#.. .#.#. #...# #...#"}
export const LETTERS={...F,O:F['0']}
const ids=Object.keys(F).sort((a,b)=>{const o='0123456789-%:$';const p=o.indexOf(a),q=o.indexOf(b);return (p<0?99:p)-(q<0?99:q)||(a<b?-1:1)})
export const id=c=>c==='O'?0:c===' '?63:ids.indexOf(c)
const row=r=>[...r].reduce((a,c,i)=>a+(c==='#'?2**i:0),0)
const FONT=ids.map(k=>{const b=F[k].split(' ').map(row).reverse();return[b[0]+b[1]*32+b[2]*1024+b[3]*32768,b[4]+b[5]*32+b[6]*1024]})
export const LANGS=['en','de','fr','es','it','pt','nl']
export const WORDS={en:['CONTEXT','5 HOURS','FREE','RESET','WEEK'],de:['KONTEXT','5 STUNDEN','FREI','RESET','WOCHE'],fr:['CONTEXTE','5 HEURES','LIBRE','RESET','SEMAINE'],es:['CONTEXTO','5 HORAS','LIBRE','RESET','SEMANA'],it:['CONTESTO','5 ORE','LIBERI','RESET','SETTIMANA'],pt:['CONTEXTO','5 HORAS','LIVRE','RESET','SEMANA'],nl:['CONTEXT','5 UUR','VRIJ','RESET','WEEK']}
WORDS.nl[2]='OVER'
const PACK={en:'COMPACTING',de:'KOMPAKTION',fr:'COMPACTAGE',es:'COMPACTANDO',it:'COMPATTANDO',pt:'COMPACTANDO',nl:'COMPACTEREN'}
const SPEND={en:'BUDGET',de:'BUDGET',fr:'BUDGET',es:'LIMITE',it:'BUDGET',pt:'LIMITE',nl:'BUDGET'},COST={en:'SESSION',de:'SESSION',fr:'SESSION',es:'SESION',it:'SESSIONE',pt:'SESSAO',nl:'SESSIE'}
for(const l of LANGS)WORDS[l].push(PACK[l],SPEND[l],COST[l],COST[l])
const pack=w=>{const p=w.padEnd(12);return[0,1,2].map(i=>[0,1,2,3].reduce((a,j)=>a+(p[i*4+j]===' '?0:id(p[i*4+j])+1)*64**j,0))}
const UNIQUE=[...new Set([4,3,2,0,1,5,6,7].flatMap(k=>LANGS.map(l=>WORDS[l][k])))]
const rows=[],idx=[]
for(const k of ids.slice(0,11)){idx.push([rows.length,G[k].length]);rows.push(...G[k])}
const chunk=(a,n)=>Array.from({length:Math.ceil(a.length/n)},(_,i)=>a.slice(i*n,i*n+n))
const tab=(a,n)=>chunk(a,n).map(c=>'  '+c.map(r=>Array.isArray(r)?`[${r.join(', ')}]`:r).join(', ')+',').join('\n')
export const text=`// The large figures and the dash are a few strokes each, in hundredths of an em: a line as x0, y0, x1, y1, or an arc as
// its center (x + 1000), radius, and start and sweep in steps of 15 degrees packed as (start + 24) * 32 + sweep.
// The last ${idx.length} rows say where each figure's strokes start, and how many there are.
const STROKES = table([\n${tab([...rows,...idx.map(r=>[...r,0,0])],4)}\n])
const SPANS = ${rows.length}
// The small capitals, 5 by 7 pixels: four rows from the foot up, then three; five bits a row, the left pixel lowest.
// In order: ${ids.join(' ')}
const FONT = table([\n${tab(FONT,6)}\n])
// The words, four letters to a number, six bits each, 0 for none: ${UNIQUE.join(', ')}.
// After them, three rows a language say which of them it takes: context, hours, free, then reset, week, compacting, then spending
// limit and session.
const WORDS = table([\n${tab([...UNIQUE.map(pack),...LANGS.flatMap(l=>[[0,1,2],[3,4,5],[6,7,8]].map(q=>q.map(k=>UNIQUE.indexOf(WORDS[l][k]))))],5)}\n])
const LEXICON = ${UNIQUE.length}
const DASH = 10
const PERCENT = 11
const COLON = 12
const DOLLAR = 13
const LETTER_K = ${id('K')}
const LETTER_A = ${id('A')}
const LETTER_M = ${id('M')}
const LETTER_P = ${id('P')}
const BLANK = 63`
