// Nordpol. The North Pole on Christmas night: a fjord under the northern lights, a lit cabin in the snow, and the sleigh out
// for a stroll below the North Star. The two instruments are curtains of the aurora.
import {
  Buffer, PI, Pixel, Spot, abs, atan, buffer, clamp, composer, cos, dot, dt, exp, first, floor, fract, frame, fresh, length, log, max, min, mix, mod,
  normalize, picture, pointers, pow, shader, shapes, sign, sin, size, smoothstep, pointer, pointerCount, px, sqrt, table, time, values, vec2, vec3, vec4,
} from 'claude-code/shader'

// What the mod sends. Percentages below zero mean "not known yet". `free` is thousands of tokens. `reset` is the time of day in
// minutes, or from 2000 up a date, 40 times its first number plus its second. `work` is 1 while Claude works and -1 while it
// waits for the person. `pack` is 1 while it compacts the conversation, 2 while the limit is used up, 3 when it has just been
// filled again. `lang` picks the words; 7 more means a clock of twelve hours, 14 more that the week is the limit shown.
const live = values({ ctx: [-10, 100], five: [-10, 100], week: [-10, 100], free: [0, 1023], reset: [-10, 3300], work: [-1, 1], pack: [0, 3], lang: [0, 27] })

const busy = (): number => max(live.work, 0)
const asking = (): number => max(-1 * live.work, 0)

// ---- letters ------------------------------------------------------------------------------------------------------

// The large figures and the dash are a few strokes each, in hundredths of an em: a line as x0, y0, x1, y1, or an arc as
// its center (x + 1000), radius, and start and sweep in steps of 15 degrees packed as (start + 24) * 32 + sweep.
// The last 11 rows say where each figure's strokes start, and how many there are.
const STROKES = table([
  [1030, 70, 27, 780], [1030, 30, 27, 1164], [3, 30, 3, 70], [57, 30, 57, 70],
  [34, 0, 34, 100], [14, 83, 34, 100], [1030, 72, 27, 718], [53, 58, 4, 0],
  [4, 0, 57, 0], [1029, 75, 24, 592], [1029, 26, 26, 464], [43, 0, 43, 100],
  [43, 100, 3, 30], [3, 30, 59, 30], [53, 100, 14, 100], [14, 100, 9, 56],
  [1028, 32, 31, 497], [1030, 29, 28, 792], [4, 40, 34, 100], [3, 100, 57, 100],
  [57, 100, 20, 0], [1030, 75, 23, 792], [1030, 26, 27, 792], [1030, 71, 28, 792],
  [56, 60, 26, 0], [12, 50, 48, 50], [0, 4, 0, 0], [4, 2, 0, 0],
  [6, 3, 0, 0], [9, 2, 0, 0], [11, 3, 0, 0], [14, 3, 0, 0],
  [17, 2, 0, 0], [19, 2, 0, 0], [21, 2, 0, 0], [23, 2, 0, 0],
  [25, 1, 0, 0],
])
const SPANS = 26
// The small capitals, 5 by 7 pixels: four rows from the foot up, then three; five bits a row, the left pixel lowest.
// In order: 0 1 2 3 4 5 6 7 8 9 - % : A B C D E F G H I K L M N P R S T U V W X
const FONT = table([
  [575022, 14897], [135310, 4292], [395327, 14896], [410158, 14896], [326920, 8586], [541230, 31791],
  [509486, 14369], [266372, 32264], [476718, 14897], [999950, 14897], [458752, 0], [133945, 20072],
  [4224, 132], [1033777, 14897], [509487, 15921], [34350, 14881], [575023, 15921], [492607, 31777],
  [492577, 31777], [968238, 14881], [1033777, 17969], [135310, 14468], [103729, 17701], [33855, 1057],
  [706097, 18293], [714545, 18035], [492577, 15921], [496945, 15921], [475663, 30753], [135300, 31876],
  [575022, 17969], [574788, 17969], [710513, 17969], [141873, 17962],
])
// The words, four letters to a number, six bits each, 0 for none: WEEK, WOCHE, SEMAINE, SEMANA, SETTIMANA, RESET, FREE, FREI, LIBRE, LIBERI, LIVRE, OVER, CONTEXT, KONTEXT, CONTEXTE, CONTEXTO, CONTESTO, 5 HOURS, 5 STUNDEN, 5 HEURES, 5 HORAS, 5 ORE, 5 UUR, COMPACTING, KOMPAKTION, COMPACTAGE, COMPACTANDO, COMPATTANDO, COMPACTEREN.
// After them, two rows a language say which of them it takes: context, hours, free, then reset, week, compacting.
const WORDS = table([
  [6104225, 0, 0], [5570657, 18, 0], [3773597, 75414, 0], [3773597, 922, 0], [7988381, 6874710, 14],
  [4838556, 30, 0], [4794131, 0, 0], [5842707, 0, 0], [7402904, 18, 0], [4781464, 1436, 0],
  [7472536, 18, 0], [7415809, 0, 0], [7970896, 125074, 0], [7970903, 125074, 0], [7970896, 4843666, 0],
  [7970896, 387218, 0], [7970896, 386898, 0], [348166, 120607, 0], [7983110, 4789919, 26], [4804614, 7677727, 0],
  [348166, 119708, 0], [7344134, 18, 0], [8253446, 28, 0], [7180368, 5891086, 1306], [7180375, 5891534, 1665],
  [7180368, 3793934, 1172], [7180368, 3793934, 5210], [7180368, 3794830, 5210], [7180368, 4842510, 107676], [12, 17, 6],
  [5, 0, 23], [13, 18, 7], [5, 1, 24], [14, 19, 8], [5, 2, 25],
  [15, 20, 8], [5, 3, 26], [16, 21, 9], [5, 4, 27], [15, 20, 10],
  [5, 3, 26], [12, 22, 11], [5, 0, 28],
])
const LEXICON = 29
const DASH = 10
const PERCENT = 11
const COLON = 12
const LETTER_K = 22
const LETTER_A = 13
const LETTER_M = 24
const LETTER_P = 26
const BLANK = 63

// Every color there is, by ramp.
const PALETTE = table([
  [6, 9, 24], [10, 15, 36], [14, 22, 49], [19, 30, 64], [25, 41, 80],
  [33, 53, 97], [43, 68, 116], [56, 86, 136], [23, 20, 47], [35, 28, 72],
  [53, 38, 95], [77, 47, 122], [107, 61, 152], [143, 81, 182], [178, 112, 207],
  [209, 151, 226], [237, 196, 243], [11, 32, 51], [17, 47, 69], [25, 66, 89],
  [35, 88, 109], [48, 113, 130], [68, 141, 151], [100, 171, 173], [144, 200, 197],
  [189, 225, 220], [230, 247, 243], [11, 47, 54], [13, 70, 68], [16, 99, 83],
  [21, 133, 101], [32, 168, 118], [59, 203, 140], [108, 234, 168], [169, 251, 202],
  [216, 255, 230], [75, 108, 151], [112, 144, 186], [156, 182, 216], [207, 223, 242],
  [29, 21, 32], [53, 32, 42], [86, 46, 46], [126, 65, 48], [174, 95, 51],
  [220, 140, 62], [248, 187, 88], [255, 224, 142], [255, 246, 216], [92, 26, 52],
  [150, 34, 58], [214, 58, 76], [247, 112, 124], [255, 176, 176], [10, 23, 32],
  [16, 36, 44],
])
const COLORS = 56

// The side of one pixel of the picture, in points: fine enough for a face in a window, large enough to see.
const CELL = 2

// ---- tools --------------------------------------------------------------------------------------------------------

const hash = (p: vec2): number => {
  const a = vec3(fract(vec3(p.x, p.y, p.x) * 0.1031))
  const b = vec3(a + dot(a, vec3(a.y + 33.33, a.z + 33.33, a.x + 33.33)))
  return fract((b.x + b.y) * b.z)
}
// Smooth value noise: the four corners are stirred at once.
const noise = (p: vec2): number => {
  const i = vec2(floor(p))
  const f = vec2(p - i)
  const u = vec2(f * f * (3 - 2 * f))
  const x = fract(vec4(i.x, i.x + 1, i.x, i.x + 1) * 0.1031)
  const y = fract(vec4(i.y, i.y, i.y + 1, i.y + 1) * 0.1031)
  const d = vec4(x * (x + 2 * y + 66.66) + y * 33.33)
  const h = fract(vec4((x + y + 2 * d) * (x + d)))
  const v = mix(h.xz, h.yw, vec2(u.x))
  return mix(v.x, v.y, u.y)
}
const sq = (x: number): number => x * x
const turn2 = (p: vec2, a: number): vec2 => vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a))
const toLine = (p: vec2, a: vec2, b: vec2): number => {
  const d = vec2(b - a)
  const v = vec2(p - a)
  return length(vec2(v - d * clamp(dot(v, d) / max(dot(d, d), 0.0001), 0, 1)))
}
const box2 = (p: vec2, half: vec2): number => max(abs(p.x) - half.x, abs(p.y) - half.y)
// The corner of a box that a strip's vertex stands at, and where a point of the window is, -1 to 1.
const corner = (v: number, low: vec2, high: vec2): vec2 => vec2(v > 0.5 && v < 1.5 || v > 2.5 ? high.x : low.x, v > 1.5 ? high.y : low.y)
const onto = (at: vec2): vec2 => vec2(at / size * 2 - 1)
// The middle of the pixel a place falls in.
const snap = (at: vec2): vec2 => vec2((floor(at / CELL) + 0.5) * CELL)

// The large figures, four a row, three rows. A figure's cell runs from -0.2 to 0.8 em across and -0.21 to 1.21 em up.
const GLYPH: Buffer = buffer({ size: [384, 408], once: true }, (p: Pixel): vec4 => {
  const cell = vec2(p.uv.x * 4, p.uv.y * 3)
  const id = floor(cell.x) + 4 * floor(cell.y)
  const q = vec2(fract(cell.x) - 0.2, fract(cell.y) * 1.4167 - 0.2083)
  const span = STROKES.at(SPANS + id)
  let d = 1
  for (let i = 0; i < 5; i++) {
    if (i < span.y && id < 10.5) {
      const s = STROKES.at(span.x + i)
      if (s.x < 500) {
        d = min(d, toLine(q, vec2(s.x * 0.01, s.y * 0.01), vec2(s.z * 0.01, s.w * 0.01)))
      } else {
        const v = vec2(q - vec2(s.x * 0.01 - 10, s.y * 0.01))
        const r = s.z * 0.01
        const half = mod(s.w, 32) * PI / 24
        const w = turn2(v, -((floor(s.w / 32) - 24) * PI / 12 + half))
        const a = abs(atan(w.y, w.x))
        const end = vec2(r * cos(half), r * sin(half))
        d = min(d, a < half ? abs(length(v) - r) : length(vec2(vec2(w.x, abs(w.y)) - end)))
      }
    }
  }
  return vec4(d * 3, 0, 0, 1)
})
// The distance to a figure's stroke, in ems and up to a third of one; q is in ems from its foot.
const glyph = (id: number, q: vec2): number => {
  const c = vec2(clamp(q.x + 0.2, 0.012, 0.988), clamp((q.y + 0.2083) / 1.4167, 0.012, 0.988))
  return GLYPH.sample(vec2((mod(id, 4) + c.x) / 4, (floor(id / 4) + c.y) / 3), 0).x / 3
}
const digit = (n: number, place: number): number => mod(floor(n / pow(10, place) + 0.001), 10)
const digits = (n: number): number => (n < 9.5 ? 1 : n < 99.5 ? 2 : n < 999.5 ? 3 : 4)
// Whether a small capital has a pixel at x across and y up.
const capital = (id: number, x: number, y: number): number => {
  const rows = FONT.at(id)
  const r = y > 3.5 ? y - 4 : y
  const line = mod(floor((y > 3.5 ? rows.y : rows.x) / (r < 0.5 ? 1 : r < 1.5 ? 32 : r < 2.5 ? 1024 : 32768)), 32)
  return x > 4.5 || x < -0.5 ? 0 : mod(floor(line / (x < 0.5 ? 1 : x < 1.5 ? 2 : x < 2.5 ? 4 : x < 3.5 ? 8 : 16)), 2)
}
// The letter at place j of a word of the person's language.
const letter = (word: number, j: number): number => {
  const row = WORDS.at(LEXICON + mod(floor(live.lang + 0.5), 7) * 2 + (word > 2.5 ? 1 : 0))
  const at = mod(word, 3)
  const w = WORDS.at(at < 0.5 ? row.x : at < 1.5 ? row.y : row.z)
  const k = mod(j, 4)
  const code = mod(floor((j < 3.5 ? w.x : j < 7.5 ? w.y : w.z) / (k < 0.5 ? 1 : k < 1.5 ? 64 : k < 2.5 ? 4096 : 262144)), 64)
  return j < -0.5 || j > 11.5 || code < 0.5 ? BLANK : code - 1
}

const NIGHT = vec3(0.012, 0.02, 0.06)
const LOOP = 0
// How many windows the instruments may cover.
const INK = 0.58
const SHADE = 0.5
const SWAY = 1
// How long the sleigh takes to cross the window, in seconds, and how long it stays away.
const voyage = (): number => 26 + size.x / 45
const REST = 30

