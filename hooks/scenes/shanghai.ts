// Shanghai. Pudong across the Huangpu at night, seen from a roof terrace at the south end of the Bund: the Oriental Pearl Tower on
// the left, then Jin Mao, the World Financial Center and the twisted Shanghai Tower. Barges and a lit sightseeing boat on the
// river. The two instruments are dragons made of lights, which face each other and fill from tail to head.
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
  [3, 6, 12], [6, 12, 23], [10, 21, 35], [13, 32, 49], [17, 45, 64],
  [23, 61, 80], [32, 82, 99], [47, 107, 119], [70, 138, 144], [13, 12, 32],
  [25, 21, 55], [42, 30, 80], [68, 41, 108], [103, 54, 134], [38, 48, 92],
  [59, 67, 124], [10, 42, 38], [14, 74, 63], [22, 116, 91], [36, 165, 122],
  [79, 214, 160], [168, 244, 208], [11, 56, 80], [18, 102, 138], [29, 162, 196],
  [95, 216, 234], [196, 246, 251], [56, 12, 50], [109, 21, 82], [174, 35, 122],
  [234, 74, 158], [255, 143, 196], [255, 210, 231], [44, 26, 17], [87, 52, 23],
  [145, 89, 29], [205, 137, 44], [242, 186, 82], [255, 225, 154], [255, 246, 220],
  [74, 15, 23], [140, 26, 32], [214, 54, 47], [255, 110, 76], [10, 14, 22],
  [21, 28, 40], [36, 48, 64], [58, 74, 91], [91, 111, 127], [140, 161, 171],
  [196, 211, 215], [255, 255, 255],
])
const COLORS = 52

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

const NIGHT = vec3(0.005, 0.014, 0.026)
const LOOP = 1
// How many windows the instruments may cover.
const INK = 0.18
const SHADE = 0.52
const SWAY = 0.5
// Where the far bank meets the water, in window heights.
const HORIZON = 0.3
// How long the sightseeing boat takes to pass, in seconds, and how long the river stays without it.
const voyage = (): number => 26 + size.x / 90
const REST = 14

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
// ---- from light to picture ------------------------------------------------------------------------------------------

// Develop: a soft shoulder, more depth in the middle, a dark edge.
const develop = (light: vec3, uv: vec2): vec3 => {
  const c = vec2(uv - 0.5)
  const a = vec3(pow(vec3(1 - exp(-1.5 * light * (1 - 0.54 * dot(c, c)))), vec3(0.4545)))
  const b = vec3(mix(a, a * a * (3 - 2 * a), 0.42))
  return max(mix(vec3(dot(b, vec3(0.25, 0.62, 0.13))), b, 1.1), vec3(0))
}

// Jade for the context, magenta for the hours. Both burn to red as they run out.
const tone = (side: number, level: number): vec3 => {
  const calm = side > 0.5 ? vec3(1, 0.2, 0.58) : vec3(0.1, 0.95, 0.58)
  const warm = side > 0.5 ? vec3(1, 0.42, 0.16) : vec3(1, 0.72, 0.2)
  return vec3(mix(mix(calm, warm, smoothstep(66, 78, level)), vec3(1, 0.1, 0.09), smoothstep(82, 96, level)))
}
const step2 = (edge: number, x: number): number => (x > edge ? 1 : 0)
const within = (x: number, low: number, high: number): number => (x >= low && x < high ? 1 : 0)
const artPixel = (): number => max(floor(size.y / 900 + 0.35), 1) * CELL
// Drawings are measured in pixels of a window 900 points high.
const scaleOf = (): number => size.y / CELL / 450

// The feet of the two landmarks, in cells: each in the middle of its margin.
const pearlAt = (): number => floor(mix(0.14 * size.x, 0.5 * (column().x + room().x), room().w) / CELL)
const tallAt = (): number => floor((mix(0.86 * size.x, 0.5 * (column().y + room().y), room().w) + 0.054 * size.y) / CELL)

// ---- the show: which figure, since when ---------------------------------------------------------------------------

// Texel 0. x: the figure the drones form, 0 to 4. y: seconds since they were called, 99 for long ago.
// Texels 1 to 8: how far the show on a front has come out, because a pointer is on it.
const SHOW: Buffer = buffer({ size: [9, 1], float: 32 }, (p: Pixel): vec4 => {
  const was = SHOW.at(p.cell)
  if (p.cell.x > 0.5) {
    const k = floor(p.cell.x)
    let on = 0
    for (const f of pointers) {
      // In drawing pixels from the foot of the Pearl Tower for the last three, from that of Shanghai Tower for the others.
      const o = vec2(vec2(f.at.x - (k > 5.5 ? pearlAt() : tallAt()) * CELL, f.at.y - HORIZON * size.y) / CELL / scaleOf())
      const box = k < 1.5 ? vec4(-88, 0, -59, 80) : k < 2.5 ? vec4(-47, 0, -13, 75) : k < 3.5 ? vec4(-15, 52, 16, 170) : k < 4.5 ? vec4(-60, 0, -47, 95)
        : k < 5.5 ? vec4(-35, 75, -18, 104) : k < 6.5 ? vec4(-47, 0, -23, 55) : k < 7.5 ? vec4(33, 0, 48, 45) : vec4(-16, 0, 17, 130)
      if (o.x > box.x && o.x < box.z && o.y > box.y && o.y < box.w && f.gone < 0.2 && f.over < 0.5) {
        on = 1
      }
    }
    return vec4(first ? 0 : clamp(was.x + dt * (on > 0.5 ? 2.2 : -0.9), 0, 1), 0, 0, 1)
  }
  if (first) {
    return vec4(4, 99, 0, 1)
  }
  let called = 0
  for (const f of pointers) {
    if (f.down > 0.5 && f.over < 0.5 && f.age <= 0) {
      called = 1
    }
  }
  return called > 0.5 ? vec4(mod(was.x + 1, 5), 0, 0, 1) : vec4(was.x, min(was.y + dt, 99), 0, 1)
})
const HOLD = 15
const playing = (k: number): number => SHOW.at(vec2(k, 0)).x
const isUp = (): number => {
  const age = SHOW.at(vec2(0)).y
  return smoothstep(0, 1.4, age) * smoothstep(HOLD + 2, HOLD, age)
}

// What lies in the middle is covered by the conversation. So while there is one the drones part: two whole figures, one in each
// margin, that face each other. Without one, or without margins, all of them form a single great figure. 1 for a pair.
const isPair = (): number => (PULSE.at(vec2(1, 0)).z > 0.5 && room().w > 0.5 ? 1 : 0)
// Which margin drone i belongs to, -1 or 1, and 0 for the great figure.
const wing = (i: number): number => (isPair() < 0.5 ? 0 : i < 799.5 ? -1 : 1)
// Which part of the figure it is. Each half of a pair takes two drones, leaves two out, and so keeps all lines whole.
const part = (i: number): number => {
  const j = mod(i, 800)
  const q = floor(j / 2)
  // The planks of the junk lie four by four, so there it changes sides.
  return isPair() < 0.5 ? i : q * 4 + mod(j, 2) + (j > 619.5 && SHOW.at(vec2(0)).x === 3 ? 2 * mod(q, 2) : 0)
}

// ---- the city -----------------------------------------------------------------------------------------------------


const plot = (i: number, wide: number, row: number): number => floor((i + 0.5 * hash(vec2(i, row * 7 + 3))) * wide)
// The rest of the city, once: walls and windows. Alpha: 0 is sky, 0.1 a wall, above that a window with a number of its own.
const CITY: Buffer = buffer({ scale: 0.5, once: true, filter: 'nearest' }, (p: Pixel): vec4 => {
  const c = vec2(floor(p.cell))
  const S = size.y / CELL / 450
  const y = c.y - floor(HORIZON * size.y / CELL)
  let color = vec3(0)
  let kind = 0
  if (y >= 0 && y < 110 * S) {
    for (let row = 0; row < 3; row++) {
      const wide = floor((row < 0.5 ? 12 : row < 1.5 ? 17 : 24) * S)
      const x = c.x + row * 173
      let i = floor(x / wide)
      if (x < plot(i, wide, row)) {
        i = i - 1
      }
      const low = plot(i, wide, row)
      const high = plot(i + 1, wide, row)
      const h1 = hash(vec2(i, row + 51))
      const h2 = hash(vec2(i + 40, row + 63))
      const crowd = 0.35 + 0.95 * noise(vec2(x / (80 * S), row * 5 + 9))
      // Many low ones, some tall ones, and now and then one that rises over all.
      const rare = row < 1.5 && hash(vec2(i + 7, row + 71)) > 0.86 ? 1.5 : 1
      const top = floor(S * ((row < 0.5 ? 18 : row < 1.5 ? 11 : 5) + (row < 0.5 ? 58 : row < 1.5 ? 40 : 15) * h1 * (0.35 + 0.65 * h1) * crowd * rare))
      const f = y / top
      const wide1 = high - low
      const mid = 0.5 * (low + high)
      const u = 2 * abs(x - mid) / wide1
      // Pyramids, stepped crowns, slanted roofs, a pair of horns, vaults, a ball on a neck, a crown of ribs, and flat ones.
      const cut = h2 > 0.88 ? u * 11 * S : h2 > 0.76 ? floor(u * 3.2) * 4 * S : h2 > 0.66 ? (x - low) / wide1 * 7 * S : h2 > 0.58 ? (1 - u) * 6 * S : h2 > 0.5 ? 6 * S * u * u : h2 > 0.42 ? (u > 0.3 ? 6 * S : 0) : h2 > 0.34 && y > top - 6 * S && mod(x - low, 3) > 0.5 ? 6 * S : 0
      const over = cut * (row > 1.5 ? 0.4 : 1)
      const isBall = h2 > 0.42 && h2 < 0.5 && row < 1.5 && length(vec2(x - floor(mid), y - top - 2.4 * S)) < 3.4 * S
      const isIn = y < top - over && x >= low && x < high - 1 || isBall
      const isMast = (h2 < 0.2 || h2 > 0.88 || h2 > 0.76 && h2 < 0.82) && row < 1.5 && y >= top - 1 && y < top + (6 + 9 * h1) * S && abs(x - floor(mid)) < 0.5
      if (isIn || isMast) {
        const across = (x - low) / wide1
        const near = row / 2
        const wall = vec3(mix(vec3(0.014, 0.044, 0.066), vec3(0.006, 0.014, 0.024), near))
        color = vec3(wall * (across > 0.62 ? 0.62 : 1.1) * (0.75 + 0.6 * h2) + vec3(0.02, 0.06, 0.055) * exp(-y / (16 * S)))
        kind = 0.1
        const grid = row > 1.5 ? vec2(3, 3) : vec2(2, 3)
        const q = vec2(x - low - 1, y)
        const w = vec2(floor(q / grid))
        const r = vec2(mod(q, grid))
        const pick = hash(vec2(w.x + i * 17.3, w.y + row * 31.7))
        const storey = hash(vec2(i * 3.1 + row, w.y * 1.7))
        if (isIn && r.x < 0.5 && r.y > 0.5 && r.y < 1.5 && f < 0.95 && (pick < 0.24 + 0.34 * h1 || storey > 0.92)) {
          const tint = hash(vec2(i * 2.3, row + 5))
          const glow = tint > 0.72 ? vec3(0.4, 0.95, 0.9) : tint > 0.5 ? vec3(0.95, 0.9, 0.75) : vec3(1, 0.66, 0.28)
          color = vec3(glow * (0.2 + 0.75 * sq(hash(vec2(w.x + 3.3, w.y * 3.7 + i)))) * (across > 0.62 ? 0.6 : 1))
          kind = 0.2 + 0.8 * hash(vec2(w.x * 1.9 + i * 7, w.y * 4.1 + row))
        }
        // The slopes of pyramids and stepped crowns stand in light.
        if (isIn && h2 > 0.76 && y > top - (h2 > 0.88 ? 11 : 12) * S * (row > 1.5 ? 0.4 : 1) && kind < 0.15) {
          color = vec3(color + vec3(0.2, 0.13, 0.05) * (x < mid ? 1 : 0.4))
        }
        // Many a roof wears a line of light, and some walls one from top to foot.
        const paint = h1 < 0.3 ? vec3(0.2, 0.95, 0.75) : h1 < 0.55 ? vec3(0.95, 0.25, 0.62) : h1 < 0.8 ? vec3(0.25, 0.7, 1) : vec3(1, 0.72, 0.3)
        const isRim = isIn && y > top - over - 1.5 && h2 > 0.34 || isIn && h2 > 0.88 && x < low + 1
        if (isRim) {
          color = vec3(paint * (0.8 - 0.25 * (1 - near)))
          kind = 0.2 + 0.7 * h2
        }
        if (isBall) {
          color = vec3(paint * (0.35 + 0.65 * smoothstep(3, -3, x - mid + top - y)))
          kind = 0.2 + 0.7 * h2
        }
        if (isMast && !isIn) {
          color = vec3(0.03, 0.05, 0.075)
        }
      }
    }
  }
  return vec4(sqrt(max(color, vec3(0))), kind)
})

