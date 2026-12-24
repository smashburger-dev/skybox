// Malibu. The last light over the Pacific: surf running up a beach, a lifeguard tower with the flag in the wind, houses on the
// bluff, leaves on the breeze, and a pod of dolphins that comes by. The two instruments are evening clouds:
// the sun lights them from below as far as they are full.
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
  [11, 10, 28], [20, 18, 45], [31, 26, 66], [46, 36, 89], [67, 47, 112],
  [95, 59, 128], [128, 71, 138], [163, 83, 136], [201, 101, 127], [232, 128, 111],
  [247, 163, 101], [253, 200, 120], [255, 231, 168], [7, 20, 32], [11, 34, 51],
  [16, 52, 74], [23, 73, 95], [32, 99, 120], [47, 131, 145], [82, 165, 165],
  [134, 200, 189], [195, 230, 215], [244, 251, 242], [36, 26, 38], [60, 42, 51],
  [90, 61, 66], [127, 86, 80], [169, 116, 95], [207, 152, 119], [15, 24, 32],
  [23, 38, 42], [36, 58, 52], [56, 82, 60], [88, 112, 70], [179, 72, 31],
  [226, 109, 40], [125, 26, 44], [197, 50, 63], [240, 106, 98], [29, 47, 102],
  [53, 88, 168], [255, 255, 255], [74, 76, 99], [120, 123, 146], [173, 176, 192],
  [223, 226, 234],
])
const COLORS = 46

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

const NIGHT = vec3(0.02, 0.014, 0.05)
const LOOP = 0
// How many windows the instruments may cover.
const INK = 0.58
const SHADE = 0.45
const SWAY = 1.15
const HORIZON = 0.42
const TRAIL = vec3(1, 0.93, 0.86)
// How long the dolphins take to pass, in seconds, and how long they stay away.
const voyage = (): number => 11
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

// Peach for the context, rose for the hours: colors this sky has anyway. Both burn to red as they run out.
const tone = (side: number, level: number): vec3 => {
  const calm = side > 0.5 ? vec3(1, 0.36, 0.5) : vec3(1, 0.6, 0.32)
  const warm = side > 0.5 ? vec3(1, 0.26, 0.26) : vec3(1, 0.4, 0.22)
  return vec3(mix(mix(calm, warm, smoothstep(66, 78, level)), vec3(1, 0.09, 0.1), smoothstep(82, 96, level)))
}
const step2 = (edge: number, x: number): number => (x > edge ? 1 : 0)

// ---- the coast ----------------------------------------------------------------------------------------------------

const middle = (): number => floor(room().z / CELL) * CELL
const sunAt = (): number => middle() + 0.05 * size.y
// Where the bluff on the left ends, and how high it stands at a place counted from there, both in window heights.
const cape = (): number => mix(0.36 * size.x, column().x + 0.1 * size.y, room().w)
const bluff = (x: number): number => 0.185 * smoothstep(0.02, -0.42, x) * (0.72 + 0.56 * noise(vec2(x * 7 + 3, 1))) + 0.012 * noise(vec2(x * 40, 2)) * smoothstep(0.01, -0.03, x)
const range1 = (x: number): number => 0.12 * smoothstep(0.42, -0.25, x) * (0.55 + 0.9 * noise(vec2(x * 4.2 + 11, 4))) + 0.016 * noise(vec2(x * 30, 6)) * smoothstep(0.4, 0.2, x)