// ---- clocks and places ----------------------------------------------------------------------------------------------

// Texel 0, the clocks. x: whether Claude was at work last frame. y: extra time, run up while it works. z: how long the scene's
// traveller has been out. w: which way it goes, 1 or 2. It crosses, rests, and comes back the other way; a finished piece of
// work calls it early.
// It runs up faster while the conversation is compacted and when a limit is filled again, and against the clock while a limit is
// used up: then all that moves by both stands still.
// Texel 1, the conversation's column: its left and right edge in points, eased, so that all that hangs on it glides when the
// sidebar opens or a pane is added. Before the first message the app names no message box; then a pinned sidebar is allowed for.
// z: whether there is a message box. w: how much of the left a sidebar takes.
// Texel 2, the great changes. x: how far the hush of a used-up limit has come, 0 to 1. y: seconds since the limit was filled again,
// 99 for long ago. z: how far compacting has come, 0 to 1. w: seconds since it was done, -1 while it runs.
// Texel 3, the two levels as they are drawn: they glide to what the mod sends. z: extra time for wind and snow, which work
// alone does not hurry.
// Texel 4. y: 1 when the window or the conversation has moved since the last frame. z: what the mod sent for the turn, as it was
// in the last frame. w: the turn, once that has come to rest.
// Texels 5 to 7, the last three presses on the bare picture: where, and how many seconds ago, 99 for long ago. The app forgets a
// press a second after it lifts, and may number the pointers anew before that; what a press sets off flies on for longer.
// Texel 8, whoever keeps the pointer company: where they are, gliding after it, and how far they have come out, 0 to 1.
// Texel 9, what covers the window beside the conversation, in points. x: the sidebar. y: the pane at the right. z: how wide the
// message box was then, 0 before the first. w: how much of the left counts as taken now.
// Texel 10, the message box as it was last seen. x: how far off the middle its sides leave it. y: seconds since it moved. z: its width. w: the
// widest it was in this window.
// A color by moonlight: dim, and nearly without a hue of its own.
const moonlight = (c: vec3, h: number): vec3 => vec3(mix(c, dot(c, vec3(0.3, 0.55, 0.15)) * vec3(0.1, 0.165, 0.42) + c * 0.06, h))
// How much of the hush is left at a place that wakes so many seconds after the limit was filled again.
const hushOf = (turn: vec4, wait: number): number => turn.x * (turn.y > 9 ? 1 : 1 - smoothstep(wait, wait + 1.3, turn.y))
// The rush after that: it swells, holds and dies away within seven seconds.
const rushOf = (age: number): number => smoothstep(0.6, 1.8, age) * smoothstep(7, 4, age)
// The app says where the message box is, not what stands beside it. The box is centered in what is free, so its place tells the
// sidebar less the pane: a sidebar alone, or a pane alone, but not both, for they cancel out. So what each takes is remembered,
// and a move of the box is put down to the one that explains it. In doubt the free part is taken for smaller than it is: then an
// instrument is smaller than it might be, but never lies under a panel.
const SIDEBAR = 290
const panelsAt = (off: number, box: number): vec2 => {
  const side = SIDEBAR * min(box / 768, 1)
  // A sidebar is never so narrow: then a pane takes away what is missing. One left of the middle leaves the sidebar unknown.
  return abs(off) < 8 ? vec2(max(off, 0), max(-1 * off, 0)) : off > 0.62 * side ? vec2(off, 0) : vec2(max(side, off), max(side, off) - off)
}
const panels = (): vec4 => {
  const was = PULSE.at(vec2(9, 0))
  const seen = PULSE.at(vec2(10, 0))
  const box = (composer.z - composer.x) * size.x
  const off = (composer.x + composer.z - 1) * size.x
  if (box <= 0.06 * size.x) {
    const side = size.x > 1000 ? SIDEBAR : 0
    return first || was.z < 1 ? vec4(side, 0, 0, side) : was
  }
  const rest = abs(off - seen.x) + abs(box - seen.z) > 1 ? 0 : seen.y
  const plain = panelsAt(off, box)
  const most = max(0.5 * (size.x - box + off), 0)
  const d = off - was.x + was.y
  let now = vec2(was.xy)
  if (first || was.z < 1) {
    now = vec2(plain)
  } else if (fresh) {
    // A new window size: the panels keep theirs. A very large window is drawn in larger points, and the box tells how much larger.
    const k = box / was.z
    now = vec2(abs(d) < 6 ? was.xy : abs(off - (was.x - was.y) * k) < 6 ? vec2(was.xy * k) : plain)
  } else if (abs(d) > 2 && rest < 0.3) {
    // Until the box has come to rest, only what makes the free part smaller counts.
    return vec4(was.xyz, min(was.x + max(d, 0), most))
  } else if (abs(d) > 2) {
    // A box that grew or shrank tells whether room was won or lost. One at its full width does not. Then what takes back just what
    // one of them took is that one shut; a shift as wide as a sidebar is a sidebar that opens, a small one a sidebar pulled wider.
    const side = SIDEBAR * min(box / 768, 1)
    const isSide = box > was.z + 2 ? d < 0 : box < was.z - 2 ? d > 0 : d < 0 ? was.x > 8 && abs(was.x + d) < 3
      : was.y < 8 || abs(was.y - d) > 3 && (was.x < 8 ? d > 0.62 * side : d < 0.5 * side)
    now = vec2(isSide ? vec2(was.x + d, was.y) : vec2(was.x, was.y - d))
  }
  const isFull = fresh || box > seen.w - 4
  if (min(now.x, now.y) < 8 || isFull && abs(off) < 3) {
    now = vec2(max(off, 0), max(-1 * off, 0))
  }
  // A box that is not at its full width fills what is free.
  const left = isFull || abs(now.x - most) < 60 ? min(now.x, most) : most
  return vec4(left, max(left - off, 0), abs(d) > 2 || rest > 0.3 || was.z < 1 ? box : was.z, left)
}
const PULSE: Buffer = buffer({ size: [11, 1], float: 32 }, (p: Pixel): vec4 => {
  const was = PULSE.at(p.cell)
  const turn = PULSE.at(vec2(2, 0))
  if (p.cell.x > 9.5) {
    const box = vec2((composer.x + composer.z - 1) * size.x, (composer.z - composer.x) * size.x)
    return vec4(box.x, first || abs(box.x - was.x) + abs(box.y - was.z) > 1 ? 0 : min(was.y + dt, 9), box.y, first || fresh ? box.y : max(was.w, box.y))
  }
  if (p.cell.x > 8.5) {
    return panels()
  }
  if (p.cell.x > 7.5) {
    let at = vec2(was.xy)
    let here = 0
    for (const f of pointers) {
      if (f.gone <= 0) {
        at = vec2(f.at)
        here = 1
      }
    }
    const glide = first || was.z < 0.02 ? 1 : 1 - exp(-9 * dt)
    return vec4(mix(was.xy, at, vec2(glide)), first ? 0 : clamp(was.z + (here > 0.5 ? dt / 0.4 : -1 * dt / 1.2), 0, 1), 1)
  }
  if (p.cell.x > 4.5) {
    // A new press takes the place of the oldest.
    const ages = vec3(PULSE.at(vec2(5, 0)).z, PULSE.at(vec2(6, 0)).z, PULSE.at(vec2(7, 0)).z)
    const oldest = ages.x >= ages.y && ages.x >= ages.z ? 5 : ages.y >= ages.z ? 6 : 7
    let kept = vec4(was.xy, first ? 99 : min(was.z + dt, 99), 1)
    for (const f of pointers) {
      if (f.down > 0.5 && f.over < 0.5 && f.age <= 0 && abs(floor(p.cell.x) - oldest) < 0.5) {
        kept = vec4(f.at, 0, 1)
      }
    }
    return kept
  }
  if (p.cell.x > 3.5) {
    const key = PULSE.at(vec2(1, 0)).x + 3.7 * PULSE.at(vec2(1, 0)).y + 5.3 * PULSE.at(vec2(1, 0)).w + 7.1 * size.x + 13.3 * size.y
    // The app lets every number glide to its new value. On its way from 3 to 1 the turn passes 2, which it never was.
    const near = floor(live.pack + 0.5)
    const isThere = first || abs(live.pack - near) < 0.12 && abs(live.pack - was.z) < 0.6 * dt + 0.001
    return vec4(key, first || abs(key - was.x) > 0.01 ? 1 : 0, live.pack, isThere ? near : was.w)
  }
  if (p.cell.x > 2.5) {
    // A limit that is filled again stays full until its scene has begun to wake.
    const step = 45 * dt
    const isMoving = abs(live.pack - PULSE.at(vec2(4, 0)).w) > 0.03
    const x = first || was.x < 0 || live.ctx < 0 ? live.ctx : isMoving || live.pack > 0.5 && live.pack < 1.5 ? was.x : was.x + clamp(live.ctx - was.x, -step, step)
    const y = first || was.y < 0 || live.five < 0 ? live.five : isMoving || live.pack > 2.5 && (turn.y < 1.6 || turn.y > 14) ? was.y : was.y + clamp(live.five - was.y, -step, step)
    return vec4(x, y, first ? 0 : was.z + dt * (1.6 * rushOf(turn.y) - hushOf(turn, 0)), 1)
  }
  if (p.cell.x > 1.5) {
    const pack = first ? live.pack : PULSE.at(vec2(4, 0)).w
    const isPacking = pack > 0.5 && pack < 1.5
    const isSpent = pack > 1.5 && pack < 2.5
    const isNew = pack > 2.5
    if (first) {
      return vec4(isSpent ? 1 : 0, isNew ? 0 : 99, isPacking ? 1 : 0, isPacking ? -1 : 99)
    }
    const age = isNew && was.y > 14 ? 0 : min(was.y + dt, 99)
    return vec4(
      isSpent ? min(was.x + dt / 4, 1) : age < 9 ? was.x : isNew || was.y < 9 ? 0 : max(was.x - dt / 2, 0),
      isSpent ? 99 : age,
      clamp(was.z + (isPacking ? dt / 0.8 : -1 * dt / 1.1), 0, 1),
      isPacking ? -1 : was.w < 0 ? 0 : min(was.w + dt, 99),
    )
  }
  if (p.cell.x > 0.5) {
    const isKnown = composer.z - composer.x > 0.06
    const side = size.x > 1000 ? SIDEBAR : 0
    const half = min(385, (size.x - side) * 0.36)
    const guess = vec2(0.5 * (size.x + side) - half, 0.5 * (size.x + side) + half)
    const goal = isKnown ? vec2(composer.xz * size.x) : was.z > 0.5 && !fresh ? vec2(was.xy) : guess
    const ease = first || fresh || was.z < 0.5 ? 1 : 1 - exp(-7 * dt)
    return vec4(mix(was.xy, goal, vec2(ease)), isKnown || was.z > 0.5 && !fresh ? 1 : 0, mix(was.w, panels().w, ease))
  }
  // Nobody sets out while a limit is used up; once it is filled again somebody does at once.
  const isDone = was.x > 0.5 && busy() <= 0.5 && was.z > voyage() || turn.y > 2.4 && turn.y < 3 && was.z > voyage() ? 1 : 0
  const isOff = turn.x < 0.5 && (isDone > 0.5 || was.z > voyage() + REST) ? 1 : 0
  return first ? vec4(0, 0, 4, 1) : vec4(busy(), was.y + dt * (1.5 * busy() * (1 - turn.x) + 2 * turn.z + 5 * rushOf(turn.y) - hushOf(turn, 0)), isOff > 0.5 ? 0 : was.z + dt * (1 + 2.5 * rushOf(turn.y)), isOff > 0.5 ? 3 - was.w : was.w)
})
const clocks = (): vec4 => PULSE.at(vec2(0, 0))
const turns = (): vec4 => PULSE.at(vec2(2, 0))
const levels = (): vec4 => PULSE.at(vec2(3, 0))
const levelOf = (side: number): number => (side > 0.5 ? levels().y : levels().x)
// A press by its number, 0 to 2, and the company a pointer has: where, how old or how far come out.
const press = (i: number): vec4 => PULSE.at(vec2(5 + i, 0))
const guest = (): vec4 => PULSE.at(vec2(8, 0))
const wind = (): number => time + levels().z
const hushAt = (wait: number): number => hushOf(turns(), wait)
// What stands in the picture, after a used-up limit has let the night fall. Where keep is 1, lamps and lit windows go on burning.
const afterDark = (c: vec4, wait: number, keep: number): vec4 =>
  vec4(moonlight(c.rgb, hushAt(wait) * (1 - keep * smoothstep(0.6, 0.85, c.x) * smoothstep(1.4, 1.8, c.x / max(c.z, 0.05)))), c.w)