// A wall with a grid of windows: its light at cell c. share is how many are lit.
const panes = (c: vec2, grid: vec2, own: number, share: number, wall: vec3, glow: vec3): vec3 => {
  const w = vec2(floor(c / grid))
  const r = vec2(mod(c, grid))
  const pick = hash(vec2(w.x * 1.7 + own, w.y * 2.9 + own))
  const isPane = r.x < grid.x - 1.5 && r.y > 0.5 && r.y < 1.5
  return vec3(isPane && pick < share ? glow * (0.35 + 0.65 * hash(vec2(w.y + own, w.x * 3.1))) : isPane ? wall * 1.7 : wall)
}

// The distance to a line from a to b.
const limb = (p: vec2, a: vec2, b: vec2): number => {
  const d = vec2(b - a)
  return length(vec2(p - a - d * clamp(dot(vec2(p - a), d) / dot(d, d), 0, 1)))
}
// What runs on the two screens: q is 0 to 1 across and up. With a pointer on it a screen shows its own piece.
const silk = (own: number, q: vec2, t: number): vec3 => {
  if (own < 0.5) {
    // Slow bands of silk.
    const k = sin(q.x * 3 + sin(q.y * 5 + t * 0.5) * 1.3 + t * 0.4)
    return vec3(mix(vec3(0.7, 0.05, 0.3), vec3(1, 0.62, 0.2), 0.5 + 0.5 * k) * (0.55 + 0.45 * smoothstep(0.6, 1, abs(k))))
  }
  const k = floor((q.y * 3 + 0.35 * sin(q.x * 5 + t * 0.6) - t * 0.12) * 5) / 5
  return vec3(mix(vec3(0.03, 0.2, 0.5), vec3(0.2, 0.95, 0.85), 0.5 + 0.5 * sin(k * 5)) * 0.75)
}
// Two koi rise through dark water, seen from above. m counts from the screen's middle, in drawing pixels.
const pond = (m: vec2): vec3 => {
  let color = vec3(mix(vec3(0.004, 0.07, 0.12), vec3(0.02, 0.3, 0.34), smoothstep(0.5, 0.72, noise(vec2(m.x * 0.16 + time * 0.2, m.y * 0.3 - time * 0.5)))))
  for (let k = 0; k < 2; k++) {
    const u = fract(time * 0.085 + 0.5 * k)
    const a = (m.y - mix(-26, 26, u)) / 7
    const bend = 1.3 * sin(a * 2.2 - time * 4.4 + k * 2) * (1 - a) * 0.6
    const x = abs(m.x - (k < 0.5 ? 4.4 : -4.4) - 3 * sin(u * 8 + k * 2) - bend)
    const wide = 2.9 * sqrt(max(1 - a * a, 0)) * (a < 0 ? 1 + 0.55 * a : 1)
    const isFin = a > 0 && a < 0.35 && x < wide + 2.2 || a < -0.75 && a > -1.6 && x < 0.6 - 2.6 * (a + 0.75)
    if (abs(a) < 1 && x < wide) {
      color = vec3(sin(a * 5.2 + k * 2.4 + 1.2 * sin(m.x + k)) > 0.1 ? vec3(1.1, 0.24, 0.03) : vec3(1.3, 1.24, 1.16))
    } else if (isFin) {
      color = vec3(1, 0.62, 0.42)
    }
  }
  return color
}
// A panda dances among bamboo.
const panda = (m: vec2): vec3 => {
  const beat = time * 3.4
  const sway = sin(beat)
  const o = vec2(abs(m.x - 1.6 * sway), m.y + 19 - 1.2 * abs(sway))
  const side = m.x - 1.6 * sway > 0 ? 1 : -1
  const stalk = mod(m.x + 3, 8)
  let color = vec3(stalk < 2 ? vec3(0.16, 0.5, 0.12) * (mod(m.y + 5 * floor((m.x + 3) / 8), 9) < 1 ? 0.4 : 1) : vec3(0.012, 0.12, 0.07))
  if (m.y < -18) {
    color = vec3(0.9, 0.5, 0.14)
  }
  const black = vec3(0.012, 0.012, 0.024)
  const white = vec3(0.96, 0.95, 0.9)
  if (length(vec2(o.x / 7.2, (o.y - 8.5) / 8)) < 1) {
    color = vec3(o.y > 11.5 ? black : white)
  }
  const isLimb = length(vec2(o.x - 4.4, o.y - 1.6 - 2.6 * max(side * sway, 0))) < 2.9 || limb(o, vec2(5, 13), vec2(10, 14 + 5.5 * side * sway)) < 2 || length(vec2(o.x - 6, o.y - 27.5)) < 2.6
  if (isLimb) {
    color = black
  }
  if (length(vec2(o.x / 8, (o.y - 21.5) / 7)) < 1) {
    const isPatch = length(vec2(o.x - 3.4, (o.y - 21.6) * 0.8)) < 2
    color = vec3(isPatch && !(o.x > 2.4 && o.x < 3.6 && o.y > 21.4 && o.y < 22.6) || o.x < 1.3 && o.y > 18 && o.y < 19.4 ? black : o.x > 4.6 && o.y < 19.6 ? vec3(1, 0.5, 0.5) : white)
  }
  return color
}
// A branch of plum in bloom, and its petals on the wind.
const bloom = (m: vec2): vec3 => {
  let color = vec3(mix(vec3(0.16, 0.012, 0.1), vec3(0.03, 0.03, 0.14), clamp(m.y / 46, 0, 1)))
  const sway = 0.7 * sin(time * 0.8 + m.y * 0.1)
  const twig = min(limb(vec2(m.x + sway, m.y), vec2(-2, 12), vec2(9, 30)), min(limb(vec2(m.x + sway, m.y), vec2(9, 30), vec2(5, 44)), limb(vec2(m.x + sway, m.y), vec2(5, 23), vec2(15, 27))))
  if (twig < 0.9) {
    color = vec3(0.3, 0.12, 0.07)
  }
  const n = vec2(floor(vec2(m.x + sway, m.y) / 5))
  const o = vec2(mod(vec2(m.x + sway, m.y), 5) - 2)
  if (twig < 4.6 && hash(n) > 0.32 && abs(o.x) + abs(o.y) < 2.6) {
    color = vec3(abs(o.x) + abs(o.y) < 0.6 ? vec3(1, 0.8, 0.3) : vec3(0.95, 0.2 + 0.3 * hash(vec2(n.yx)), 0.46))
  }
  const fall = vec2(floor(m.x + 2.4 * sin(time * 0.9 + m.y * 0.16)), floor(m.y + time * 6))
  return hash(fall) > 0.968 ? vec3(1, 0.66, 0.78) : color
}