const sky = (up: number, x: number): vec3 => {
  const glow = exp(-abs(x) * 0.9)
  const low = vec3(mix(vec3(0.72, 0.27, 0.1) * (0.55 + 0.6 * glow), vec3(0.42, 0.11, 0.15), smoothstep(0, 0.12, up)))
  const mid = vec3(mix(low, vec3(0.105, 0.045, 0.15), smoothstep(0.07, 0.3, up)))
  return vec3(mix(mid, vec3(0.009, 0.008, 0.036), smoothstep(0.22, 0.62, up)))
}
// The left shore, on whole pixels: q is counted from the cape's end and the horizon, top is how high the hills are there.
// From the water up: beach houses on piles, the coast highway with its traffic, a filling station, then the hills.
const ROAD = 17
const coast = (p0: vec2, top0: number, t: number): vec4 => {
  const U = max(floor(size.y / 900 + 0.35), 1)
  const q = vec2(floor(p0 / U))
  const x = q.x
  const y = q.y
  const top = max(top0 / U, ROAD + 3)
  if (x > 26 || y < -13) {
    return vec4(0)
  }
  // The filling station stands on the point: a small lit canopy with a red and blue band, pumps, a shop, a sign.
  const s = vec2(x + 46, y - ROAD - 3)
  if (s.y >= 0 && s.x > -6 && s.x < 30 && s.y < 15) {
    const isBand = s.x >= 0 && s.x < 18 && s.y >= 6 && s.y < 9
    const isPost = (s.x === 3 || s.x === 14) && s.y < 6
    const isPump = (s.x === 6 || s.x === 11) && s.y < 3
    const isShop = s.x >= 20 && s.x < 29 && s.y < 6
    const isSign = s.x > -6 && s.x < 0 && s.y >= 9 && s.y < 14
    if (isSign) {
      return vec4(s.y < 10 ? vec3(1, 0.1, 0.12) : s.y > 12 ? vec3(0.08, 0.2, 0.75) : vec3(1, 0.98, 0.95), 1)
    }
    if (isBand) {
      return vec4(s.y > 7 ? vec3(0.08, 0.2, 0.75) : s.y > 6 ? vec3(1, 0.1, 0.12) : vec3(1, 0.95, 0.85), 1)
    }
    if (isShop) {
      return vec4(s.y > 4 ? vec3(0.95, 0.9, 0.92) : s.y > 0 && mod(s.x, 3) > 0.5 ? vec3(1, 0.8, 0.5) : vec3(0.4, 0.32, 0.38), 1)
    }
    if (isPump || isPost || s.x === -3 && s.y < 9) {
      return vec4(isPump ? vec3(1, 0.12, 0.14) : vec3(0.6, 0.54, 0.6), 1)
    }
    if (s.x > 0 && s.x < 18 && s.y < 6) {
      return vec4(vec3(0.56, 0.38, 0.27) * (0.5 + 0.1 * s.y), 1)
    }
  }
  // Street lamps lean over the road.
  const m = vec2(mod(x, 30), y - ROAD - 2)
  const isLamp = x < 0 && m.y >= 0 && m.y < 8
  if (isLamp && (m.x === 4 && m.y < 7 || m.y === 7 && m.x >= 4 && m.x < 7)) {
    return vec4(m.y === 7 && m.x > 5 ? vec3(1.2, 1, 0.7) : vec3(0.07, 0.05, 0.08), 1)
  }
  const pool = isLamp ? exp(-length(vec2(m.x - 6, (m.y - 6) * 0.8)) / 2.2) : 0
  // Beach houses, wall to wall, no two alike.
  const i = floor((x + 6 * sin(floor(x / 23) * 3.7)) / 23)
  const h1 = hash(vec2(i, 51))
  const h2 = hash(vec2(i, 57))
  const lx = x - i * 23 + 6 * sin(floor(x / 23) * 3.7)
  const high = 7 + floor(h1 * 3) * 4
  if (x < -3 && x > -400 && y < high + (h2 > 0.6 ? 4 : 1) && y >= -4) {
    const isGable = h2 > 0.6 && y >= high && abs(lx - 11) < 11 - (y - high) * 2.6
    const isWall = y < high && lx > 0.5 && lx < 22
    const storey = floor((y + 1) / 4)
    const w = mod(y + 1, 4)
    const r = hash(vec2(i * 9 + floor(lx / 5), storey))
    const paint = h2 < 0.25 ? vec3(0.62, 0.5, 0.5) : h2 < 0.5 ? vec3(0.4, 0.2, 0.16) : h2 < 0.75 ? vec3(0.28, 0.38, 0.44) : vec3(0.52, 0.36, 0.28)
    if (isGable || y === high && lx > -0.5 && lx < 23 && h2 <= 0.6) {
      return vec4(isGable ? vec3(0.24, 0.12, 0.14) * (lx > 11 ? 1.5 : 0.9) : vec3(0.72, 0.5, 0.46), 1)
    }
    if (isWall && y >= -1) {
      const isPane = w > 0.5 && w < 3 && mod(lx, 5) > 0.5 && lx < 21
      const isRail = w < 1.5 && h1 > 0.35 && storey > 0
      const on = 0.75 + 0.25 * smoothstep(-0.3, 0.3, sin(time * 0.05 + r * 40))
      return vec4(isPane && !isRail ? (r > 0.36 ? vec3(1, 0.68, 0.33) * (0.55 + 0.6 * r) * on : vec3(0.2, 0.13, 0.24)) : paint * (isRail && mod(lx, 2) < 0.5 ? 0.6 : lx > 18 ? 1.25 : 0.9), 1)
    }
    if (isWall) {
      return vec4(vec3(0.17, 0.1, 0.11) * (y === -2 ? 2 : 1), 1)
    }
  }
  if (x < -3 && y < -3 && y >= -12) {
    const isPile = mod(x, 6) < 0.5 || mod(x, 6) < 1.5 && mod(y, 5) < 0.5
    return isPile ? vec4(0.12, 0.07, 0.09, 1) : y > -7 ? vec4(0.05, 0.028, 0.06, 1) : vec4(0.5, 0.4, 0.42, y < -10 ? 0.55 * smoothstep(0.4, 0.6, noise(vec2(x * 0.2 + t * 0.4, y + t))) : 0.25)
  }
  // The highway: wall, road, rail, and cars both ways.
  if (y < ROAD + 3 && x < -4) {
    if (y >= ROAD) {
      const lane = 0
      const run = lane < 0.5 ? x - t * 13 : x + t * 11
      const k = floor(run / 19)
      const l = lane < 0.5 ? run - k * 19 : 0
      const v = y - ROAD
      const own = hash(vec2(k, lane + 71))
      if (own > 0.3 && l < 5 && (v < 1 || v < 2 && l > 0.5 && l < 3.5)) {
        const paint = own < 0.5 ? vec3(0.8, 0.78, 0.82) : own < 0.68 ? vec3(0.7, 0.13, 0.12) : own < 0.84 ? vec3(0.16, 0.34, 0.5) : vec3(0.95, 0.66, 0.2)
        return vec4(l > 3.5 && v < 0.5 ? vec3(1.2, 1.1, 0.85) : l < 0.8 && v < 0.5 ? vec3(1, 0.12, 0.1) : v > 0.5 ? vec3(0.12, 0.13, 0.2) : paint, 1)
      }
      const beam = own > 0.3 && l >= 5 && l < 10 && v < 1 ? (10 - l) / 5 : 0
      return vec4(vec3(0.07, 0.055, 0.085) + vec3(0.6, 0.45, 0.26) * beam * 0.6 + vec3(1, 0.62, 0.28) * 0.2 * exp(-sq((m.x - 6) / 5)), 1)
    }
    const isRail = y === ROAD - 1
    const stone = noise(vec2(x * 0.45, y * 0.7))
    return vec4(isRail ? vec3(0.5, 0.36, 0.34) : vec3(0.2, 0.11, 0.11) * (0.5 + 0.9 * stone) * (0.6 + 0.02 * max(y, 0)), 1)
  }
  // The point itself: rocks that step down into the water.
  if (x >= -4) {
    const high = 19 * pow(max(1 - (x + 4) / 29, 0), 1.5) + 5 * (noise(vec2(x * 0.4, 3)) - 0.5) - 6
    const rock = noise(vec2(x * 0.3, y * 0.38))
    const lit1 = smoothstep(0, 0.16, rock - noise(vec2(x * 0.3 + 0.35, y * 0.38 + 0.2)) + 0.05)
    return y < high ? vec4(mix(vec3(0.07, 0.045, 0.085), vec3(0.42, 0.2, 0.14), lit1 * 0.8), 1) : vec4(0)
  }
  // The hills: broad soft folds, a little brighter toward the sun, with bushes that throw shadows.
  if (y < top && x < -4) {
    const w = vec2(x * 0.03 + 0.5 * noise(vec2(x * 0.02, y * 0.03)), y * 0.028 + 9)
    const sun1 = smoothstep(-0.16, 0.2, noise(w) - noise(vec2(w + vec2(0.22, 0.1))))
    const grass = mix(vec3(0.15, 0.08, 0.115), vec3(0.3, 0.15, 0.12), sun1)
    let light = vec3(grass * (0.86 + 0.22 * noise(vec2(x * 0.3, y * 0.4))) * (0.82 + 0.0035 * y))
    const g1 = vec2(floor(x / 7), floor(y / 5))
    const o = vec2(x - g1.x * 7 - 2 - 3 * hash(vec2(g1.x, g1.y + 60)), y - g1.y * 5 - 1.5 - hash(vec2(g1.x + 30, g1.y)))
    const big = 1 + 2.1 * hash(vec2(g1.x * 3, g1.y * 7))
    const far = length(vec2(o.x * 0.8, o.y))
    if (hash(vec2(g1.x + 8, g1.y + 3)) > 0.4 && far < big && y < top - 2) {
      light = vec3(o.x + o.y > 0.6 ? vec3(0.15, 0.15, 0.085) : vec3(0.028, 0.052, 0.06))
    }
    const rim = smoothstep(2.6, 0.4, top - y)
    return vec4(light + vec3(0.5, 0.2, 0.1) * rim * 0.6 + vec3(1, 0.6, 0.26) * pool * 0.5, 1)
  }
  return vec4(vec3(1, 0.6, 0.26) * pool * 0.5, 0.35 * pool)
}

