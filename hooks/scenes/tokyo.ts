// Tokyo. A wet avenue at night, drawn like a photograph with a long shutter: the cars leave ribbons of light, red ones going,
// white ones coming. Neon on both sides, Tokyo Tower behind the roofs. The two instruments are a
// car's dials: a scale, a needle, and a red zone.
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
  [5, 4, 14], [10, 8, 25], [16, 13, 39], [23, 19, 55], [32, 26, 74],
  [44, 35, 94], [59, 45, 116], [81, 57, 138], [111, 72, 156], [146, 89, 166],
  [11, 14, 24], [18, 23, 37], [26, 33, 51], [37, 46, 69], [53, 65, 92],
  [77, 91, 120], [114, 128, 156], [163, 174, 196], [223, 230, 242], [255, 255, 255],
  [58, 15, 53], [106, 23, 80], [168, 34, 112], [230, 60, 147], [255, 119, 183],
  [255, 185, 218], [8, 48, 63], [13, 85, 102], [22, 140, 155], [44, 200, 207],
  [140, 240, 234], [58, 13, 24], [111, 20, 32], [179, 31, 42], [238, 59, 53],
  [255, 122, 92], [90, 36, 20], [153, 66, 26], [216, 106, 34], [255, 152, 56],
  [255, 196, 106], [51, 35, 31], [95, 66, 48], [150, 105, 63], [207, 157, 92],
  [243, 208, 143], [255, 240, 205], [28, 90, 70], [70, 201, 138],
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

// The signs' letters, 7 by 7 pixels, rows from the foot up, three rows to a number. They spell ramen, karaoke, hotel, Tokyo.
const KANA = table([
  [526342, 16320, 62], [132104, 132104, 8], [397827, 526604, 32], [263683, 1122336, 3],
  [1089841, 2089540, 4], [297112, 2083860, 16], [263174, 2066576, 2], [1205388, 2081834, 8],
  [131586, 16264, 62], [1349905, 330260, 20], [1019499, 2088746, 8], [1021261, 2088738, 8],
])
const SIGNS = table([[0, 1, 2, 3], [4, 0, 5, 6], [7, 8, 9, 99], [10, 11, 99, 99]])

const NIGHT = vec3(0.012, 0.01, 0.034)
const LOOP = 0
// How many windows the instruments may cover.
const INK = 0.58
const SHADE = 0.55
const SWAY = 0.45
const HORIZON = 0.33
// How long the train takes to cross the avenue, in seconds, and how long the track stays empty.
const voyage = (): number => 13
const REST = 17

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

// Cyan for the context, pink for the hours. Both burn to red as they run out.
const tone = (side: number, level: number): vec3 => {
  const calm = side > 0.5 ? vec3(1, 0.2, 0.6) : vec3(0.1, 0.86, 0.9)
  const warm = side > 0.5 ? vec3(1, 0.45, 0.16) : vec3(1, 0.7, 0.2)
  return vec3(mix(mix(calm, warm, smoothstep(66, 78, level)), vec3(1, 0.1, 0.12), smoothstep(82, 96, level)))
}

const step2 = (edge: number, x: number): number => (x > edge ? 1 : 0)

// ---- the avenue ---------------------------------------------------------------------------------------------------

// We stand on a footbridge. Lengths are its height over the road; the road bends to the right as it goes.
const BEND = 0.012
const CURB = 1.42
const WALL = 2
const LANES = table([-1.14, -0.7, -0.27, 0.27, 0.7, 1.14])
// The place on the window of the vanishing point, and how far a place of the road lies from the road's middle.
const heart = (): number => floor(room().z / CELL) * CELL
const aside = (x: number, z: number): number => x * z - BEND * z * z
// How far away the wall of a side is, looking along x.
const wallZ = (q: number, isRight: boolean): number => (isRight ? 2 * WALL / (q + sqrt(max(q * q - 4 * BEND * WALL, 0))) : 2 * WALL / (sqrt(q * q + 4 * BEND * WALL) - q))
// How far away the car of a lane is, and which way the lane goes: 1 away from us.
const carAt = (lane: number, t: number): vec2 => {
  const own = hash(vec2(lane, 5))
  const way = lane < 2.5 ? 1 : -1
  const run = fract(t * (0.115 + 0.05 * own) + own * 7)
  return vec2(1.3 + 15 * (way > 0 ? run : 1 - run), way)
}

// Whether a letter of the signs has a pixel at x across and y up.
const inkAt = (k: number, x: number, y: number): number => {
  const rows = KANA.at(k)
  const line = y < 2.5 ? rows.x : y < 5.5 ? rows.y : rows.z
  const bits = floor(line / pow(128, mod(y, 3)) + 0.001)
  return x > -0.5 && x < 6.5 && y > -0.5 && y < 6.5 && k < 50 ? mod(floor(bits / pow(2, x) + 0.001), 2) : 0
}