// How near a pointer is: 1 at it, fading over so many points.
const nearAt = (at: vec2, reach: number): number => {
  let near = 0
  for (const f of pointers) {
    near = max(near, exp(-dot(vec2(at - f.at), vec2(at - f.at)) / (reach * reach)) * smoothstep(0.6, 0, f.gone))
  }
  return near
}
// What hardly moves is worked out in turns: a tile of 32 pixels is drawn anew every fourth frame, and keeps its picture until then.
// Whether a place is due now. Near a pointer, and while something great happens, it always is.
const isDue = (cell: vec2, at: vec2): boolean => {
  const turn = turns()
  return first || mod(floor(cell.x / 32) + 3 * floor(cell.y / 32) + frame, 4) < 0.5 || PULSE.at(vec2(4, 0)).y > 0.5
    || turn.x > 0 && turn.x < 1 || turn.y < 10 || turn.z > 0 || turn.w > -0.5 && turn.w < 5 || nearAt(at, 130) > 0.002
}
// Kept as square roots, with a grain under one step, so that eight bits hold the dark without bands.
const keep = (color: vec3, pixel: vec2, more: number): vec4 => vec4(sqrt(max(color * 0.5, vec3(0))) + (hash(pixel) - 0.5) / 255, more)
const packing = (): number => turns().z
// The instrument of a used-up limit cools from red to moonlight, and waits.
const moonlit = (side: number, hue: vec3): vec3 => vec3(mix(hue, vec3(0.62, 0.76, 1), 0.86 * hushAt(0.4) * side))
// A crest of light that passes a place so many seconds after the limit was filled again, and one after compacting is done.
const crestAt = (wait: number): number => exp(-sq((turns().y - wait - 0.7) / 0.5))
const doneAt = (wait: number): number => (turns().w < 0 ? 0 : exp(-sq((turns().w - wait) / 0.3)))
// The light that runs round it, as strong as it is at u.
const lapAt = (u: number): number => 0.4 + 1.1 * exp(-5 * fract(time * 0.42 - u))
const column = (): vec2 => PULSE.at(vec2(1, 0)).xy
// The room around the column: the free part's left and right edge, its middle, and how far the margins are wide enough to use, 0 to 1.
const room = (): vec4 => {
  const c = PULSE.at(vec2(1, 0))
  const high = c.x + c.y - c.w
  return vec4(c.w, high, 0.5 * (c.x + c.y), smoothstep(190, 270, min(c.x - c.w, high - c.y)))
}
// The great lying eight that small things in the sky gather on while the conversation is compacted; u runs round it once.
const knot = (u: number): vec2 => {
  const r = room()
  const c = column()
  const a = u * 2 * PI
  const d = 1 + sin(a) * sin(a)
  const wide = min(0.3 * (c.y - c.x), 0.21 * size.y)
  return vec2(0.5 * (c.x + c.y) + wide * cos(a) / d, size.y * mix(0.6, 0.72, r.w) + 1.15 * wide * sin(a) * cos(a) / d)
}
// One instrument: its left end, its right end, the height of its hem, and how wide the window lets it be, 0 to 1.
// In a narrow window both share the top of the pane; as it is stretched they glide out into the margins and grow.
const gauge = (isRight: boolean): vec4 => {
  const c = column()
  const r = room()
  const wide = isRight ? vec2(c.y + 30, r.y - 34) : vec2(r.x + 34, c.x - 30)
  const slim = isRight ? vec2(r.z + 22, r.y - 26) : vec2(r.x + 26, r.z - 22)
  const mid = 0.5 * (wide.x + wide.y)
  const span = wide.y - wide.x
  const half = min(0.5 * span, 230 + 70 * smoothstep(520, 1100, span))
  const x = vec2(mix(slim, vec2(mid - half, mid + half), r.w))
  return vec4(x.x, x.y, size.y * mix(0.885, 0.815, r.w), r.w)
}
// The hem of an instrument at u (0 to 1 along it), in points above its height.
const hem = (u: number, side: number, t: number): number =>
  size.y * (0.016 * sin(u * 5.2 + side * 2.6 + t * 0.21) + 0.008 * sin(u * 11.3 - t * 0.33 + side) + 0.012 * (u - 0.5) * (side * 2 - 1)) * SWAY
// Where a place lies on the instrument of its half of the pane: along it 0 to 1, up from its hem in points, its level, its side.
const hang = (at: vec2, t: number): vec4 => {
  const isRight = at.x > room().z
  const side = isRight ? 1 : 0
  const g = gauge(isRight)
  const u = (at.x - g.x) / max(g.y - g.x, 1)
  return vec4(u, at.y - g.z - hem(u, side, t), levelOf(side), side)
}
// How a pointer near an instrument, or the ring a press sends out, stirs it at a place: 0 to 1.
const stirAt = (at: vec2): number => {
  let stir = 0
  for (const f of pointers) {
    const near = exp(-sq((at.x - f.at.x) / 90)) * smoothstep(0.55 * size.y, 0.68 * size.y, f.at.y) * smoothstep(0.5, 0, f.gone)
    const ring = f.down * exp(-sq((length(vec2(at - f.at)) - f.age * 620) / 46)) * smoothstep(1.1, 0, f.age)
    stir = max(stir, max(near, ring))
  }
  return stir
}
// How far an instrument is lit at u, with a soft end: 0 or 1.
const litAt = (u: number, level: number): number =>
  smoothstep(level * 0.01 + 0.004, level * 0.01 - 0.006, u) * smoothstep(-0.012, 0.004, u) * (level > -1 ? 1 : 0)

// How high the horizon stands, as a share of the window.
const HORIZON = 0.31

// ---- the sleigh ---------------------------------------------------------------------------------------------------

// Twelve strokes of a reindeer, then twelve of the sleigh: x0, y0, x1, y1 in hundredths, with ten times the stroke's
// half width in the thousands of x0.
const FIGURES = table([
  [85026, 45, 60, 48], [50062, 50, 75, 70], [40076, 72, 89, 67], [13073, 76, 67, 95],
  [11070, 86, 79, 97], [24060, 42, 77, 31], [18077, 31, 90, 36], [22057, 42, 70, 23],
  [26028, 43, 12, 29], [18012, 29, 0, 33], [22031, 41, 16, 17], [18022, 48, 15, 55],
  [100022, 36, 92, 36], [50018, 42, 8, 74], [40092, 40, 112, 62], [17006, 14, 112, 14],
  [17112, 14, 126, 28], [14030, 14, 30, 30], [14084, 14, 84, 30], [130056, 50, 58, 72],
  [80061, 91, 61, 92], [35059, 99, 47, 106], [170030, 60, 32, 66], [40062, 68, 84, 66],
])
// How far a place is from the team's outline; q is in hundredths, from the sleigh's foot.
const team = (q: vec2, dot1: number): number => {
  let d = 99
  // Four deer, each a stride out of step with the next.
  const n = clamp(floor((q.x - 150) / 118), 0, 3)
  const at = vec2(q.x - 168 - n * 118, q.y - 10 - 4 * sin(time * 3.2 - n * 1.9))
  for (let i = 0; i < 12; i++) {
    const a = FIGURES.at(i)
    const b = FIGURES.at(i + 12)
    d = min(d, toLine(at, vec2(mod(a.x, 1000), a.y), a.zw) - floor(a.x / 1000) * 0.1)
    d = min(d, toLine(vec2(q - vec2(8, 4)), vec2(mod(b.x, 1000), b.y), b.zw) - floor(b.x / 1000) * 0.1)
  }
  return min(d, max(toLine(q, vec2(118, 62), vec2(590, 62)) - max(dot1 * 0.5 - 1.6, 0.8), 118 - q.x))
}

// ---- the mountains ------------------------------------------------------------------------------------------------

const ridges = (p: vec2, detail: number): number => {
  let q = vec2(p * 0.115 + vec2(3.7, 1.9))
  let sum = 0
  let gain = 1
  let carry = 1
  for (let i = 0; i < 8; i++) {
    if (i < detail) {
      const n = 1 - abs(2 * noise(q) - 1)
      const r = n * n * carry
      sum += r * gain
      carry = clamp(r * 2.1, 0, 1)
      gain *= 0.47
      q = vec2(turn2(q, 0.65) * 2.07)
    }
  }
  const shore = smoothstep(13, 27, p.y + 5 * noise(vec2(p.x * 0.21, 2)))
  const valley = mix(0.42, 1, smoothstep(1, 17, abs(p.x + 1.5)))
  return sum * shore * valley * 5.6 - 0.12
}
// The panorama does not depend on the window, so stretching the window never marches it again. It is twice as long as
// a sheet may be, so its left half lies under its right half.
const PAN = 1.95
const PEAK = 0.44
const NEAR = 12
const DEEP = 46
// The heights along every line of sight, from near to far, so that the march below only has to look them up.
const HEIGHT: Buffer = buffer({ size: [1024, 768], float: 16, once: true }, (p: Pixel): vec4 => {
  const t = NEAR + DEEP * fract(p.uv.y * 2)
  return vec4(ridges(vec2((floor(p.uv.y * 2) + p.uv.x - 1) * PAN * t, t), 7), 0, 0, 1)
})
const LAND: Buffer = buffer({ size: [1280, 640], float: 16, once: true }, (p: Pixel): vec4 => {
  const up = fract(p.uv.y * 2) * PEAK
  const half = floor(p.uv.y * 2)
  const across = (half + p.uv.x - 1) * PAN
  let was = -1
  let hit = -1
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 60; i++) {
      if (hit < 0) {
        const k = (j * 60 + i + 0.5) / 180
        const over = HEIGHT.sample(vec2(p.uv.x, (half + clamp(k, 0.002, 0.998)) * 0.5), 0).x - 0.9 - up * (NEAR + DEEP * k)
        if (over > 0) {
          hit = k - over / max(over - was, 0.0001) / 180
        }
        was = over
      }
    }
  }
  if (hit < 0) {
    return vec4(0, 1, 0, 0)
  }
  const t = NEAR + DEEP * hit
  const at = vec2(across * t, t)
  const e = 0.03 + t * 0.0012
  const h = ridges(at, 8)
  const n = normalize(vec3(h - ridges(vec2(at + vec2(e, 0)), 8), e, h - ridges(vec2(at + vec2(0, e)), 8)))
  return vec4(n.x, n.y, t, h)
})
const landAt = (across: number, up: number): vec4 => {
  const s = clamp(across / PAN + 1, 0, 1.9999)
  const v = clamp(up / PEAK, 0.002, 1)
  return v > 0.997 ? vec4(0, 1, 0, 0) : LAND.sample(vec2(clamp(fract(s), 0.0005, 0.9995), (floor(s) + v) * 0.5), 0)
}

// ---- the camp -----------------------------------------------------------------------------------------------------