// The sky with its sun and clouds, and the far shores, which hardly move. Alpha: how much of the stars shows.
const STAGE: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  if (!isDue(p.cell, p.point)) {
    return STAGE.at(p.cell)
  }
  const H = size.y
  const at = p.point
  const y = at.y / H - HORIZON
  const x = (at.x - middle()) / H
  const sun = (at.x - sunAt()) / H
  const c = (at.x - cape()) / H
  // With a used-up limit the sun goes down and the stars come out. Its light returns as a wave from where it rises.
  const wake = 0.4 + 1.5 * length(vec2(sun, y))
  const hush = hushAt(wake)
  const near = nearAt(at, 105)
  let color = vec3(0)
  if (y < 0) {
    return vec4(0)
  }
  color = sky(y, sun)
  // The sun, half gone, cut by thin bands of haze.
  const disc = length(vec2(sun, y - 0.012 + 0.09 * hushAt(0.2)))
  const isBand = fract(y * 62 + 0.2) < 0.26 - y * 3
  color = vec3(color + vec3(0.7, 0.25, 0.07) * 0.7 * exp(-disc * 8))
  color = vec3(mix(color, vec3(1.15, 0.72, 0.3), disc < 0.056 && !isBand ? 1 : 0))
  // Long clouds, lit from under.
  const w = vec2(at.x / H + time * 0.004, y)
  const bank = noise(vec2(w.x * 1.7, w.y * 11)) * 0.6 + noise(vec2(w.x * 5 + 7, w.y * 30)) * 0.4
  const edge = noise(vec2(w.x * 1.7, (w.y - 0.012) * 11)) * 0.6 + noise(vec2(w.x * 5 + 7, (w.y - 0.012) * 30)) * 0.4
  const cloud = smoothstep(0.52, 0.72, bank) * smoothstep(0.05, 0.14, y) * smoothstep(0.55, 0.3, y)
  const under = clamp((bank - edge) * 7 + 0.35, 0, 1)
  color = vec3(mix(color, mix(vec3(0.09, 0.04, 0.12), vec3(0.8, 0.24, 0.16) * exp(-y * 2.4) * (1 + 1.5 * near), under), cloud * 0.8))
  color = vec3(moonlight(color, hush))
  let clear = 1 - cloud
  // An island far out on the right, and the mountains behind the bluff.
  const isle = 0.021 * smoothstep(0.3, 0.42, x) * smoothstep(0.95, 0.7, x) * (0.5 + noise(vec2(x * 13, 9)))
  const far = range1(c)
  if (y < isle || y < far) {
    clear = 0
    const ridge = noise(vec2(c * 26 + y * 60, y * 40 - c * 18))
    color = vec3(mix(vec3(0.19, 0.072, 0.16), vec3(0.34, 0.12, 0.14), ridge * 0.7) * (0.7 + 0.6 * exp(-y * 20)))
    color = vec3(moonlight(color, hush))
  }
  return keep(color, p.pixel, clear)
})
const PIX: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  const H = size.y
  const at = p.point
  const cell = vec2(floor(p.cell))
  const t = time + clocks().y
  const y = at.y / H - HORIZON
  const x = (at.x - middle()) / H
  const sun = (at.x - sunAt()) / H
  const c = (at.x - cape()) / H
  // With a used-up limit the sun goes down and the stars come out. Its light returns as a wave from where it rises.
  const wake = 0.4 + 1.5 * length(vec2(sun, y))
  const hush = hushAt(wake)
  const near = nearAt(at, 105)
  let color = vec3(0)
  if (y >= 0) {
    const stage = STAGE.at(p.cell)
    color = vec3(stage.rgb * stage.rgb * 2)
    const star = hash(vec2(cell * vec2(1.3, 0.7)))
    color = vec3(color + vec3(0.8, 0.85, 1) * (star > 0.9988 - 0.0032 * hush - 0.007 * near ? 1 + max(hush, near) : 0) * smoothstep(0.3 - 0.28 * max(hush, near), 0.56 - 0.4 * max(hush, near), y) * (0.25 + 0.25 * sin(time + star * 90000)) * stage.w)
  }
  // The sea: a ground plane one eye's height below us; s is how far a place lies off the beach.
  const down = max(-y, 0.0005)
  const z = 1 / down
  const X = x * z
  const s = (z - (3.6 + 0.9 * X)) / 1.35
  if (y < 0) {
    const chop = vec2(noise(vec2(X * 2.2 + t * 0.12, z * 3.4 + t * 0.5)) - 0.5, noise(vec2(X * 5 - t * 0.1, z * 9 + t * 0.9)) - 0.5)
    const lift = chop.x * 0.7 + chop.y * 0.5
    const mirror = sky(clamp(down * 1.5 + lift * 0.12 * smoothstep(0, 0.05, down), 0, 1), sun)
    color = vec3(vec3(0.008, 0.045, 0.065) + mirror * mix(0.72, 0.3, smoothstep(0, 0.2, down)) * (0.8 + 0.8 * lift))
    // The sun's road on the water.
    const road = exp(-sq(sun / (0.05 + 0.32 * down)))
    const glint = smoothstep(0.02, 0.26, lift + 0.12 * exp(-down * 30))
    color = vec3(color + vec3(1, 0.5, 0.18) * road * glint * (0.95 * exp(-down * 5)))
    // Waves run in: a dark trough, a clear green face, a lip that breaks, then lace.
    const phase = s * 0.6 + t * 0.15 + 0.5 * noise(vec2(X * 0.42, 3)) + 0.06 * noise(vec2(X * 2.4, 5))
    const n = floor(phase)
    const f = phase - n
    const own = hash(vec2(n, 13))
    const tall = smoothstep(6.5, 1.6, s) * smoothstep(-0.2, 0.5, s) * (0.55 + 0.45 * own)
    const break1 = smoothstep(0.34, 0.6, noise(vec2(X * 0.75 + n * 9, t * 0.09))) * smoothstep(5, 2.6, s)
    const lace = noise(vec2(X * 7, s * 11 + t * 0.6)) * 0.6 + noise(vec2(X * 17, s * 25 + t)) * 0.4
    const face = smoothstep(0.5, 0.82, f) * step2(f, 0.86)
    color = vec3(mix(color, vec3(0.03, 0.2, 0.2) + mirror * 0.22, face * tall * 0.85))
    color = vec3(color + vec3(0.1, 0.42, 0.36) * smoothstep(0.7, 0.85, f) * step2(f, 0.86) * tall * 0.6)
    const lip = smoothstep(0.84 - 0.05 * break1, 0.86, f + 0.05 * (lace - 0.5)) * smoothstep(0.98, 0.9, f)
    color = vec3(mix(color, vec3(0.62, 0.52, 0.52), lip * tall * (0.35 + 0.65 * break1)))
    // Foam left behind on the shoreward side of the lip, torn into lace.
    const wash = smoothstep(0.35, 0.82, f) * break1 * smoothstep(4.2, 1.4, s) + smoothstep(1.3, 0.1, s) * 0.62
    color = vec3(mix(color, vec3(0.5, 0.4, 0.42), clamp(smoothstep(0.62 - 0.32 * wash, 0.74 - 0.32 * wash, lace) * wash, 0, 1) * 0.8))

    // By night the plankton glows where the water breaks, and wherever a pointer stirs it.
    const live1 = max(hush, near)
    const spark = lip * tall * (0.35 + 0.65 * break1) + clamp(smoothstep(0.62 - 0.32 * wash, 0.74 - 0.32 * wash, lace) * wash, 0, 1) * 0.55 + near * smoothstep(0.02, 0.3, lift) * 1.3
    color = vec3(moonlight(color, hush) + vec3(0.03, 0.5, 0.75) * spark * live1)

    // The beach. The last of each wave slides up and drains away, and leaves the sand dark and shining.
    // While the conversation is compacted the sea draws back; when that is done it comes in with one long wave.
    const ebb = 1.9 * packing() * packing() * (3 - 2 * packing()) - (turns().w < 0 ? 0 : 0.95 * exp(-sq((turns().w - 1.7) / 0.7)))
    const slide = ebb - 0.24 + 0.3 * sin(t * 0.55 + 0.7 * noise(vec2(X * 0.6, 8)) * 3) - 0.22 * noise(vec2(X * 1.5, 2))
    const sand = step2(s, slide)
    if (sand > 0.5) {
      const grain = hash(cell)
      const dune = noise(vec2(X * 1.6, z * 3)) * 0.6 + noise(vec2(X * 5 + z, z * 11)) * 0.4
      const wet = smoothstep(-1.15, -0.45, s)
      const dry = vec3(vec3(0.24, 0.125, 0.105) * (0.6 + 0.62 * dune) * (0.9 + 0.2 * grain))
      const shine = vec3(vec3(0.05, 0.03, 0.045) + sky(down * 1.25 + 0.03 * chop.x, sun) * 0.5)
      color = vec3(mix(dry, shine, wet))
      // Tracks along the tide line, and dark weed the sea left.
      const weed = smoothstep(0.08, 0.02, abs(s + 1.25 + 0.3 * (noise(vec2(X * 2, 21)) - 0.5))) * step2(0.52, noise(vec2(X * 9, z * 9)))
      color = vec3(color * (1 - 0.6 * weed))
      color = vec3(moonlight(color, hush) + vec3(0.03, 0.4, 0.6) * wet * near * smoothstep(0.4, 0.8, grain) * 0.8)
    }
    const rim = smoothstep(0.075, 0.02, abs(s - slide - 0.03))
    color = vec3(mix(color, vec3(0.72, 0.6, 0.58), rim * (0.55 + 0.45 * lace) * (1 - 0.8 * hush)) + vec3(0.04, 0.5, 0.75) * rim * live1 * 0.7)
  }
  const land = coast(vec2(floor((at.x - cape()) / CELL), floor(y * H / CELL)), bluff(c) * H / CELL, t)
  const lit = afterDark(land, wake, 1)
  color = vec3(mix(color, lit.rgb, land.w))
  // Its lights, drawn out on the water before it.
  if (y < 0 && y > -0.13 && c < 0.06) {
    const streak = smoothstep(0.55, 0.8, noise(vec2(c * 90, 3))) * smoothstep(0.35, 0.7, noise(vec2(c * 40, y * 260 + t * 1.4)))
    color = vec3(color + vec3(0.8, 0.4, 0.15) * streak * exp(y * 22) * smoothstep(0.05, -0.05, c) * (1 - land.w) * 0.8)
  }
  return vec4(develop(max(color, vec3(0)), p.uv), 1)
})

