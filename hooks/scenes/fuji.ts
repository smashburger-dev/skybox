// Fuji. The mountain across a still lake at first light, a five-storied pagoda among cherry trees, a white express at the far
// shore, and petals on the wind. The two instruments are gusts:
// every tenth that is used sends one more petal on its way, and its trail stays in the air.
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
  [12, 15, 38], [20, 26, 58], [31, 40, 80], [47, 56, 104], [71, 75, 128],
  [101, 94, 148], [138, 114, 163], [176, 136, 173], [213, 159, 176], [239, 183, 174],
  [251, 211, 180], [255, 236, 203], [29, 39, 70], [44, 58, 96], [65, 82, 124],
  [92, 111, 152], [127, 144, 179], [169, 181, 205], [211, 218, 230], [246, 248, 251],
  [59, 26, 51], [100, 44, 75], [148, 67, 106], [196, 98, 139], [232, 136, 171],
  [248, 176, 200], [255, 214, 225], [255, 240, 243], [61, 18, 25], [111, 28, 34],
  [168, 46, 44], [217, 75, 57], [245, 128, 88], [13, 26, 31], [21, 42, 43],
  [32, 64, 58], [51, 89, 74], [85, 121, 90], [134, 158, 108], [36, 24, 32],
  [69, 48, 41], [109, 74, 54], [157, 112, 72], [207, 158, 94], [246, 207, 132],
  [74, 47, 124], [115, 80, 181], [162, 131, 224], [207, 188, 245],
])
const COLORS = 49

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

const NIGHT = vec3(0.014, 0.014, 0.046)
const LOOP = 1
// How many windows the instruments may cover.
const INK = 0.18
const SHADE = 0.44
const SWAY = 0.6
const HORIZON = 0.36
const TRAIL = vec3(1, 0.86, 0.92)
// How long the express takes to pass, in seconds, and how long the line stays empty.
const voyage = (): number => 8 + size.x / 700
const REST = 18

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

// Cherry for the context, wisteria for the hours. Both burn to red as they run out.
const tone = (side: number, level: number): vec3 => {
  const calm = side > 0.5 ? vec3(0.58, 0.42, 1) : vec3(1, 0.42, 0.62)
  const warm = side > 0.5 ? vec3(1, 0.5, 0.36) : vec3(1, 0.62, 0.3)
  return vec3(mix(mix(calm, warm, smoothstep(66, 78, level)), vec3(1, 0.1, 0.1), smoothstep(82, 96, level)))
}
const step2 = (edge: number, x: number): number => (x > edge ? 1 : 0)
const artPixel = (): number => max(floor(size.y / 900 + 0.35), 1) * CELL

// ---- the far shore ------------------------------------------------------------------------------------------------

// The mountain stands in the right third of what is in view.
const middle = (): number => floor(mix(room().x, room().y, 0.715) / CELL) * CELL
// The mountain's outline: long even slopes that steepen to a flat, notched top.
const cone = (x: number): number => 0.292 * exp(-max(abs(x + 0.004) - 0.03, 0) / 0.235) + (abs(x) < 0.034 ? 0.006 * noise(vec2(x * 130, 3)) : 0)
const sky = (up: number, x: number): vec3 => {
  const low = vec3(mix(vec3(0.74, 0.37, 0.25) * (0.75 + 0.35 * exp(-abs(x - 0.35) * 1.4)), vec3(0.42, 0.18, 0.27), smoothstep(0, 0.15, up)))
  const mid = vec3(mix(low, vec3(0.105, 0.072, 0.19), smoothstep(0.1, 0.34, up)))
  return vec3(mix(mid, vec3(0.0115, 0.014, 0.05), smoothstep(0.28, 0.68, up)))
}
// The bank on our side, in window heights: low before the conversation, higher at both sides of it.
const bankAt = (x: number): number => {
  const c = column()
  const off = (abs(x - 0.5 * (c.x + c.y)) - 0.5 * (c.y - c.x)) / size.y
  return 0.028 + 0.105 * smoothstep(-0.14, 0.2, off) + 0.012 * noise(vec2(x * 0.012, 5)) + 0.004 * noise(vec2(x * 0.11, 8))
}