const box3 = (p: vec3, b: vec3): number => {
  const q = vec3(abs(p) - b)
  return length(max(q, vec3(0))) + min(max(q.x, max(q.y, q.z)), 0)
}
const melt = (a: number, b: number, k: number): number => {
  const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1)
  return mix(b, a, h) - k * h * (1 - h)
}
// Materials: 0 snow, 1 logs, 2 needles, 3 the Christmas tree, 4 candy cane, 5 sign, 6 lantern, 7 star.
const ground = (p: vec2): number => {
  const r = length(vec2(p.x * 0.8, p.y - 0.5))
  return 0.36 * noise(vec2(p * 0.55 + 4)) + 0.02 * sin(p.x * 2.3 + p.y) * sin(p.y * 2.9) - 0.022 * sq(max(r - 3.4, 0))
}
const cabin = (p: vec3): vec2 => {
  const roof = abs(p.z) * 0.64 + (p.y - 2.72) * 0.768
  const wall = max(box3(vec3(p - vec3(0, 1.2, 0)), vec3(1.7, 1.5, 1.15)), roof + 0.16)
  const eave = 0.03 * sin(p.x * 5.1) + 0.02 * sin(p.x * 11.7 + 1)
  const cap = max(max(roof - 0.12, -(roof + 0.16)), max(abs(p.x) - 1.98, 1.5 + eave - p.y)) - 0.05
  const stack = box3(vec3(p - vec3(0.95, 2.6, -0.42)), vec3(0.2, 0.62, 0.2))
  const hat = box3(vec3(p - vec3(0.95, 3.27, -0.42)), vec3(0.2, 0.05, 0.2)) - 0.07
  const solid = min(wall, stack)
  const snow = min(cap, hat)
  return solid < snow ? vec2(solid, 1) : vec2(snow, 0)
}
// The spruces: x, z, height and reach, then how deep each stands. The first is the Christmas tree; the last four are
// the grove's.
const TREES = table([
  [-3.15, -1.5, 3.5, 1.15], [-2.1, 2.6, 4.6, 1.3], [-3.45, 1.7, 3.3, 0.95], [1.5, 3.4, 5.2, 1.4], [4.65, -0.1, 2.7, 0.8],
  [-0.9, 0.6, 6.3, 1.5], [0.95, -0.2, 4.4, 1.2], [-2.2, -0.7, 3.3, 1], [2.15, 0.9, 2.6, 0.8],
])
// Where a place is on its spruce: across from the trunk, which tier of boughs, and how far down that bough's fall.
const bough = (p: vec3, tree: vec4): vec4 => {
  const q = vec2(p.x - tree.x, p.z - tree.y)
  const a = atan(q.y, q.x)
  const far = length(q)
  const ragged = noise(vec2(a * 2.7 + 9, p.y * 2.3 + tree.z * 7))
  const k = clamp(p.y / tree.z, 0, 1) * tree.z * 2.5 + 0.75 * ragged + 0.5 * far
  return vec4(far, floor(k), 1 - fract(k), ragged)
}
const spruce = (p: vec3, tree: vec4): number => {
  const b = bough(p, tree)
  const v = clamp(p.y / tree.z, 0, 1)
  const needles = 0.022 * sin(b.y * 2.3 + (p.x - tree.x) * 31 + p.y * 4) * sin((p.z - tree.y) * 27 + b.w * 9)
  const wide = tree.w * pow(1.015 - v, 0.86) * (0.5 + 0.34 * b.z + 0.36 * b.w) + needles + 0.012
  return max((b.x - wide) * 0.5, max(p.y - tree.z, 0.12 - p.y))
}
const near2 = (a: vec2, b: vec2): vec2 => (a.x < b.x ? a : b)
const TREE = vec3(-3.15, 0, -1.5)
const camp = (p: vec3): vec2 => {
  let r = cabin(p)
  const hut = cabin(vec3(vec3(p - vec3(3.9, 0.05, 2.1)) / 0.66))
  r = near2(r, vec2(hut.x * 0.66, hut.y))
  r = near2(r, vec2(length(vec3(p - TREE - vec3(0, 3.6, 0))) - 0.11, 7))
  const pole = vec3(p - vec3(2.35, 0, -2.1))
  r = near2(r, vec2(max(length(pole.xz) - 0.075, abs(pole.y - 1) - 1.15), 4))
  r = near2(r, vec2(length(vec3(pole - vec3(0, 2.27, 0))) - 0.17, 4))
  r = near2(r, vec2(box3(vec3(pole - vec3(0.06, 1.62, -0.1)), vec3(0.74, 0.17, 0.03)), 5))
  const post = vec3(p - vec3(-1.15, 0, -2.7))
  r = near2(r, vec2(max(length(post.xz) - 0.035, abs(post.y - 0.6) - 0.62), 1))
  return near2(r, vec2(box3(vec3(post - vec3(0, 1.32, 0)), vec3(0.1, 0.13, 0.1)), 6))
}
// The sheet: the camp fills its left 1000 texels, 100 to a unit; the grove its right 500, 80 to a unit.
const SHEET_W = 1500
const SHEET_H = 760
const EYE = normalize(vec3(0.42, -0.17, 0.89))
const SIDE = normalize(vec3(0.89, 0, -0.42))
const place = (uv: vec2): vec3 => {
  const isCamp = uv.x * SHEET_W < 1000 ? 1 : 0
  const a = isCamp > 0.5 ? (uv.x * SHEET_W - 480) / 100 : (uv.x * SHEET_W - 1250) / 80
  const b = isCamp > 0.5 ? uv.y * SHEET_H / 100 - 1.9 : uv.y * SHEET_H / 80 - 2
  const up = vec3(EYE.y * SIDE.z, EYE.x * SIDE.z * -1 + EYE.z * SIDE.x, -1 * EYE.y * SIDE.x)
  return vec3(SIDE * a + up * b - EYE * 12 + vec3(0, 0.2, 0))
}
// Everything that stands at the camp, or in the grove: how far, and what it is made of.
const world = (p: vec3, isCamp: boolean): vec2 => {
  let r = vec2(p.y - ground(p.xz), 0)
  if (isCamp) {
    r = near2(r, camp(p))
  }
  for (let i = 0; i < 5; i++) {
    if (isCamp || i > 0.5) {
      const d = spruce(p, TREES.at(isCamp ? i : i + 4))
      r = near2(r, vec2(d, isCamp && i < 0.5 ? 3 : 2))
    }
  }
  return r
}
// What a ray through the sheet meets, once for both kinds of light: which way it faces, across and up, how far past the
// middle it is, and its material. A half on the material says it faces away along z; -1 is nothing.
const SHAPE: Buffer = buffer({ size: [750, 380], float: 16, filter: 'nearest', once: true }, (p: Pixel): vec4 => {
  const from = place(p.uv)
  const isCamp = p.uv.x * SHEET_W < 1000
  let t = 5
  let what = -1
  for (let i = 0; i < 60; i++) {
    const w = world(vec3(from + EYE * t), isCamp)
    if (w.x < 0.005) {
      what = w.y
      break
    }
    t += w.x * 0.95
    if (t > 26) {
      break
    }
  }
  if (what < -0.5) {
    return vec4(0, 1, 9, -1)
  }
  // The way it faces, felt at the corners of a small tetrahedron.
  let n = vec3(0)
  for (let i = 0; i < 4; i++) {
    const e = vec3(i > 0.5 && i < 2.5 ? -1 : 1, i > 1.5 ? 1 : -1, i > 0.5 && i < 1.5 || i > 2.5 ? 1 : -1)
    n = vec3(n + e * world(vec3(from + EYE * t + e * 0.012), isCamp).x)
  }
  n = normalize(n)
  return vec4(n.x, n.y, t - 12, what + (n.z > 0 ? 0.5 : 0))
})
const met = (p: vec2): vec4 => SHAPE.at(vec2(floor(p)))
const turned = (m: vec4): vec3 => vec3(m.x, m.y, sqrt(max(1 - m.x * m.x - m.y * m.y, 0)) * (fract(m.w) > 0.25 && m.w > 0 ? 1 : -1))
const SNOW = vec3(0.86, 0.9, 0.97)
// How much of a place the snow has: level faces, and the shoulders of the boughs, whose tips stay bare.
const isSnowed = (m: number, n: vec3, p: vec3): number => {
  if (m < 0.5) return 1
  if (m > 1.5 && m < 3.5) {
    let tree = TREES.at(0)
    let least = 99
    for (let i = 0; i < 9; i++) {
      const c = TREES.at(i)
      const d = length(vec2(p.x - c.x, p.z - c.y)) / c.w
      if (d < least) {
        least = d
        tree = c
      }
    }
    const b = bough(p, tree)
    const patch = noise(vec2(atan(p.z - tree.y, p.x - tree.x) * 2.1 + b.y * 5.3, b.y * 1.7))
    return 0.9 * smoothstep(0.98, 0.52, b.z + 0.22 * noise(vec2(p.x * 21 + p.z * 17, p.y * 3))) * smoothstep(0.22, 0.5, patch) * smoothstep(-0.1, 0.3, n.y)
  }
  return m < 1.5 ? smoothstep(0.6, 0.9, n.y) : m < 5.5 ? smoothstep(0.5, 0.8, n.y) : 0
}
const skin = (m: number, p: vec3): vec3 => {
  if (m < 0.5) return SNOW
  if (m < 1.5) return vec3(vec3(0.17, 0.095, 0.055) * (0.55 + 0.6 * abs(sin(p.y * 13))))
  if (m < 2.5) return vec3(0.022, 0.06, 0.055)
  if (m < 3.5) return vec3(0.03, 0.1, 0.065)
  if (m < 4.5) return p.y > 2.15 || fract(p.y * 2.2 + atan(p.z + 2.1, p.x - 2.35) / (2 * PI)) < 0.5 ? vec3(0.62, 0.035, 0.05) : vec3(0.85, 0.85, 0.87)
  return vec3(0.24, 0.14, 0.08)
}
const cover = (y: number, m: number, uv: vec2): number => {
  const x = uv.x * SHEET_W
  const side = x < 1000 ? smoothstep(0, 210, x) * smoothstep(1000, 830, x) : smoothstep(1000, 1150, x) * smoothstep(1500, 1350, x)
  return m < 0 ? 0 : (m < 1 && y < 1.1 ? side : 1) * smoothstep(0.02, 0.2, uv.y)
}
const CAMP: Buffer = buffer({ size: [750, 380], float: 16, once: true, filter: 'mipmap' }, (p: Pixel): vec4 => {
  const m = met(p.pixel)
  if (m.w < 0) {
    return vec4(0)
  }
  const isCamp = p.uv.x * SHEET_W < 1000
  const n = turned(m)
  const q = vec3(place(p.uv) + EYE * (m.z + 12))
  // How much sky a place sees, by feeling a few steps out along its normal.
  let shut = 0
  for (let i = 1; i < 5; i++) {
    shut += max(i * 0.16 - world(vec3(q + n * (i * 0.16)), isCamp).x, 0) / i
  }
  const open = clamp(1 - 1.5 * shut, 0.12, 1)
  const color = vec3(mix(skin(floor(m.w), q), SNOW, isSnowed(floor(m.w), n, q)))
  const light = open * (m.w < 1 && q.y < 1.1 ? 0.68 : 1) * (0.3 + 0.5 * max(n.y, 0) + 0.28 * max(dot(n, vec3(-0.55, 0.45, -0.7)), 0))
  // An outline a texel wide, so that no edge shows steps.
  let edge = 0
  for (let i = 0; i < 4; i++) {
    edge += met(vec2(p.pixel + vec2(i < 0.5 ? 1 : i < 1.5 ? -1 : 0, i > 2.5 ? 1 : i > 1.5 ? -1 : 0))).w < 0 ? 0 : 0.25
  }
  const a = cover(q.y, m.w, p.uv) * (0.25 + 0.75 * edge)
  return vec4(color * light * a, a)
})
// How a lamp at l, reaching r, lights a place.
const lamp = (p: vec3, n: vec3, l: vec3, r: number): number => {
  const d = vec3(l - p)
  const q = dot(d, d)
  return max(dot(n, d) / sqrt(q + 0.01) * 0.8 + 0.2, 0) / (1 + q * r)
}
// A window's panes: 1 on the glass, 0 on its frame.
const pane = (q: vec2, half: vec2): number => {
  const a = vec2(abs(q))
  return a.x < half.x && a.y < half.y && a.x > 0.028 && abs(q.y - 0.08) > 0.024 ? 1 : 0
}
const LAMPS: Buffer = buffer({ size: [750, 380], float: 16, once: true, filter: 'mipmap' }, (p: Pixel): vec4 => {
  const m = met(p.pixel)
  if (m.w < 0 || p.uv.x * SHEET_W >= 1000) {
    return vec4(0)
  }
  const q = vec3(place(p.uv) + EYE * (m.z + 12))
  const n = turned(m)
  const kind = floor(m.w)
  const color = vec3(mix(skin(kind, q), SNOW, isSnowed(kind, n, q)))
  const candle = vec3(1, 0.5, 0.17)
  let warm = vec3(candle * (1.5 * lamp(q, n, vec3(-0.9, 0.9, -1.9), 1.1) + 1.5 * lamp(q, n, vec3(0.9, 0.9, -1.9), 1.1) + 1 * lamp(q, n, vec3(-2.4, 1, 0.1), 1.3)))
  warm = vec3(warm + candle * 2.1 * lamp(q, n, vec3(-1.15, 1.32, -2.7), 2.2) + vec3(1, 0.62, 0.32) * 0.9 * lamp(q, n, vec3(-3.15, 1.2, -2.9), 0.9))
  warm = vec3(warm + candle * 0.8 * lamp(q, n, vec3(3.3, 0.7, 0.8), 1.6))
  let glow = vec3(color * warm)
  let bulb = 0
  if (kind > 0.5 && kind < 1.5) {
    // The big cabin's windows and door, then the little one's.
    const front = n.z < -0.7 && abs(q.z + 1.15) < 0.03 ? 1 : 0
    const gable = n.x < -0.7 && abs(q.x + 1.7) < 0.03 ? 1 : 0
    const s = vec3(vec3(q - vec3(3.9, 0.05, 2.1)) / 0.66)
    const small = n.z < -0.7 && abs(s.z + 1.15) < 0.04 ? 1 : 0
    const lit = max(
      front * max(pane(vec2(abs(q.x) - 1.02, q.y - 0.98), vec2(0.3, 0.34)), pane(vec2(q.x, q.y - 1.02), vec2(0.13, 0.12))),
      max(gable * max(pane(vec2(q.z, q.y - 0.98), vec2(0.34, 0.34)), pane(vec2(q.z, q.y - 1.98), vec2(0.17, 0.17))),
        small * pane(vec2(abs(s.x) - 0.95, s.y - 0.98), vec2(0.32, 0.34))),
    )
    const door = front * (abs(q.x) < 0.27 && q.y < 1.25 ? 1 : 0)
    glow = vec3(mix(glow, vec3(0.3, 0.03, 0.03), door * 0.8))
    glow = vec3(glow + vec3(3.4, 1.55, 0.42) * lit * (0.75 + 0.5 * noise(vec2(q.x * 5 + q.z * 5, q.y * 6))))
  }
  if (kind > 2.5 && kind < 3.5) {
    // Bulbs on the tree: one in each cell of a net wound round it, in four colors.
    const h = (q.y - TREE.y) / 3.5
    const a = atan(q.z - TREE.z, q.x - TREE.x) / (2 * PI)
    const net = vec2(a * mix(17, 5, h) + h * 3, h * 11)
    const i = vec2(floor(net))
    const d = length(vec2(vec2(fract(net) - 0.5 - (vec2(hash(i), hash(vec2(i + 9))) - 0.5) * 0.35) * vec2(1, 1.1)))
    const pick = hash(vec2(i + 31))
    const tint = pick < 0.4 ? vec3(1, 0.62, 0.22) : pick < 0.62 ? vec3(1, 0.12, 0.1) : pick < 0.82 ? vec3(0.25, 0.75, 1) : vec3(0.95, 0.9, 0.8)
    glow = vec3(glow * 0.8 + tint * (5 * smoothstep(0.24, 0.1, d) + 0.35 * exp(-7 * d)))
    bulb = smoothstep(0.4, 0.1, d) * (0.2 + 0.8 * pick)
  }
  if (kind > 5.5) {
    glow = kind > 6.5 ? vec3(1.6, 0.75, 0.16) : vec3(4.2, 2, 0.6)
  }
  return vec4(glow * cover(q.y, m.w, p.uv), bulb)
})