// How thick an instrument's cloud is at a place, below zero outside: a few long lenses, one over the other, with frayed ends.
const bank = (q: vec2, wide: number, side: number, t: number): number => {
  let thick = -1
  const fray = noise(vec2(q.x * 0.02 - t * 0.02, q.y * 0.075 + side * 7)) * 0.62 + noise(vec2(q.x * 0.055 - t * 0.03, q.y * 0.19 + side * 3)) * 0.38
  for (let k = 0; k < 4; k++) {
    const x = side > 0.5 ? wide - q.x : q.x
    const mid = vec2((k < 0.5 ? 0.5 : k < 1.5 ? 0.31 : k < 2.5 ? 0.68 : 0.44) * wide, k < 0.5 ? 17 : k < 1.5 ? 34 : k < 2.5 ? 40 : 57)
    const half = vec2((k < 0.5 ? 0.53 : k < 1.5 ? 0.3 : k < 2.5 ? 0.3 : 0.17) * wide, k < 0.5 ? 16 : k < 1.5 ? 17 : k < 2.5 ? 14 : 10)
    const d = vec2((vec2(x, q.y) - mid) / half)
    thick = max(thick, 1 - sq(d.x) - sq(d.y * (d.y < 0 ? 1.5 : 1)))
  }
  return thick + (fray - 0.5) * 1.05 + 0.06
}
// The dial: such a cloud. Its lit part glows from its underside up, the rest is as dark as the clouds around it.
const dial = (at: vec2, g: vec4, side: number, level: number, near: number, t: number, hue: vec3): vec4 => {
  const wide = max(g.y - g.x, 1)
  const q = vec2(at - g.xz)
  if (q.y < -14 || q.y > 84) {
    return vec4(0)
  }
  const full = clamp(level * 0.01, 0, 1)
  const known = level > -1 ? 1 : 0
  const thick = bank(q, wide, side, t)
  const below = bank(vec2(q.x + 3, q.y - 6), wide, side, t)
  // How much of the light from under reaches this place.
  const under = clamp(0.5 + (thick - below) * 0.62 - 0.0035 * (q.y - 26), 0, 1)
  const front = full * wide + 16 * (noise(vec2(q.y * 0.06, t * 0.12 + side * 9)) - 0.5)
  const lit = smoothstep(front + 16, front - 16, q.x) * known
  const pack = side < 0.5 ? packing() * exp(-6 * fract(q.x / wide + time * 0.45)) : 0
  const breath = busy() * 0.16 * sin(time * 1.5 - q.x * 0.03)
  const deep = vec3(hue.x * 0.36 + 0.14, hue.y * 0.2 + 0.12, hue.z * 0.2 + 0.31)
  const high = vec3(mix(hue, vec3(1, 0.84, 0.6), 0.5))
  const glow = vec3(mix(mix(deep, hue, smoothstep(0.3, 0.72, under)), high, smoothstep(0.74, 1, under)) * (1 + breath + 0.7 * pack + 0.5 * stirAt(at)))
  const dusk1 = vec3(mix(vec3(0.2, 0.13, 0.31), vec3(0.4, 0.23, 0.43), under) * (1 + 0.5 * near))
  const cover = smoothstep(0.02, 0.3, thick)
  // Where the light ends it is brightest for a moment, like a cloud's edge before the sun.
  const rim = exp(-sq((q.x - front) / 7)) * cover * known
  const body = vec3(mix(dusk1, glow, lit) + vec3(1, 0.72, 0.42) * rim * 0.16)
  // Marks for the quarters, as small as far stars.
  const mark = floor(q.x / wide * 4 + 0.5) / 4 * wide
  const isMark = abs(q.x - mark) < 1.1 && abs(q.y + 7) < 1.1 && q.x > -3 && q.x < wide + 3
  return isMark ? vec4(vec3(0.62, 0.42, 0.5) * (0.8 + 0.4 * near), 1) : vec4(body * cover + hue * 0.1 * lit * smoothstep(-0.7, 0.1, thick) * (1 - cover), cover * 0.95)
}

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