// The left group, counted from the Pearl Tower's foot, in drawing pixels; c is the same in whole cells. The answer is light, and
// how far a used-up limit may dim it: 0 nothing there, 1 a wall.
const west = (q: vec2, c: vec2, t: number): vec4 => {
  const x = q.x
  const y = q.y
  let light = vec4(0)
  if (x > 178 || x < -47 || y > 130 || y < 0) {
    return light
  }
  // Two shafts of green glass with a pair of slanted roofs, a slab, a brick hotel, a bank with a dome.
  if (x >= 118 && x < 138 && y < 60 + abs(x - 128) * 0.9) {
    const isRim = y > 58.5 + abs(x - 128) * 0.9 || abs(x - 128) < 0.6
    light = vec4(isRim ? vec3(0.3, 0.95, 0.7) : panes(c, vec2(2, 3), 5, 0.5, vec3(0.012, 0.05, 0.05), vec3(0.35, 0.85, 0.62)) * (x > 128 ? 0.7 : 1), 1)
  }
  if (x >= 120 && x < 136 && y >= 60 && y < 77 - 0.12 * (x - 120) && light.w < 0.5) {
    light = vec4(panes(c, vec2(2, 3), 8, 0.35, vec3(0.012, 0.03, 0.055), vec3(0.6, 0.8, 0.95)), 1)
  }
  if (x >= 151 && x < 171 && y < 69 - 0.02 * sq(x - 161)) {
    light = vec4(panes(c, vec2(2, 3), 3, 0.4, vec3(0.012, 0.045, 0.045), vec3(0.8, 0.85, 0.55)) * (x > 164 ? 0.65 : 1), 1)
  }
  if (x >= 106 && x < 123 && y < 50) {
    const isTop = y > 46
    light = vec4(isTop ? vec3(0.95, 0.66, 0.24) : panes(c, vec2(2, 3), 11, 0.6, vec3(0.13, 0.055, 0.022), vec3(1, 0.62, 0.24)) * (x > 117 ? 0.65 : 1), 1)
  }
  const d = x - 75
  const isDome = y >= 41 && y < 52 && length(vec2(d, (y - 41) * 0.75)) < 7.4
  const isBank = abs(d) < 27 && y < 17 || abs(d) < 19 && y < 23 || abs(d) < 8.6 && y < 41 || isDome || abs(d) < 0.6 && y < 57
  if (isBank) {
    const isLedge = abs(y - 16) < 0.8 || abs(y - 22) < 0.8 || abs(y - 40) < 1 || abs(y - 31) < 0.6 && abs(d) < 8.6
    light = vec4(isDome ? vec3(1, 0.7, 0.26) * (0.3 + 0.75 * smoothstep(6, -6, d)) * (mod(c.x, 3) < 0.5 ? 0.55 : 1) : isLedge ? vec3(1, 0.72, 0.32) * 0.85 : panes(c, vec2(3, 3), 15, 0.55, vec3(0.1, 0.05, 0.022), vec3(1, 0.68, 0.3)), 1)
  }
  // A round tower with a wide cap, and a block of blue light.
  if (abs(x - 25) < 6 && y < 41 || abs(x - 25) < 8 && y >= 35 && y < 38 || abs(x - 25) < 4 && y >= 41 && y < 44) {
    light = vec4(y >= 35 && y < 38 ? vec3(0.95, 0.66, 0.3) : panes(c, vec2(2, 3), 21, 0.3, vec3(0.05, 0.03, 0.035), vec3(1, 0.68, 0.36)) * (x > 27 ? 0.6 : 1), 1)
  }
  if (x >= 34 && x < 47 && y < 44) {
    // The block of blue light; its bars can rise and fall like music.
    const bar = floor((x - 34) / 3)
    const high = 42 * (0.2 + 0.8 * noise(vec2(bar * 3.7, time * 1.9)) * (0.85 + 0.35 * sin(time * 2.6 + bar)))
    const isOn = y < high && mod(x - 34, 3) > 0.8 && mod(c.y, 3) > 0.5
    const bars = vec3(isOn ? mix(vec3(0.1, 1, 0.5), mix(vec3(1, 0.85, 0.2), vec3(1, 0.2, 0.55), smoothstep(18, 36, y)), smoothstep(6, 20, y)) : vec3(0.008, 0.012, 0.04))
    light = vec4(y > 42.6 ? vec3(0.35, 0.75, 1) : mix(mod(c.x, 3) < 0.5 ? vec3(0.1, 0.4, 0.95) * (0.5 + 0.5 * sin(y * 0.3 - t * 0.8 + floor(c.x / 3))) + vec3(0.02, 0.05, 0.12) : vec3(0.012, 0.03, 0.075), bars, playing(7)), 1)
  }
  if (x >= -46 && x < -24 && y < 54 || x >= -24 && x < -16 && y < 30) {
    // A broad front that can break into bloom.
    const isRim = y > 52.6 || x > -25 && y > 28.6
    light = vec4(isRim ? vec3(1, 0.42, 0.66) : x > -26 || x < -44 || y > 51 || y < 5 || y > 51 * playing(6) ? panes(c, vec2(2, 3), 33, 0.42, vec3(vec3(0.034, 0.02, 0.05) * (x > -26 ? 0.6 : 1)), vec3(1, 0.66, 0.6)) : bloom(vec2(floor(x) + 44, floor(y) - 3)), 1)
  }
  return light
}
// The Pearl Tower: legs, three shafts, eleven spheres, a needle. up is the share of its height; its lights climb it by that.
const pearl = (q: vec2, c: vec2, t: number): vec4 => {
  const x = q.x
  const y = q.y
  const a = abs(x)
  if (a > 16 || y < 0 || y > 130) {
    return vec4(0)
  }
  let light = vec4(0)
  const skin1 = vec3(0.26, 0.16, 0.5)
  const isLeg = y < 24 && abs(a - (13 - y * 0.46)) < 1.3
  const isShaft = y < 90 && (a < 1.1 || abs(a - 3.2) < 1.1) && (y < 80 || a < 1.6)
  if (isLeg || isShaft) {
    const lit = 0.35 + 0.65 * exp(-mod(y, 40) / 22)
    light = vec4(skin1 * (x > 0.6 ? 0.55 : 1) * lit + vec3(0.16, 0.06, 0.2) * (mod(c.y, 4) < 0.5 ? 1 : 0), 1)
  }
  // Five small spheres between the great ones.
  const bead = vec2(x, mod(y - 36.5, 6.6) - 3.3)
  if (y > 36.5 && y < 69.5 && length(bead) < 2.3) {
    light = vec4(vec3(0.95, 0.24, 0.55) * (bead.y > 0 ? 1 : 0.5), 1)
  }
  for (let k = 0; k < 3; k++) {
    const r = k < 0.5 ? 8.6 : k < 1.5 ? 7.7 : 3.1
    const o = vec2(x, y - (k < 0.5 ? 26 : k < 1.5 ? 76 : 97))
    const d = length(o)
    if (d < r) {
      // Ruby facets, a belt of windows, light that turns round the ball.
      const facet = mod(c.x + 2 * floor(c.y / 2), 4) < 1.5 ? 1 : 0.62
      const shade = clamp(0.62 - o.x / r * 0.35 + o.y / r * 0.42, 0.12, 1.1)
      const sweep = 0.75 + 0.45 * sin(o.x / r * 3 + t * 0.9 + k * 2)
      const isBelt = abs(o.y + 0.12 * r) < (k > 1.5 ? 0.6 : 1.1)
      light = vec4(isBelt ? vec3(1, 0.82, 0.62) * (mod(c.x, 2) < 0.5 ? 1 : 0.55) : mix(vec3(0.95, 0.1, 0.42), vec3(0.6, 0.16, 0.95), 0.5 + 0.5 * sin(t * 0.23 + k)) * shade * facet * sweep + vec3(1, 0.7, 0.85) * exp(-sq(length(vec2(o.x + 0.36 * r, o.y - 0.42 * r)) / (0.24 * r))) * 0.8, 1)
    }
  }
  if (light.w > 0.5 && playing(8) > 0) {
    // Rings of every color run up through its balls.
    const k = y * 0.075 - time * 1.1
    const ring = vec3(0.5 + 0.5 * sin(k * 2), 0.5 + 0.5 * sin(k * 2 + 2.1), 0.5 + 0.5 * sin(k * 2 + 4.2))
    light = vec4(mix(light.rgb, (0.12 + ring) * (0.35 + 0.65 * dot(light.rgb, vec3(0.6, 0.3, 0.4))) * (mod(c.y, 4) < 0.5 ? 0.4 : 1.15), playing(8)), 1)
  }
  const mast = y > 90 && y < 129 && a < (y < 104 ? 1.3 : y < 116 ? 0.8 : 0.5)
  if (mast && light.w < 0.5) {
    light = vec4(vec3(0.75, 0.36, 0.72) * (mod(c.y, 5) < 1.5 ? 1.1 : 0.55), 1)
  }
  return light
}