// The far city, once: two rows of dark towers. Alpha is 0.1 for a wall, above that a lamp of its own.
const FAR: Buffer = buffer({ scale: 0.5, once: true, filter: 'nearest' }, (p: Pixel): vec4 => {
  const c = vec2(floor(p.cell))
  const S = size.y / CELL / 450
  const y = c.y - floor(HORIZON * size.y / CELL)
  let color = vec3(0)
  let kind = 0
  for (let row = 0; row < 2; row++) {
    const wide = floor((row < 0.5 ? 19 : 26) * S)
    const i = floor((c.x + row * 77) / wide)
    const x = c.x + row * 77 - i * wide
    const h1 = hash(vec2(i, row + 31))
    const h2 = hash(vec2(i + 9, row + 43))
    const low = floor(3 * h2)
    const top = floor(S * ((row < 0.5 ? 52 : 30) + 62 * h1 * h1))
    if (y >= 0 && y < top && x >= low && x < wide - 1) {
      const isPane = mod(x, 2) < 0.5 && mod(c.y, 3) > 0.5 && hash(vec2(c.x + i, c.y * 1.3)) < 0.1 + 0.3 * h2
      color = vec3(isPane ? mix(vec3(0.9, 0.6, 0.32), vec3(0.45, 0.7, 0.9), step2(0.7, hash(vec2(i, floor(c.y / 6))))) * 0.4 : mix(vec3(0.05, 0.028, 0.085), vec3(0.02, 0.016, 0.05), row) * (x > wide * 0.6 ? 0.7 : 1))
      kind = 0.1
      if (y > top - 1.5 && h1 > 0.45 && (x < low + 0.5 || x > wide - 2.5)) {
        kind = 0.2 + 0.8 * h2
      }
    }
  }
  return vec4(sqrt(color), kind)
})

// Tokyo Tower, counted in pixels from the middle of its foot; tall is its height. Its light, and whether it is there.
const mastAt = (): number => floor(mix(0.12 * size.x, 0.52 * column().x + 0.48 * room().x, room().w) / CELL) * CELL
const lattice = (c: vec2, tall: number): vec4 => {
  const f = c.y / tall
  const S = tall / 156
  const half = f < 0.82 ? (0.5 + 27 * pow(max(1 - f / 0.86, 0), 1.75)) * S : 0
  const a = abs(c.x)
  if (f < 0 || f > 1 || a > half + 4 * S) {
    return vec4(0)
  }
  const isDeck = abs(f - 0.43) < 0.026 && a < half + 3.4 * S || abs(f - 0.71) < 0.014 && a < half + 2 * S
  const isLeg = a <= half && a > half - (f < 0.4 ? 2.6 * S : 1.4)
  const web = mod(c.x + c.y, 4) < 0.5 || mod(c.x - c.y, 4) < 0.5 || mod(c.y, 9) < 0.5
  const isWeb = a < half && web && !(f < 0.3 && a < half * 0.42 * (1.3 - f * 3.4))
  const isTip = f >= 0.8 && a < 0.5
  const band = mod(floor(f * 14), 2)
  const flood = 0.75 + 0.5 * smoothstep(0.42, 0.1, f) + 0.45 * exp(-sq((f - 0.47) / 0.05))
  const paint = isDeck ? vec3(1.15, 0.95, 0.7) * (mod(c.y, 3) < 0.5 ? 0.4 : 1) : isTip ? mix(vec3(0.95, 0.3, 0.14), vec3(0.9, 0.8, 0.75), band) : isLeg ? vec3(1.1, 0.44, 0.12) * flood : vec3(0.72, 0.21, 0.06) * flood
  return isDeck || isLeg || isWeb || isTip ? vec4(paint, 1) : vec4(0)
}