// ---- what stands on the coast -------------------------------------------------------------------------------------

// Houses on the bluff: low modern boxes of glass, each at a place of its own, with a terrace, some with a pool.
const houses = shapes({ count: 4, instances: 14, draw: 'strip', into: PIX, cover: 0.15 }, (v: number, i: number) => {
  const own = hash(vec2(i, 33))
  const c = -0.2 - 0.047 * i - 0.02 * own
  const tier = mod(i, 3)
  const road = (ROAD + 8) * max(floor(size.y / 900 + 0.35), 1) * CELL / size.y
  const y = tier < 0.5 ? bluff(c) - 0.004 : mix(road, bluff(c), tier < 1.5 ? 0.3 : 0.62)
  const o = snap(vec2(cape() + c * size.y, (HORIZON + max(y, road)) * size.y))
  const unit = max(floor(size.y / 900 + 0.35), 1) * CELL
  return { at: onto(vec2(o + corner(v, vec2(-17, -5), vec2(17, 17)) * unit)), a: vec4(o, unit, own), b: vec4(i, 0, 0, 0) }
}, (p: Spot): vec4 => {
  const q = vec2(floor((p.point - p.a.xy) / p.a.z))
  const own = p.a.w
  const w = 8 + floor(own * 5)
  const isTwo = own > 0.45
  const shift = own > 0.7 ? 3 : -3
  const isBase = abs(q.x) < w && q.y >= 0 && q.y < 5
  const isUp = isTwo && abs(q.x - shift) < w - 4 && q.y >= 5 && q.y < 10
  const top = isTwo ? 10 : 5
  const isRoof = q.y === top && abs(q.x - (isTwo ? shift : 0)) < (isTwo ? w - 3 : w + 1) || isTwo && q.y === 5 && abs(q.x) < w + 1 && !isUp
  const isPost = q.y < 0 && q.y > -5 && mod(q.x + 40, 5) < 0.5 && abs(q.x) < w
  const isPane = (isBase && q.y > 0.5 && q.y < 4 || isUp && q.y > 5.5 && q.y < 9) && mod(q.x + 41, 4) > 0.5
  const room1 = hash(vec2(floor((q.x + 41) / 4), floor(q.y / 5) + p.b.x * 7))
  const glow = 0.72 + 0.28 * smoothstep(-0.3, 0.3, sin(time * 0.05 + room1 * 40))
  if (isPane) {
    return afterDark(vec4(room1 > 0.3 ? vec3(1, 0.72, 0.36) * glow * (0.7 + 0.5 * room1) : vec3(0.2, 0.13, 0.22), 1), 0.9, 1)
  }
  if (isBase || isUp || isRoof || isPost) {
    return afterDark(vec4(isRoof ? vec3(0.66, 0.42, 0.4) : isPost ? vec3(0.13, 0.09, 0.12) : vec3(0.5, 0.36, 0.38) * (q.x > 0 ? 1 : 0.72), 1), 0.9, 1)
  }
  // A palm beside it, and the light of the rooms on the ground.
  const m = vec2(q.x - w - 2, q.y)
  const isPalm = own < 0.6 && (m.x === 0 && m.y >= 0 && m.y < 11 || abs(length(vec2(m.x, (m.y - 9) * 1.2)) - 3) < 0.7 && m.y > 9 || m.y === 11 && abs(m.x) < 3)
  return afterDark(isPalm ? vec4(0.04, 0.05, 0.06, 1) : vec4(vec3(1, 0.55, 0.22) * 0.13 * exp(-length(vec2(q.x * 0.35, q.y - 2)) / 3), 0), 0.9, 1)
})