// The right group, counted from the foot of Shanghai Tower.
const east = (q: vec2, c: vec2, t: number): vec4 => {
  const x = q.x
  const y = q.y
  let light = vec4(0)
  if (x < -90 || x > 36 || y > 170 || y < 0) {
    return light
  }
  // Shanghai Tower: it narrows and turns as it climbs; a notch winds round it; nine zones are parted by bands of light.
  const f = y / 168
  const lean = 1.6 * sin(f * 2.6)
  const half = mix(14.5, 7.4, pow(f, 0.85)) + 0.5 * sin(f * 9)
  const s = (x - lean) / half
  if (abs(s) < 1 && y < 168 - 3.4 * (1 - s)) {
    const notch = cos(PI * (0.06 + 0.86 * f))
    const isNotch = abs(s + notch) * half < 0.6
    const isFront = s > -1 * notch
    const zone = mod(y, 18.6)
    const round = sqrt(max(1 - s * s, 0))
    const isStrip = mod(c.y, 3) < 0.5
    const roll = 0.5 + 0.5 * sin(f * 9 - t * 0.7 + s * 1.4)
    const glass = mix(vec3(0.012, 0.05, 0.085), vec3(0.016, 0.1, 0.12), f) * (0.5 + 0.8 * round) * (isFront ? 1.15 : 0.7)
    const strip = mix(vec3(0.1, 0.5, 0.62), vec3(0.2, 0.9, 0.7), roll) * (0.2 + 0.55 * roll) * (isFront ? 1 : 0.6) * (0.35 + 0.65 * round) * (hash(vec2(floor(c.y / 3), floor(c.x / 3))) > 0.24 ? 1 : 0.35)
    const isCrown = y > 160
    light = vec4(isNotch ? vec3(0.42, 0.95, 0.86) * (0.35 + 0.6 * f) : zone < 1.2 ? vec3(0.55, 0.92, 0.95) * 0.75 : isCrown ? mix(vec3(0.3, 0.95, 0.8), vec3(0.85, 1, 0.95), s * 0.5 + 0.5) * (mod(c.x, 2) < 0.5 ? 1 : 0.6) : isStrip ? strip + glass : glass, 1)
    if (playing(3) > 0) {
      // A dragon of gold winds up around the tower.
      const turn1 = 0.5 - atan(s, max(round, 0.02)) / PI
      const head = mod(time * 24, 268) - 6
      const n = max(floor((head - y) / 30 - 0.5 * turn1 + 0.5), 0)
      const behind = 30 * (n + 0.5 * turn1)
      const far = abs(y - head + behind)
      const thick = 3.5 * smoothstep(96, 40, behind) + (behind < 7 ? 2 : 0)
      const on1 = playing(3) * (y < 168 && behind < 96 ? 1 : 0)
      light = vec4(mix(light.rgb * (1 - 0.6 * playing(3)), far < thick ? (behind > 2 && behind < 5 && y > head - behind && far < 2 ? vec3(0.02, 0.01, 0.01) : far > thick - 1.3 ? vec3(1, 0.24, 0.06) : mod(c.y + floor(behind), 3) < 0.5 ? vec3(0.7, 0.3, 0.04) : vec3(1, 0.78, 0.26)) : vec3(0.5, 0.2, 0.03) * exp(-1 * (far - thick) / 3), far < thick + 7 ? on1 : 0), 1)
    }
  }
  // The World Financial Center: a blade with an opening under its edge.
  const b = x + 26.5
  const roof = 102 - 0.34 * (7.5 - b)
  if (light.w < 0.5 && abs(b) < 7.5 && y < roof) {
    const isHole = y > 90.5 && y < roof - 3 && b > -4.6 + (roof - 3 - y) * 0.16 && b < 4.8 - (roof - 3 - y) * 0.16
    if (!isHole) {
      const isEdge = abs(b) > 6.6 || y > roof - 1.4 || y > 88.8 && y < 102 && abs(b) < 5.6
      light = vec4(isEdge ? vec3(0.42, 0.66, 1) * (0.3 + 0.7 * f / 0.6) : panes(c, vec2(2, 3), 41, 0.24, vec3(vec3(0.02, 0.04, 0.1) * (b > 1 ? 0.7 : 1.15)), vec3(0.62, 0.78, 1)) + vec3(0.5, 0.62, 0.8) * playing(5) * exp(-4 * fract(y / 24 + time * 0.6)), 1)
    } else if (length(vec2(b, y - 95)) < 5.6 * playing(5)) {
      // The moon stands in the opening.
      light = vec4(mix(vec3(1, 0.95, 0.76), vec3(0.72, 0.66, 0.5), step2(0.55, noise(vec2(b * 0.6 + 4, y * 0.6)))), 1)
    }
  }
  // Jin Mao: a pagoda of steel, its steps closer the higher they are, floodlit in gold.
  const j = abs(x + 52)
  const tier = y < 36 ? 7.4 : y < 50 ? 6.7 : y < 59 ? 5.9 : y < 65.5 ? 5 : y < 70 ? 4 : y < 73.5 ? 2.9 : y < 76 ? 1.8 : y < 93 ? 0.5 : -1
  if (j <= tier) {
    const isStep = y > 34 && y < 36 || y > 48.4 && y < 50 || y > 57.4 && y < 59 || y > 64 && y < 65.5 || y > 68.6 && y < 70 || y > 72 && y < 76
    const flood = smoothstep(28, 74, y)
    const rib = mod(c.x, 2) < 0.5 ? 1 : 0.5
    light = vec4(y > 76 ? vec3(1, 0.86, 0.55) : isStep ? vec3(1, 0.86, 0.5) : mix(vec3(0.05, 0.04, 0.05), vec3(0.95, 0.62, 0.24), flood * rib) * (x > -50 ? 0.7 : 1) + vec3(0.55, 0.36, 0.16) * (mod(c.y, 3) > 1.5 && hash(vec2(c * 1.3)) > 0.7 ? 0.8 : 0), 1)
    // Lanterns are hung out storey by storey, red and gold.
    const hung = playing(4) * step2(y / 96, fract(time * 0.22) * 1.5)
    const o = vec2(mod(c.x + 3 * floor(c.y / 6), 6), mod(c.y, 6))
    light = vec4(mix(light.rgb, y > 76 ? vec3(1, 0.3, 0.12) : o.x > 0.5 && o.x < 4.5 && o.y > 0.5 && o.y < 4.5 ? (o.y > 1.5 && o.y < 3.5 ? vec3(1, 0.16, 0.06) : vec3(1, 0.72, 0.24)) : vec3(0.16, 0.03, 0.02), hung), 1)
  }
  // Two houses on the bank carry screens on their fronts: a golden one with a round roof, a dark one of glass.
  const g = x + 73
  if (abs(g) < 14.6 && y < 79 - 0.017 * g * g) {
    const isTop = y > 76.6 - 0.017 * g * g
    const fin = mod(c.x, 3) < 0.5 ? 1 : 0.62
    light = vec4(isTop ? vec3(1, 0.9, 0.62) : vec3(0.8, 0.46, 0.13) * fin * (0.32 + 0.4 * exp(-y / 20) + 0.4 * smoothstep(58, 78, y)) * (g > 9 ? 0.6 : 1), 1)
  }
  if (x >= -47 && x < -13 && y < 75) {
    const isRim = y > 73
    light = vec4(isRim ? vec3(0.75, 1, 0.95) : panes(c, vec2(2, 3), 47, 0.55, vec3(0.012, 0.035, 0.045), vec3(0.45, 0.85, 0.78)) * (x > -19 ? 0.6 : 1), 1)
  }
  // Homes at the river's bend.
  if (x >= -7 && x < 13 && y < 52 || x >= 15 && x < 34 && y < 57) {
    const isTop = x < 14 ? y > 50 : y > 55
    light = vec4(isTop ? vec3(0.95, 0.72, 0.4) * 0.8 : panes(c, vec2(3, 3), 59, 0.42, vec3(vec3(0.05, 0.036, 0.036) * (mod(floor(x / 5), 2) < 0.5 ? 1 : 0.6)), vec3(1, 0.7, 0.36)), 1)
  }
  return light
}
// The sky, the city and its towers, which hardly move. Alpha: how much of the stars shows.
const STAGE: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  if (!isDue(p.cell, p.point)) {
    return STAGE.at(p.cell)
  }
  const H = size.y
  const S = scaleOf()
  const up = p.uv.y - HORIZON
  if (up < 0) {
    return vec4(0)
  }
  const cell = vec2(floor(p.cell))
  const y = cell.y - floor(HORIZON * H / CELL)
  const t = time + 0.5 * clocks().y
  const w = vec2(cell.x - pearlAt(), y)
  const e = vec2(cell.x - tallAt(), y)
  const near = nearAt(p.point, 110)
  // The light goes out over the river, and comes back from the Pearl Tower outward.
  const late = 1.9 + 0.9 * abs(p.point.x - pearlAt() * CELL) / H
  const hush = hushAt(late)
  // Night, with jade in the haze over the roofs, rose over the Pearl Tower and cyan about the tall ones.
  const x = p.point.x / H
  const rose = exp(-sq((p.point.x / CELL - pearlAt()) / S / 120)) * exp(-sq((up - 0.16) / 0.17))
  const teal = exp(-sq((p.point.x / CELL - tallAt() + 30 * S) / S / 130)) * exp(-sq((up - 0.2) / 0.24))
  const dim = (1 - 0.82 * hush)
  let color = vec3(mix(vec3(0.022, 0.105, 0.115), vec3(0.012, 0.042, 0.078), smoothstep(0, 0.2, up)))
  color = vec3(mix(color, vec3(0.0035, 0.0085, 0.023), smoothstep(0.12, 0.56, up)))
  color = vec3(color * (1 - 0.6 * hush) + (vec3(0.14, 0.018, 0.15) * rose + vec3(0.008, 0.072, 0.09) * teal + vec3(0.03, 0.12, 0.1) * exp(-up / 0.055)) * dim)
  // Low cloud drifts past the tall towers and catches their light.
  const drift1 = noise(vec2(x * 1.7 + time * 0.007, up * 9)) * 0.6 + noise(vec2(x * 4.6 - time * 0.005 + 4, up * 24)) * 0.4
  const under = noise(vec2(x * 1.7 + time * 0.007, (up - 0.012) * 9)) * 0.6 + noise(vec2(x * 4.6 - time * 0.005 + 4, (up - 0.012) * 24)) * 0.4
  const cloud = smoothstep(0.46, 0.7, drift1) * smoothstep(0.08, 0.2, up) * smoothstep(0.66, 0.36, up)
  const lit = clamp((drift1 - under) * 6 + 0.45, 0, 1)
  color = vec3(mix(color, vec3(0.012, 0.03, 0.05) + (vec3(0.2, 0.03, 0.2) * rose + vec3(0.02, 0.17, 0.19) * teal + vec3(0.02, 0.055, 0.07)) * lit * dim, cloud * 0.8))

  const house = CITY.at(p.cell)
  let clear = 1 - cloud
  if (house.w > 0.05) {
    let glow = 1 - 0.8 * hush
    if (house.w > 0.19) {
      const own = (house.w - 0.2) * 1.25
      glow = (0.12 + 0.88 * smoothstep(-0.6, -0.4, sin(time * (0.03 + 0.05 * own) + own * 300)) + 1.6 * near + 0.25 * busy()) * (own > 0.96 ? 1 : 1 - 0.95 * smoothstep(own * 0.7, own * 0.7 + 0.3, turns().x) * hushAt(late + 0.9 * own))
      glow = glow * mix(1, 0.2 + 1.7 * exp(-5 * fract(up * 4.2 + time * 0.55)), packing()) + 1.4 * crestAt(late + 0.9 * own) * step2(0.2, own) + 1.6 * doneAt(0.2 + up * 3)
    }
    color = vec3(house.rgb * house.rgb * glow)
    clear = 0
  }
  // The two groups, each lamp by lamp: walls keep a little of the night's own light.
  const group = west(vec2(w / S), w, t)
  const other = east(vec2(e / S), e, t)
  const ball = pearl(vec2(w / S), w, t)
  // The Pearl Tower wakes first, sphere by sphere.
  const climb = 0.5 + 1.9 * w.y / S / 130
  const pack1 = mix(1, 0.35 + 1.4 * exp(-4 * fract(up * 3 + time * 0.8)), packing()) + 1.2 * doneAt(up * 2)
  if (group.w > 0.5) {
    color = vec3(group.rgb * (1 - 0.94 * hushAt(late) + 1.1 * crestAt(late) + 0.5 * near) * pack1 + vec3(0.004, 0.008, 0.013))
    clear = 0
  }
  if (other.w > 0.5) {
    const c = vec2(e / S)
    color = vec3(other.rgb * pack1)
    // Their screens.
    const one = vec2((c.x + 85) / 23, (c.y - 30) / 32)
    const two = vec2((c.x + 44) / 24, (c.y - 24) / 42)
    if (one.x > 0 && one.x < 1 && one.y > 0 && one.y < 1) {
      color = vec3(one.y < playing(1) ? pond(vec2(floor(c.x) + 73, floor(c.y) - 46)) : silk(0, one, t))
    }
    if (two.x > 0 && two.x < 1 && two.y > 0 && two.y < 1) {
      color = vec3(two.y < playing(2) ? panda(vec2(floor(c.x) + 32, floor(c.y) - 45)) : silk(1, two, t))
    }
    color = vec3(color * (1 - 0.94 * hushAt(late + 0.3) + 1.1 * crestAt(late) + 0.4 * near * (1 - max(playing(1), playing(2)))) + vec3(0.004, 0.008, 0.013))
    clear = 0
  }
  if (ball.w > 0.5) {
    color = vec3(ball.rgb * (1 - 0.95 * hushAt(climb) + 1.4 * crestAt(climb) + 0.5 * near) * pack1 + vec3(0.005, 0.006, 0.013))
    clear = 0
  }
  // Trees and lamps along the far bank.
  const shrub = 3.5 * S + 3.6 * S * noise(vec2(cell.x * 0.16 / S, 3)) + 1.6 * hash(vec2(floor(cell.x / 2), 9))
  if (y < shrub) {
    const lamp = mod(cell.x, 11) < 1 && y >= 3 && y < 5
    color = vec3(lamp ? vec3(1, 0.76, 0.42) * (1 - 0.5 * hush) : vec3(0.006, 0.022, 0.02) * (0.6 + noise(vec2(cell * 0.5))) + vec3(0.05, 0.045, 0.018) * exp(-abs(mod(cell.x + 5, 11) - 5) / 2) * (1 - hush))
    clear = 0
  }
  if (y < 2) {
    color = vec3(y < 1 ? vec3(0.02, 0.035, 0.04) : vec3(0.7, 0.5, 0.24) * (0.45 + 0.4 * hash(vec2(floor(cell.x / 5), 4))) * (1 - 0.8 * hush))
  }
  return keep(color, p.pixel, clear)
})

// Red lamps on the tall roofs: they breathe, and stay on when the rest is dark.
const beacon = (at: vec2, spot: vec2, late: number): vec3 => {
  const d = length(vec2(at - spot))
  return vec3(vec3(1, 0.1, 0.08) * (0.25 + 0.75 * sq(0.5 + 0.5 * sin(time * 1.9 + late))) * (exp(-d / 5) * 0.4 + (d < 2.4 ? 1.1 : 0)))
}
const PIX: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  const H = size.y
  const S = scaleOf()
  const at = p.point
  const cell = vec2(floor(p.cell))
  const down = HORIZON - p.uv.y
  const near = nearAt(at, 110)
  let color = vec3(0)
  // Behind each of a pair of figures it is darkest, whatever stands there.
  const o = vec2(at.x - 0.5 * (at.x < room().z ? room().x + column().x : room().y + column().y), at.y - 0.5 * H)
  const veil = isPair() * isUp() * smoothstep(1.35, 0.5, length(vec2(o.x / (0.27 * H), o.y / (0.26 * H))))
  if (down <= 0) {
    const stage = STAGE.at(p.cell)
    color = vec3(stage.rgb * stage.rgb * 2)
    const hush = hushAt(1.8)
    const star = hash(vec2(cell * vec2(1.3, 0.7)))
    color = vec3(color + vec3(0.7, 0.9, 1) * (star > 0.9993 - 0.0028 * hush - 0.007 * near ? 0.6 + max(hush, near) : 0) * smoothstep(0.25 - 0.2 * hush, 0.6 - 0.35 * max(hush, near), -down) * (0.28 + 0.25 * sin(time * 0.9 + star * 90000)) * stage.w)
    // For the show the city turns its lights off, from the roofs down; only the beacons stay.
    color = vec3(color * (1 - (isPair() > 0.5 ? 0.8 : 0.5) * isUp() * smoothstep(-0.42, -0.2, down) - 0.35 * isUp() * smoothstep(-0.2, -0.42, down)) * (1 - 0.82 * veil))
    const base = HORIZON * H
    color = vec3(color + beacon(at, vec2((pearlAt() + 0.5) * CELL, base + 129 * S * CELL), 0) + beacon(at, vec2((tallAt() + 1.6 * S + 5 * S) * CELL, base + 168 * S * CELL), 2) + beacon(at, vec2((tallAt() - 52 * S + 0.5) * CELL, base + 93 * S * CELL), 4))
  } else {
    // The river draws every light out into a long trembling column.
    const deep = 1 / (down * 8 + 0.14)
    const f = vec2((p.uv.x - 0.5) * size.x / H * deep * 9, deep * 7 + time * 0.14)
    const wave = vec2(noise(vec2(f * vec2(1.1, 4))) - 0.5, noise(vec2(f * vec2(2.3, 9) + 7)) - 0.5)
    const chop = wave.x + wave.y
    const x = p.uv.x + wave.x * 0.011 * smoothstep(0, 0.1, down)
    const from = HORIZON + down * 0.92 + wave.y * 0.09 * smoothstep(0, 0.08, down)
    const long = 0.05 * smoothstep(0, 0.16, down)
    const a = STAGE.sample(vec2(x, from), 0)
    const b = STAGE.sample(vec2(x, from + 0.5 * long), 0)
    const c = STAGE.sample(vec2(x, max(from - 0.5 * long, HORIZON + 0.004)), 0)
    const d = STAGE.sample(vec2(x, from + long), 0)
    const sum = vec3((a.rgb * a.rgb + b.rgb * b.rgb + c.rgb * c.rgb + d.rgb * d.rgb) * 0.5)
    color = vec3(sum * mix(1.05, 0.62, smoothstep(0, 0.24, down)) * max(0.8 + 1.25 * chop, 0.42) + vec3(0.002, 0.009, 0.017))
    const glint = smoothstep(0.34, 0.52, chop) * exp(-down * 8)
    color = vec3(color + vec3(0.2, 0.62, 0.58) * glint * 0.2 * (1 - 0.8 * hushAt(1.8)) + vec3(0.4, 0.95, 0.85) * near * smoothstep(0.1, 0.5, chop) * 0.5)
    color = vec3(color * (1 - (isPair() > 0.5 ? 0.66 : 0.4) * isUp()))
    color = vec3(color * smoothstep(-0.02, 0.004, down))
  }
  return vec4(develop(max(color, vec3(0)), p.uv), 1)
})