// The sky, the mountain and the hills, which hardly move. Alpha: how much of the stars shows.
const FAR: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  if (!isDue(p.cell, p.point)) {
    return FAR.at(p.cell)
  }
  const H = size.y
  const at = p.point
  const cell = vec2(floor(p.cell))
  const y = at.y / H - HORIZON
  if (y < 0) {
    return vec4(0)
  }
  const x = (at.x - middle()) / H
  const up = y
  // With a used-up limit it is night, with a full moon. When it is filled again the sun stands on the summit for a moment, and
  // its light spreads from there.
  const peak = vec2(x, up - 0.287)
  const wake = 0.5 + 1.5 * length(peak)
  const hush = hushAt(wake)
  const near = nearAt(at, 110)
  let color = sky(up, x)
  // Bars of cloud, lit from under, and the last stars.
  const w = vec2(x + 3 + time * 0.003, up)
  const puff = noise(vec2(w.x * 1.9, w.y * 13)) * 0.6 + noise(vec2(w.x * 5.4 + 3, w.y * 33)) * 0.4
  const low = noise(vec2(w.x * 1.9, (w.y - 0.011) * 13)) * 0.6 + noise(vec2(w.x * 5.4 + 3, (w.y - 0.011) * 33)) * 0.4
  const cloud = smoothstep(0.52, 0.7, puff) * smoothstep(0.1, 0.2, up) * smoothstep(0.56, 0.34, up)
  color = vec3(mix(color, mix(vec3(0.13, 0.08, 0.2), vec3(0.78, 0.34, 0.36) * exp(-up * 1.8), clamp((puff - low) * 7 + 0.4, 0, 1)), cloud * 0.75))
  color = vec3(moonlight(color, hush))
  if (hush > 0) {
    const m = length(vec2(x + 0.2, up - 0.31 - 0.03 * turns().x))
    const sea = noise(vec2(x * 60 + 4, up * 60)) * 0.6 + noise(vec2(x * 140, up * 140)) * 0.4
    color = vec3(color + (m < 0.034 ? vec3(0.95, 0.93, 0.8) * (0.72 + 0.5 * smoothstep(0.35, 0.65, sea)) : vec3(0.2, 0.24, 0.36) * (exp(-(m - 0.034) / 0.03) * 0.9 + exp(-(m - 0.034) / 0.14) * 0.3)) * hush)
  }
  const sunny = smoothstep(0.1, 1.1, turns().y) * smoothstep(6.5, 3, turns().y)
  if (sunny > 0) {
    // Long rays, uneven as the haze is, and a white heart that the summit cuts.
    const ray = pow(0.5 + 0.5 * cos(atan(peak.y, peak.x) * 7 + 0.5), 5) * 0.8 + pow(0.5 + 0.5 * cos(atan(peak.y, peak.x) * 11 - 1), 9) * 0.5
    const r = length(peak)
    color = vec3(color + (vec3(1, 0.9, 0.62) * (exp(-r / 0.014) * 3 + smoothstep(0.019, 0.015, r)) + vec3(1, 0.5, 0.34) * (exp(-r / 0.07) * 0.75 + ray * exp(-r / 0.1) * 0.8)) * sunny)
  }
  let clear = 1 - cloud
  // The mountain: gullies run down from the top; snow lies as deep as they let it, and the sun comes from the right.
  if (up < cone(x)) {
    clear = 0
    const g = x / (0.334 - up)
    const rib = noise(vec2(g * 10 + 5, up * 5)) * 0.62 + noise(vec2(g * 25, up * 13 + 2)) * 0.38
    const next = noise(vec2((g + 0.03) * 10 + 5, up * 5)) * 0.62 + noise(vec2((g + 0.03) * 25, up * 13 + 2)) * 0.38
    const sun = clamp(0.5 + g * 0.85 + (rib - next) * 3.4, 0, 1)
    const isSnow = smoothstep(-0.008, 0.008, up - 0.145 - 0.3 * (rib - 0.5) - 0.03 * noise(vec2(g * 60, up * 60)))
    const snow = mix(vec3(0.12, 0.155, 0.33), vec3(0.88, 0.5, 0.46), smoothstep(0.28, 0.85, sun))
    const rock = mix(vec3(0.028, 0.036, 0.1), vec3(0.24, 0.115, 0.17), smoothstep(0.25, 0.95, sun))
    color = vec3(mix(rock, snow, isSnow))
    color = vec3(mix(color, vec3(0.46, 0.25, 0.3), 0.8 * exp(-up * 17)))
    color = vec3(moonlight(color, hush * 0.94) + vec3(0.9, 0.5, 0.25) * sunny * exp(-length(peak) / 0.06) * 0.7)
  }
  // Mist that lies around its foot, then the hills before it.
  const mist = smoothstep(0.36, 0.66, noise(vec2(x * 2.6 - time * 0.012, up * 19)) * 0.7 + 0.3 * noise(vec2(x * 7 - time * 0.02, up * 48))) * smoothstep(0.03, 0.06, up) * smoothstep(0.125, 0.075, up)
  color = vec3(mix(color, moonlight(vec3(0.6, 0.34, 0.37), hush), mist * 0.62))
  const hill1 = 0.022 + 0.05 * noise(vec2(x * 2.3 + 20, 1)) + 0.012 * noise(vec2(x * 11, 2)) + 0.03 * smoothstep(0.45, 0.9, abs(x))
  const hill2 = 0.012 + 0.026 * noise(vec2(x * 3.7 + 40, 4)) + 0.007 * hash(vec2(floor(x * H / 6), 7)) + 0.02 * smoothstep(0.55, 1, abs(x))
  if (up < hill1) {
    const fold = noise(vec2(x * 30, up * 50))
    color = vec3(mix(vec3(0.1, 0.08, 0.17), vec3(0.24, 0.13, 0.19), fold) + vec3(0.12, 0.06, 0.07) * exp(-up * 40))
  }
  if (up < hill2) {
    color = vec3(vec3(0.026, 0.04, 0.06) * (0.7 + 0.6 * noise(vec2(x * 70, up * 120))) + vec3(0.1, 0.05, 0.065) * exp(-up * 90))
  }
  if (up < max(hill1, hill2)) {
    clear = 0
    color = vec3(moonlight(color, hush))
  }
  return keep(color, p.pixel, clear)
})
const PIX: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  const H = size.y
  const at = p.point
  const cell = vec2(floor(p.cell))
  const y = at.y / H - HORIZON
  const isLake = y < 0
  let x = (at.x - middle()) / H
  let up = abs(y)
  let chop = 0
  if (isLake) {
    const z = 1 / (up * 8 + 0.1)
    chop = noise(vec2(x * z * 7, z * 9 + time * 0.22)) - 0.5
    const fine = noise(vec2(x * z * 16 + 9, z * 24 - time * 0.3)) - 0.5
    x = x + (chop * 0.014 + fine * 0.006) * smoothstep(0, 0.07, up)
    up = up * 1.06 + (chop * 0.03 + fine * 0.012) * smoothstep(0, 0.09, up)
    chop = chop + 0.5 * fine
  }
  up = max(up, 0)
  // With a used-up limit it is night, with a full moon. When it is filled again the sun stands on the summit for a moment, and
  // its light spreads from there.
  const peak = vec2(x, up - 0.287)
  const wake = 0.5 + 1.5 * length(peak)
  const hush = hushAt(wake)
  const near = nearAt(at, 110)
  let color = vec3(0)
  if (isLake) {
    // The lake holds the picture of all that, broken by its ripples.
    const far = FAR.sample(vec2((x * H + middle()) / size.x, HORIZON + up), 0)
    color = vec3(far.rgb * far.rgb * 2)
  } else {
    const far = FAR.at(p.cell)
    color = vec3(far.rgb * far.rgb * 2)
    const star = hash(vec2(cell * vec2(1.1, 0.9)))
    color = vec3(color + vec3(0.8, 0.86, 1) * (star > 0.9987 - 0.002 * hush - 0.007 * near ? 1 + max(hush, near) : 0) * smoothstep(0.32 - 0.25 * hush, 0.58 - 0.35 * max(hush, near), up) * (0.25 + 0.25 * sin(time * 1.1 + star * 90000)) * far.w)
  }
  // The village: small warm windows, and the express on its line.
  const px1 = floor(x * H / CELL)
  const py1 = floor(up * H / CELL)
  if (py1 < 6 && py1 > 0 && hash(vec2(px1, py1)) > 0.962 && noise(vec2(px1 * 0.03, 9)) > 0.4) {
    color = vec3(vec3(1, 0.62, 0.28) * (0.6 + 0.3 * sin(time * 0.7 + px1)))
  }
  const pulse = clocks()
  const way = pulse.w < 1.5 ? 1 : -1
  const long = 188
  const run = mix(-0.5 * size.x / CELL - 40, 0.5 * size.x / CELL + long + 260, pulse.z / voyage())
  const q = run - (px1 + (middle() - 0.5 * size.x) / CELL) * way
  const v = py1 - 7
  if (v === -1 || v < -1 && v > -5 && mod(px1, 12) < 1.5) {
    color = vec3(v === -1 ? vec3(0.34, 0.26, 0.33) : vec3(0.16, 0.12, 0.18))
  }
  if (pulse.z < voyage() && q >= 0 && q < long && v >= 0 && v < 6) {
    const nose = min(q, long - 1 - q)
    if (v < 1 + nose * 0.55) {
      const isPane = v === 4 && nose > 8 && mod(q, 4) > 0.5 && mod(q, 24) > 1.5
      color = vec3(isPane || v === 4 && nose > 5 && nose <= 8 ? vec3(1, 0.8, 0.5) : v === 2 ? vec3(0.08, 0.16, 0.5) : v === 0 ? vec3(0.2, 0.2, 0.3) : vec3(0.9, 0.86, 0.9) * (v > 4.5 ? 1 : 0.8))
    }
  }
  if (isLake) {
    const deep = -y
    color = vec3(color * mix(0.72, 0.4, smoothstep(0, 0.3, deep)) * (0.95 + 0.55 * chop) + vec3(0.008, 0.016, 0.045))
    const glint = smoothstep(0.42, 0.62, chop) * exp(-deep * 7)
    color = vec3(color + moonlight(vec3(0.75, 0.4, 0.32), hush) * glint * 0.4 + vec3(1, 0.62, 0.5) * near * smoothstep(0.1, 0.5, chop) * 0.5)
    color = vec3(color + moonlight(vec3(0.5, 0.26, 0.27), hush) * exp(-deep * 220) * 0.7)
  }
  // Our bank: long grass, a path of light between the trees, and fallen petals.
  const bank = bankAt(at.x)
  const d = bank - at.y / H
  const blade = 0.0085 * hash(vec2(cell.x, 5)) * step2(0.5, hash(vec2(floor(cell.x / 2), 11)))
  if (d > -1 * blade) {
    const tuft = noise(vec2(cell.x * 0.16, cell.y * 0.4)) * 0.6 + noise(vec2(cell.x * 0.5, cell.y * 0.9)) * 0.4
    color = vec3(mix(vec3(0.014, 0.03, 0.037), vec3(0.07, 0.105, 0.075), smoothstep(0.42, 0.72, tuft)) * (0.75 + 0.5 * exp(-d * 34)) + vec3(0.18, 0.1, 0.1) * smoothstep(0.008, 0, d) * tuft)
    const drift1 = noise(vec2(at.x * 0.011, d * 14 + 3))
    const petal = hash(vec2(cell.x, cell.y * 1.7))
    if (petal > 0.985 - 0.16 * smoothstep(0.45, 0.75, drift1)) {
      color = vec3(petal > 0.995 ? vec3(0.95, 0.66, 0.74) : vec3(0.6, 0.27, 0.4) * (0.7 + 0.5 * petal))
    }
    color = vec3(moonlight(color, hush))
  }
  return vec4(develop(max(color, vec3(0)), p.uv), 1)
})