// The right margin's middle, or a place near the edge without margins.
const standAt = (): vec2 => {
  const c = column()
  const r = room()
  return snap(vec2(mix(0.8 * size.x, c.y + 0.42 * (r.y - c.y), r.w), 0.165 * size.y))
}
// The flag: thirteen stripes, a blue field with stars, and a wave that runs through it from the pole.
const flag = (q: vec2, t: number): vec4 => {
  const run = sin(q.x * 0.3 - t * 4.2)
  const y = floor(q.y + (1.9 * run + 0.7 * sin(q.x * 0.52 - t * 6)) * min(q.x / 14, 1) + 0.5 + q.x * 0.07)
  if (q.x < 0 || q.x > 27 || y < 0 || y > 12) {
    return vec4(0)
  }
  const isField = q.x < 12 && y > 5
  const isStar = isField && mod(q.x, 2) > 0.5 && mod(y + floor(q.x / 2), 2) > 0.5 && y < 12 && q.x < 11.5
  const cloth = isField ? (isStar ? vec3(0.8, 0.8, 0.88) : vec3(0.06, 0.1, 0.36)) : mod(y, 2) < 0.5 ? vec3(0.78, 0.08, 0.12) : vec3(0.92, 0.84, 0.82)
  return vec4(cloth * (0.86 + 0.3 * cos(q.x * 0.3 - t * 4.2)), 1)
}
// The lifeguard tower and two palms.
const stand = shapes({ count: 4, instances: 3, draw: 'strip', into: PIX, cover: 0.47 }, (v: number, i: number) => {
  const unit = max(floor(size.y / 900 + 0.35), 1) * CELL
  const o = standAt()
  const r = room()
  const c = column()
  const palm = snap(vec2(mix(0.965 * size.x, c.y + (i > 1.5 ? 0.93 : 0.8) * (r.y - c.y), r.w), (i > 1.5 ? 0.12 : 0.215) * size.y))
  const at = i > 0.5 && i < 1.5 ? vec2(o) : i > 1.5 ? vec2(palm) : vec2(palm)
  const m = i > 0.5 && i < 1.5 ? corner(v, vec2(-36, -6), vec2(60, 88)) : corner(v, vec2(-44, -4), vec2(44, 132))
  return { at: onto(vec2(at + m * unit)), a: vec4(at, unit, i), b: vec4(time, 0, 0, 0) }
}, (p: Spot): vec4 => {
  const q = vec2(floor((p.point - p.a.xy) / p.a.z))
  const t = p.b.x
  if (p.a.w < 0.5 || p.a.w > 1.5) {
    // A palm: a leaning, ringed trunk, and fronds that hang to both sides and stir.
    const big = p.a.w > 1.5 ? 1 : 0.8
    const tall = 104 * big
    const lean = 13 * big * sq(q.y / tall) * (p.a.w > 1.5 ? -1 : 1) + 0.8 * sin(t * 0.7) * sq(q.y / tall)
    const isTrunk = q.y >= 0 && q.y < tall && abs(q.x - floor(lean + 0.5)) < (q.y < 5 ? 2.6 : 1.6)
    const m = vec2(q.x - (13 * big * (p.a.w > 1.5 ? -1 : 1) + 0.8 * sin(t * 0.7)), q.y - tall)
    const a = abs(m.x)
    const side = m.x > 0 ? 1 : -1
    let leaf = 0
    let back = 0
    for (let k = 0; k < 7; k++) {
      const long = (31 - 1.6 * k) * big
      const rise = 1.45 - 0.42 * k + 0.09 * sin(t * 1.1 + k * 1.7 + side)
      const spine = rise * a - (0.036 + 0.004 * k) / big * a * a
      const off = m.y - spine
      const comb = mod(floor(a + k), 2) < 0.5 ? 1 : 0.55
      const isLeaf = a < long && off < 1 && off > -1 * (1 + 5.5 * sin(min(a / long, 1) * PI) * comb)
      if (isLeaf) {
        leaf = 1
        back = off > -1.2 ? 1 : 0.3
      }
    }
    if (leaf > 0.5) {
      return afterDark(vec4(mix(vec3(0.018, 0.035, 0.045), m.x < 0 ? vec3(0.32, 0.2, 0.12) : vec3(0.07, 0.11, 0.08), back * 0.8), 1), 1.2, 1)
    }
    return afterDark(isTrunk ? vec4((q.x < lean ? vec3(0.3, 0.16, 0.13) : vec3(0.07, 0.045, 0.06)) * (mod(q.y, 4) < 0.5 ? 0.55 : 1), 1) : vec4(0), 1.2, 1)
  }
  const pole = q.x === -9 && q.y > 45 && q.y < 84
  const cloth = flag(vec2(q.x + 8, q.y - 70), t)
  if (cloth.w > 0.5) {
    return afterDark(cloth, 1.2, 1)
  }
  if (pole || q.x === -9 && q.y === 84) {
    return afterDark(vec4(q.y > 83 ? vec3(1, 0.8, 0.4) : vec3(0.6, 0.55, 0.6), 1), 1.2, 1)
  }
  const warm = q.x < 0 ? 1.15 : 0.8
  // Roof, hut with an open shutter, deck with a rail, legs with braces, the ramp down to the sand.
  const isRoof = q.y >= 41 && q.y < 46 && abs(q.x) < 21 - (q.y - 41) * 1.6
  const isHut = q.y >= 19 && q.y < 41 && abs(q.x) < 15
  const isDeck = q.y >= 16 && q.y < 19 && q.x > -25 && q.x < 26
  const isRail = q.y >= 19 && q.y < 28 && (q.x > -25 && q.x < -14 || q.x > 14 && q.x < 26) && (q.y > 26 || q.y === 23 || mod(q.x + 25, 5) < 0.5)
  const legs = q.y >= 0 && q.y < 16 && (abs(abs(q.x + 0.5) - 19) < 1.2 || abs(abs(q.x + 0.5) - 6) < 1.2)
  const brace = q.y >= 1 && q.y < 15 && abs(abs(abs(q.x + 0.5) - 12.5) - abs(q.y - 8) * 0.8) < 0.7 && abs(abs(q.x + 0.5) - 12.5) < 6
  const slope = 17 - (q.x - 26) * 0.6
  const isRamp = q.x >= 26 && q.x < 54 && q.y <= slope && q.y > slope - 2.4 || q.x >= 26 && q.x < 54 && abs(q.y - slope - 8) < 0.7 || q.x >= 26 && q.x < 54 && mod(q.x, 7) < 0.5 && q.y > slope && q.y < slope + 8 || q.x === 40 && q.y >= 0 && q.y < slope
  if (isRoof) {
    return afterDark(vec4(vec3(0.42, 0.62, 0.66) * (q.y > 44 ? 1.1 : q.y < 42 ? 0.35 : 0.7) * warm, 1), 1.2, 1)
  }
  if (isHut) {
    const isWindow = q.y > 26 && q.y < 37 && q.x > -12 && q.x < 7
    const isDoor = q.x > 8 && q.x < 14 && q.y < 36
    // Someone is on watch inside.
    const isHead = length(vec2(q.x + 4, q.y - 32)) < 2.4
    const isBody = q.y < 30 && abs(q.x + 4) < 3.4 - 0.5 * max(q.y - 28, 0)
    const board = mod(q.y, 4) < 0.5 ? 0.7 : 1
    return afterDark(vec4(isWindow ? (isBody ? vec3(0.7, 0.1, 0.12) : isHead ? vec3(0.2, 0.1, 0.09) : vec3(1, 0.7, 0.36) * (0.62 + 0.03 * (q.y - 26))) : isDoor ? vec3(0.1, 0.16, 0.22) : vec3(0.3, 0.56, 0.6) * board * warm, 1), 1.2, 1)
  }
  const isCan = q.x > 17 && q.x < 20 && q.y > 20 && q.y < 26
  if (isCan) {
    return afterDark(vec4(0.95, 0.14, 0.12, 1), 1.2, 1)
  }
  if (isDeck || isRail || isRamp) {
    return afterDark(vec4(vec3(0.5, 0.4, 0.4) * (isDeck && q.y < 17 ? 0.4 : 1) * warm, 1), 1.2, 1)
  }
  if (legs || brace) {
    return afterDark(vec4(vec3(0.2, 0.13, 0.15) * (brace ? 0.7 : 1.1) * warm, 1), 1.2, 1)
  }
  // Its shadow on the sand.
  const isShade = q.y < 1 && q.y > -5 && q.x > -22 && q.x < 34 - q.y
  return afterDark(isShade ? vec4(0.012, 0.008, 0.02, 0.42) : vec4(0), 1.2, 1)
})

// ---- the pod ------------------------------------------------------------------------------------------------------