// ---- the drone show -----------------------------------------------------------------------------------------------

// A point of figure k for drone i: x, y and depth, in shares of the show's half width; w picks its color, 0 to 1. t runs.
// A phoenix with beating wings and five long feathers.
const phoenix = (i: number, t: number): vec4 => {
  const own = hash(vec2(i, 7))
  if (i < 1080) {
    const s = i < 540 ? 1 : -1
    const j = mod(i, 540)
    const isLong = j < 364
    // Along the wing: shoulder, wrist, tip. Fourteen long feathers leave it, over them eleven short ones; its edge is drawn twice.
    const isEdge = j > 495.5
    const k = isLong ? floor(j / 26) : isEdge ? 0 : floor((j - 364) / 12)
    const u = isLong ? (j - k * 26) / 25 : isEdge ? 0 : (j - 364 - k * 12) / 11
    const a = isLong ? (k + 0.5) / 14 : isEdge ? (j - 496) / 43 : (k + 0.5) / 11
    const arm = vec2(0.06 + 0.6 * a, 0.1 + 0.38 * sin(2.25 * a) + 0.02 * a)
    const way = isLong ? mix(-1.86, 0.2, a * a * 0.35 + a * 0.65) : mix(-1.7, -0.25, a)
    const long = (isLong ? mix(0.3, 0.45, sin(a * 2.4)) : 0.13) * u
    const bow = way - 0.42 * u * u * (1 - 0.6 * a)
    const w = vec2(arm + vec2(cos(bow), sin(bow)) * long)
    const lift = (0.2 * sin(t * 1.5) - 0.02) * (1 + 0.45 * w.x)
    if (isPair() > 0.5) {
      const up = vec2(turn2(vec2(w - vec2(0.05, 0.1)), 0.2 + 0.8 * lift) + vec2(0.05, 0.1))
      return vec4(s * up.x, up.y, 0.2 + 0.4 * lift, isEdge ? 0.04 : isLong ? 0.24 + 0.72 * u : 0.1 + 0.2 * u)
    }
    return vec4(s * (w.x * cos(lift) - (w.y - 0.1) * 0.4 * sin(lift)), w.y + w.x * sin(lift) * 0.8, 0.12 + w.x * sin(lift) * 0.7, isEdge ? 0.04 : isLong ? 0.24 + 0.72 * u : 0.1 + 0.2 * u)
  }
  if (i < 1190) {
    const u = (i - 1080) / 110
    const a = i * 2.4
    return vec4(0.08 * sqrt(u) * cos(a), 0.06 + 0.19 * sqrt(u) * sin(a), 0.2, 0.04 + 0.22 * u)
  }
  if (i < 1290) {
    // Neck, head, beak and a crest of three plumes.
    const u = (i - 1190) / 100
    if (u < 0.42) {
      const v = u / 0.42
      return vec4(0.05 * sin(v * 4.6) + (mod(i, 2) - 0.5) * 0.055 * (1.25 - v), 0.23 + 0.24 * v, 0.2, 0.05)
    }
    if (u < 0.66) {
      const a = i * 2.4
      const f = sqrt((u - 0.42) / 0.24)
      return vec4(-0.055 + 0.04 * f * cos(a), 0.5 + 0.033 * f * sin(a), 0.2, 0.02)
    }
    if (u < 0.74) {
      const v = (u - 0.66) / 0.08
      return vec4(-0.095 - 0.06 * v, 0.496 - 0.028 * v, 0.2, 0.3)
    }
    const k = mod(i, 3)
    const v = (u - 0.74) / 0.26
    return vec4(-0.03 + v * (0.045 + 0.055 * k), 0.525 + v * (0.15 - 0.035 * k) + 0.01 * sin(t * 2 + k), 0.2, 0.55 + 0.4 * v)
  }
  // Five tail feathers, each with an eye at its end.
  const j = i - 1290
  const k = mod(j, 5) - 2
  const u = floor(j / 5) / 61
  const v = min(u / 0.72, 1)
  const mid = vec2(k * (0.035 + 0.1 * v) + (0.17 + 0.012 * k) * sin(v * 4.6 + 0.3 * sin(t * 0.7)) * v + 0.02 * sin(t * 1.4 - v * 5 + k) * v, -0.12 - (0.66 - 0.07 * abs(k - 0.6)) * v)
  if (u > 0.72) {
    const a = j * 2.4
    const r = 0.056 * sqrt(own)
    return vec4(mid + vec2(cos(a) * r, sin(a) * r * 1.25 - 0.05), 0.1, r < 0.03 ? 0.02 : 0.95)
  }
  return vec4(mid + vec2((own - 0.5) * 0.024, 0), 0.1, 0.24 + 0.62 * v)
}
// A magnolia, the city's flower, from the side: seven petals like a cup that opens, a twig with a bud and a leaf. The petals behind
// are drawn only as far down as the ones before them leave them in sight.
const magnolia = (i: number, t: number, age: number): vec4 => {
  const open = smoothstep(0.8, 5, age)
  const sway = 0.05 * sin(t * 0.7)
  const foot = vec2(0.03, -0.36)
  if (i < 1190) {
    const k = floor(i / 170)
    const j = i - k * 170
    const isLeft = mod(k, 2) < 0.5 ? -1 : 1
    // Two in front, two that fall outward, three behind.
    const lean = (k < 1.5 ? 0.3 : k < 3.5 ? 1.18 : k < 5.5 ? 0.66 : 0) * isLeft * mix(0.35, 1, open) + sway
    const long = k < 1.5 ? 0.78 : k < 3.5 ? 0.86 : k < 5.5 ? 1.02 : 1.12
    const wide = k < 1.5 ? 0.25 : k < 3.5 ? 0.17 : 0.23
    const from = k < 1.5 ? 0 : k < 3.5 ? 0.16 : k < 5.5 ? 0.42 : 0.6
    const isEdge = j < 110
    const u = isEdge ? mix(from, 1, floor(j / 2) / 54) : mix(from + 0.05, 0.9, floor((j - 110) / 2) / 30)
    const v = (mod(j, 2) - 0.5) * (isEdge ? 2 : 0.62)
    // Round below, with a short tip, and bent back a little at the end.
    const w = wide * pow(sin(PI * pow(u, 0.86)), 0.72) * v
    const a = lean + isLeft * (k > 5.5 ? 0 : 1) * (k > 1.5 && k < 3.5 ? 0.5 : -0.16) * u * open
    // The inner edges of the petals behind lie hidden by the front ones.
    const at = vec2(foot + vec2(sin(a) * u * long + cos(a) * w, cos(a) * u * long - sin(a) * w))
    return vec4(at.x, at.y, isEdge ? 0.1 : -0.1, isEdge ? 0.22 + 0.56 * u : 0.12 + 0.36 * u)
  }
  if (i < 1390) {
    // The twig: a gentle bow from the lower left, two strands thick.
    const u = floor((i - 1190) / 2) / 99
    const at = vec2(mix(-0.86, foot.x, u), mix(-0.86, foot.y - 0.02, u) - 0.15 * sin(PI * u) + (mod(i, 2) - 0.5) * 0.022)
    return vec4(at.x, at.y, -0.1, 0.05)
  }
  if (i < 1490) {
    // A bud on a short shoot.
    const j = i - 1390
    const u = floor(j / 2) / 49
    const w = u < 0.3 ? 0.012 : 0.075 * pow(sin(PI * pow((u - 0.3) / 0.7, 0.8)), 0.8)
    const o = vec2(turn2(vec2((mod(j, 2) - 0.5) * 2 * w, 0.5 * u), 0.32 - sway))
    return vec4(-0.52 + o.x, -0.75 + o.y, 0, u < 0.3 ? 0.05 : 0.2 + 0.4 * u)
  }
  // The leaf.
  const j = i - 1490
  const u = floor(j / 2) / 54
  const o = vec2(turn2(vec2((mod(j, 2) - 0.5) * 2 * 0.09 * pow(sin(PI * pow(u, 0.8)), 0.8), 0.52 * u), -1.25 + sway))
  return vec4(-0.2 + o.x, -0.66 + o.y, 0, 1)
}
// Two koi that circle each other, seen from above.
const koi = (i: number, t: number): vec4 => {
  const own = hash(vec2(i, 13))
  if (i > 1439.5) {
    // Rings on the water.
    const a = i * 2 * PI / 160
    const r = 0.25 + 0.62 * fract(t * 0.1 + mod(i, 2) * 0.5)
    return vec4(r * cos(a) * 1.25, r * sin(a), -0.3, 0.98)
  }
  const s = i < 720 ? 0 : 1
  const j = mod(i, 720)
  let b = 0
  let v = 0
  let tint = 0.3
  if (j < 150) {
    b = floor(j / 2) / 74 * 0.78
    v = mod(j, 2) * 2 - 1
  } else if (j < 430) {
    b = 0.05 + 0.7 * fract(j * 0.618)
    v = 1.5 * (own - 0.5) * 1.1
    tint = noise(vec2(b * 7 + s * 5, v * 1.6 + 3)) > 0.5 ? 0.05 : 0.6
  }
  const wide = 0.125 * pow(sin(PI * clamp(0.025 + b * 1.25, 0, 1)), 0.75) + 0.006
  let side = v * wide
  if (j >= 430 && j < 547) {
    // The tail, a veil of nine rays.
    const k = mod(j, 9) - 4
    const u = floor((j - 430) / 9) / 12
    b = 0.76 + 0.34 * u * (1 - 0.05 * abs(k))
    side = k * 0.042 * u + 0.05 * u * sin(t * 2.6 - u * 2)
    tint = 0.35 + 0.5 * u
  } else if (j >= 547) {
    // Four fins.
    const k = mod(j, 4)
    const u = floor((j - 547) / 4) / 43
    const ray = fract(u * 5)
    const f = floor(u * 5) / 5
    const near = k < 1.5
    b = (near ? 0.2 : 0.52) + ray * ((near ? 0.1 : 0.07) + 0.1 * f)
    side = (mod(k, 2) * 2 - 1) * ((near ? 0.11 : 0.075) + ray * (near ? 0.2 : 0.11) * (1 - 0.5 * f) * (1 + 0.12 * sin(t * 1.9 + s)))
    tint = 0.45 + 0.45 * ray
  }
  // The body lies on a circle, and beats from side to side toward the tail.
  const swim = side + 0.05 * b * sin(t * 2.6 - b * 5 + s * 2)
  const a = s * PI + t * 0.3 - (b - 0.35) * 1.9
  const r = 0.46 + swim
  return vec4(r * cos(a) * 1.25, r * sin(a), 0.1 * cos(b * 3), tint * 0.5 + (s > 0.5 ? 0.5 : 0))
}
// A junk under three battened sails.
const junk = (i: number, t: number): vec4 => {
  const own = hash(vec2(i, 17))
  const roll = 0.035 * sin(t * 0.9)
  let q = vec2(0)
  let tint = 0.6
  if (i < 900) {
    const k = i < 260 ? 0 : i < 640 ? 1 : 2
    const j = i - (k < 0.5 ? 0 : k < 1.5 ? 260 : 640)
    const n = k > 0.5 && k < 1.5 ? 380 : 260
    const foot = k < 0.5 ? vec2(-0.5, -0.14) : k < 1.5 ? vec2(-0.06, -0.18) : vec2(0.42, -0.12)
    const tall = k < 0.5 ? 0.52 : k < 1.5 ? 0.86 : 0.5
    const wide = k < 0.5 ? 0.3 : k < 1.5 ? 0.46 : 0.28
    // Battens first, then the two edges.
    const isBatten = j < n * 0.7
    const v = isBatten ? floor(mod(j, 7)) / 6 : fract(j * 0.618)
    const u = isBatten ? floor(j / 7) / (n * 0.1 - 1) : mod(j, 2)
    const belly = 0.05 * sin(PI * v) + 0.02 * sin(t * 1.2 + v * 3 + k)
    const span = wide * (1 - 0.42 * v * v)
    q = vec2(foot + vec2(-0.34 * span + u * span + belly * u + 0.1 * v * u, tall * v + 0.13 * u * (1 - 0.2 * v) - 0.05 * sin(PI * u)))
    tint = 0.05 + 0.3 * v + 0.15 * u
  } else if (i < 1150) {
    // The hull rises at both ends.
    const u = floor((i - 900) / 5) / 49
    const v = mod(i, 5) / 4
    const x = mix(-0.78, 0.8, u)
    q = vec2(x * (1 - 0.16 * v), mix(-0.24 + 0.3 * pow(abs(x + 0.05), 2.4), -0.46 + 0.1 * pow(abs(x), 3), v))
    tint = v > 0.9 || v < 0.1 ? 0.5 : 0.42
  } else if (i < 1240) {
    const k = mod(i, 3)
    const v = floor((i - 1150) / 3) / 29
    q = vec2((k < 0.5 ? -0.5 : k < 1.5 ? -0.06 : 0.42) + (v > 0.75 ? (v - 0.75) * 0.6 : 0), (k < 0.5 ? 0.38 : k < 1.5 ? 0.7 : 0.38) + 0.1 * min(v, 0.75) + (v > 0.75 ? 0.02 * sin(t * 4 + v * 20) : 0))
    tint = 0.02
  } else {
    const k = mod(i, 4)
    const x = mix(-1.05, 1.05, floor((i - 1240) / 4) / 89)
    return vec4(x, -0.5 - 0.1 * k + 0.03 * sin(x * 11 + t * 1.6 + k * 1.7), 0.2 * k - 0.2, 0.75 + 0.07 * k)
  }
  const r = turn2(q, roll)
  return vec4(r.x, r.y, 0.2 * sin(r.x * 2 + 0.6), tint)
}
// A silk lantern that turns, with a tassel.
const lantern = (i: number, t: number): vec4 => {
  if (i < 1080) {
    const k = floor(i / 60)
    const u = (i - k * 60) / 59
    const a = k / 18 * 2 * PI + t * 0.45
    const v = (u - 0.5) * PI * 0.86
    return vec4(0.6 * cos(v) * cos(a), 0.12 + 0.42 * sin(v), 0.6 * cos(v) * sin(a), 0.1 + 0.3 * abs(u - 0.5))
  }
  if (i < 1240) {
    const s = i < 1160 ? 1 : -1
    const a = mod(i, 40) / 40 * 2 * PI + t * 0.45
    const r = mod(i, 2) > 0.5 ? 0.15 : 0.12
    return vec4(r * cos(a), 0.12 + s * (0.42 + (mod(i, 2) > 0.5 ? 0 : 0.045)), r * sin(a), 0.02)
  }
  if (i < 1504) {
    const k = mod(i, 11)
    const v = floor((i - 1240) / 11) / 23
    const a = k / 11 * 2 * PI + t * 0.45
    const r = 0.05 + 0.02 * v
    return vec4(r * cos(a) + 0.05 * v * v * sin(t * 1.3), -0.36 - 0.48 * v, r * sin(a), 0.62 + 0.3 * v)
  }
  const a = (i - 1504) / 96 * PI
  return vec4(0.14 * cos(a), 0.58 + 0.2 * sin(a), 0, 0.02)
}
const figure = (k: number, i: number, t: number, age: number): vec4 =>
  k < 0.5 ? phoenix(i, t) : k < 1.5 ? magnolia(i, t, age) : k < 2.5 ? koi(i, t) : k < 3.5 ? junk(i, t) : lantern(i, t)