// The dial is drawn as shapes of its own, the gusts below.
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

// ---- what stands on our bank --------------------------------------------------------------------------------------

// The crown of a cherry tree: puffs of blossom, the nearer ones over the farther. x, y and size of each, in pixels.
const PUFFS = table([[-26, 60, 15], [25, 58, 15], [-8, 74, 17], [14, 76, 15], [-36, 46, 12], [37, 45, 12], [2, 60, 17], [-20, 47, 13], [22, 46, 13], [-3, 47, 12]])
// The pagoda on the right, trees on both sides, and two stone lanterns.
const grove = shapes({ count: 4, instances: 6, draw: 'strip', into: PIX, cover: 0.62 }, (v: number, i: number) => {
  const c = column()
  const r = room()
  const unit = artPixel()
  const isLeft = i > 2.5 && i < 4.5
  const wide = isLeft ? c.x - r.x : r.y - c.y
  const f = i < 0.5 ? 0.86 : i < 1.5 ? 0.45 : i < 2.5 ? 1 : i < 3.5 ? 0.36 : i < 4.5 ? 0.74 : 0.13
  const slim = i < 0.5 ? 0.99 : i < 1.5 ? 0.89 : i < 2.5 ? 1.02 : i < 3.5 ? 0.055 : i < 4.5 ? 0.17 : 0.79
  const x = mix(slim * size.x, isLeft ? r.x + f * wide : c.y + f * wide, r.w)
  const drop = i < 1.5 && i > 0.5 ? 0.004 : i > 4.5 || i > 3.5 && i < 4.5 ? 0.035 : 0.016
  const o = snap(vec2(x, (bankAt(x) - drop) * size.y))
  const m = i > 0.5 && i < 1.5 ? corner(v, vec2(-32, -2), vec2(32, 140)) : i > 3.5 ? corner(v, vec2(-12, -2), vec2(12, 26)) : corner(v, vec2(-56, -2), vec2(56, 98))
  return { at: onto(vec2(o + m * unit)), a: vec4(o, unit, i), b: vec4(i < 0.5 ? 0.86 : i < 2.5 ? 1 : 1.06, 0, 0, 0) }
}, (p: Spot): vec4 => {
  const q = vec2(floor((p.point - p.a.xy) / p.a.z))
  const i = p.a.w
  if (i > 0.5 && i < 1.5) {
    // Five stories, each a little smaller: a rail, white walls between red posts, a lit door, a wide roof with lifted eaves.
    const k = clamp(floor((q.y - 6) / 19), 0, 4)
    const y = q.y - 6 - k * 19
    const a = abs(q.x)
    const body = 14 - 1.5 * k
    const eave = 27 - 2.4 * k
    const sunny = q.x > 0 ? 1 : 0.62
    if (q.y >= 0 && q.y < 6 && a < 19) {
      return afterDark(vec4(vec3(0.3, 0.24, 0.27) * (mod(q.y, 3) < 0.5 ? 0.6 : 1) * sunny, 1), 1.6, 1)
    }
    if (q.y >= 6 && q.y < 101) {
      const lift = max(a - eave + 6, 0) * 0.42
      const r = y - 11 - lift
      const isRoof = r >= 0 && y < 19 && a < eave - max(r, 0) * 2.1 - (r > 3 ? 1 : 0)
      if (isRoof) {
        return afterDark(vec4(vec3(r < 1 ? vec3(0.62, 0.32, 0.2) : vec3(0.13, 0.16, 0.24) * (mod(q.x, 3) < 0.5 ? 0.65 : 1.15)) * (r > 4 ? 1.5 : 1) * sunny, 1), 1.6, 1)
      }
      if (y < 13 && a < body) {
        const isRail = y < 3
        const isPost = mod(a, 6) < 1.2 || a > body - 1.5
        const isDoor = a < 4.5 && y >= 3 && y < 10
        return afterDark(vec4(isRail ? vec3(0.75, 0.13, 0.09) * (y === 1 && mod(q.x, 2) < 0.5 ? 0.3 : 1) * sunny : isDoor ? vec3(1, 0.7, 0.32) * (mod(q.x, 3) < 0.5 || y === 7 ? 0.45 : 1) : isPost ? vec3(0.72, 0.12, 0.08) * sunny : y > 9.5 ? vec3(0.42, 0.08, 0.07) * sunny : vec3(0.85, 0.62, 0.55) * sunny, 1), 1.6, 1)
      }
      if (y < 3 && a < body + 3) {
        return afterDark(vec4(vec3(0.7, 0.12, 0.08) * (y === 1 && mod(q.x, 2) < 0.5 ? 0.4 : 1) * sunny, 1), 1.6, 1)
      }
      return vec4(0)
    }
    const isSpire = q.y >= 101 && q.y < 134 && a < 0.8 || q.y >= 104 && q.y < 126 && mod(q.y, 3) < 0.5 && a < 4.6 - (q.y - 104) * 0.13 || q.y > 128 && q.y < 132 && a < 1.8
    return afterDark(isSpire ? vec4(vec3(0.95, 0.62, 0.32) * sunny, 1) : vec4(0), 1.6, 1)
  }
  if (i > 3.5) {
    // A stone lantern with a small flame.
    const a = abs(q.x + 0.5)
    const isOn = q.y >= 0 && (q.y < 2 && a < 6 || q.y >= 2 && q.y < 9 && a < 2 || q.y >= 9 && q.y < 11 && a < 5 || q.y >= 11 && q.y < 16 && a < 4 || q.y >= 16 && q.y < 20 && a < 8 - (q.y - 16) * 1.8 || q.y >= 20 && q.y < 23 && a < 1)
    const isFire = q.y >= 12 && q.y < 15 && a < 2.4
    const glow = 0.86 + 0.14 * sin(time * 2.3 + i * 3) * sin(time * 1.1)
    if (isOn) {
      return afterDark(vec4(isFire ? vec3(1, 0.74, 0.34) * glow : vec3(0.3, 0.28, 0.33) * (q.x > 0 ? 1.1 : 0.6), 1), 1.6, 1)
    }
    return afterDark(vec4(vec3(1, 0.55, 0.22) * 0.32 * glow * exp(-length(vec2(q.x, q.y - 13)) / 4.2), 0), 1.6, 1)
  }
  // A cherry tree.
  const s = vec2(q / p.b.x)
  const sway = 0.7 * sin(time * 0.6 + i) * smoothstep(20, 80, s.y)
  const rough = noise(vec2(s * 0.19 + i * 7)) * 6.5 + hash(vec2(q + i * 9)) * 2.4 - 4.4
  let hit = -1
  let lit = 0
  for (let k = 0; k < 10; k++) {
    const f = PUFFS.at(k)
    const d = vec2(s.x - f.x - sway, s.y - f.y)
    if (length(vec2(d.x, d.y * 1.12)) < f.z + rough) {
      hit = k
      lit = (d.x * 0.55 + d.y * 0.9) / f.z
    }
  }
  if (hit > -0.5) {
    const speck = hash(vec2(q * 1.3 + i * 5))
    const tint = lit + 0.62 * (speck - 0.5) + 0.02 * (hit - 5)
    return afterDark(vec4(tint > 0.62 ? vec3(1, 0.78, 0.8) : tint > 0.22 ? vec3(0.88, 0.5, 0.6) : tint > -0.25 ? vec3(0.56, 0.24, 0.38) : vec3(0.24, 0.1, 0.22), 1), 1.6, 1)
  }
  const trunk = 2.6 * sin(s.y * 0.075 + i)
  const isTrunk = s.y >= 0 && s.y < 52 && abs(s.x - trunk) < 5.2 - s.y * 0.055 + 3 * exp(-s.y / 4)
  const limb = min(toLine(s, vec2(0, 26), vec2(-30, 50)), min(toLine(s, vec2(1, 30), vec2(29, 48)), toLine(s, vec2(0, 38), vec2(8, 66))))
  return afterDark(isTrunk || limb < 1.7 ? vec4((s.x > trunk + 1 ? vec3(0.26, 0.145, 0.14) : vec3(0.06, 0.036, 0.06)) * (0.7 + 0.6 * noise(vec2(s * 0.8))), 1) : vec4(0), 1.6, 1)
})