// Three dolphins pass, each in leaps of its own; a splash marks where one leaves the water and where it comes back.
const LEAP = 1.5
const pod = shapes({ count: 4, instances: 9, draw: 'strip', into: PIX, cover: 0.1 }, (v: number, i: number) => {
  const pulse = clocks()
  const who = mod(i, 3)
  const part = floor(i / 3)
  const way = pulse.w < 1.5 ? 1 : -1
  const go = pulse.z - 0.5 - who * 0.62
  const n = floor(go / (LEAP + 0.75))
  const f = (go - n * (LEAP + 0.75)) / LEAP
  const step = (size.x + 60) / 4.4
  const own = hash(vec2(n + who * 5, 17))
  const from = (n + 0.06) * step + 30 * own - who * 46
  const wide = size.y * (0.155 + 0.03 * own)
  const tall = size.y * (0.075 + 0.025 * own)
  const line = size.y * (HORIZON - 0.066 - 0.018 * who)
  const u = clamp(f, 0, 1)
  const x = from + wide * (part < 0.5 ? u : part < 1.5 ? 0.02 : 0.98)
  const y = line + (part < 0.5 ? tall * 4 * u * (1 - u) - 6 : 0)
  const turn = atan(tall * 4 * (1 - 2 * u), wide)
  const o = snap(vec2(way > 0 ? x : size.x - x, y))
  const since = part < 1.5 ? f * LEAP : (f - 0.93) * LEAP
  const m = part < 0.5 ? corner(v, vec2(-52, -44), vec2(52, 44)) : corner(v, vec2(-40, -10), vec2(40, 44))
  return { at: onto(vec2(o + m)), a: vec4(o, part, way), b: vec4(turn, since, line, who + n * 3), hide: n < 0 || n > 3 || (part < 0.5 ? f > 1 : since < 0 || since > 0.95) }
}, (p: Spot): vec4 => {
  const q = vec2(vec2(floor((p.point - p.a.xy) / CELL) + 0.5) * CELL)
  if (p.a.z > 0.5) {
    // Drops fly up and out from the place and fall back.
    const s = p.b.y
    let water = 0
    for (let k = 0; k < 9; k++) {
      const own = hash(vec2(k, p.b.w + p.a.z * 11))
      const v = vec2((k - 4) * 9 + 8 * own, 62 + 58 * hash(vec2(k + 9, p.b.w)))
      const at = vec2(v.x * s, v.y * s - 130 * s * s)
      water = max(water, length(vec2(q - at)) < 3 - 1.6 * s && at.y > -2 ? 1 : 0)
    }
    const ring = abs(q.y) < 2.4 && abs(abs(q.x) - 34 * s - 4) < 7 ? 1 : 0
    const on = max(water, ring * 0.8) * smoothstep(0.95, 0.6, s)
    return afterDark(vec4(vec3(0.95, 0.86, 0.82) * on, on), 0.8, 0)
  }
  if (p.point.y < p.b.z) {
    return vec4(0)
  }
  // Seen from the side, nose first: x runs from the tail (-1) to the nose (1), the back is up.
  const r = turn2(vec2(q.x * p.a.w, q.y), -1 * p.b.x)
  const x = r.x / 30
  const y = r.y / 30 + 0.2 * x * x - 0.05
  const body = x > -0.86 && x < 0.72 ? 0.215 * pow(max(1 - sq((x - 0.12) / 0.86), 0), 0.72) : 0
  const isBody = abs(y) < body
  const isNose = x >= 0.6 && x < 0.95 && abs(y + 0.035) < 0.05
  const fin = x > -0.2 && x < 0.13 && y > 0.12 && y < 0.2 + 0.24 * smoothstep(0.13, -0.12, x) && x > -0.2 + (y - 0.2) * 0.4
  const fluke = x < -0.78 && x > -1.08 && abs(y) < 0.05 + 0.75 * (-0.78 - x) && abs(y) > (-0.96 - x) * 1.6
  const flip = x > 0.12 && x < 0.36 && y < -0.1 && y > -0.36 + (0.36 - x) * 0.3 && x < 0.36 + (y + 0.12) * 0.5
  if (!(isBody || isNose || fin || fluke || flip)) {
    return vec4(0)
  }
  const isBelly = y < -0.07 - 0.05 * x && isBody
  const isEye = length(vec2((x - 0.55) * 30, (y - 0.01) * 30)) < 1.1
  const shine = isBody && y > body - 0.075 ? 1 : 0
  return afterDark(vec4(isEye ? vec3(0.01, 0.01, 0.02) : isBelly ? vec3(0.6, 0.46, 0.46) : vec3(vec3(0.075, 0.13, 0.2) + vec3(0.62, 0.32, 0.22) * shine * 0.7), 1), 0.8, 0)
})

// ---- the surfers --------------------------------------------------------------------------------------------------

// One rides the face of a wave all the way in, on the very wave the sea draws; two more sit outside and wait.
const riders = shapes({ count: 4, instances: 3, draw: 'strip', into: PIX, cover: 0.05 }, (v: number, i: number) => {
  const t = time + clocks().y
  const run = t * 0.15 + 2.6
  const n = 2 * floor(run / 2)
  const go = (run - n) / 2
  const X = i < 0.5 ? -1.05 - 0.75 * go : i < 1.5 ? -2.3 : 0.35
  const s = i < 0.5 ? (n + 0.79 - t * 0.15 - 0.5 * noise(vec2(X * 0.42, 3)) - 0.06 * noise(vec2(X * 2.4, 5))) / 0.6 : i < 1.5 ? 5.6 : 6.3
  const z = 1.35 * s + 3.6 + 0.9 * X
  const o = snap(vec2(middle() + X / z * size.y, (HORIZON - 1 / z) * size.y + 1.5 * sin(time * 1.1 + i * 2)))
  const unit = 0.0098 * size.y / z * (i < 0.5 ? 1 : 1.15)
  return { at: onto(vec2(o + corner(v, vec2(-13, -4), vec2(24, 20)) * unit)), a: vec4(o, unit, i), b: vec4(go, z, 0, 0), hide: i < 0.5 && (go < 0.03 || go > 0.93) }
}, (p: Spot): vec4 => {
  const q = vec2(floor((snap(p.point) - p.a.xy) / p.a.z + 0.5))
  const dark = vec3(0.028, 0.022, 0.05)
  if (p.a.w > 0.5) {
    // Astride the board, back straight, looking out to sea.
    const isBoard = abs(q.y) < 1 && abs(q.x) < 7
    const isBody = q.y >= 1 && q.y < 9 && abs(q.x + 1) < 1.8 || q.y >= 9 && q.y < 12.5 && abs(q.x + 0.6) < 1.6
    return afterDark(isBody ? vec4(dark, 1) : isBoard ? vec4(0.72, 0.5, 0.42, 1) : vec4(0), 0.9, 0)
  }
  // Low on the board, front arm out, the board's nose down the line.
  const y = q.y - floor(q.x * -0.18 + 0.5)
  const isBoard = y >= 0 && y < 1.6 && q.x > -10 && q.x < 9
  const isBack = q.y >= 1 && q.y < 6 && abs(q.x - 4 + (q.y - 1) * 0.55) < 1.4
  const isFront = q.y >= 2 && q.y < 7 && abs(q.x + 4 - (q.y - 2) * 0.75) < 1.4
  const isTorso = q.y >= 6 && q.y < 12 && abs(q.x - 1.2 + (q.y - 6) * 0.42) < 2
  const isHead = length(vec2(q.x + 2.2, q.y - 13.4)) < 1.9
  const isArm = abs(q.y - 10 - 0.22 * q.x) < 0.9 && q.x > -8 && q.x < 7
  if (isBack || isFront || isTorso || isArm || isHead) {
    return afterDark(vec4(isHead ? vec3(0.32, 0.15, 0.1) : q.x < 0 && isTorso ? dark * 2.2 : dark, 1), 0.9, 0)
  }
  if (isBoard) {
    return afterDark(vec4(1, 0.86, 0.62, 1), 0.9, 0)
  }
  // The wake behind and the spray it throws.
  const wake = q.x > 6 && abs(q.y + 0.5 - 0.12 * (q.x - 6)) < 1.2 + 0.1 * (q.x - 6) ? 1 : 0
  const fleck = noise(vec2(q.x * 0.7 - time * 9, q.y * 0.9)) > 0.42 ? 1 : 0
  const on = wake * fleck * smoothstep(24, 9, q.x)
  return afterDark(vec4(vec3(0.95, 0.85, 0.8) * on, on), 0.9, 0)
})