// Green for the context, violet for the hours. Both burn to red as they run out, as the aurora does in a storm.
const tone = (side: number, level: number): vec3 => {
  const calm = side > 0.5 ? vec3(0.5, 0.3, 1) : vec3(0.1, 1, 0.52)
  const warm = side > 0.5 ? vec3(1, 0.25, 0.7) : vec3(0.95, 0.72, 0.16)
  const hot = vec3(1, 0.13, 0.17)
  return vec3(mix(mix(calm, warm, smoothstep(66, 78, level)), hot, smoothstep(82, 96, level)))
}

// ---- the aurora ---------------------------------------------------------------------------------------------------

// A curtain seen from under it: thin bands on a level sheet, bent by slow wind, broken into rays along their length.
const curtain = (q: vec2, t: number): number => {
  // The great folds sway about one good arrangement and never drift off, so the sky is never empty; the rays run on.
  const sway = vec3(sin(t * 0.047) + 0.6 * sin(t * 0.0291 + 1), sin(t * 0.039 + 2) + 0.6 * sin(t * 0.0233), sin(t * 0.031 + 4))
  const bend = vec2(noise(vec2(q.x * 0.55 + 1.15 + 0.3 * sway.x, q.y * 0.5)), noise(vec2(q.x * 0.9 + 7.3, q.y * 0.6 - 0.95 + 0.25 * sway.y)))
  const r = vec2(q + (bend - 0.5) * vec2(1.6, 2.6))
  const fold = 0.16 * sin(r.x * 3.1 + 2 * bend.x + t * 0.05)
  const band = 1 - abs(2 * noise(vec2(r.x * 0.16 + 3, (r.y + fold) * 0.95 - 0.66 + 0.06 * sway.z)) - 1)
  const rays = noise(vec2(r.x * 9 + t * 0.16, r.y * 0.6)) * 0.55 + noise(vec2(r.x * 23 - t * 0.21, r.y)) * 0.45
  const lit = smoothstep(0.3, 0.7, noise(vec2(q.x * 0.33 - 0.73 + 0.1 * sway.y, q.y * 0.4 + 5)))
  return (1.25 * pow(band, 36) + 0.13 * pow(band, 8)) * (0.1 + 2.6 * rays * rays * rays + 0.7 * rays * rays) * lit
}
// Where the camp stands: its foot, and the size of its unit in points.
const home = (): vec3 => {
  const col = column()
  const zone = room()
  const unit = clamp(min((zone.y - col.y) / 10.3, size.y / 17), 25, 56)
  return vec3(snap(vec2(min(mix(zone.y - 3.2 * unit, 0.5 * (col.y + zone.y) - 0.2 * unit, zone.w), zone.y - 5.05 * unit), size.y * 0.085)), unit)
}
// The North Star stands over the cabin at the North Pole, clear of the instrument's words.
const pole = (): vec2 => {
  const g = gauge(true)
  const h = home()
  return snap(vec2(min(max(h.x + 0.5 * h.z, g.x + 200), room().y - 64), size.y * mix(0.745, 0.69, g.w)))
}
// How long after a reset a place across wakes: the lights unfurl from the North Star to both sides.
const wakeAt = (x: number): number => 0.5 + 2.6 * abs(x - pole().x) / size.x
const VEIL: Buffer = buffer({ scale: 0.3, float: 16, filter: 'mipmap' }, (p: Pixel): vec4 => {
  const t = time + clocks().y
  const up = p.uv.y - HORIZON
  const was = VEIL.at(p.cell)
  if (up < 0) {
    return vec4(0)
  }
  // Tiles take turns, so that each is worked out in every second frame.
  if (!first && was.a > 0.5 && mod(floor(p.cell.x / 16) + floor(p.cell.y / 16) + frame, 2) > 0.5) {
    return was
  }
  let glow = vec3(0)
  const a = (p.uv.x - 0.5) * size.x / size.y
  // Ten level sheets, from the hem at 100 km to the red tops; each frame looks a little between them.
  const slip = fract(52.98 * fract(p.pixel.x * 0.0671 + p.pixel.y * 0.00584) + mod(frame, 55) * 0.618)
  for (let i = 0; i < 10; i++) {
    const k = (i + slip) / 10
    const reach = (1 + 0.95 * k) / (up + 0.1)
    const d = curtain(vec2(a * reach, reach), t)
    const low = vec3(mix(vec3(0.75, 0.3, 0.55), vec3(0.09, 1, 0.45), smoothstep(0, 0.1, k)))
    const mid = vec3(mix(low, vec3(0.06, 0.55, 0.75), smoothstep(0.22, 0.55, k)))
    glow = vec3(glow + mix(mid, vec3(0.5, 0.12, 0.72), smoothstep(0.45, 0.95, k)) * d * 1.79 * exp(-2.1 * k))
  }
  // A used-up limit puts the lights out. They come back brighter than they went, and burn high while the conversation is compacted.
  const wake = wakeAt(p.point.x)
  glow = vec3(glow * 0.36 * smoothstep(0.02, 0.24, up) * (1 - 0.97 * hushAt(wake)) * (1 + 1.5 * crestAt(wake) + 0.5 * rushOf(turns().y) + 0.25 * packing()))

  // The two instruments' curtains hang in front.
  const at = p.point
  const middle = room().z
  const isRight = at.x > middle
  const side = isRight ? 1 : 0
  const g = gauge(isRight)
  const level = levelOf(side)
  const u = (at.x - g.x) / max(g.y - g.x, 1)
  if (u > -0.1 && u < 1.1) {
    let y = at.y - g.z - hem(u, side, t)
    let stir = 0
    for (const f of pointers) {
      const near = exp(-sq((at.x - f.at.x) / 90)) * smoothstep(0.55 * size.y, 0.68 * size.y, f.at.y) * smoothstep(0.5, 0, f.gone)
      const ring = f.down * exp(-sq((length(vec2(at - f.at)) - f.age * 620) / 46)) * smoothstep(1.1, 0, f.age)
      stir = max(stir, max(near, ring))
    }
    const lean = u * (g.y - g.x) + 26 * (noise(vec2(u * 3 + t * 0.06, y * 0.004 + side * 9)) - 0.5)
    const ray = noise(vec2(lean * 0.05 + t * 0.1, side * 5 + t * 0.05)) * 0.55 + noise(vec2(lean * 0.16 - t * 0.17, 3 + side)) * 0.45
    const long = size.y * (0.035 + 0.13 * ray * ray + 0.03 * stir)
    const lit = smoothstep(level * 0.01 + 0.008, level * 0.01 - 0.012, u) * smoothstep(-0.035, 0.05, u) * (level > -1 ? 1 : 0)
    const rest = 0.055 * smoothstep(-0.08, 0.06, u) * smoothstep(1.08, 0.94, u)
    const body = (0.3 + 1.7 * ray * ray) * exp(-max(y, 0) / long) * smoothstep(-7, 5, y)
    const high = clamp(y / (long * 2.6), 0, 1)
    const chill = hushAt(0.4) * side
    const c = moonlit(side, tone(side, level))
    const top = vec3(mix(c, mix(side > 0.5 ? vec3(0.95, 0.2, 0.75) : vec3(0.2, 0.42, 0.95), side > 0.5 ? vec3(0.62, 0.1, 0.42) : vec3(0.7, 0.13, 0.2), smoothstep(64, 80, level) * (1 - chill)), smoothstep(0.1, 1, high)) * (1 - 0.5 * chill))
    glow = vec3(glow * mix(1, 0.4, smoothstep(-0.1, 0.05, u) * smoothstep(1.1, 0.95, u)) + top * body * (lit * (1.25 + 0.6 * busy() * ray + 0.9 * stir) + rest * (1 + 2 * stir)))
    const under = exp(-sq((y - 2) / 5)) * lit
    glow = vec3(glow + mix(c, vec3(1, 0.6, 0.8), 0.35) * under * 0.7)
  }
  // Each time it is a quarter of what shows, which smooths the slip between sheets away.
  return vec4(mix(was.rgb, glow, first || was.a < 0.5 ? 1 : 0.2256), 1)
})

// ---- everything ---------------------------------------------------------------------------------------------------