// ---- petals -------------------------------------------------------------------------------------------------------

// Loose petals all over the picture. They part before a pointer. While the conversation is compacted they whirl round a lying
// eight, and when a limit is filled again a storm of them blows through.
const petals = shapes({ count: 1, instances: 640, draw: 'points', into: PIX, cover: 0.04 }, (v: number, i: number) => {
  const h1 = hash(vec2(i, 1))
  const h2 = hash(vec2(i, 2))
  const h3 = hash(vec2(i, 3))
  const isExtra = i > 149.5
  const t = time + clocks().y * 0.7
  const near = (0.5 + h3) * (isExtra ? 2.6 : 1)
  const storm = rushOf(turns().y - 0.6)
  let at = vec2(mod(h1 * size.x + t * 26 * near + 16 * sin(t * 0.9 + h2 * 40), size.x + 40) - 20, size.y * 1.02 - mod(h2 * size.y + t * 19 * near + 5 * sin(t * 2.1 + h1 * 30), size.y * 1.04))
  const pull = smoothstep(0.35 * h2, 0.35 * h2 + 0.65, packing())
  const u = h1 + time * (0.07 + 0.06 * h2)
  if (pull > 0) {
    const ring = vec2(knot(u) + vec2(cos(time * 1.6 + h2 * 40), sin(time * 1.6 + h2 * 40)) * (2 + 11 * h3 * h3))
    at = vec2(mix(at, ring, pull * pull * (3 - 2 * pull)))
  }
  // Some leave the wind and dance round a pointer.
  const host = guest()
  const dance = isExtra && i < 200 ? host.z * (1 - pull) : 0
  if (dance > 0) {
    const a = time * (1.1 + 1.5 * h2) + i * 2.4
    at = vec2(host.xy + vec2(cos(a), 0.62 * sin(a)) * (26 + 58 * h1 + 9 * sin(time * 1.3 + i)) * (1 + 2 * (1 - dance)))
  }
  const shown = dance > 0 ? dance : isExtra ? max(pull, smoothstep(h2 * 0.7, h2 * 0.7 + 0.3, storm)) : 1
  for (const f of pointers) {
    const d = vec2(at - f.at)
    at = vec2(at + d / max(length(d), 1) * 46 * exp(-dot(d, d) / 5200) * smoothstep(0.6, 0, f.gone) * smoothstep(0, 0.3, f.age) * (dance > 0 ? 0 : 1))
  }
  return { at: onto(at), size: dance > 0 && h3 > 0.4 ? 3 : h3 > 0.72 || pull > 0.5 || isExtra && h3 > 0.4 ? 2 : 1, a: vec4(h3, max(sin(t * (1.6 + h1 * 2) + h2 * 20), dance > 0 ? 0.8 : isExtra ? 0.3 : 2 * pull - 1), shown * mix(1, min(0.45 + lapAt(u), 1), pull), hushAt(1.5)), hide: shown < 0.02 }
}, (p: Spot): vec4 => {
  const face = 0.5 + 0.5 * p.a.y
  const on = (0.55 + 0.45 * p.a.x) * p.a.z
  return vec4(moonlight(mix(vec3(0.62, 0.3, 0.44), vec3(1, 0.78, 0.84), face), 0.6 * p.a.w) * on, on)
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

// ---- the instruments: ten gusts each ------------------------------------------------------------------------------

// An instrument's color now: gold breathes through it while Claude waits for an answer.
const hueOf = (side: number): vec3 => vec3(mix(moonlit(side, tone(side, levelOf(side))), vec3(1, 0.72, 0.26), asking() * (0.4 + 0.4 * sin(time * 2.4))))
// The room for ten gusts: from, to, foot and height. It is wider than the words: it reaches in over the conversation's edge.
const spread = (side: number): vec4 => {
  const g = gauge(side > 0.5)
  const more = 0.8 * (g.y - g.x) * g.w
  return vec4(side > 0.5 ? max(g.x - more, room().z + 40) : g.x, side > 0.5 ? g.y : min(g.y + more, room().z - 40), g.z + 4, min(size.y - g.z - 40, 150))
}
// How far gust k has blown, 0 to 1. The tenths before the level are all the way there, the one it stands in only partly.
const blown = (k: number, side: number): number => clamp(levelOf(side) / 10 - k, 0, 1)
// A place on gust k, s from its tail to its petal. The petals of finished gusts lie at 10, 20, 30 percent and so on; their
// heights follow the golden ratio, which never lets two neighbors come close.
const gustAt = (k: number, side: number, s: number, t: number): vec2 => {
  const f = spread(side)
  const wide = f.y - f.x
  const lane = fract(0.3 + k * 0.618 + side * 0.37)
  const long = min(wide * (0.34 + 0.12 * fract(k * 0.382 + side * 0.5)), (k + 1) * 0.1 * wide + 26)
  const back = 1 - s
  const turn = mod(k + side, 3) > 1.5 ? 2 * PI * smoothstep(0.4, 0.74, s) : 0
  const r = 0.095 * f.w
  const x = f.x + (k + 1) * 0.1 * wide - long * back + r * sin(turn)
  const y = f.z + (0.08 + 0.8 * lane) * f.w - r * (1 - cos(turn)) * (lane > 0.5 ? 1 : -1) + 0.17 * f.w * sin(back * 3.4 + k * 2.1) * back + 2.6 * sin(t * 0.8 - back * 3 + k * 1.7)
  return vec2(x, y)
}
const breeze = shapes({ count: 72, instances: 20, draw: 'strip', into: PIX, cover: 0.15 }, (v: number, i: number) => {
  const side = i > 9.5 ? 1 : 0
  const k = i - side * 10
  const far = blown(k, side)
  const u = floor(v / 2) / 35
  const t = time + clocks().y
  const at = gustAt(k, side, u * far, t)
  const to = vec2(gustAt(k, side, u * far + 0.01, t) - at)
  const n = vec2(vec2(-1 * to.y, to.x) / max(length(to), 0.001))
  const wide = 0.5 + 0.95 * smoothstep(0, 0.6, u)
  return { at: onto(vec2(at + n * (mod(v, 2) > 0.5 ? wide : -1 * wide))), a: vec4(hueOf(side), u), b: vec4(k, side, stirAt(at), 0), hide: far < 0.02 }
}, (p: Spot): vec4 => {
  const u = p.a.w
  // Light runs along the trail toward the petal; while the context is packed it runs fast.
  const run = exp(-9 * fract(time * (0.16 + 0.1 * busy() + 0.5 * packing() * (1 - p.b.y)) + p.b.x * 0.37 - u))
  const on = smoothstep(0, 0.75, u) * (0.82 + 0.3 * p.b.z)
  return vec4(mix(p.a.rgb, vec3(1), 0.12 + 0.3 * sq(u) + 0.4 * run) * on, on)
})
// The petals: a large one at the head of each gust and three small ones in its trail; a faint speck marks each tenth to come.
const bloom = shapes({ count: 4, instances: 80, draw: 'strip', into: PIX, cover: 0.12 }, (v: number, i: number) => {
  const side = i > 39.5 ? 1 : 0
  const k = floor((i - side * 40) / 4)
  const j = mod(i, 4)
  const far = blown(k, side)
  const t = time + clocks().y
  const own = hash(vec2(i, 83))
  const isHead = j < 0.5
  const s = isHead ? 1 : 0.1 + 0.22 * j + 0.1 * own
  const lies = gustAt(k, side, isHead ? (far > 0.02 ? far : 1) : s * far, t)
  const at = snap(vec2(lies + (isHead ? vec2(0) : vec2(0, (own > 0.5 ? 1 : -1) * (7 + 7 * own) + 2 * sin(t * 1.3 + i)))))
  return { at: onto(vec2(at + corner(v, vec2(-13, -13), vec2(13, 13)))), a: vec4(at, isHead ? 1 : 0, far), b: vec4(hueOf(side), own), hide: !isHead && far < s }
}, (p: Spot): vec4 => {
  const q = vec2(vec2(floor((p.point - p.a.xy) / CELL) + 0.5))
  if (p.a.w < 0.02) {
    return abs(q.x) + abs(q.y) < 2.1 ? vec4(p.b.rgb * 0.5 + 0.12, 0.9) : vec4(0)
  }
  const t = time + clocks().y
  const r = turn2(q, 0.5 * sin(t * 0.9 + p.b.w * 20) + p.b.w * 5)
  if (p.a.z < 0.5) {
    return length(vec2(r.x * 0.75, r.y * 1.2)) < 1.5 ? vec4(mix(p.b.rgb, vec3(1), 0.4), 1) : vec4(0)
  }
  // Round at the stalk, wide, and notched at the tip, folded along its middle.
  const wide = 2.7 * sqrt(max(1 - sq((r.x - 0.6) / 4), 0))
  const isNotch = r.x > 2.7 && abs(r.y) < (r.x - 2.4) * 0.7
  return abs(r.y) < wide && !isNotch ? vec4(mix(p.b.rgb, vec3(1), r.x < -2 ? 0.02 : r.y > 0.4 ? 0.68 : 0.38), 1) : vec4(0)
})

const leaves = shapes({ count: 4, instances: 6, draw: 'strip', into: PIX, cover: 0.01 }, (v: number, i: number) => {
  const t = airborne(i)
  const o = snap(drift(i, t))
  return { at: onto(vec2(o + corner(v, vec2(-11, -11), vec2(11, 11)))), a: vec4(o, t, hash(vec2(i, 5))) }
}, (p: Spot): vec4 => {
  // A petal: round, notched at its tip.
  const q = vec2(vec2(floor((p.point - p.a.xy) / CELL) + 0.5))
  const r = turn2(q, -1 * p.a.z * (1.5 + p.a.w) - p.a.w * 20)
  const flat = 0.4 + 0.6 * abs(cos(p.a.z * 2.3 + p.a.w * 9))
  const d = length(vec2(r.x * (r.x > 0 ? 0.8 : 1), r.y / flat))
  const isNotch = r.x > 2 && abs(r.y) < 0.6
  return d < 3 && !isNotch ? vec4(r.x < -1 ? vec3(0.86, 0.42, 0.56) : vec3(1, 0.8, 0.86), 1) : vec4(0)
})

// ---- what a press sets off ----------------------------------------------------------------------------------------

// A press shakes a cloud of petals loose.
const gusts = shapes({ count: 4, instances: 3, draw: 'strip', into: PIX, cover: 0.33 }, (v: number, i: number) => {
  const f = press(i)
  const m = corner(v, vec2(-170, -190), vec2(190, 150))
  return { at: onto(vec2(f.xy + m)), a: vec4(m, f.z, floor(hash(vec2(floor(f.xy / 5))) * 50)), hide: f.z > 1.9 }
}, (p: Spot): vec4 => {
  const age = p.a.z
  let light = vec4(0)
  for (let k = 0; k < 22; k++) {
    const h1 = hash(vec2(k, p.a.w))
    const h2 = hash(vec2(k + 40, p.a.w))
    const a = (k + h1) / 22 * 2 * PI
    const go = (46 + 96 * h2) * (1 - exp(-2.6 * age))
    const o = vec2(cos(a) * go + 24 * age * age + 6 * sin(age * 5 + k), sin(a) * go * 0.85 - 34 * age * age)
    const d = vec2(abs(p.a.xy - o))
    if (d.x + d.y * (0.7 + 0.6 * abs(sin(age * 4 + k))) < 4.2 && age < 1.2 + 0.7 * h1) {
      light = vec4(h2 > 0.5 ? vec3(1, 0.8, 0.86) : vec3(0.92, 0.5, 0.63), 1)
    }
  }
  return light
})

// While a limit is used up paper lanterns drift over the lake, each over its own light in the water.
const lanterns = shapes({ count: 4, instances: 22, draw: 'strip', into: PIX, cover: 0.39 }, (v: number, i: number) => {
  const own = hash(vec2(i, 91))
  // Those at the back come first.
  const near = (i + 0.7 * own) / 22
  const unit = floor(mix(1, 3.4, near)) * 0.5 * artPixel()
  const down = mix(0.012, 0.2, near * near)
  const x = mod(hash(vec2(i, 97)) * 1.2 * size.x + time * (3 + 9 * near), 1.2 * size.x) - 0.1 * size.x
  const o = snap(vec2(x, (HORIZON - down) * size.y + 1.5 * near * sin(time * 0.9 + own * 30)))
  // They are lit one after the other, and carried off by the light of the new day.
  const on = smoothstep(0.1 + 0.6 * own, 0.35 + 0.6 * own, turns().x) * hushAt(1 + own)
  return { at: onto(vec2(o + corner(v, vec2(-14, -30), vec2(14, 22)) * unit)), a: vec4(o, unit, on), b: vec4(own, 0, 0, 0), hide: on < 0.02 }
}, (p: Spot): vec4 => {
  const q = vec2(floor((p.point - p.a.xy) / p.a.z))
  const glow = 0.85 + 0.15 * sin(time * 1.7 + p.b.x * 40)
  const isPaper = abs(q.x + 0.5) < 4.6 && q.y >= 1 && q.y < 11
  const isEdge = isPaper && (abs(q.x + 0.5) > 3.6 || q.y > 9.5)
  const isFoot = q.y >= -1 && q.y < 1 && abs(q.x + 0.5) < 6
  if (isPaper || isFoot) {
    const flame = exp(-length(vec2((q.x + 0.5) * 0.8, q.y - 4)) / 4)
    return vec4(vec3(isFoot ? vec3(0.3, 0.14, 0.08) : mix(vec3(0.95, 0.38, 0.12), vec3(1, 0.86, 0.5), flame) * glow * (isEdge ? 0.72 : 1)) * p.a.w, p.a.w)
  }
  // Its light on the water, broken by small waves, and its halo.
  const wave = q.y < -1 ? smoothstep(0.4, 0.62, noise(vec2(q.x * 0.18 + p.b.x * 50, q.y * 0.55 + time * 1.2))) * exp((q.y + 1) / 9) * smoothstep(8, 3, abs(q.x + 0.5)) : 0
  return vec4(vec3(1, 0.5, 0.18) * (0.75 * wave + 0.22 * exp(-length(vec2(q.x, q.y - 5)) / 5)) * glow * p.a.w, 0)
})

export default shader({ fps: 30, passes: [GLYPH, PAIRS, PULSE, FAR, PIX, lanterns, grove, petals, trails, leaves, gusts, breeze, bloom, instruments, PAINT, view] })