// A front along the avenue: its light at a place z along it and h up, and whether there is a wall. foot is a pixel's size there.
// off is how dark a used-up limit has made it there: some panes, shops and vending machines stay lit.
const front = (z: number, h: number, side: number, foot: vec2, t: number, off: number): vec4 => {
  const long = 1.15
  const run = z / long + 0.31 * side
  const i = floor(run)
  const u = fract(run) * long
  const h1 = hash(vec2(i, side * 9 + 2))
  const h2 = hash(vec2(i + 3, side * 9 + 6))
  const h3 = hash(vec2(i + 7, side * 9 + 1))
  const far = (i + 0.5 - 0.31 * side) * long
  const tall = floor(min(1.3 + 4.4 * h1, 1 + (side > 0 ? 0.13 + 0.17 * h2 : 0.005 + 0.15 * h2) * (far + 0.4)) / 0.2) * 0.2 + 0.05
  if (h > tall) {
    // Water tanks, masts and rails stand on some roofs.
    const isRail = h < tall + 0.07 && (h > tall + 0.055 || fract(u / 0.06) < 0.25) && h3 > 0.4 && foot.x < 0.05
    const isTank = h < tall + 0.17 && u > 0.3 && u < 0.52 && h2 > 0.5
    return isTank || isRail ? vec4(0.03, 0.022, 0.055, 1) : vec4(0)
  }
  const air = 1 - exp(-z * 0.05)
  const skin1 = h3 < 0.3 ? vec3(0.05, 0.036, 0.075) : h3 < 0.6 ? vec3(0.03, 0.036, 0.075) : vec3(0.06, 0.034, 0.05)
  const spill = vec3(0.12, 0.034, 0.09) * exp(-h / 0.5) * (0.5 + noise(vec2(z * 1.4, side * 3))) * (1 - 0.7 * off)
  let light = vec3(skin1 * (0.55 + 0.5 * noise(vec2(z * 7, h * 9))) + vec3(0.07, 0.026, 0.09) * air + spill)
  // Panes that are finer than a pixel melt into their mean.
  const fine = smoothstep(0.05, 0.024, foot.x)
  const wide = h2 > 0.66 ? 0.17 : h2 > 0.33 ? 0.085 : 0.12
  const w = vec2(floor(u / wide), floor(h / 0.2))
  const r = vec2(fract(u / wide), fract(h / 0.2))
  const pick = hash(vec2(w.x + i * 13, w.y + side * 41 + 7))
  const storey = hash(vec2(i * 3, w.y + side * 5))
  if (h > 0.4 && h < tall - 0.09) {
    const isLit = pick < 0.3 - 0.27 * off || storey > 0.87 + 0.13 * off ? 1 : 0
    const isPane = r.x > 0.14 && r.x < 0.86 && r.y > 0.26 && r.y < 0.82
    const tint = storey > 0.6 ? vec3(0.62, 0.85, 1) : vec3(1, 0.62, 0.3)
    // A blind half down, someone's lamp, a bar across the middle.
    const inside = (r.y > 0.82 - 0.4 * hash(vec2(pick, 3)) ? 0.5 : 1) * (abs(r.x - 0.5) < 0.05 ? 0.3 : 1) * (0.25 + 0.75 * pick / 0.3)
    const pane = isPane ? mix(vec3(0.02, 0.026, 0.06) + vec3(0.05, 0.02, 0.07) * step2(0.6, r.y - r.x * 0.4), tint * 0.62 * (storey > 0.8 ? 0.8 : inside), isLit) : light
    light = vec3(mix(light + tint * 0.085 * (1 - 0.8 * off), pane, fine))
    // Ledges, and boxes of air conditioners under some windows.
    if (!isPane && r.y < 0.1 && fine > 0.5) {
      light = vec3(light * 1.7)
    }
    if (h3 > 0.55 && r.y < 0.24 && r.y > 0.08 && r.x > 0.25 && r.x < 0.62 && pick > 0.45 && fine > 0.5) {
      light = vec3(0.1, 0.085, 0.13)
    }
  }
  // Shops at the foot, each with its own color: a lit band over a window with shelves, a door, now and then a curtain.
  if (h < 0.4) {
    const shop = floor(u / 0.38)
    const v = fract(u / 0.38)
    const own = hash(vec2(shop + i * 5, side * 3 + 12))
    const open = hash(vec2(shop + i * 3, side + 31)) > 0.76 ? 1 : 1 - 0.88 * off
    const paint = vec3(own < 0.3 ? vec3(1, 0.5, 0.2) : own < 0.48 ? vec3(0.2, 0.85, 0.85) : own < 0.7 ? vec3(1, 0.74, 0.42) : own < 0.86 ? vec3(1, 0.2, 0.5) : vec3(0.4, 0.5, 1))
    const hue = vec3(paint * open)
    const isDoor = v > 0.66 && v < 0.9
    const shelf = fract(h / 0.062)
    const goods = hash(vec2(floor(u / 0.022), floor(h / 0.062) + shop * 7))
    const isBand = h > 0.285 && h < 0.365
    const isCloth = own > 0.5 && h > 0.21 && h <= 0.27 && isDoor
    const text = step2(0.45, hash(vec2(floor(u / 0.02), floor(h / 0.02) + 3)))
    light = vec3(isBand ? hue * (h > 0.305 && h < 0.345 && v > 0.12 && v < 0.88 && fine > 0.5 ? 0.35 + 0.65 * text : 0.75)
      : h >= 0.365 ? vec3(0.03, 0.02, 0.05)
      : h > 0.27 ? hue * 0.12
      : v < 0.05 || v > 0.95 || h < 0.025 ? vec3(0.035, 0.026, 0.05)
      : isCloth ? vec3(0.5, 0.05, 0.1) * (fract(v * 14) < 0.2 ? 0.4 : 1)
      : isDoor ? hue * 0.36 * (abs(v - 0.78) < 0.02 ? 0.3 : 1)
      : mix(vec3(0.6, 0.45, 0.3) * open, hue, 0.5) * mix(0.42, (shelf < 0.2 ? 0.16 : 0.22 + 0.62 * goods * goods), fine))
  }
  // A few fronts carry a screen: two slow colors and three large letters.
  const over = vec2((side < 0 ? u - 0.2 : 0.95 - u) / 0.75, (h - 0.62) / 0.34)
  if (h1 > 0.36 && h3 > 0.36 && tall > 1.1 && over.x > 0 && over.x < 1 && over.y > 0 && over.y < 1) {
    const go = 0.5 + 0.5 * sin(over.x * 2.4 + over.y * 1.3 - t * 0.35 + h2 * 9)
    const one = h1 < 0.7 ? vec3(0.85, 0.08, 0.42) : vec3(0.04, 0.34, 0.5)
    const two = h1 < 0.7 ? vec3(0.28, 0.06, 0.42) : vec3(0.05, 0.72, 0.7)
    const g = vec2(over.x * 28 - 1.5, over.y * 13 - 3)
    const n = floor(g.x / 9)
    const cx = floor(g.x - n * 9)
    const cy = floor(g.y)
    const word = SIGNS.at(floor(h3 * 2.99))
    const isInk = n > -0.5 && n < 2.5 && inkAt(n < 0.5 ? word.x : n < 1.5 ? word.y : word.z, cx, cy) > 0.5
    const isRim = over.x < 0.03 || over.x > 0.97 || over.y < 0.06 || over.y > 0.94
    const face = vec3(isRim ? vec3(0.04, 0.03, 0.06) : isInk ? vec3(1, 0.94, 0.9) : mix(one, two, go) * (0.7 + 0.2 * fract(over.y * 9)))
    light = vec3(face * (isRim ? 1 : 1 - 0.93 * off))
  }
  return vec4(light * (u < 0.03 ? 0.3 : 1), 1)
}