const night = (up: number): vec3 => {
  const low = vec3(mix(vec3(0.03, 0.052, 0.12), vec3(0.007, 0.021, 0.062), smoothstep(0, 0.2, up)))
  const sky = vec3(mix(low, vec3(0.0028, 0.0052, 0.021), smoothstep(0.08, 0.62, up)))
  return vec3(sky + vec3(0.17, 0.06, 0.055) * exp(-up * 17))
}
const halo = (q: vec2, x: number, y: number, r: number): number => exp(-length(vec2(q - vec2(x, y))) / r)
// One row of far firs, each as tall as it likes: 0 at the snow, 1 at the tallest tip.
const treeline = (x: number, wide: number, seed: number): number => {
  const i = floor(x / wide)
  return (0.25 + 0.75 * hash(vec2(i, seed))) * (1 - abs(2 * fract(x / wide) - 1))
}
// The aurora's light on the ground, from left to right: what hangs over a place, what hangs beside it, and all of it.
const SHED: Buffer = buffer({ size: [64, 1], float: 16 }, (p: Pixel): vec4 => {
  const over = VEIL.sample(vec2(p.uv.x, 0.8), 6).rgb
  const beside = vec3(VEIL.sample(vec2(p.uv.x - 0.13, 0.78), 6).rgb + VEIL.sample(vec2(p.uv.x + 0.13, 0.78), 6).rgb)
  const full = vec3(over * 0.3 + beside * 0.32 + VEIL.sample(vec2(0.5, 0.75), 9).rgb * 0.75)
  return vec4(full / (1 + 0.55 * dot(full, vec3(0.25, 0.62, 0.13))), 1)
})
const shedAt = (x: number): vec3 => SHED.sample(vec2(x, 0.5), 0).rgb
const onSnow = (glow: vec3): vec3 => vec3(vec3(0.022, 0.037, 0.085) + glow * 0.55)
// Everything that is soft or far: the sky, the mountains, the ice and the near bank. Its alpha is how clear the sky is.
// Kept as square roots, with a grain under one step, so that eight bits hold the dark without bands.
const BACK: Buffer = buffer({ scale: 0.5 }, (p: Pixel): vec4 => {
  const W = size.x
  const H = size.y
  const at = p.point
  const col = column()
  const zone = room()
  const glow = shedAt(p.uv.x)

  // Sky above the horizon; below it the ice, which shows the same sky upside down.
  const down = HORIZON - p.uv.y
  const isIce = down > 0 ? 1 : 0
  const far = 1 / max(down * 9 + 0.05, 0.05)
  const floe = vec2((p.uv.x - 0.5) * W / H * far * 9, far * 7)
  let uv = p.uv
  let chop = 0
  if (isIce > 0.5) {
    const wave = vec2(noise(vec2(floe * vec2(1.3, 3))) - 0.5, noise(vec2(floe * vec2(2.1, 5) + 9)) - 0.5)
    chop = wave.y
    uv = vec2(p.uv.x + wave.x * 0.014 * smoothstep(0, 0.1, down), HORIZON + down * 1.55 + wave.y * 0.05 * smoothstep(0, 0.12, down))
  }
  const up = max(uv.y - HORIZON, 0)
  let color = night(up)
  let sky = 0
  const veil = VEIL.sample(uv, isIce * 2).rgb
  if (isIce < 0.5) {
    const river = noise(vec2(at.x * 0.004 + at.y * 0.0062, at.y * 0.003 - at.x * 0.002)) * smoothstep(170, 0, abs((at.x - W * 0.5) * 0.5 - (at.y - H * 0.8) * 0.9  + 26 * sin(at.x * 0.011 + at.y * 0.004)))
    color = vec3(color + vec3(0.016, 0.019, 0.036) * river * (1 + 2.4 * hushAt(wakeAt(at.x))))
    const clear = smoothstep(0.02, 0.24, up)
    sky = clear * (0.75 + 0.5 * river)
  }
  color = vec3(color + veil / (1 + 0.3 * dot(veil, vec3(0.25, 0.62, 0.13))))

  // Mountains: snow and rock under the aurora's light, fading into cold air with distance.
  const land = landAt((uv.x - 0.5) * W / H * 1.3, up * 1.3)
  const isLand = smoothstep(10, 13, land.z)
  if (isLand > 0) {
    const n = vec3(land.x, land.y, -1 * sqrt(max(1 - land.x * land.x - land.y * land.y, 0.02)))
    const snow = smoothstep(0.3, 0.62, n.y + 0.11 * (noise(vec2(uv * vec2(W / H, 1) * 330)) - 0.5))
    const skin2 = vec3(mix(vec3(0.05, 0.062, 0.085), vec3(0.74, 0.82, 0.95), snow))
    const over = max(dot(n, vec3(-0.35, 0.72, -0.6)), 0)
    const rim = pow(max(n.x * 0.75 + 0.1, 0), 1.5)
    const lit = vec3(vec3(0.012, 0.021, 0.05) * (0.3 + 0.9 * n.y) + glow * (0.05 + 0.85 * over * over) + vec3(0.075, 0.045, 0.08) * rim)
    const air = 1 - exp(-0.0008 * land.z * land.z)
    const foot = exp(-up * 26)
    sky = sky * (1 - isLand)
    color = vec3(mix(color, mix(vec3(skin2 * lit * 1.5), vec3(vec3(0.02, 0.037, 0.085) + glow * 0.07), clamp(air * 0.7 + foot * 0.4, 0, 1)), isLand))
  }
  if (isIce > 0.5) {
    // Ice: darker than what it mirrors, dusted with drifted snow.
    const fade = smoothstep(0, 0.16, down)
    color = vec3(color * mix(0.72, 0.4, fade) + vec3(0.004, 0.012, 0.022))
    const drift = smoothstep(0.46, 0.8, noise(vec2(floe * vec2(0.4, 1.5))) + 0.24 * chop)
    color = vec3(mix(color, vec3(0.022, 0.035, 0.07) + glow * 0.2, drift * 0.75 * smoothstep(0, 0.03, down)))
    color = vec3(color + vec3(0.03, 0.045, 0.07) * exp(-down * 60))
  } else {
    // The far shore's forest.
    const wood = (0.55 + 0.45 * sin(at.x * 0.019 + 2 * sin(at.x * 0.0071)))
    const fir = max(treeline(at.x, 5.3, 2), treeline(at.x + 40, 8.7, 31) * 1.25)
    color = vec3(mix(color, vec3(0.007, 0.014, 0.028) + glow * 0.03, smoothstep(0.0012, -0.0012, up - 0.0025 - 0.017 * wood * fir)))
  }

  // The near bank, rising to both sides, clear of the message box.
  const cool = onSnow(glow)
  const rise = sq((at.x - zone.z) / max(zone.z - zone.x, 1))
  const bank = H * (0.085 + 0.06 * rise) + 14 * noise(vec2(at.x * 0.006, 2)) + 2.5 * sin(at.x * 0.017 + 1)
  const depth = (bank - at.y) / H
  if (depth > -0.01) {
    const lie = noise(vec2(at.x * 0.013, at.y * 0.04))
    const glint = hash(at) > 0.9985 ? 0.5 : 0
    const snowbank = vec3(SNOW * cool * (0.62 + 0.42 * lie + 0.3 * exp(-max(depth, 0) * 60) + glint) * mix(1, 0.42, smoothstep(0.02, 0.17, depth)))
    color = vec3(mix(color, snowbank, smoothstep(-0.0012, 0.0012, depth)))
    sky = sky * smoothstep(0.0012, -0.0012, depth)
  }

  return vec4(sqrt(max(color * 0.5, vec3(0))) + (hash(p.pixel) - 0.5) / 255, sky)
})
// The dial of the northern lights: the bright hem of a curtain, lit as far as it is full, then a row of faint marks, one for
// every five percent, and a star with four points at the tip.
const dial = (at: vec2, g: vec4, side: number, level: number, near: number, t: number, hue: vec3): vec4 => {
  const known = level > -1 ? 1 : 0
  const full = clamp(level * 0.01, 0, 1)
  const wide = max(g.y - g.x, 1)
  const u = (at.x - g.x) / wide
  const ink = vec3(mix(hue, vec3(1), 0.72))
  const y = at.y - g.z - hem(u, side, t)
  const thread = exp(-y * y / 3) * smoothstep(-0.002, 0.004, u) * (u < full ? 1 : 0) * known
  const mark = floor(u * 20 + 0.5) / 20
  const off = length(vec2((u - mark) * wide, y))
  const isQuarter = abs(fract(mark * 4 + 0.5) - 0.5) < 0.01 ? 1 : 0
  const dot20 = (off < (isQuarter > 0.5 ? 2.3 : 1.2) ? 1 : 0) * (u > -0.02 && u < 1.02 ? 1 : 0)
  const tip = vec2(at - snap(vec2(g.x + full * wide, g.z + hem(full, side, t))))
  const cross = (abs(tip.x) < 1 ? exp(-abs(tip.y) * 0.11) : 0) + (abs(tip.y) < 1 ? exp(-abs(tip.x) * 0.14) : 0)
  const flare = known * (0.92 + 0.08 * sin(time * 1.3 + side)) * smoothstep(-0.05, -0.035, u) * smoothstep(1.075, 1.06, u)
  // While it compacts, light runs back along the hem, toward its start.
  const run = side < 0.5 && packing() > 0.01 ? packing() * exp(-abs(y) / 2.5) * exp(-9 * fract(u + time * 0.55)) * (u > 0 && u < 1 ? 1 : 0) : 0
  const calls = asking() * exp(-y * y / 5) * (u > 0 && u < 1 ? 0.7 : 0)
  return vec4(ink * thread * 0.85 + vec3(0.6, 0.72, 0.9) * dot20 * (u > full ? 1 : 0.25) * (0.42 + 0.38 * isQuarter + 0.4 * near)
    + flare * (mix(hue, vec3(1), 0.55) * cross * 0.8 + vec3(1) * (abs(tip.x) + abs(tip.y) < 5 ? 1 : 0) + hue * 0.28 * exp(-length(tip) / 9))
    + mix(hue, vec3(1), 0.6) * run + hue * calls, 0)
}

// ---- from light to picture ------------------------------------------------------------------------------------------

// Develop: a soft shoulder, more depth in the middle, a dark edge.
const develop = (light: vec3, uv: vec2): vec3 => {
  const c = vec2(uv - 0.5)
  const a = vec3(pow(vec3(1 - exp(-1.5 * light * (1 - 0.54 * dot(c, c)))), vec3(0.4545)))
  const b = vec3(mix(a, a * a * (3 - 2 * a), 0.42))
  return max(mix(vec3(dot(b, vec3(0.25, 0.62, 0.13))), b, 1.1), vec3(0))
}
// The picture before it is painted: the far things here, then the near ones drawn onto it as shapes.
const PIX: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  const back = BACK.at(p.cell)
  return vec4(develop(vec3(back.rgb * back.rgb * 2), p.uv), 1)
})

// ---- the instruments ------------------------------------------------------------------------------------------------

// How large an instrument's figure is, in points.
const emOf = (g: vec4): number => mix(23, 42, g.w) * clamp((g.y - g.x) / 330, 0.8, 1.4)
// The sign that stands in for the context's figure while Claude compacts: a lying eight, two pixels thick, round which a comet
// runs and draws its tail behind it. q is in ems from its middle; the answer is its light, 0 to 1 and more at the comet's head.
// LOOP says what it is made of: 0 a thread, 1 beads, 2 a thread over a dotted line.
const endless = (q: vec2, em: number): number => {
  const go = fract(time * 0.42)
  let light = 0
  let from = vec2(0.86, 0)
  for (let k = 1; k < 41; k++) {
    const a = k / 40 * 2 * PI
    const d = 1 + sin(a) * sin(a)
    const to = vec2(0.86 * cos(a) / d, 1.02 * sin(a) * cos(a) / d)
    const off = (LOOP > 0.5 && LOOP < 1.5 ? (mod(k, 2) > 0.5 ? 9 : length(vec2(q - to)) - 0.6 / em) : toLine(q, from, to)) * em
    const age = fract(go - k / 40)
    light = max(light, (off < 2.1 ? 1 : 0) * ((LOOP > 1.5 ? 0.34 * mod(k, 2) : 0.1) + 1.05 * exp(-age * 3.6)) + (age < 0.08 ? 0.75 * exp(-off / 3) : 0))
    from = to
  }
  return light
}
// The instruments: each scene's own dial, and the words under it. INK is how many windows they may cover: 0.58 with a dial,
// 0.18 for the words alone.
const instruments = shapes({ count: 4, instances: 2, draw: 'strip', into: PIX, cover: INK }, (v: number, i: number) => {
  const g = gauge(i > 0.5)
  const wide = max(g.y - g.x, 1)
  // How near a pointer is, which brings out the finer print and the marks.
  let near = 0
  // What the figure shows: 0 the level, 1 the lying eight, 2 the time at which a used-up limit is filled again.
  const mode = i < 0.5 ? (live.pack > 0.5 && live.pack < 1.5 ? 1 : 0) : live.pack > 1.5 && live.pack < 2.5 && live.reset > -1 ? 2 : 0
  for (const f of pointers) {
    const u = (f.at.x - g.x) / wide
    near = max(near, smoothstep(-0.15, 0, u) * smoothstep(1.15, 1, u) * smoothstep(0.6, 0.66, f.at.y / size.y) * smoothstep(0.5, 0, f.gone) * smoothstep(0, 0.25, f.age))
  }
  let low = vec2(g.x - 0.08 * wide - 8, g.z - 0.034 * size.y - emOf(g) * 1.12 - 80)
  let high = vec2(g.y + 0.08 * wide, size.y + 2)
  if (INK < 0.5) {
    // Where the gauge is a thing of the scene itself only the words are left to draw, and the night behind them.
    const em = floor(emOf(g) / CELL) * CELL
    const foot = vec2(g.x + 2, g.z - 0.034 * size.y - em * 1.06)
    const glow = i < 0.5 ? doneAt(0.25) : 0
    low = max(low, foot - vec2(glow > 0.01 ? 1.8 * em : 0.95 * em, 108))
    high = min(high, foot + vec2(max(4.4 * em, max(0.8 * em + 164, 216)) + 6, (glow > 0.01 ? 3.2 : 1.8) * em + 4))
  }
  return { at: onto(corner(v, low, high)), a: g, b: vec4(i, near, time + clocks().y, mode) }
}, (p: Spot): vec4 => {
  const at = p.point
  const side = p.b.x > 0.5 ? 1 : 0
  const near = p.b.y
  const t = p.b.z
  const g = p.a
  const level = levelOf(side)
  const known = level > -1 ? 1 : 0
  // While Claude waits for an answer, both instruments breathe in gold.
  const hue = vec3(mix(moonlit(side, tone(side, level)), vec3(1, 0.72, 0.26), asking() * (0.4 + 0.4 * sin(time * 2.4))))
  const ink = vec3(mix(hue, vec3(1), 0.72))
  const isPacking = p.b.w > 0.5 && p.b.w < 1.5
  const isClock = p.b.w > 1.5
  const face = dial(at, g, side, level, near, t, hue)
  let light = vec3(face.rgb)

  // The words, under the dial: the figure, its name, and in a wide window what is left. A place lies on one glyph at
  // most, so find which, and look once.
  // The time: two numbers with a mark between them. As a date the mark is a dot, or a stroke where the month comes first.
  const isDate = live.reset > 1999
  const isTwelve = mod(floor(live.lang / 7 + 0.01), 2) > 0.5
  const isWeek = live.lang > 13.5
  const raw = isDate ? live.reset - 2000 : max(live.reset, 0)
  const whole = floor(raw / (isDate ? 40 : 60) + 0.001)
  const one = isTwelve && !isDate ? mod(whole + 11, 12) + 1 : whole
  const two = raw - whole * (isDate ? 40 : 60)
  const ones = isTwelve || isDate ? digits(one) : 2
  const em = floor(emOf(g) / CELL) * CELL
  const foot = snap(vec2(g.x + 2, g.z - 0.034 * size.y - em * 1.06))
  const q = vec2((at - foot) / em)
  const n = floor(clamp(level, 0, 100) + 0.5)
  const count = known > 0.5 ? digits(n) : 1
  const broad = isClock ? (ones + 2) * 0.78 + 0.34 : count * 0.78
  let mark = 9
  let id = BLANK
  let on = q
  let small = 0
  if (q.y > -0.2) {
    const i = floor((q.x + 0.09) / 0.78)
    if (isClock && q.x > -0.09 && q.y < 1.2) {
      const from = ones * 0.78 + 0.34
      const k = floor((q.x + 0.09 - (i < ones ? 0 : from)) / 0.78)
      const isMark = i >= ones && q.x + 0.09 < from
      const m = vec2(q.x - ones * 0.78 - 0.07, q.y)
      if (isMark) {
        mark = isDate ? (isTwelve ? toLine(m, vec2(-0.08, 0), vec2(0.1, 1)) : length(vec2(m.x, m.y - 0.04))) : min(length(vec2(m.x, m.y - 0.26)), length(vec2(m.x, m.y - 0.72)))
      } else if (k > -0.5 && k < (i < ones ? ones : 2)) {
        id = i < ones ? digit(one, ones - 1 - k) : digit(two, 1 - k)
        on = vec2(q.x - (i < ones ? 0 : from) - k * 0.78, q.y)
      }
    } else if (i >= 0 && i < count && q.y < 1.2 && !isPacking && !isClock) {
      id = known > 0.5 ? digit(n, count - 1 - i) : DASH
      on = vec2(q.x - i * 0.78, q.y)
    }
  }
  // The small capitals stand on pixels of their own: the percent sign at the figure's shoulder, then up to three lines.
  const isSign = q.y > 0.45 && q.x > broad - 0.02 ? 1 : 0
  const lineOne = foot.y - 24
  const row = isSign > 0.5 ? -1 : floor((lineOne + 17 - at.y) / 20)
  const x = floor((at.x - (isSign > 0.5 ? snap(vec2(foot.x + broad * em, 0)).x : foot.x)) / CELL + 0.5)
  const h = floor((at.y - (isSign > 0.5 ? snap(vec2(0, foot.y + em - 13)).y : lineOne - row * 20)) / CELL + 0.5)
  const j = floor(x / 6)
  let cap = BLANK
  // In a narrow window the finer lines wait for the pointer.
  const isFine = g.w > 0.45 || near > 0.4
  const numeral = row < 1.5 ? (side < 0.5 ? live.free : isClock ? 100 : live.reset) : live.week
  const name = side < 0.5 ? 0 : isWeek ? 4 : 1
  const m = floor(numeral + 0.5)
  if (isSign > 0.5) {
    cap = isClock ? (isTwelve && !isDate ? (j > -0.5 && j < 0.5 ? (whole > 11.5 ? LETTER_P : LETTER_A) : j > 0.5 && j < 1.5 ? LETTER_M : BLANK) : BLANK)
      : known > 0.5 && !isPacking && j > -0.5 && j < 0.5 ? PERCENT : BLANK
  } else if (q.y < -0.2 && j > -0.5 && row > -0.5 && row < 2.5) {
    const c = digits(m)
    // Which word the line holds, and where in the line it starts.
    const isFree = side < 0.5 && row > 0.5 && row < 1.5
    const word = row < 0.5 ? (isClock ? 3 : name) : isFree ? 2 : row < 1.5 ? (isClock ? name : 3) : 4
    const from = isFree ? c + 2 : 0
    // The number of a later line stands where the word ends.
    const wordLong = letter(word, 4) > 60 ? 5 : letter(word, 5) > 60 ? 6 : letter(word, 6) > 60 ? 7 : letter(word, 7) > 60 ? 8 : 10
    const k = j - wordLong
    if (row < 0.5) {
      cap = letter(isPacking ? 5 : word, j)
    } else if (isFine && isFree && known > 0.5 && !isPacking) {
      cap = j < c - 0.5 ? digit(m, c - 1 - j) : j < c + 0.5 ? LETTER_K : letter(word, j - from)
    } else if (isFine && side > 0.5 && numeral > -1) {
      cap = k < -0.5 ? letter(word, j)
        : row > 1.5 || isClock ? (k < c - 0.5 ? digit(m, c - 1 - k) : k < c + 0.5 ? PERCENT : BLANK)
        : k < ones - 0.5 ? digit(one, ones - 1 - k) : k < ones + 0.5 ? COLON : k < ones + 2.5 ? digit(two, ones + 2 - k)
        : isTwelve && !isDate ? (k < ones + 3.5 ? BLANK : k < ones + 4.5 ? (whole > 11.5 ? LETTER_P : LETTER_A) : k < ones + 5.5 ? LETTER_M : BLANK) : BLANK
    }
  }
  if (cap < 60 && h > -0.5 && h < 6.5) {
    const c = x - j * 6
    small = cap === COLON && isDate ? (isTwelve ? (abs(c - floor(h * 0.6 + 0.5)) < 0.5 ? 1 : 0) : c > 1.5 && c < 2.5 && h < 0.5 ? 1 : 0) : capital(cap, c, h)
  }
  const far = mark < 9 ? max(mark - 0.018, 0) : glyph(min(id, 10), on) + (id > 10.5 ? 1 : 0)
  // Strokes two pixels wide, whatever the size.
  const word = max(far * em < 1.9 ? 1 : 0, small)
  light = vec3(light + hue * 0.14 * sq(max(1 - far / 0.2, 0)))
  const loop = isPacking && q.y > -0.24 && q.y < 1.3 && q.x < 2.5 ? endless(vec2((q.x - 1.02) / 1.16, (q.y - 0.54) / 1.16), em * 1.16) : 0
  light = vec3(light + mix(hue, vec3(1), clamp(loop - 0.2, 0, 1)) * loop)
  // Compacting is done: a last bright breath behind the figure.
  light = vec3(light + hue * (side < 0.5 ? 0.5 * doneAt(0.25) * exp(-1 * length(vec2(q.x - 0.9, q.y - 0.5)) * 1.8) : 0))
  // A little night behind the words, so that no sky washes them out. It reaches as far as the line with the reset time.
  const extra = isClock ? 0.5 : isFine && side > 0.5 && !isWeek ? max(((isTwelve ? 164 : 140) / em - 2.5) * 0.5, 0) : 0
  const shade = SHADE * smoothstep(2.1, 0.5, abs(q.x - (isClock ? 1.75 : 1.2 + extra)) - extra) * smoothstep(isFine ? (side > 0.5 ? -104 : -84) : -58, isFine ? -44 : -20, at.y - foot.y) * smoothstep(1.8, 0.7, q.y)
  const paint = small < 0.5 ? vec3(mix(ink, vec3(1), 0.3)) : vec3(mix(vec3(0.81, 0.88, 0.96), hue, row > 0.5 ? 0.12 : 0) * (row > 0.5 ? 0.9 + 0.1 * near : 1))
  return vec4(light * (1 - word) + NIGHT * shade * (1 - word) * (1 - min(loop, 1)) + paint * word, 1 - (1 - word) * (1 - shade) * (1 - face.w))
})