// ---- on the wind --------------------------------------------------------------------------------------------------

// Where a thing on the wind is, t seconds into its flight: it drifts across, rises and sinks, and now and then turns a loop.
const flight = (i: number): number => (size.x + 700) / (84 + 46 * hash(vec2(i, 61)))
const drift = (i: number, t: number): vec2 => {
  const own = hash(vec2(i, 67))
  const long = flight(i)
  const turn = 2 * PI * smoothstep(0, 1.5, t - long * (0.3 + 0.4 * own)) + 2 * PI * smoothstep(0, 1.3, t - long * (0.62 + 0.2 * own))
  const r = 26 + 20 * own
  return vec2(-260 + (size.x + 700) * t / long + r * sin(turn), size.y * (0.47 + 0.19 * hash(vec2(i, 71))) + 34 * sin(t * 0.62 + own * 9) + 13 * sin(t * 1.7 + own * 5) + r * (1 - cos(turn)))
}
const airborne = (i: number): number => mod(time + clocks().y * 0.6 + 97 * hash(vec2(i, 73)), flight(i))
// The trail a flier leaves in the air: one fine bright thread, gone after a moment.
const trails = shapes({ count: 88, instances: 6, draw: 'strip', into: PIX, cover: 0.05 }, (v: number, i: number) => {
  const k = floor(v / 2)
  const t = airborne(i) - k * 0.042
  const at = drift(i, t)
  const to = vec2(drift(i, t + 0.02) - at)
  const n = vec2(vec2(-1 * to.y, to.x) / max(length(to), 0.001))
  const wide = 1.5 * smoothstep(43, 10, k)
  return { at: onto(vec2(at + n * (mod(v, 2) > 0.5 ? wide : -1 * wide))), a: vec4(k / 43, 0, 0, 0) }
}, (p: Spot): vec4 => vec4(TRAIL * sq(1 - p.a.x) * smoothstep(0, 0.06, p.a.x) * 0.5, 0))

// The leaves themselves, tumbling.
const leaves = shapes({ count: 4, instances: 6, draw: 'strip', into: PIX, cover: 0.01 }, (v: number, i: number) => {
  const t = airborne(i)
  const o = snap(drift(i, t))
  return { at: onto(vec2(o + corner(v, vec2(-13, -13), vec2(13, 13)))), a: vec4(o, t, hash(vec2(i, 5))) }
}, (p: Spot): vec4 => {
  const q = vec2(vec2(floor((p.point - p.a.xy) / CELL) + 0.5))
  const r = turn2(q, -1 * p.a.z * (1.3 + p.a.w) - p.a.w * 20)
  const flat = 0.35 + 0.65 * abs(cos(p.a.z * 2.1 + p.a.w * 9))
  const x = r.x / 5
  const y = r.y / (2.6 * flat)
  const isLeaf = abs(x) < 1 && abs(y) < 1 - x * x
  const isStem = x <= -0.9 && x > -1.35 && abs(r.y) < 0.7
  return isLeaf || isStem ? vec4(isStem || abs(r.y) < 0.5 ? vec3(0.4, 0.16, 0.08) : p.a.w < 0.5 ? vec3(0.95, 0.42, 0.12) : vec3(0.98, 0.68, 0.26), 1) : vec4(0)
})

// ---- what a press sets off ----------------------------------------------------------------------------------------

// A press drops a stone: rings run out over the water, and a little spray goes up.
const rings = shapes({ count: 4, instances: 3, draw: 'strip', into: PIX, cover: 0.16 }, (v: number, i: number) => {
  const f = press(i)
  const flat = f.xy.y < HORIZON * size.y ? 0.3 : 1
  const m = corner(v, vec2(-150, -150), vec2(150, 150))
  return { at: onto(vec2(f.xy + m * vec2(1, flat))), a: vec4(m, f.z, flat), hide: f.z > 1.5 }
}, (p: Spot): vec4 => {
  const r = length(p.a.xy)
  let light = 0
  for (let k = 0; k < 3; k++) {
    const go = p.a.z - k * 0.2
    const ring = 145 * (1 - exp(-2.2 * max(go, 0)))
    light = light + (exp(-sq((r - ring) / 2.2)) + 0.16 * exp(-abs(r - ring) / 8)) * step2(0, go) * smoothstep(145, 40, ring)
  }
  return vec4(vec3(1, 0.84, 0.72) * light * 0.9, 0)
})

// While the conversation is compacted the plankton draws a lying eight on the sea.
const plankton = shapes({ count: 1, instances: 640, draw: 'points', into: PIX, cover: 0.04 }, (v: number, i: number) => {
  const own = hash(vec2(i, 3))
  const u = hash(vec2(i, 7)) + time * (0.03 + 0.03 * own)
  const mid = knot(0.25)
  const ring = vec2(knot(u) - mid)
  const loose = vec2(vec2(own - 0.5, hash(vec2(i, 11)) - 0.5) * (8 + 22 * own * own + 240 * sq(1 - packing())))
  const at = vec2(mid.x + ring.x * 1.25 + loose.x, (HORIZON - 0.13) * size.y + ring.y * 0.5 + loose.y * 0.4 + 2 * sin(time * 1.3 + ring.x * 0.03))
  const lap = lapAt(u)
  return { at: onto(snap(at)), size: own > 0.25 ? 2 : 1, a: vec4(mix(vec3(0.12, 0.8, 0.9), vec3(0.75, 1, 1), clamp(lap - 0.5, 0, 1)), min(0.3 + lap, 1) * packing() * (0.7 + 0.3 * sin(time * 3 + i))), hide: packing() < 0.02 }
}, (p: Spot): vec4 => vec4(p.a.rgb * p.a.a, p.a.a))

export default shader({ fps: 30, passes: [GLYPH, PAIRS, PULSE, STAGE, PIX, plankton, houses, riders, pod, stand, trails, leaves, rings, instruments, PAINT, view] })