// The sky, the tower, the far city and the fronts, and under them the fronts' picture for the wet road: all that hardly moves.
// Alpha: 1 where a front stands before the rest.
const STAGE: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  if (!isDue(p.cell, p.point)) {
    return STAGE.at(p.cell)
  }
  const H = size.y
  const pixel = CELL / H
  const cell = vec2(floor(p.cell))
  const at = p.point
  const t = time + clocks().y
  const x0 = heart()
  const y = at.y / H - HORIZON
  let x = (at.x - x0) / H

  // Which wall a line of sight meets, how far away, and how high. Under the wall's foot it is the wet road, and in it the wall
  // is seen again.
  const reach = x * x - 4 * BEND * WALL
  const isRight = x > 0 && reach > 0
  let z = min(wallZ(x, isRight), 60)
  let h = 1 + y * z
  const isRoad = h < 0 ? 1 : 0
  const deep = 1 / max(-y, 0.02)
  if (isRoad > 0.5) {
    const ripple = noise(vec2(x * deep * 9, deep * 34)) - 0.5
    x = x + ripple * 0.022
    z = min(wallZ(x, isRight), 60)
    h = max(-1 - y * z, 0) * 0.9 + 0.12 * ripple
  }
  const foot = vec2(abs(wallZ(x + pixel, isRight) - z), pixel * z)

  // Sky: low cloud that glows with the city under it.
  const up = max(y, 0)
  const cloud = noise(vec2(at.x / H * 2.2 + time * 0.008, at.y / H * 7)) * 0.62 + noise(vec2(at.x / H * 5.5 - time * 0.006, at.y / H * 17)) * 0.38
  // A used-up limit takes the city's glow from the sky.
  const hush = hushAt(1.6)
  // Near a pointer stars come out, more windows wake, and the wet road shines.
  const near = nearAt(at, 120)
  const dark = max(hush, near)
  let color = vec3(mix(vec3(0.2, 0.06, 0.2) * (1 - 0.6 * hush), vec3(0.036, 0.022, 0.095), smoothstep(0, 0.28, up)))
  color = vec3(mix(color, vec3(0.007, 0.006, 0.027), smoothstep(0.2, 0.62, up)))
  color = vec3(color + vec3(0.13, 0.045, 0.15) * smoothstep(0.42, 0.8, cloud) * smoothstep(0.62, 0.12, up) * (1 - 0.8 * hush))
  if (y > 0) {
    const star = hash(vec2(cell * vec2(1.7, 0.9)))
    color = vec3(color + vec3(0.8, 0.85, 1) * (star > 0.9992 - 0.0018 * hush - 0.007 * near ? 0.45 + 0.4 * dark : 0) * smoothstep(0.3 - 0.2 * dark, 0.6 - 0.25 * dark, up) * smoothstep(0.6, 0.45, cloud))
    // The tower, its glow in the haze, then the far city before its foot.
    const m = vec2(floor((at.x - mastAt()) / CELL), floor(y * H / CELL))
    const tall = floor(0.345 * H / CELL)
    const mast = lattice(m, tall)
    const from = length(vec2(m.x, (m.y - tall * 0.4) * 0.6)) / tall
    // The tower goes dark with a used-up limit, as it does at midnight. Then the light climbs it from its feet to its tip, and
    // while the conversation is compacted bands of light run down it.
    const f = m.y / tall
    const climb = 0.7 + 1.7 * f
    const shine = (1 - 0.93 * hushAt(climb)) * mix(1, 0.3 + 1.7 * exp(-4 * fract(f * 2 + time * 0.8)), packing()) + 1.3 * crestAt(climb) + 1.5 * doneAt(0.7 * f)
    color = vec3(color + vec3(0.5, 0.15, 0.06) * 0.42 * exp(-from * 7) * (1 - 0.9 * hushAt(1.8) + 0.5 * rushOf(turns().y)))
    color = vec3(mix(color, mast.rgb * shine, mast.w))
    const far = FAR.at(p.cell)
    if (far.w > 0.05 && (abs(m.x) > 0.19 * tall || m.y < 0.1 * tall)) {
      color = vec3(far.rgb * far.rgb)
    }
  }
  // The fronts go dark and light up again one after the other, down the avenue.
  const late = 1.1 + 0.16 * min(z, 14) + (isRight ? 0.4 : 0)
  const front1 = front(z, h, isRight ? 1 : -1, foot, t, hushAt(late) - near)
  const wall = vec4(front1.rgb * (1 + 0.8 * crestAt(late) + 0.35 * near), front1.w)

  return isRoad > 0.5 ? keep(vec3(wall.rgb * wall.w), p.pixel, 0) : keep(mix(color, wall.rgb, wall.w), p.pixel, wall.w)
})
const PIX: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  const H = size.y
  const pixel = CELL / H
  const cell = vec2(floor(p.cell))
  const at = p.point
  const t = time + clocks().y
  const x0 = heart()
  const y = at.y / H - HORIZON
  let x = (at.x - x0) / H

  // Which wall a line of sight meets, how far away, and how high. Under the wall's foot it is the wet road, and in it the wall
  // is seen again.
  const reach = x * x - 4 * BEND * WALL
  const isRight = x > 0 && reach > 0
  let z = min(wallZ(x, isRight), 60)
  let h = 1 + y * z
  const isRoad = h < 0 ? 1 : 0
  const deep = 1 / max(-y, 0.02)
  if (isRoad > 0.5) {
    const ripple = noise(vec2(x * deep * 9, deep * 34)) - 0.5
    x = x + ripple * 0.022
    z = min(wallZ(x, isRight), 60)
    h = max(-1 - y * z, 0) * 0.9 + 0.12 * ripple
  }
  const near = nearAt(at, 120)
  const stage = STAGE.at(p.cell)
  const still1 = vec3(stage.rgb * stage.rgb * 2)
  let color = still1
  if (isRoad < 0.5) {
    // Lamps that breathe: the tower's tip and the masts of the far city.
    if (stage.w < 0.5 && y > 0) {
      const m = vec2(floor((at.x - mastAt()) / CELL), floor(y * H / CELL))
      const tall = floor(0.345 * H / CELL)
      const tip = length(vec2(m.x, m.y - tall))
      color = vec3(color + vec3(1, 0.12, 0.08) * (0.25 + 0.75 * sq(0.5 + 0.5 * sin(time * 1.9))) * (exp(-tip / 2.6) * 0.3 + (tip < 1.1 ? 1 : 0)))
      const far = FAR.at(p.cell)
      if (far.w > 0.15 && (abs(m.x) > 0.19 * tall || m.y < 0.1 * tall)) {
        color = vec3(color + vec3(1, 0.08, 0.08) * sq(0.5 + 0.5 * sin(time * 1.6 + floor(far.w * 5) * 1.3)))
      }
    }
    // The railway crosses over the avenue, and at times a train on it.
    const rail = 7.5
    const hr = 1 + y * rail
    if (z > rail && hr > 1.2 && hr < 1.78) {
      const s = x * rail - BEND * rail * rail
      const pulse = clocks()
      const way = pulse.w < 1.5 ? 1 : -1
      const q = (mix(-3.4, 9.5, pulse.z / voyage()) - s * way)
      const isTrain = q > 0 && q < 6 && hr > 1.36 && hr < 1.7 && pulse.z < voyage()
      const u = fract(q / 1.2)
      const v = (hr - 1.36) / 0.34
      if (isTrain) {
        const pane = fract(u * 7)
        const isGlass = v > 0.45 && v < 0.82 && u > 0.05 && u < 0.95 && pane > 0.14
        color = vec3(u < 0.02 || u > 0.98 ? vec3(0.015, 0.015, 0.03) : isGlass ? vec3(1.1, 0.98, 0.78) : v > 0.2 && v < 0.34 ? vec3(0.12, 0.75, 0.36) : vec3(0.34, 0.37, 0.44))
      } else if (hr < 1.36) {
        const isRib = fract(s * 3) < 0.09
        color = vec3(hr > 1.33 ? vec3(0.2, 0.13, 0.22) : isRib ? vec3(0.03, 0.022, 0.05) : vec3(0.052, 0.036, 0.075))
      }
    }
  } else {
    const lat = aside((at.x - x0) / H, deep)
    const isWalk = abs(lat) > CURB
    const grain = noise(vec2(lat * 22, deep * 26))
    // Wet asphalt: dark, with the fronts drawn out in it.
    const wet = isWalk ? 0.2 : 0.16 + 0.34 * smoothstep(0.35, 0.7, noise(vec2(lat * 2.4, deep * 2.2)))
    color = vec3(vec3(0.014, 0.014, 0.03) + vec3(0.02, 0.014, 0.034) * grain + (isWalk ? vec3(0.05, 0.034, 0.06) : vec3(0)))
    color = vec3(color + still1 * wet * (1 + 2.2 * near) * exp(-h / 0.9) + vec3(0.1, 0.035, 0.11) * exp(-deep * 0.05) * 0.25)
    const line = pixel * deep
    const isEdge = abs(abs(lat) - CURB) < max(0.02, line * 0.5)
    const isDash = (abs(abs(lat) - 0.48) < max(0.014, line * 0.5) || abs(abs(lat) - 0.92) < max(0.014, line * 0.5)) && fract(deep * 0.8) < 0.5
    const isMid = abs(abs(lat) - 0.035) < max(0.013, line * 0.4)
    const isZebra = deep > 2.35 && deep < 3.15 && !isWalk && fract(lat / 0.24 + 0.25) < 0.5
    color = vec3(color + (isEdge || isDash || isMid || isZebra ? 1 : 0) * vec3(0.15, 0.14, 0.2) * (0.6 + 0.6 * grain))

    // The ribbons. What a lamp drew while the shutter was open stays; where a car has just been it is brightest.
    const zl = 0.92 * deep
    const ll = aside((at.x - x0) / H, zl)
    let glow = vec3(0)
    for (let lane = 0; lane < 6; lane++) {
      const mid = LANES.at(lane)
      const car = carAt(lane, t)
      const sway = 0.035 * sin(zl * 0.55 + lane * 2.1)
      const off = abs(ll - mid - sway)
      const near = min(abs(off - 0.085), min(abs(off - 0.052) + line * 0.25, 9)) / line
      const pool = off / (0.2 + line)
      const past = (car.x - zl) * car.y
      const fresh1 = past > 0 ? exp(-past / 5) : 0
      const hold = 0.34 + 0.16 * sin(zl * 0.8 - t * 0.5 * car.y + lane) + (0.2 + 0.25 * busy()) * noise(vec2(zl * 0.7 - t * 1.8 * car.y, lane * 9))
      const power = hold + 1.25 * fresh1
      const hue = car.y > 0 ? vec3(1, 0.1, 0.09) : vec3(1, 0.8, 0.52)
      glow = vec3(glow + hue * power * (exp(-near * near * 1.6) * 1.15 + 0.16 * exp(-pool * pool * 2.5)) * smoothstep(22, 10, zl))
    }
    // Nobody drives while a limit is used up, so the ribbons pale.
    color = vec3(color + glow * (1 - 0.8 * hushAt(1.4) + 0.5 * rushOf(turns().y) + 0.4 * packing()))
  }
  return vec4(develop(max(color, vec3(0)), p.uv), 1)
})