// ---- painting -------------------------------------------------------------------------------------------------------

// How different two colors look.
const apart = (a: vec3, b: vec3): number => {
  const d = vec3(a - b)
  const red = 0.5 * (a.x + b.x)
  // A warm color in a cold place shows as a stray speck, so it costs more there.
  return (2 + red) * d.x * d.x + 4 * d.y * d.y + (3 - red) * d.z * d.z + 6 * max(a.x - a.z, 0) * max(b.z - b.x, 0)
}
// Every pixel takes one color of the palette. Between two that both nearly fit, a woven pattern of four by four
// decides: only between, so that most of the picture lies in clean, flat shapes.
// Which two those are is worked out once, for 64 steps of red, green and blue: 8 by 8 tiles, one for each step of blue.
const PAIRS: Buffer = buffer({ size: [512, 512], once: true, filter: 'nearest' }, (p: Pixel): vec4 => {
  const q = vec2(floor(p.cell))
  const c = vec3(vec3(mod(q.x, 64), mod(q.y, 64), floor(q.x / 64) + 8 * floor(q.y / 64)) / 63)
  let one = 0
  let least = 99
  for (let i = 0; i < COLORS; i++) {
    const d = apart(vec3(PALETTE.at(i) / 255), c)
    if (d < least) {
      least = d
      one = i
    }
  }
  const near = vec3(PALETTE.at(one) / 255)
  let two = one
  least = 99
  for (let i = 0; i < COLORS; i++) {
    const v = vec3(PALETTE.at(i) / 255 - near)
    const far = dot(v, v)
    if (far > 0.00001 && far < 0.075) {
      const t = clamp(dot(vec3(c - near), v) / far, 0, 0.5)
      const d = apart(vec3(near + v * t), c) + far * 0.16
      if (d < least) {
        least = d
        two = i
      }
    }
  }
  return vec4(one / 255, two / 255, 0, 1)
})
// Behind the conversation the picture lowers its voice: what is bright there is held down, so that light words stay easy to
// read. Before the first message there is no conversation, and all of it shines.
const calm = (at: vec2, c: vec3): number => {
  const line = PULSE.at(vec2(1, 0))
  // It fades out far beside the column, but not as far as the instruments, and hardly touches what flies over the column.
  const v = at.y / size.y
  const far = mix(150, 16, smoothstep(0.5, 0.64, v))
  const behind = line.z * smoothstep(line.x - far, line.x + 80, at.x) * smoothstep(line.y + far, line.y - 80, at.x) * (1 - 0.8 * smoothstep(0.64, 0.74, v))
  const bright = max(dot(c, vec3(0.3, 0.59, 0.11)), 0.001)
  return mix(1, min(1, (0.27 + 0.42 * max(bright - 0.27, 0)) / bright), behind)
}
const PAINT: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  const c = vec3(clamp(PIX.at(p.cell).rgb, vec3(0), vec3(1)))
  const w = vec2(mod(p.cell, 4))
  const a = vec2(floor(w / 2))
  const b = vec2(mod(w, 2))
  const weave = (mod(b.x * 2 + b.y * 3, 4) * 4 + mod(a.x * 2 + a.y * 3, 4) + 0.5) / 16
  const s = vec3(floor(c * 63 + 0.5))
  const pair = vec4(floor(PAIRS.at(vec2(s.x + 64 * mod(s.z, 8), s.y + 64 * floor(s.z / 8))) * 255 + 0.5))
  const one = vec3(PALETTE.at(pair.x) / 255)
  const v = vec3(PALETTE.at(pair.y) / 255 - one)
  const share = clamp(dot(vec3(c - one), v) / max(dot(v, v), 0.00001), 0, 0.5)
  const color = vec3((share - 0.17) * 1.5 > weave ? one + v : one)
  return vec4(color * calm(p.point, mix(one, one + v, share)), 1)
})
const view = picture((p: Pixel): vec4 => vec4(PAINT.at(vec2(floor(p.point / CELL))).rgb, 1))

// ---- what stands in front ---------

// Stars, then snow in four depths, thinner over the words. A pointer parts the snow.
const specks = shapes({ count: 1, instances: 900, draw: 'points', into: PIX, cover: 0.04 }, (v: number, i: number) => {
  const h = hash(vec2(i, 5))
  // A star: a pixel, or for one in a dozen a small cross.
  const spot = vec2(hash(vec2(i, 3)), HORIZON + 0.1 + (0.9 - HORIZON) * hash(vec2(i, 17)))
  const big = hash(vec2(i, 37)) > 0.93 ? 1 : 0
  const twinkle = 0.7 + 0.3 * sin(time * (0.5 + 1.1 * hash(vec2(i, 41))) + i * 7)
  const star = vec4(mix(vec3(0.7, 0.84, 1), vec3(1, 0.87, 0.72), sq(hash(vec2(i, 53)))), (big + 0.75 * pow(h, 2.2)) * (1 + 1.3 * hushAt(wakeAt(spot.x * size.x))) * twinkle * BACK.sample(spot, 0).a)
  // A flake.
  const col = column()
  const deep = pow(hash(vec2(i, 11)), 2.6)
  const fall = mix(13, 46, deep) * (0.85 + 0.3 * h)
  const x = hash(vec2(i, 23)) * (size.x + 80) - wind() * fall * 0.26 + 10 * sin(wind() * 0.35 + i)
  const y = hash(vec2(i, 31)) * (size.y + 40) - wind() * fall
  let at = vec2(mod(x, size.x + 80) - 40, mod(y, size.y + 40) - 20)
  // While the conversation is compacted the flakes gather on a lying eight and run round it; afterwards they burst apart.
  const pull = smoothstep(0.35 * h, 0.35 * h + 0.65, packing())
  const lane = hash(vec2(i, 61))
  let lap = 0
  if (pull > 0) {
    const u = hash(vec2(i, 67)) + time * (0.09 + 0.05 * lane)
    lap = pull * lapAt(u)
    const ring = vec2(knot(u) + 13 * vec2(lane - 0.5, h - 0.5) * (0.4 + 2 * lane * lane))
    at = vec2(mix(at, ring, pull * pull * (3 - 2 * pull)))
  }
  for (const f of pointers) {
    const d = vec2(at - f.at)
    at = vec2(at + d * 0.9 * exp(-dot(d, d) / 5200) * smoothstep(0.6, 0, f.gone))
  }
  const calm = mix(1, 0.4, smoothstep(col.x - 40, col.x + 60, at.x) * smoothstep(col.y + 40, col.y - 60, at.x))
  const flake = vec4(mix(vec3(0.5, 0.62, 0.8), vec3(0.88, 0.94, 1), deep), mix(mix(0.5, 0.95, deep) * calm, lap, pull))
  const isStar = i < 560
  return { at: onto(snap(isStar ? vec2(spot * size) : at)), size: isStar ? 1 + 2 * big : deep > 0.75 || lap > 0.6 ? 2 : 1, a: isStar ? star : flake, b: vec4(isStar ? big : 0, 0, 0, 0) }
}, (p: Spot): vec4 => {
  const d = vec2(abs(p.coord - 0.5))
  const arm = p.b.x < 0.5 || min(d.x, d.y) < 0.17 ? (p.b.x > 0.5 && max(d.x, d.y) > 0.17 ? 0.45 : 1) : 0
  return vec4(p.a.rgb * p.a.a * arm, p.a.a * arm)
})