// The color of a tint in figure k.
const dye = (k: number, c: number): vec3 => {
  if (k < 0.5) {
    return vec3(mix(mix(vec3(1, 0.86, 0.45), vec3(1, 0.36, 0.2), smoothstep(0.02, 0.35, c)), mix(vec3(1, 0.16, 0.6), vec3(0.3, 0.9, 1), smoothstep(0.62, 0.95, c)), smoothstep(0.3, 0.66, c)))
  }
  if (k < 1.5) {
    return vec3(c > 0.95 ? vec3(0.2, 0.95, 0.55) : c < 0.1 ? vec3(0.8, 0.42, 0.16) : mix(vec3(1, 0.3, 0.62), vec3(1, 0.94, 0.98), smoothstep(0.2, 0.75, c)))
  }
  if (k < 2.5) {
    return vec3(c > 0.97 ? vec3(0.1, 0.5, 0.6) : c < 0.5 ? mix(vec3(1, 0.28, 0.12), vec3(1, 0.93, 0.86), smoothstep(0.03, 0.2, c)) : mix(vec3(0.95, 0.66, 0.16), vec3(0.66, 1, 0.94), smoothstep(0.53, 0.72, c)))
  }
  if (k < 3.5) {
    return vec3(c > 0.7 ? mix(vec3(0.1, 0.55, 0.85), vec3(0.4, 0.98, 0.9), (c - 0.75) * 4) : mix(vec3(1, 0.25, 0.16), vec3(1, 0.8, 0.36), smoothstep(0.05, 0.5, c)))
  }
  return vec3(c < 0.05 ? vec3(1, 0.85, 0.42) : mix(vec3(1, 0.34, 0.18), vec3(1, 0.14, 0.3), smoothstep(0.1, 0.5, c)))
}
// Every drone's place: it flies in a curve toward the one it is given. w: how bright it shines.
const PLACES: Buffer = buffer({ size: [40, 40], float: 32 }, (p: Pixel): vec4 => {
  const was = PLACES.at(p.cell)
  const c = vec2(floor(p.cell))
  const i = c.x + 40 * c.y
  const own = hash(vec2(i, 23))
  const show = SHOW.at(vec2(0))
  // On the ground they stand in rows on the far bank, under the show's middle.
  const home = vec3((c.x - 19.5) / 19.5 * 0.9, -1.15, 0)
  if (first || show.y > HOLD + 6) {
    return vec4(home, 0)
  }
  const isBack = show.y > HOLD
  const goal = figure(show.x, part(i), time, show.y)
  const to = isBack ? home : vec3(goal.xyz)
  const wait = isBack ? HOLD + 1.6 * own : (was.w < 0.05 ? 0.1 + 0.015 * c.y : 0) + 0.7 * own
  const go = smoothstep(wait, wait + 1.2, show.y)
  const d = vec3(to - was.xyz)
  const step = min(dt * (isBack ? 1.3 : 2.7 + 1.2 * own) * go, 1)
  const curl = 0.7 * (own - 0.3) * exp(-3 / max(length(d) * 6, 0.01))
  return vec4(was.xyz + (d + vec3(-1 * d.y, d.x, 0) * curl) * step, clamp(was.w + dt * (isBack ? (show.y > HOLD + 2.4 ? -0.8 : 0) : go > 0 ? 1.4 : 0), 0, 1))
})
// The middle of a figure and its half width, in points.
const heart = (side: number): vec3 => {
  const c = column()
  const r = room()
  if (side !== 0) {
    const wide = side < 0 ? c.x - r.x : r.y - c.y
    // How large each figure can be in a field of 0.33 window heights, and where its middle lies.
    const k = SHOW.at(vec2(0)).x
    const f = vec2(k < 0.5 ? vec2(0.168, 0.5) : k < 1.5 ? vec2(0.165, 0.49) : k < 2.5 ? vec2(0.158, 0.505) : k < 3.5 ? vec2(0.172, 0.505) : vec2(0.2, 0.515))
    return vec3(side < 0 ? r.x + 0.5 * wide : r.y - 0.5 * wide, f.y * size.y, min(f.x, 0.7 * wide / size.y) * size.y)
  }
  return vec3(0.5 * (c.x + c.y), mix(0.61, 0.715, r.w) * size.y, min(mix(0.22, 0.325, r.w) * size.y, mix(0.44, 0.5, r.w) * (r.y - r.x) * mix(1, 0.62, r.w)))
}
// The drones, and before them their picture in the river.
const drones = shapes({ count: 1, instances: 3200, draw: 'points', into: PIX, cover: 0.78, blend: 'add' }, (v: number, i: number) => {
  const j = mod(i, 1600)
  const isWet = i < 1599.5
  const place = PLACES.at(vec2(mod(j, 40), floor(j / 40)))
  const show = SHOW.at(vec2(0))
  const own = hash(vec2(j, 29))
  const side = wing(j)
  const h = heart(side)
  const deep = 1 / (1 - 0.22 * place.z)
  const x = h.x + place.x * h.z * deep * (side > 0 ? -1 : 1)
  const y = h.y + place.y * h.z * deep
  const base = HORIZON * size.y
  const wave = noise(vec2(x * 0.02, y * 0.05 - time * 1.1)) - 0.5
  const at = isWet ? vec2(x + 22 * wave, base - 0.4 * max(y - base, 0) + 9 * wave) : vec2(x, y)
  const hue = dye(show.x, figure(show.x, part(j), time, show.y).w)
  // They twinkle a little, each by itself, and a slow light runs across the figure.
  const run = 0.8 + 0.2 * sin(time * (0.8 + own) + own * 40) + 0.55 * exp(-sq(place.x + place.y * 0.6 + 1.9 - 4 * fract(time * 0.16)) * 9)
  const power = place.w * run * mix(0.55, 1, room().w) * (0.6 + 0.4 * smoothstep(-0.5, 0.4, place.z)) * (isWet ? 0.42 * (0.35 + 1.3 * step2(-0.05, wave)) : 1.15)
  return { at: onto(snap(at)), size: (isWet ? 3 : place.z > (side !== 0 ? 0.3 : 0.12) ? 9 : 7) * (0.6 + 0.2 * artPixel()), a: vec4(hue * power, isWet ? 1 : 0), hide: place.w < 0.01 || place.y < -1.1 && !isWet }
}, (p: Spot): vec4 => {
  if (p.a.w > 0.5) {
    return vec4(p.a.rgb * (abs(p.coord.y - 0.5) < 0.2 ? 1 : 0.35), 0)
  }
  // A white heart, a colored body, a faint halo.
  const d = length(vec2(p.coord - 0.5)) * 8
  if (isPair() > 0.5) {
    return vec4(p.a.rgb * (d < 1.3 ? 0.8 : 0.07 * exp(-d * 0.4)), 0)
  }
  return vec4(p.a.rgb * (d < 1.15 ? 1.1 : 0.13 * exp(-d * 0.55)) + dot(p.a.rgb, vec3(0.3, 0.4, 0.3)) * (d < 0.6 ? 0.5 : 0), 0)
})