// The dial: a round speedometer. Lit segments run up to the level, a needle points at it, the last fifth is the red zone.
const dial = (at: vec2, g: vec4, side: number, level: number, near: number, t: number, hue: vec3): vec4 => {
  const R = floor(min((size.y - g.z) * 0.49, (g.y - g.x) * 0.42) / CELL)
  const c = vec2(floor((at - snap(vec2(g.x + R * CELL, g.z + (R * 0.94 - 3) * CELL))) / CELL))
  const r = length(c)
  if (r > R + 9) {
    return vec4(0)
  }
  // The scale runs clockwise from lower left to lower right, 240 degrees; f is 0 at its start and 1 at its end.
  const sweep = 4 * PI / 3
  const turn = mod(PI * 7 / 6 - atan(c.y, c.x) + 2 * PI, 2 * PI)
  const f = turn / sweep
  const isScale = f <= 1
  // While Claude works the needle trembles like an engine under load; while it compacts it sweeps the whole scale.
  const shake = busy() * (0.006 * sin(time * 9.1 + side) + 0.004 * sin(time * 14.3))
  const full = level > -1 ? clamp(mix(level * 0.01 + shake, 0.5 - 0.5 * cos(time * 2.2), side < 0.5 ? packing() : 0), 0, 1) : 0
  const red = vec3(1, 0.1, 0.14)
  const isHot = f > 0.8
  let light = vec3(0)
  let hide = 0
  if (r < R + 1) {
    light = vec3(vec3(0.007, 0.006, 0.018) + hue * 0.05 * smoothstep(R * 0.2, R, r))
    hide = 0.82
  }
  // The rim, open at the foot.
  if (abs(r - R) < 0.8) {
    light = vec3(isScale ? hue * 0.85 : hue * 0.22)
    hide = 1
  }
  if (isScale) {
    // Forty segments, then ticks with a long one at every tenth.
    const k = floor(f * 40)
    const gap = fract(f * 40) * sweep / 40 * r
    const isOn = (k + 0.5) / 40 < full
    if (r < R - 2.5 && r > R - 9 && gap > 1.1) {
      const own = isHot ? red : hue
      light = vec3(isOn ? mix(own, vec3(1), 0.12 + 0.3 * smoothstep(R - 9, R - 3, r)) * (1 + 0.5 * stirAt(at)) : own * (isHot ? 0.22 : 0.12 + 0.1 * near))
    }
    const tick = abs(fract(f * 10 + 0.5) - 0.5) / 10 * sweep * r
    const half = abs(fract(f * 20 + 0.5) - 0.5) / 20 * sweep * r
    if (r < R - 11 && (tick < 0.75 && r > R - 17 || half < 0.6 && r > R - 14)) {
      light = vec3(isHot ? red * 0.9 : vec3(0.8, 0.86, 1) * 0.75)
    }
  }
  // An inner ring that turns slowly, in dashes.
  if (abs(r - R * 0.46) < 0.7 && fract(turn / (2 * PI) * 12 + time * 0.05) < 0.6) {
    light = vec3(hue * 0.4)
  }
  // The needle, the light it drags behind it, and its hub.
  const a = PI * 7 / 6 - full * sweep
  const v = vec2(cos(a), sin(a))
  const s = dot(c, v)
  const o = abs(c.x * v.y - c.y * v.x)
  const behind = full - f
  if (isScale && behind > 0 && behind < 0.16 && r < R - 17 && r > 6) {
    light = vec3(light + hue * 0.4 * sq(1 - behind / 0.16))
  }
  if (s > -5 && s < R - 10 && o < 1.5 - s / R) {
    light = vec3(s > R - 24 ? vec3(1, 0.98, 0.95) : vec3(1, 0.3, 0.2))
    hide = 1
  }
  if (r < 5) {
    light = vec3(r < 2.5 ? vec3(0.03, 0.025, 0.05) : vec3(0.62, 0.64, 0.75))
  }
  // Two tell-tales in the open foot: one while Claude works, one when it runs hot.
  const lamp = vec2(abs(c.x) - 7, c.y + floor(R * 0.42))
  if (max(abs(lamp.x), abs(lamp.y)) < 2.5) {
    light = vec3(c.x < 0 ? vec3(0.25, 1, 0.55) * (0.14 + 0.8 * busy() * (0.6 + 0.4 * sin(time * 3))) : vec3(1, 0.6, 0.1) * (level > 81 ? 0.6 + 0.4 * sin(time * 2.2) : 0.12))
  }
  return vec4(light + hue * 0.2 * exp(-abs(r - R) / 2.4) * (isScale ? 1 : 0.2), hide)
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

// ---- neon signs ---------------------------------------------------------------------------------------------------

// Six signs hang over the pavements, each upright and drawn on whole pixels: its place on the wall, its height, word and color.
const signs = shapes({ count: 4, instances: 6, draw: 'strip', into: PIX, cover: 0.16 }, (v: number, i: number) => {
  const isRight = mod(i, 2) > 0.5
  const row = floor(i / 2)
  const c = column()
  const r = room()
  const wide = isRight ? r.y - c.y : c.x - r.x
  const dot1 = max(floor(size.y / 900 + 0.35), 1) * CELL
  const step = row < 0.5 ? 0.32 : row < 1.5 ? 0.62 : 0.88
  const off = r.w > 0.5 ? 0.5 * (c.y - c.x) + step * wide - 10 : (0.2 + 0.13 * row) * size.x + 8
  const x = floor((r.z + (isRight ? off : -1 * off)) / CELL) * CELL
  const y = floor(size.y * ((row < 0.5 ? 0.37 : row < 1.5 ? 0.335 : 0.3) + (isRight ? 0.045 : -0.015)) / CELL) * CELL
  const word = mod(i * 5 + (isRight ? 1 : 0), 4)
  const long = word < 1.5 ? 4 : word < 2.5 ? 3 : 2
  return { at: onto(vec2(vec2(x, y) + corner(v, vec2(-12, -8), vec2(22, 46)) * dot1)), a: vec4(x, y, dot1, long), b: vec4(i, word, 0, 0) }
}, (p: Spot): vec4 => {
  const q = vec2(floor((p.point - p.a.xy) / p.a.z))
  const long = p.a.w
  const i = p.b.x
  const word = floor(p.b.y + 0.5)
  const tall = long * 9 + 1
  const hue = i < 0.5 ? vec3(1, 0.24, 0.56) : i < 1.5 ? vec3(0.15, 0.9, 0.92) : i < 2.5 ? vec3(1, 0.62, 0.2) : i < 3.5 ? vec3(1, 0.2, 0.24) : i < 4.5 ? vec3(0.4, 0.95, 0.65) : vec3(1, 0.24, 0.62)
  // Each sign goes out by itself, and strikes again with a surge. While the conversation is compacted they glow in turn.
  const late = 1.2 + 0.38 * mod(i * 5, 6)
  const hum = (0.9 + 0.1 * sin(time * 1.7 + i * 2) + 0.45 * packing() * sin(time * 3 - i * PI / 3)) * (1 - 0.85 * smoothstep(0.12 * i, 0.12 * i + 0.3, turns().x) * hushAt(late)) + 0.8 * crestAt(late) + 0.7 * nearAt(vec2(p.a.xy + vec2(10, 40)), 90)
  const isIn = q.x >= 0 && q.x < 11 && q.y >= 0 && q.y < tall
  if (!isIn) {
    const d = length(vec2(max(max(-1 * q.x, q.x - 10), 0), max(max(-1 * q.y, q.y - tall + 1), 0)))
    const isArm = q.x > 10 && q.x < 13 && (q.y === 3 || q.y === tall - 4)
    return isArm ? vec4(0.05, 0.04, 0.08, 1) : vec4(hue * 0.24 * hum * exp(-d / 3.2), 0)
  }
  const isRim = q.x < 0.5 || q.x > 9.5 || q.y < 0.5 || q.y > tall - 1.5
  // The letters run from the top down.
  const down = tall - 2 - q.y
  const n = floor(down / 9)
  const id = SIGNS.at(word)
  const k = n < 0.5 ? id.x : n < 1.5 ? id.y : n < 2.5 ? id.z : id.w
  const gx = q.x - 2
  const gy = 7 - mod(down, 9)
  const isInk = inkAt(k, gx, gy) > 0.5
  const isFull = mod(i, 3) < 0.5
  const ink = vec3(mix(hue, vec3(1), 0.62))
  return vec4(isRim ? hue * hum : isInk ? (isFull ? vec3(1, 0.97, 0.94) : ink) * hum : isFull ? hue * 0.42 * hum : hue * 0.07 + vec3(0.02, 0.016, 0.04), 1)
})

// ---- on the road --------------------------------------------------------------------------------------------------

// The cars themselves, half dissolved by the long shutter, and people with umbrellas on the pavements.
const traffic = shapes({ count: 4, instances: 14, draw: 'strip', into: PIX, cover: 0.32 }, (v: number, i: number) => {
  const t = time + clocks().y
  const isCar = i < 5.5
  // Far cars come first, so that near ones cover them.
  const car = carAt(i, t)
  const own = hash(vec2(i, 21))
  const side = mod(i, 2) > 0.5 ? 1 : -1
  const walk = 2.7 + mod(own * 9 + (own > 0.5 ? 1 : -1) * time * 0.045 + 9, 6)
  const z = isCar ? car.x : walk
  const lat = isCar ? LANES.at(i) : side * (1.6 + 0.24 * hash(vec2(i, 4)))
  const x = heart() + (lat / z + BEND * z) * size.y
  const y = (HORIZON - 1 / z) * size.y
  const unit = size.y / z
  const m = corner(v, vec2(-0.2, -0.05), vec2(0.2, 0.32))
  const o = snap(vec2(x, y))
  return { at: onto(vec2(o + m * unit)), a: vec4(o, unit, isCar ? 1 : 0), b: vec4(isCar ? car.y : own, i, z, 0), hide: isCar && z < 1.9 }
}, (p: Spot): vec4 => {
  const q = vec2((p.point - p.a.xy) / p.a.z)
  const pixel = CELL / p.a.z
  if (p.a.w > 0.5) {
    const i = floor(p.b.y + 0.5)
    const isAway = p.b.x > 0
    const isTaxi = i === 1 || i === 4
    const a = abs(q.x)
    const isBody = q.y > 0.025 && q.y < 0.105 && a < 0.118
    const isCabin = q.y >= 0.105 && q.y < 0.17 && a < 0.098 - (q.y - 0.105) * 0.45
    const isWheel = q.y > 0 && q.y <= 0.03 && a > 0.07 && a < 0.108
    const isGlass = isCabin && q.y < 0.158 && a < 0.086 - (q.y - 0.105) * 0.45
    const isLamp = abs(q.y - 0.078) < max(0.012, pixel * 0.6) && a > 0.074 && a < 0.112
    const isTop = isTaxi && q.y >= 0.17 && q.y < 0.19 && a < 0.026
    const isPlate = abs(q.y - 0.05) < 0.01 && a < 0.026
    if (!(isBody || isCabin || isWheel || isTop)) {
      const glow = exp(-length(vec2(a - 0.09, q.y - 0.078)) / 0.035)
      return vec4((isAway ? vec3(1, 0.1, 0.08) : vec3(1, 0.88, 0.66)) * glow * 0.6 * smoothstep(0.32, 0.2, q.y) * smoothstep(0.2, 0.15, a), 0)
    }
    const paint = isTaxi ? vec3(0.16, 0.24, 0.5) : i < 2.5 ? vec3(0.17, 0.16, 0.22) : vec3(0.42, 0.42, 0.52)
    const light = isLamp ? (isAway ? vec3(1.1, 0.12, 0.1) : vec3(1.2, 1.1, 0.9)) : isTop ? vec3(1, 0.8, 0.35) : isWheel ? vec3(0.02, 0.02, 0.035) : isGlass ? vec3(0.05, 0.055, 0.12) + vec3(0.16, 0.1, 0.2) * step2(0.14, q.y) : isPlate ? vec3(0.55, 0.6, 0.55) : paint * (q.y > 0.095 ? 1.5 : 0.8)
    const cover = isLamp || isTop ? 1 : 0.74
    return vec4(light * cover, cover)
  }
  // A walker: legs that step, a coat, and a clear umbrella that catches the neon.
  const own = p.b.x
  const x = floor(q.x / 0.0165 + 0.5)
  const y = floor(q.y / 0.0165)
  const step = sin(time * 5 + own * 40)
  const isLeg = y >= 0 && y < 5 && (x === floor(step + 0.5) || x === -1 * floor(step + 0.5))
  const isCoat = y >= 5 && y < 11 && abs(x) < (y < 8 ? 1.7 : 1.4)
  const isHead = y >= 11 && y < 13 && abs(x) < 0.7
  const dome = vec2(x * 0.9, (y - 13) * 1.5)
  const isDome = y >= 13 && length(dome) < 5.4
  const isStem = x === 2 && y > 8 && y < 14
  const hue = own < 0.3 ? vec3(1, 0.35, 0.6) : own < 0.62 ? vec3(0.55, 0.85, 0.95) : own < 0.8 ? vec3(1, 0.75, 0.4) : vec3(0.75, 0.7, 0.95)
  if (isDome) {
    const isRib = abs(x) < 0.5 || y < 14
    return vec4(hue * (isRib ? 0.75 : 0.36), isRib ? 1 : 0.72)
  }
  return isLeg || isCoat || isHead || isStem ? vec4(isHead ? vec3(0.42, 0.26, 0.22) : isStem ? vec3(0.4, 0.4, 0.5) : hue * (x > 0 ? 0.13 : 0.06) + vec3(0.016, 0.014, 0.03), 1) : vec4(0)
})

// ---- what a press sets off ----------------------------------------------------------------------------------------

// Rings of neon that run out from a press, flat on the road and round in the air.
const rings = shapes({ count: 4, instances: 3, draw: 'strip', into: PIX, cover: 0.2 }, (v: number, i: number) => {
  const f = press(i)
  const flat = f.xy.y < HORIZON * size.y ? 0.36 : 1
  const m = corner(v, vec2(-170, -170), vec2(170, 170))
  return { at: onto(vec2(f.xy + m * vec2(1, flat))), a: vec4(m, f.z, i), hide: f.z > 1.5 }
}, (p: Spot): vec4 => {
  const r = length(p.a.xy)
  let light = vec3(0)
  for (let k = 0; k < 3; k++) {
    const go = p.a.z - k * 0.16
    const ring = 165 * (1 - exp(-2.6 * max(go, 0)))
    light = vec3(light + (k < 0.5 ? vec3(1, 0.24, 0.6) : k < 1.5 ? vec3(0.2, 0.9, 0.95) : vec3(1, 0.7, 0.3)) * (exp(-sq((r - ring) / 2)) + 0.25 * exp(-abs(r - ring) / 9)) * (go > 0 ? 1 : 0) * smoothstep(165, 60, ring))
  }
  return vec4(light, 0)
})

// While the conversation is compacted drones rise from the far city and draw a lying eight in the sky, round which a light runs.
const drones = shapes({ count: 1, instances: 260, draw: 'points', into: PIX, cover: 0.02 }, (v: number, i: number) => {
  const own = hash(vec2(i, 3))
  const u = i / 260
  const up = smoothstep(0.4 * own, 0.4 * own + 0.6, packing())
  const from = vec2(room().z + (own - 0.5) * 0.9 * size.y, (HORIZON + 0.04) * size.y)
  const at = vec2(mix(from, knot(u + time * 0.03) + 5 * vec2(sin(i * 2.4), cos(i * 2.4)) * (mod(i, 2) > 0.5 ? 1 : 0), up * up * (3 - 2 * up)))
  const lap = lapAt(u + time * 0.03)
  return { at: onto(snap(at)), size: lap > 0.9 ? 3 : 2, a: vec4(mix(vec3(1, 0.24, 0.6), vec3(0.2, 0.92, 0.98), 0.5 + 0.5 * sin(u * 2 * PI)) * min(0.35 + 0.8 * lap, 1) + vec3(0.7) * max(lap - 0.9, 0), 1), hide: up < 0.02 }
}, (p: Spot): vec4 => vec4(p.a.rgb, 1))

export default shader({ fps: 30, passes: [GLYPH, PAIRS, FAR, PULSE, STAGE, PIX, drones, signs, traffic, rings, instruments, PAINT, view] })