// The sign's NORDPOL, 3 by 5 pixels a letter: rows from the foot up, three bits each.
const board = (i: number): number => (i < 0.5 ? 15213 : i < 1.5 ? 31599 : i < 2.5 ? 15085 : i < 3.5 ? 15211 : i < 4.5 ? 31689 : i < 5.5 ? 31599 : 4687)
// The height of the sleigh's road through the sky, at x points across.
const road = (x: number): number => size.y * (0.585 + 0.034 * sin(x / size.x * 6.4 + 0.5) + 0.011 * sin(x / size.x * 15 + 2))

// What moves or sparkles over the mountains. 0: the North Star. 1: the sleigh, strolling along its road, with a faint
// trail of sparks that hangs on the road behind it. Then the shooting stars, one for each press on the bare sky.
const flyers = shapes({ count: 4, instances: 5, draw: 'strip', into: PIX, cover: 0.39 }, (v: number, i: number) => {
  const pulse = clocks()
  const out = pulse.z
  const way = pulse.w < 1.5 ? 1 : -1
  const long = clamp(size.x * 0.12, 160, 256)
  const run = mix(-0.7 * long, size.x + 4.2 * long, out / voyage())
  const x = floor((way > 0 ? run : size.x - run) / CELL) * CELL
  const c = corner(v, vec2(-4.2 * long, -0.075 * size.y - 24), vec2(0.62 * long, 0.075 * size.y + 24))
  const star = vec2(pole() + corner(v, vec2(-110, -190), vec2(110, 190)))
  const f = press(max(i - 2, 0))
  const isOn = i > 1.5 && f.z < 1.1 && f.y > (HORIZON + 0.06) * size.y
  const fall = f.x < 0.5 * size.x ? vec2(0.9, -0.436) : vec2(-0.9, -0.436)
  const m = corner(v, vec2(-180, -8), vec2(14, 8))
  const far = f.z * 520
  return {
    at: onto(i < 0.5 ? star : i < 1.5 ? vec2(x + c.x * way, 0.585 * size.y + c.y) : vec2(f.xy + fall * (far + m.x) + vec2(-1 * fall.y, fall.x) * m.y)),
    a: i < 0.5 ? vec4(star, 0, 0) : i < 1.5 ? vec4(x, way, long, 0) : vec4(m, far, smoothstep(1.1, 0.5, f.z)),
    b: vec4(i, pole(), 0),
    hide: i < 0.5 ? false : i < 1.5 ? out > voyage() : !isOn,
  }
}, (p: Spot): vec4 => {
  if (p.b.x > 1.5) {
    const q = p.a.xy
    const tail = exp(-q.y * q.y / 2.4) * sq(clamp(1 + q.x / 175, 0, 1)) * smoothstep(0, -2, q.x) * smoothstep(0, 8, q.x + p.a.z)
    return vec4(vec3(0.82, 0.95, 1) * p.a.w * (0.95 * tail + exp(-dot(q, q) / 8)), 0)
  }
  const cell = vec2(floor(p.point / CELL))
  if (p.b.x < 0.5) {
    // Counted in pixels from its heart. Long rays breathe, short ones flash between them, and glints come and go around.
    const d = vec2(abs(cell - floor(p.b.yz / CELL)))
    const r = length(d)
    const beat = 0.5 + 0.5 * sin(time * 1.7) * sin(time * 0.63 + 1)
    const flash = sq(sq(0.5 + 0.5 * sin(time * 2.3 + 2 * sin(time * 0.71))))
    // It is the one light that stays when a limit is used up, and the first to flare after it.
    const flare = 0.35 * hushAt(0.6) + 1.1 * crestAt(-0.2)
    const tall = (30 + 14 * beat) * (1 + flare)
    const wide = (18 + 8 * beat) * (1 + flare)
    const upright = d.x < 0.5 + 1.2 * smoothstep(0.42 * tall, 0, d.y) ? pow(clamp(1 - d.y / tall, 0, 1), 1.6) : 0
    const level = d.y < 0.5 + 1.2 * smoothstep(0.42 * wide, 0, d.x) ? pow(clamp(1 - d.x / wide, 0, 1), 1.6) : 0
    const slant = abs(d.x - d.y) < 0.5 ? clamp(1 - d.x / (4 + 8 * flash), 0, 1) * (0.35 + 0.65 * flash) : 0
    const h = hash(cell)
    const glint = h > 0.988 ? sq(max(sin(time * (0.8 + h * 40 - 39) + h * 900), 0)) * smoothstep(34, 8, r) : 0
    const heart = d.x + d.y < 3.5 ? 1 : 0
    const white = max(max(upright, level), max(slant, glint * 0.7))
    return vec4(vec3(0.86, 0.94, 1) * white + vec3(1, 0.98, 0.9) * heart + vec3(0.42, 0.62, 0.95) * (0.42 * exp(-r / 5) + (0.13 + 0.05 * beat) * exp(-r / 15)) * smoothstep(48, 34, r), 0)
  }
  const long = p.a.z
  const way = p.a.y
  // The team leans with the road.
  const rise = (road(p.a.x + 40) - road(p.a.x - 40)) / 80
  const lean = turn2(vec2(p.point - vec2(p.a.x, floor(road(p.a.x) / CELL) * CELL)), -1 * rise)
  const q = vec2(lean.x * way, lean.y)
  const s = vec2((q.x / long + 0.5) * 640, (q.y / (long * 0.2) + 0.5) * 128)
  const isIn = s.x > 0 && s.x < 640 && s.y > -10 && s.y < 140
  const shape = isIn && team(s, 1280 / long) < 1.6 ? 1 : 0
  // The aurora catches the upper edges.
  const rim = shape > 0.5 && team(vec2(s.x, s.y + 1280 / long), 0) > 1.6 ? 1 : 0
  const nose = vec2(q - vec2(0.466 * long, 0.068 * long))
  const red = length(nose) < 2.2 ? 1 : 0
  let light = vec3(vec3(0.75, 0.07, 0.09) * 0.6 * exp(-length(nose) / 6))
  const behind = (p.a.x - p.point.x) * way - 0.5 * long
  if (behind > -6) {
    // Sparks stay where they were strewn, sink a little, and go out one after another.
    const age = clamp(behind / (3.5 * long), 0, 1)
    const y = p.point.y - road(p.point.x) + 3
    const h = hash(vec2(cell.x, floor((p.point.y + time * 2.5) / CELL)))
    const band = exp(-sq((y + 16 * age) / (3.5 + 15 * age)))
    const glow = exp(-sq((y + 4 * age) / (2.5 + 5 * age))) * sq(1 - age) * 0.2
    const spark = h > 0.84 + 0.13 * age ? (0.55 + 0.45 * sin(time * 2.6 + h * 400)) * (1 - age) : 0
    light = vec3(light + vec3(mix(vec3(1, 0.8, 0.45), vec3(0.55, 0.8, 1), smoothstep(0.05, 0.6, age))) * (glow + 0.85 * spark * band) * (1 + 1.6 * rushOf(turns().y)) * smoothstep(-6, 10, behind))
  }
  const body = vec3(mix(vec3(0.02, 0.03, 0.07), vec3(0.36, 0.52, 0.68), rim))
  return red > 0.5 ? vec4(0.97, 0.36, 0.4, 1) : vec4(body * shape + light * (1 - shape), shape)
})

// The camp on the right bank and the grove on the left, as large as the margins let them be.
const camps = shapes({ count: 4, instances: 2, draw: 'strip', into: PIX, cover: 0.35 }, (v: number, i: number) => {
  const zone = room()
  const col = column()
  const right = home()
  const unit = right.z
  const left = snap(vec2(max(zone.x + 0.42 * (col.x - zone.x), zone.x + 2.6 * unit), size.y * 0.055))
  // In units of the place itself, from its foot.
  const q = i < 0.5 ? corner(v, vec2(-4.8, -0.95), vec2(5.2, 6.8)) : corner(v, vec2(-3, -1.5), vec2(3, 6.6))
  const at = vec2(i < 0.5 ? right.xy + q * unit : left + q * unit)
  return { at: onto(at), a: vec4(q, i, unit), b: vec4(onSnow(shedAt(at.x / size.x)), 0) }
}, (p: Spot): vec4 => {
  const q = p.a.xy
  const isCamp = p.a.z < 0.5
  const spot = isCamp ? vec2(q.x * 100 + 480, q.y * 100 + 100) : vec2(q.x * 80 + 1250, q.y * 80 + 130)
  const s = vec2(spot.x / SHEET_W, min(spot.y / SHEET_H, 0.999))
  const lod = max(log((isCamp ? 50 : 40) / p.a.w * p.px) / log(2) - 0.8, 0)
  const inside = spot.y < SHEET_H - 1 ? 1 : 0
  const body = vec4(CAMP.sample(s, lod) * inside)
  const cool = p.b.rgb
  let light = vec3(body.rgb * cool * 1.22)
  // Hard edges: a pixel is the camp's or it is not. The snow at its foot still fades into the bank's.
  let solid = q.y > 1.7 ? (body.a > 0.42 ? 1 : 0) : q.y > 0.55 ? smoothstep(0.2, 0.75, body.a) : body.a
  light = vec3(light / max(body.a, 0.05) * solid)
  if (isCamp) {
    const lamps = vec4(LAMPS.sample(s, lod) * inside)
    // With a used-up limit all but one window goes dark. The tree's lights come back from the foot up.
    const dark = hushAt(1.6 + 0.4 * q.y) * smoothstep(0.35, 0.6, length(vec2(q.x - 0.11, q.y - 1.5)))
    const flicker = 0.94 + 0.04 * sin(time * 1.9) + 0.02 * sin(time * 3.1 + 1)
    const blink = mix(1, 0.68 + 0.32 * sin(time * 0.8 + spot.x * 0.13 + spot.y * 0.19), smoothstep(0, 0.15, lamps.a))
    light = vec3(light + lamps.rgb / max(body.a, 0.05) * solid * 0.5 * flicker * blink * (1 - 0.94 * dark))
    // Smoke from the chimney, leaning with the wind.
    const high = q.y - 4
    if (high > 0) {
      const drift = q.x - 1.04 - 0.12 * high * high - 0.3 * sin(high * 2.1 - time * 0.4) * high * 0.3
      const puff = exp(-sq(drift / (0.09 + 0.17 * high))) * (0.5 + 0.3 * sin(q.y * 3.1 - time * 0.7 + 2 * sin(q.x * 2.6))) * 0.42 * smoothstep(0, 0.25, high) * smoothstep(2.75, 0.8, high)
      light = vec3(light + (cool * 0.9 + vec3(0.03, 0.03, 0.035)) * puff * (1 - solid))
      solid = solid + puff * (1 - solid)
    }
  }
  const shown = vec3(develop(vec3(light / max(solid, 0.02)), p.uv) * solid)
  // Lamplight in the cold air.
  const edge = smoothstep(4.8, 3.6, abs(q.x - 0.2)) * smoothstep(-1, 0, q.y)
  const air = vec3(vec3(0.5, 0.22, 0.07) * (0.3 * halo(q, 0.2, 1.3, 1.1) + 0.5 * halo(q, 0.11, 1.5, 0.3)) * edge + vec3(1, 0.7, 0.35) * 0.4 * halo(q, -2.21, 3.89, 0.16))
  if (isCamp) {
    const cell = vec2(floor(p.point / CELL))
    const foot = vec2(floor((p.point - q * p.a.w) / CELL))
    // The star on the tree, drawn pixel by pixel.
    const d = vec2(abs(cell - foot - floor(vec2(-2.21, 3.89) * p.a.w / CELL)))
    const reach = d.x + d.y
    if (reach < 2.5 || min(d.x, d.y) < 0.5 && reach < 5.5 + sin(time * 1.4)) {
      return vec4(mix(vec3(1, 0.965, 0.85), vec3(1, 0.88, 0.56), smoothstep(1, 4, reach)), 1)
    }
    // The sign, drawn pixel by pixel too: a board with snow on it, and NORDPOL in letters three wide and five high.
    const b = vec2(cell - foot - floor(vec2(2.79, 2.45) * p.a.w / CELL) + vec2(8, 11))
    if (p.a.w > 33 && b.x > -0.5 && b.x < 30.5 && b.y > -0.5 && b.y < 10.5) {
      const i = floor((b.x - 2) / 4)
      const x = b.x - 2 - i * 4
      const y = b.y - 2
      const isInk = i >= 0 && i < 6.5 && x < 2.5 && y > -0.5 && y < 4.5 ? mod(floor(board(i) / pow(2, y * 3 + x) + 0.001), 2) : 0
      const isEdge = b.x < 0.5 || b.x > 29.5 || b.y < 0.5 ? 1 : 0
      return vec4(b.y > 8.5 ? vec3(0.81, 0.875, 0.95) : isInk > 0.5 ? vec3(1, 0.88, 0.56) : isEdge > 0.5 ? vec3(0.337, 0.18, 0.18) : vec3(0.208, 0.125, 0.165), 1)
    }
  }
  return vec4(shown + (isCamp ? air : vec3(0)), solid)
})


export default shader({ fps: 30, passes: [GLYPH, PAIRS, HEIGHT, LAND, SHAPE, CAMP, LAMPS, PULSE, VEIL, SHED, BACK, PIX, specks, flyers, camps, instruments, PAINT, view] })