// ---- the dragons --------------------------------------------------------------------------------------------------

// The room a dragon flies in: from, to, foot and height. It reaches in over the conversation's edge.
const lair = (side: number): vec4 => {
  const g = gauge(side > 0.5)
  const more = 0.42 * (g.y - g.x) * g.w
  return vec4(side > 0.5 ? max(g.x - more, room().z + 40) : g.x, side > 0.5 ? g.y : min(g.y + more, room().z - 40), g.z + 2, size.y - g.z - 14)
}
// How large a dragon's pixels are, in points: half thickness and head follow it.
const unitOf = (side: number): number => (side > 1.5 ? artPixel() : max(floor(lair(side).w / 160 * 2 + 0.3) * 0.5, 0.5) * CELL)
// A place on a dragon, u from tail to neck. The third one flies the lying eight.
const spine = (side: number, u: number, t: number): vec2 => {
  if (side > 1.5) {
    return knot(time * 0.075 - (1 - u) * 0.8)
  }
  const f = lair(side)
  const wide = f.y - f.x
  const w = u * 2 * PI * 1.62 - 2.65
  const x = wide * (0.03 + 0.79 * u) - 0.035 * wide * sin(2 * w + 0.4)
  const high = 0.27 * f.w * (0.8 + 0.2 * u)
  return vec2(side > 0.5 ? f.y - x : f.x + x, f.z + 0.5 * f.w + high * sin(w + 0.22 * sin(t * 0.55 + side) * (1 - 0.7 * u)) + 0.02 * f.w * sin(t * 0.9 + side * 2))
}
// How thick it is there, in its own pixels.
const girth = (u: number): number => 1 + 5.6 * smoothstep(0, 0.45, u) - 1.6 * smoothstep(0.75, 1, u)
const hueOf = (side: number): vec3 => vec3(mix(moonlit(side, tone(side, levelOf(side))), vec3(1, 0.72, 0.26), asking() * (0.4 + 0.4 * sin(time * 2.4))))
// The light of a dragon's skin: shade 0 dark to 1 pale; on is how much of it is lit.
const scales = (hue: vec3, shade: number, on: number): vec3 => {
  const full = vec3(shade < 0.4 ? hue * hue * 0.34 : shade < 0.7 ? hue * 0.85 : mix(hue, vec3(1, 0.97, 0.86), 0.62))
  const dull = vec3(hue * (shade < 0.4 ? 0.03 : shade < 0.7 ? 0.2 : 0.42) + vec3(0.004, 0.008, 0.012))
  return vec3(mix(dull, full, on))
}
const dragons = shapes({ count: 132, instances: 3, draw: 'strip', into: PIX, cover: 0.26 }, (v: number, i: number) => {
  const t = time + clocks().y
  const u = floor(v / 2) / 65
  const at = spine(i, u, t)
  const to = vec2(spine(i, u + 0.006, t) - spine(i, u - 0.006, t))
  const flip = i > 0.5 && i < 1.5 ? -1 : 1
  const n = vec2(vec2(-1 * to.y, to.x) / max(length(to), 0.001)) * flip
  const unit = unitOf(i)
  const reach = girth(u) + 4.5
  const s = mod(v, 2) > 0.5 ? 1 : -1
  return { at: onto(vec2(at + n * s * reach * unit)), a: vec4(u, s * reach, i, unit), b: vec4(i > 1.5 ? packing() : 1, 0, 0, 0), hide: i > 1.5 && packing() < 0.02 }
}, (p: Spot): vec4 => {
  const u = p.a.x
  const v = p.a.y
  const i = floor(p.a.z + 0.5)
  const isLoop = i > 1.5
  const f = lair(min(i, 1))
  // Along the body, in its own pixels.
  const s = u * (isLoop ? 400 : 1.55 * (f.y - f.x) / p.a.w)
  const thick = girth(u)
  const hue = vec3(isLoop ? mix(tone(0, 0), tone(1, 0), smoothstep(0.1, 0.9, u)) : hueOf(i))
  // Nine tenths of the scale are the body, the last one is the head.
  const on = isLoop ? p.b.x : litAt(u * 0.9, levelOf(i))
  const row = floor(v + 0.5)
  const along = floor(s)
  // A crest of flames along the back, scales in rows, ribs along the belly.
  const isCrest = v > thick && v < thick + 1 + 2.6 * fract(along / 5) && u < 0.97 && u > 0.05
  const isBelly = v < -0.45 * thick
  const isEdge = v > thick - 1 || v < 1 - thick
  if (v > thick && !isCrest || v < -1 * thick || p.a.x < 0.004) {
    const far = max(abs(v) - thick, 0)
    return vec4(hue * 0.13 * on * exp(-far * 0.6), 0)
  }
  const k = mod(along + 2 * mod(floor(row / 2), 2), 4)
  const shade = isCrest ? (v > thick + 1.4 ? 0.9 : 0.55) : isBelly ? (mod(along, 3) < 0.5 ? 0.2 : 0.95) : isEdge ? 0.55 : k < 0.5 ? 0.2 : k < 1.5 && mod(row, 2) < 0.5 ? 0.95 : 0.55
  // Light runs toward the head, fast while the context is packed.
  const run = exp(-7 * fract(time * (0.14 + 0.14 * busy()) - u)) * on
  const paint = scales(hue, shade, on)
  return vec4(paint * (1 + 0.45 * run + 0.4 * stirAt(p.point) * on), mix(0.72, 1, on) * p.b.x)
})
const DRAGON = table([
  [0, 12291, 0], [3072, 199691, 0], [61488, 207912, 2], [164800, 174758, 26], [108556, 174762, 426],
  [170736, 153254, 2730], [109056, 65962, 10103], [170032, 422, 13104], [109504, 21866, 0], [158220, 223898, 7645],
  [173744, 174697, 27306], [158336, 154278, 43690], [170508, 128682, 39338], [109296, 218794, 43691], [68096, 256682, 49066],
  [126976, 195322, 12170], [249792, 179215, 2560], [64752, 7936, 0], [3852, 960, 0], [960, 240, 0],
  [240, 48, 0], [48, 12, 0],
])
// Their heads, with whiskers that wave, a tail of flames each, and four claws.
const headOf = (at0: vec2, a0: vec4, b0: vec4): vec4 => {
  const side = floor(b0.x + 0.5)
  const flip = side < 0.5 || side > 1.5 && b0.y > 0 ? 1 : -1
  const q = vec2(floor((at0 - a0.xy) / a0.z + 0.5))
  const hue = vec3(side > 1.5 ? (a0.w > 0.5 ? tone(0, 0) : tone(1, 0)) : hueOf(side))
  const isHead = a0.w < 0.5
  const on = side > 1.5 ? b0.w : isHead ? max(litAt(0.955, levelOf(side)), 0.12) : litAt(0.01, levelOf(side))
  // The head keeps level; the lying eight's turns with the flight, in steps of an eighth.
  const a = side > 1.5 ? floor(atan(b0.z, b0.y * flip) / (PI / 8) + 0.5) * PI / 8 : 0
  const r = turn2(vec2(q.x * flip, q.y), -1 * a)
  if (isHead) {
    const c = vec2(floor(r + vec2(7.5, 9.5)))
    if (c.x >= 0 && c.x < 27 && c.y >= 0 && c.y < 22) {
      const rows = DRAGON.at(c.y)
      const part = floor(c.x / 9)
      const ink = mod(floor((part < 0.5 ? rows.x : part < 1.5 ? rows.y : rows.z) / pow(4, c.x - part * 9) + 0.001), 4)
      if (ink > 0.5) {
        const isEye = c.x > 13.5 && c.x < 17.5 && c.y > 10.5 && c.y < 13.5 && ink < 1.5
        const isHorn = c.y > 14.5 && c.x < 17
        const paint = isEye ? vec3(1, 0.98, 0.8) : scales(vec3(isHorn && ink > 2.5 ? vec3(1, 0.76, 0.3) : hue), ink < 1.5 ? 0.2 : ink < 2.5 ? 0.55 : 0.95, on)
        return vec4(paint * b0.w, mix(0.8, 1, on) * b0.w)
      }
    }
    // Two whiskers from the lip.
    const x = r.x - 14
    const w1 = 4 + 0.018 * x * x + 2.4 * sin(x * 0.28 - time * 1.8)
    const w2 = -3 - 0.012 * x * x + 2 * sin(x * 0.24 - time * 1.5 + 1)
    if (x > 0 && x < 19 && (abs(r.y - w1) < 0.75 || abs(r.y - w2) < 0.75)) {
      return vec4(scales(vec3(1, 0.8, 0.42), 0.9, max(on, 0.3)) * b0.w, b0.w)
    }
    return vec4(hue * 0.12 * on * exp(-length(r) / 9), 0)
  }
  if (a0.w > 1.5) {
    // A leg that reaches forward, with four claws.
    const o = vec2(r.x, r.y + 3)
    const go = 1.6 * sin(time * 0.9 + a0.w * 2)
    const knee = vec2(5, -7)
    const foot = vec2(12 + go, -9)
    const limb = min(toLine(o, vec2(0, 0), knee) - 1.9, toLine(o, knee, foot) - 1.1)
    const claw = min(min(toLine(o, foot, vec2(foot + vec2(5, 2))), toLine(o, foot, vec2(foot + vec2(6, -2)))), min(toLine(o, foot, vec2(foot + vec2(3, -5))), toLine(o, foot, vec2(foot + vec2(-3, -3))))) - 0.6
    const lit1 = side > 1.5 ? b0.w : litAt(a0.w < 2.5 ? 0.28 : 0.612, levelOf(side))
    return limb < 0 ? vec4(scales(hue, limb > -0.9 ? 0.9 : 0.55, lit1) * b0.w, b0.w) : claw < 0 ? vec4(scales(vec3(1, 0.8, 0.42), 0.9, max(lit1, 0.3)) * b0.w, b0.w) : vec4(0)
  }
  // The tail: three plumes that stream back and curl.
  const back = turn2(q, -1 * atan(-1 * b0.z, -1 * b0.y))
  let plume = 9
  for (let k = 0; k < 3; k++) {
    const x = clamp(back.x, 0, 15 - 3 * abs(k - 1))
    const bow = (k - 1) * (1.2 + 2.6 * sin(x * 0.17)) + 1.1 * sin(x * 0.4 - time * 1.6 + k)
    plume = min(plume, length(vec2(back.x - x, back.y - bow)) - 1.7 * sin(0.4 + x * 0.17))
  }
  return plume < 0 ? vec4(scales(hue, plume > -0.7 ? 0.9 : 0.55, on) * b0.w, b0.w) : vec4(0)
}
// The dial is drawn as shapes of its own, the dragons above.
const dial = (at: vec2, g: vec4, side: number, level: number, near: number, t: number, hue: vec3): vec4 => vec4(0)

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

// ---- on the river -------------------------------------------------------------------------------------------------

// Boats, far ones first: three long barges with one lantern each, and the sightseeing boat, all of it lights.
const boatOf = (at0: vec2, a0: vec4, b0: vec4): vec4 => {
  const c = vec2(floor((at0 - a0.xy) / a0.z))
  const isWet = c.y < 0
  const x = floor(c.x * b0.x + (isWet ? 1.4 * sin(c.y * 1.3 + time * 2) : 0) + 0.5)
  const y = isWet ? floor(-0.8 * c.y - 1) : c.y
  const fade = isWet ? 0.42 * exp(c.y / 9) : 1
  if (a0.w < 2.5) {
    // A river barge: low and long, coal or sand under covers, the wheelhouse aft.
    const long = 30 + 6 * a0.w
    const isHull = y < 3 && x > -1 * long && x < long + y * 1.5
    const isLoad = y >= 3 && y < 5 + (mod(floor((x + 60) / 9), 2) < 0.5 ? 1 : 0) && x > -1 * long + 13 && x < long - 5
    const isRoom = y >= 3 && y < 9 && x > -1 * long + 2 && x < -1 * long + 11
    const isPane = isRoom && y > 5.5 && y < 7.5 && mod(x + 60, 3) > 0.5
    const isMast = x === long - 3 && y >= 3 && y < 10
    const lamp = length(vec2(x - long + 3, y - 10))
    const stern = length(vec2(x + long - 6, y - 10))
    const glow = (exp(-lamp / 1.8) + (lamp < 0.8 ? 1 : 0) + 0.8 * exp(-stern / 1.6)) * (0.9 + 0.1 * sin(time * 1.3 + a0.w))
    const on = isHull || isLoad || isRoom || isMast ? (isWet ? 0.5 : 1) : 0
    const paint = isPane ? vec3(1, 0.7, 0.34) : isRoom ? vec3(0.1, 0.1, 0.11) : isLoad ? vec3(0.03, 0.035, 0.04) : y > 1.5 ? vec3(0.07, 0.085, 0.095) : vec3(0.05, 0.016, 0.018)
    return vec4(paint * on * fade + vec3(1, 0.72, 0.36) * glow * fade, on)
  }
  // The sightseeing boat: three decks outlined in light, a small roof with lifted eaves over the top one.
  const deck = floor((y - 3) / 4)
  const isHull = y < 3 && x > -29 + y * 0.6 && x < 28 + y * 2.2
  const low = -26 + 5 * deck
  const high = 24 - 9 * deck
  const isDeck = y >= 3 && y < 15 && x > low && x < high
  const a = abs(x + 7)
  const isRoof = y >= 15 && y < 19 && a < 12 - (y - 15) * 2.6 + (y < 16 ? 1 : 0) || y === 16 && a > 11 && a < 14
  const isLine = isDeck && mod(y - 3, 4) > 2.5 || isHull && y > 1.5
  const isPost = isDeck && mod(x + 60, 7) < 0.5
  const hue = deck < -0.5 ? vec3(0.15, 0.95, 0.75) : deck < 0.5 ? vec3(1, 0.3, 0.6) : deck < 1.5 ? vec3(1, 0.7, 0.28) : vec3(0.3, 0.85, 1)
  const chase = 0.55 + 0.45 * sin(x * 0.4 - time * 2 + deck)
  const isPane = isDeck && !isLine && !isPost && mod(y - 3, 4) > 0.5
  const on = isHull || isDeck || isRoof ? (isWet ? 0.55 : 1) : 0
  const paint = isRoof ? vec3(1, 0.68, 0.26) * (y < 16.5 ? 1 : 0.5) : isLine ? hue * (0.5 + 0.6 * chase) : isPane ? vec3(1, 0.8, 0.48) * (0.3 + 0.5 * hash(vec2(floor(x / 2), deck + 3))) : isDeck ? vec3(0.1, 0.08, 0.08) : vec3(0.06, 0.09, 0.11)
  const far = max(max(abs(x) - 26, 0), abs(y - 8) - 8)
  return vec4(paint * on * fade + vec3(0.6, 0.35, 0.3) * 0.14 * exp(-max(far, 0) / 4) * fade, on)
}

// ---- the promenade ------------------------------------------------------------------------------------------------

// The Bund below us: a stone rail over the water, lamps, and small people who walk or stand and look across.
const quayOf = (at0: vec2, a0: vec4, b0: vec4): vec4 => {
  const unit = artPixel()
  const c = vec2(floor(at0 / unit))
  const top = floor(0.066 * size.y / unit)
  const off = hushAt(1.4)
  const lampAt = floor(c.x / 46) * 46 + 23
  const dx = c.x - lampAt
  let color = vec3(0)
  let hide = 0
  if (c.y < top) {
    // Paving in warm pools of light, planters with clipped hedges at its foot.
    const pool = exp(-sq(dx / 17)) * exp(-sq((c.y - top + 9) / 9))
    const tile = mod(c.x + 3 * floor(c.y / 3), 7) < 0.5 || mod(c.y, 3) < 0.5 ? 0.78 : 1
    color = vec3((vec3(0.04, 0.045, 0.058) + vec3(0.55, 0.34, 0.16) * pool * (1 - 0.75 * off)) * tile)
    const hedge = top - 21 + 2 * noise(vec2(c.x * 0.3, 2))
    if (c.y < hedge) {
      const bloom1 = hash(vec2(c.x, c.y * 1.7)) > 0.72 && c.y > hedge - 5 ? 1 : 0
      color = vec3(vec3(0.014, 0.055, 0.04) * (0.5 + 1.1 * noise(vec2(c * 0.6))) + vec3(0.13, 0.12, 0.035) * exp(-sq(dx / 14)) * (1 - off) * noise(vec2(c * 0.9)) + (mod(floor(c.x / 23), 2) < 0.5 ? vec3(0.62, 0.07, 0.09) : vec3(0.6, 0.38, 0.08)) * bloom1 * (0.35 + 0.65 * exp(-sq(dx / 14))) * (1 - 0.8 * off))
    }
    hide = 1
  }
  const post = c.y - top + 3
  if (post >= 0 && post < 5) {
    const isRail = post > 3.5 || post < 0.5 || mod(c.x, 3) < 0.5
    if (isRail) {
      color = vec3(vec3(0.075, 0.08, 0.095) * (post > 3.5 ? 1.7 : 0.8) + vec3(0.4, 0.24, 0.11) * exp(-sq(dx / 10)) * (1 - 0.75 * off) * (post > 3.5 ? 1 : 0.5))
      hide = 1
    }
  }
  // People: six pixels tall, as they are from up here.
  for (let k = 0; k < 2; k++) {
    const wide = 15 + 6 * k
    const pace = k < 0.5 ? 0 : (time * 1.1)
    const x = c.x - pace
    const n = floor(x / wide)
    const own = hash(vec2(n, 31 + k))
    const px1 = x - n * wide - floor(own * (wide - 5)) - 2
    const y = c.y - (top - 8 - 7 * k + (k < 0.5 ? 3 : 0))
    const step = k > 0.5 && y < 2 ? (mod(floor(time * 3 + own * 9), 2) < 0.5 ? 0 : 1) : 0
    const isBody = y >= 0 && y < 5 && (px1 === 0 || px1 === 1) || y >= 5 && y < 7 && (px1 === 0 || px1 === 1)
    if (own > 0.42 && isBody && !(y < 1.5 && px1 === step && k > 0.5)) {
      const coat = own > 0.86 ? vec3(0.7, 0.14, 0.16) : own > 0.74 ? vec3(0.14, 0.42, 0.5) : own > 0.6 ? vec3(0.62, 0.58, 0.52) : vec3(0.02, 0.026, 0.04)
      color = vec3(y > 5.5 ? vec3(0.03, 0.02, 0.02) : y > 4.5 ? vec3(0.62, 0.42, 0.32) : coat * (0.7 + 0.9 * exp(-sq(dx / 16)) * (1 - off)))
      hide = 1
    }
    if (own > 0.8 && k < 0.5 && y === 6 && px1 === 1) {
      color = vec3(0.6, 0.85, 1)
      hide = 1
    }
  }
  // Lamps: a post with three globes.
  const h = c.y - top + 9
  const isPole = abs(dx) < 0.6 && h >= 0 && h < 22 || abs(dx) < 1.6 && h >= 0 && h < 2 || abs(h - 19) < 0.6 && abs(dx) < 4
  if (isPole) {
    color = vec3(0.03, 0.045, 0.045)
    hide = 1
  }
  const globe = min(length(vec2(abs(dx) - 4, h - 21)), length(vec2(dx, h - 24)))
  const burn = 1 - 0.35 * off
  if (globe < 1.3) {
    color = vec3(vec3(1, 0.88, 0.62) * burn)
    hide = 1
  }
  color = vec3(color + vec3(1, 0.62, 0.28) * 0.4 * exp(-globe / 3.2) * burn * (globe < 1.3 ? 0 : 1))
  return vec4(color, hide)
}
// Boats, the quay before them, and the heads and claws of the dragons: one pass, from far to near.
const places = shapes({ count: 4, instances: 17, draw: 'strip', into: PIX, cover: 1.16 }, (v: number, i: number) => {
  if (i < 3.5) {
    const who = i - 0
    const unit = artPixel()
    const isBarge = who < 2.5
    const pulse = clocks()
    const way = isBarge ? (mod(who, 2) < 0.5 ? 1 : -1) : pulse.w < 1.5 ? 1 : -1
    const run = isBarge ? fract(time / (150 + 40 * who) + 0.31 + 0.37 * who) : pulse.z / voyage()
    const x = way > 0 ? mix(-160, size.x + 160, run) : mix(size.x + 160, -160, run)
    const y = size.y * (who < 0.5 ? 0.272 : who < 1.5 ? 0.232 : who < 2.5 ? 0.148 : 0.19) + 0.8 * sin(time * 0.8 + who)
    const o = snap(vec2(x, y))
    const m = corner(v, vec2(-46, -26), vec2(46, 24))
    return { at: onto(vec2(o + m * unit)), a: vec4(o, unit, i), b: vec4(way, 0, 0, 0), hide: !isBarge && pulse.z > voyage() }
  }
  if (i < 4.5) {
    const who = i - 4
    return { at: onto(corner(v, vec2(0), vec2(size.x, 0.066 * size.y + 26 * artPixel()))), a: vec4(0, 0, 0, i), b: vec4(0), hide: i < 0 }
  }
  const who = i - 5
  const t = time + clocks().y
  const kind = floor(who / 3)
  const side = mod(who, 3)
  const u = kind < 0.5 ? 1 : kind < 1.5 ? 0 : kind < 2.5 ? 0.31 : 0.68
  const at = snap(spine(side, u, t))
  const to = vec2(spine(side, u + 0.004, t) - spine(side, u - 0.01, t))
  const d = vec2(to / max(length(to), 0.001))
  const unit = unitOf(side)
  // The two gauges keep level and need little room; what flies the lying eight turns.
  const isWest = side < 0.5
  const low = side > 1.5 ? vec2(kind < 0.5 ? -36 : -22) : kind < 0.5 ? vec2(isWest ? -16 : -35, -17) : kind < 1.5 ? vec2(-21) : vec2(isWest ? -5 : -22, -20)
  const high = side > 1.5 ? vec2(kind < 0.5 ? 36 : 22) : kind < 0.5 ? vec2(isWest ? 35 : 16, 22) : kind < 1.5 ? vec2(21) : vec2(isWest ? 22 : 5, 5)
  return { at: onto(vec2(at + corner(v, low, high) * unit)), a: vec4(at, unit, 5 + kind), b: vec4(side, d, side > 1.5 ? packing() : 1), hide: side > 1.5 && packing() < 0.02 }
}, (p: Spot): vec4 => {
  const n = floor(p.a.w + 0.5)
  if (n < 3.5) {
    return boatOf(p.point, vec4(p.a.xyz, n - 0), p.b)
  }
  if (n < 4.5) {
    return quayOf(p.point, vec4(p.a.xyz, n - 4), p.b)
  }
  return headOf(p.point, vec4(p.a.xyz, n - 5), p.b)
})

export default shader({ fps: 30, passes: [GLYPH, PAIRS, CITY, PULSE, SHOW, PLACES, STAGE, PIX, drones, dragons, places, instruments, PAINT, view] })
