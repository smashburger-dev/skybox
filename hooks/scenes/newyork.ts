// New York. Lower Manhattan after sunset, seen from the Brooklyn side: One World Trade Center with its red beacon, and the
// lit bridge with a train crossing it. The two instruments are air traffic: five
// flights each, whose trails fill the sky one after the other.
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
  [4, 5, 12], [7, 9, 20], [10, 13, 29], [14, 18, 42], [19, 24, 56],
  [26, 33, 73], [36, 43, 92], [51, 54, 110], [72, 65, 124], [99, 76, 134],
  [130, 87, 136], [164, 101, 132], [198, 121, 123], [224, 150, 113], [242, 186, 128],
  [10, 12, 20], [16, 19, 30], [23, 27, 41], [31, 37, 54], [42, 49, 70],
  [58, 66, 89], [81, 91, 116], [138, 147, 173], [185, 192, 212], [255, 255, 255],
  [46, 28, 20], [77, 47, 25], [124, 75, 31], [176, 113, 40], [221, 155, 57],
  [245, 196, 99], [255, 226, 160], [255, 245, 220], [36, 29, 38], [58, 46, 54],
  [86, 67, 69], [119, 93, 80], [157, 125, 94], [198, 164, 121], [15, 40, 54],
  [26, 68, 86], [42, 104, 128], [70, 149, 172], [128, 198, 210], [200, 238, 242],
  [34, 64, 127], [61, 105, 189], [120, 168, 238], [196, 221, 255], [54, 16, 30],
  [112, 26, 43], [184, 47, 58], [250, 90, 80], [255, 156, 134], [163, 67, 31],
  [232, 114, 44],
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

const NIGHT = vec3(0.012, 0.014, 0.04)
const LOOP = 2
// How many windows the instruments may cover.
const INK = 0.58
const SHADE = 0.5
const SWAY = 0.55
const HORIZON = 0.285
// How long the train takes to cross the bridge, in seconds, and how long the track stays empty.
const voyage = (): number => 17
const REST = 16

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

// Ice blue for the context, gold for the hours. Both burn to red as they run out.
const tone = (side: number, level: number): vec3 => {
  const calm = side > 0.5 ? vec3(1, 0.68, 0.24) : vec3(0.3, 0.6, 1)
  const warm = side > 0.5 ? vec3(1, 0.42, 0.14) : vec3(1, 0.7, 0.2)
  return vec3(mix(mix(calm, warm, smoothstep(66, 78, level)), vec3(1, 0.13, 0.15), smoothstep(82, 96, level)))
}

// ---- the city -----------------------------------------------------------------------------------------------------

// Where a building of a row begins, in pixels.
const plot = (i: number, wide: number, row: number): number => floor((i + 0.55 * hash(vec2(i, row * 7 + 3))) * wide)
// The city, once, pixel by pixel: walls and windows. Alpha tells them apart: 0 is sky, 0.1 a wall, above that a window, each
// with a number of its own, by which it is switched on and off later.
const CITY: Buffer = buffer({ scale: 0.5, once: true, filter: 'mipmap' }, (p: Pixel): vec4 => {
  const c = vec2(floor(p.cell))
  const tall = size.y / CELL
  const S = tall / 450
  const y = c.y - floor(HORIZON * tall)
  let color = vec3(0)
  let kind = 0
  if (y >= 0) {
    for (let row = 0; row < 4; row++) {
      const wide = floor((row < 0.5 ? 13 : row < 1.5 ? 17 : row < 2.5 ? 22 : 30) * S)
      const x = c.x + row * 131
      let i = floor(x / wide)
      if (x < plot(i, wide, row)) {
        i = i - 1
      }
      const low = plot(i, wide, row)
      const high = plot(i + 1, wide, row)
      const h1 = hash(vec2(i, row + 11))
      const h2 = hash(vec2(i + 40, row + 23))
      const crowd = 0.45 + 0.75 * noise(vec2(x / (90 * S), row * 5 + 2))
      const top = floor(S * ((row < 0.5 ? 34 : row < 1.5 ? 26 : row < 2.5 ? 16 : 7) + (row < 0.5 ? 84 : row < 1.5 ? 66 : row < 2.5 ? 40 : 17) * h1 * h1 * crowd))
      const f = y / top
      const inset = h2 > 0.35 && row < 2.5 ? (f > 0.9 ? 4 : f > 0.72 ? 2 : 0) * floor(S + 0.5) : 0
      const isIn = y < top && x >= low + inset && x < high - inset
      const isMast = h2 > 0.62 && row < 2.5 && y >= top && y < top + (6 + 16 * h1) * S && abs(x - floor(0.5 * (low + high))) < 0.5
      if (isIn || isMast) {
        // Far walls take the color of the dusk behind them; near ones stand dark before them.
        const across = (x - low - inset) / max(high - low - 2 * inset, 1)
        const near = row / 3
        const wall = vec3(mix(vec3(0.036, 0.034, 0.072), vec3(0.008, 0.01, 0.022), sqrt(near)))
        color = vec3(wall * (across > 0.68 ? 0.55 : 1) * (0.8 + 0.5 * h2) + vec3(0.05, 0.026, 0.03) * exp(-y / (22 * S)) * (1 - near))
        kind = 0.1
        const grid = row > 1.5 ? vec2(3, 4) : vec2(2, 3)
        const q = vec2(x - low - inset - 1, y)
        const w = vec2(floor(q / grid))
        const r = vec2(mod(q, grid))
        const pick = hash(vec2(w.x + i * 17.3, w.y + row * 31.7))
        const storey = hash(vec2(i * 3.1 + row, w.y * 1.7))
        const isPane = isIn && r.x < 0.5 + 0 * h1 && r.y > 0.5 && r.y < (row > 1.5 ? 2.5 : 1.5) && x < high - inset - 1 && f < 0.97
        if (isPane && (pick < 0.2 + 0.4 * h2 || storey > 0.93)) {
          const tint = hash(vec2(w.x * 5.1 + i, w.y * 2.3 + 9))
          const glow = tint > 0.9 ? vec3(0.42, 0.75, 0.9) : tint > 0.72 ? vec3(0.95, 0.88, 0.72) : vec3(1, 0.6, 0.23)
          color = vec3(glow * (0.12 + 0.75 * sq(hash(vec2(w.x + 3.3, w.y * 3.7 + i)))) * (across > 0.68 ? 0.6 : 1) * (0.55 + 0.45 * near))
          kind = 0.2 + 0.8 * hash(vec2(w.x * 1.9 + i * 7, w.y * 4.1 + row))
        }
        if (isMast) {
          color = vec3(0.05, 0.045, 0.08)
        }
      }
    }
    // Two old friends: the Empire State Building, floodlit from its shoulders up, and the Chrysler Building's crown.
    const e = vec2((c.x - floor(0.4 * size.x / CELL)) / S, y / S)
    const step = e.y < 62 ? 10 : e.y < 84 ? 7.5 : e.y < 104 ? 5.5 : e.y < 110 ? 4 : e.y < 116 ? 2.5 : e.y < 121 ? 1.5 : e.y < 136 ? 0.5 : -1
    if (abs(e.x) <= step && y > 24 * S) {
      const flood = smoothstep(76, 100, e.y)
      const pane = mod(c.x, 2) < 0.5 && mod(c.y, 3) > 0.5 ? 1 : 0
      color = vec3(mix(vec3(0.026, 0.026, 0.055), vec3(0.95, 0.74, 0.5), flood * (0.5 + 0.35 * pane)) * (e.x > step * 0.45 ? 0.6 : 1))
      kind = 0.1
      if (flood < 0.1 && pane > 0.5 && hash(c) < 0.42) {
        color = vec3(0.75, 0.47, 0.2)
        kind = 0.2 + 0.8 * hash(vec2(c + 5))
      }
    }
    const k = vec2((c.x - floor(0.615 * size.x / CELL)) / S, y / S)
    const crown = k.y < 66 ? 7 : k.y < 86 ? 7 * (1 - sq((k.y - 66) / 21)) : k.y < 104 ? 0.5 : -1
    if (abs(k.x) <= crown && y > 24 * S) {
      const arch = k.y > 66 && k.y < 87 ? 1 : 0
      const rib = mod(floor(length(vec2(k.x * 1.7, k.y - 64))), 4) < 1.5 ? 1 : 0
      color = vec3(mix(vec3(0.03, 0.032, 0.062), vec3(0.62, 0.78, 0.85) * (0.16 + 0.85 * rib), arch) * (k.x > crown * 0.45 ? 0.65 : 1) + vec3(0.2, 0.24, 0.27) * (k.y > 86 ? 1 : 0))
      kind = 0.1
      if (arch < 0.5 && mod(c.x, 2) < 0.5 && mod(c.y, 3) > 0.5 && hash(c) < 0.45) {
        color = vec3(0.8, 0.55, 0.28)
        kind = 0.2 + 0.8 * hash(vec2(c + 5))
      }
    }
  }
  return vec4(sqrt(max(color, vec3(0))), kind)
})

// Where the tower stands and where the bridge does: in the margins beside the conversation, or near the edges without them.
const towerAt = (): number => mix(0.82 * size.x, 0.5 * (column().y + room().y), room().w)
const bridgeAt = (): number => mix(0.13 * size.x, 0.5 * (column().x + room().x) - 0.02 * size.y, room().w)

// The beacon breathes, about once in three seconds.
const beacon = (): number => sq(0.5 + 0.5 * sin(time * 2.1))
// One World Trade Center at a place counted from its foot, in window heights: its light, and whether it is there.
const tower = (q: vec2, cell: vec2): vec4 => {
  const roof = 0.32
  const half = 0.0265
  const f = q.y / roof
  const x = q.x / half
  const pixel = CELL / size.y
  if (abs(x) < 1 && q.y > 0.03 && f < 1) {
    // Eight long triangles: the middle one narrows as it climbs, its neighbors widen.
    const isFront = abs(x) < 1 - f
    const edge = abs(abs(x) - (1 - f)) * half < pixel * 0.6 ? 1 : 0
    const shine = isFront ? vec3(0.03, 0.062, 0.13) * (0.7 + 0.9 * f) : x > 0 ? vec3(0.2, 0.13, 0.17) * (0.35 + 0.75 * f) : vec3(0.02, 0.036, 0.085) * (0.7 + 0.8 * f)
    const floorLit = hash(vec2(floor(cell.y / 3), 5)) > 0.6 ? 1 : 0
    const pane = mod(cell.y, 3) < 0.5 && hash(vec2(floor(cell.x / 2), floor(cell.y / 3))) < 0.22 + 0.4 * floorLit ? 1 : 0
    const cap = f > 0.965 ? 1 : 0
    return vec4(shine + vec3(0.16, 0.24, 0.36) * edge * 0.6 + vec3(0.62, 0.74, 0.8) * pane * (isFront ? 0.55 : 0.35) + vec3(0.7, 0.88, 1) * cap * 0.9, 1)
  }
  const ring = abs(q.y - roof - 0.007) < pixel * 0.8 && abs(x) < 0.55 ? 1 : 0
  const mast = q.y >= roof && q.y < 0.392 && (q.y < 0.35 ? abs(cell.x + 0.5) < 1 : abs(cell.x) < 0.5) ? 1 : 0
  const isOn = max(ring, mast)
  return vec4(vec3(0.42, 0.58, 0.8) * isOn * (0.7 + 0.6 * smoothstep(0.392, roof, q.y)), isOn)
}

// After a used-up limit the light comes back from the tower to both sides: how long a place across waits for it.
const wakeAt = (x: number): number => 0.5 + 1.5 * abs(x - towerAt()) / size.y

// ---- the bridge ---------------------------------------------------------------------------------------------------

// The bridge is one upright plane that runs away from us to the right. Lengths are window heights at the near tower.
const AWAY = vec2(0.887, 0.462)
const SPAN = 2.08
const EYE = 0.05
const DECK = 0.176
// The height of the main cable along the bridge.
const cable = (s: number): number =>
  s < 0 ? mix(0.345, DECK + 0.01, clamp(-s / 1.2, 0, 1)) + 0.02 * s * (1.2 + s) : s < SPAN ? 0.197 + 0.148 * sq(2 * s / SPAN - 1) : mix(0.345, DECK + 0.01, clamp((s - SPAN) / 1.2, 0, 1))
// How far along the bridge a place of the window lies, counted from the near tower.
const along = (x: number): number => x / max(AWAY.x - x * AWAY.y, 0.12)
// One of the two stone towers: its light, and whether it is there. x is from its middle.
const stone = (x: number, h: number, cell: vec2, pixel: number): vec4 => {
  const wide = h > 0.335 ? 0.083 : h > 0.325 ? 0.078 : h > DECK ? 0.072 : 0.08 + 0.05 * (DECK - h)
  const a = abs(abs(x) - 0.033)
  const point = h < 0.268 ? 1 : pow(max(1 - (h - 0.268) / 0.042, 0), 0.62)
  const isHole = h > DECK + 0.004 && h < 0.31 && a < 0.0205 * point
  if (abs(x) > wide || h > 0.352 || isHole) {
    return vec4(0)
  }
  const course = floor(cell.y / 3)
  const brick = hash(vec2(floor((cell.x + mod(course, 2) * 3) / 6), course))
  const joint = mod(cell.y, 3) < 0.5 ? 0.72 : 1
  // Lamps on the deck light it from below; the city lights its right side.
  const lamp = h > DECK ? exp(-(h - DECK) / 0.075) : 0.42 * exp(-(DECK - h) / 0.09)
  const rim = isHole ? 0 : smoothstep(0.013, 0.004, abs(a - 0.0205 * point)) * (h > DECK && h < 0.31 ? 1 : 0)
  const side = x > wide - 0.014 ? 0.5 : x < -1 * wide + 0.008 ? 1.35 : abs(x) < 0.006 ? 1.15 : 1
  const cap = h > 0.325 && h < 0.335 ? 0.55 : 1
  return vec4((vec3(0.036, 0.027, 0.042) + vec3(0.72, 0.4, 0.17) * lamp * (0.8 + 0.5 * rim) + vec3(0.05, 0.036, 0.04) * smoothstep(0.2, 0.35, h)) * (0.72 + 0.5 * brick) * joint * side * cap, 1)
}
// The bridge with all that moves on it, and its picture in the water: light, and how much it hides.
const BRIDGE: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  const H = size.y
  const cell = vec2(floor(p.cell))
  let x = (floor(p.point.x / CELL) + 0.5 - floor(bridgeAt() / CELL)) * CELL / H
  const y = p.point.y / H - HORIZON
  if (y > 0.34 || x > 1.36) {
    return vec4(0)
  }
  // Under its foot the bridge is seen again, upside down and broken by the waves.
  const wet = EYE + y * (1 + along(x) * AWAY.y) < 0 ? 1 : 0
  if (wet > 0.5) {
    x = x + (noise(vec2(p.point.x * 0.012, p.point.y * 0.16 - time * 0.7)) - 0.5) * 0.028
  }
  const pixel = CELL / H
  const s = along(x)
  const z = 1 + s * AWAY.y
  const h = abs(EYE + y * z)
  const from = along(x - 0.5 * pixel)
  const to = along(x + 0.5 * pixel)
  const step = pixel * z
  let light = vec3(0)
  let hide = 0
  const end = smoothstep(3.3, 2.7, s)
  const t = wind()
  // A used-up limit puts its lamps out and holds the cars; later the lamps go on one after the other.
  const off = hushAt(1.2 + 0.7 * max(3 - s, 0))

  // Stays fan out from the towers' tops; hangers drop from the cable to the deck.
  const near = s < SPAN * 0.5 ? 0 : SPAN
  const top = 0.335
  if (h > DECK && h < top) {
    const k = (top - DECK) / (top - h) / 0.052
    const isStay = floor((from - near) * k) !== floor((to - near) * k) && abs(s - near) * k < 11.5
    const isHanger = floor(from / 0.034) !== floor(to / 0.034) && h < cable(s)
    if (isStay || isHanger) {
      light = vec3(vec3(0.27, 0.18, 0.15) * (isHanger ? 0.9 : 0.55))
      hide = isHanger ? 0.8 : 0.5
    }
  }
  const rope = cable(s)
  if (abs(h - rope) < 0.5 * step + 0.5 * abs(cable(to) - cable(from))) {
    light = vec3(0.66, 0.44, 0.25)
    hide = 1
  }
  // The deck: a lit edge, a lattice under it.
  if (h < DECK + 0.004 && h > DECK - 0.022) {
    const isRail = h > DECK - 0.003
    const web = floor((from + h) / 0.021) !== floor((to + h) / 0.021) || floor((from - h) / 0.021) !== floor((to - h) / 0.021)
    const isBeam = h < DECK - 0.018
    if (isRail || web || isBeam) {
      light = isRail ? vec3(0.6, 0.36, 0.17) : isBeam ? vec3(0.12, 0.08, 0.075) : vec3(0.07, 0.052, 0.062)
      hide = 1
    } else {
      light = vec3(0.012, 0.012, 0.024)
      hide = 0.8
    }
  }
  // Cars: white lamps come toward us, red ones leave.
  if (h > DECK + 0.004 && h < DECK + 0.004 + max(1.1 * step, 0.004)) {
    const go = s * 5.5 + t * 0.42
    const leave = s * 5.5 - t * 0.36 + 0.5
    const isCar = hash(vec2(floor(go), 3)) > 0.35 && fract(go) < 0.1
    const isTail = hash(vec2(floor(leave), 8)) > 0.35 && fract(leave) < 0.08
    if (isCar || isTail) {
      light = isCar ? vec3(1.1, 1, 0.8) : vec3(1, 0.1, 0.08)
      hide = 1
    }
  }
  light = vec3(light * (1 - 0.6 * off))
  // The train: six silver cars with lit windows.
  const pulse = clocks()
  const way = pulse.w < 1.5 ? 1 : -1
  const car = 0.135
  const run = mix(-0.75, 3.4 + 6 * car, pulse.z / voyage())
  const head = way > 0 ? run : 2.65 - run + 0.75
  const q = (head - s) * way
  const roof = DECK + 0.0335
  const isOut = pulse.z < voyage()
  if (isOut && q > 0 && q < 6 * car && h > DECK + 0.004 && h < roof) {
    const u = fract(q / car)
    const v = (h - DECK - 0.004) / (roof - DECK - 0.004)
    const isGap = u < 0.035 || u > 0.965
    const pane = fract(u * 8)
    const isDoor = mod(floor(u * 8), 3) > 1.5
    const isGlass = !isGap && v > 0.42 && v < 0.8 && pane > 0.18 && pane < 0.88 || !isGap && isDoor && v > 0.12 && v < 0.8 && pane > 0.3 && pane < 0.75
    // People stand here and there.
    const isBody = hash(vec2(floor(q / car * 24), 2)) > 0.72 && v < 0.66
    light = vec3(isGap ? vec3(0.012, 0.012, 0.02) : isGlass ? vec3(1.15, 0.92, 0.58) * (isBody ? 0.35 : 1) : v > 0.88 ? vec3(0.1, 0.1, 0.13) : vec3(0.2, 0.21, 0.27) * (v < 0.16 ? 0.4 : v < 0.36 ? 1.25 : 0.9))
    hide = 1
  }
  if (isOut) {
    // Its lamps run ahead of it, and its windows warm the deck.
    const beam = q < 0 ? exp(q / 0.16) * exp(-sq((h - DECK - 0.012) / (0.008 + 0.05 * -q))) : 0
    const warm = q > 0 && q < 6 * car ? exp(-abs(h - DECK - 0.018) / 0.022) : 0
    light = vec3(light + vec3(1, 0.86, 0.6) * (0.75 * beam + 0.12 * warm) * end)
  }

  // Lamps: a string of them along the cable, and one over the deck at every sixth hanger.
  const bulb = floor(s / 0.068 + 0.5) * 0.068
  const b = vec2((s - bulb) * AWAY.x / z, h - cable(bulb))
  const d = length(vec2(b.x * z, b.y)) / step
  const post = floor(s / 0.204 + 0.5) * 0.204
  const o = length(vec2(s - post, h - DECK - 0.028)) / step
  const near1 = 1 / (0.6 + 0.4 * z)
  light = vec3(light + (1 - 0.95 * off) * (1 + 1.2 * crestAt(1.2 + 0.7 * max(3 - s, 0))) * (vec3(1, 0.9, 0.7) * (d < 0.8 ? 1.1 : 0) + vec3(1, 0.62, 0.27) * 0.46 * exp(-d / 3) * near1 + vec3(1, 0.7, 0.34) * ((o < 1 ? 1 : 0) + 0.5 * exp(-o / 5) * near1)) * end)
  hide = hide * end
  light = vec3(light * (0.3 + 0.7 * end))

  // The towers, the far one first.
  for (let i = 0; i < 2; i++) {
    const at = i < 0.5 ? SPAN : 0
    const deep = 1 + at * AWAY.y
    const g = stone((x - at * AWAY.x / deep) * deep, abs(EYE + y * deep), cell, pixel)
    if (g.w > 0.5) {
      // The train and the road pass through.
      const isRoad = abs(h - DECK - 0.008) < 0.026 && isOut && q > 0 && q < 6 * car
      if (!isRoad) {
        light = vec3(g.rgb * (i < 0.5 ? 0.62 : 1) * (1 - 0.72 * off) + light * 0.12)
        hide = 1
      }
    }
  }
  if (wet > 0.5) {
    const glint = smoothstep(0.28, 0.75, noise(vec2(p.point.x * 0.02, p.point.y * 0.3 - time * 0.9)))
    light = vec3(light * (0.2 + 0.5 * glint))
    hide = hide * 0.62
  }
  return vec4(sqrt(max(light, vec3(0)) * 0.5), hide)
})

// ---- the sky and the river ----------------------------------------------------------------------------------------

// The last of the dusk: ember at the roofs, then rose, violet and night.
const dusk = (up: number): vec3 => {
  const low = vec3(mix(vec3(0.62, 0.25, 0.12), vec3(0.27, 0.085, 0.15), smoothstep(0.02, 0.17, up)))
  const mid = vec3(mix(low, vec3(0.036, 0.03, 0.098), smoothstep(0.1, 0.36, up)))
  return vec3(mix(mid, vec3(0.006, 0.0085, 0.034), smoothstep(0.24, 0.7, up)))
}
// How much of a pile's picture is left, down in the water.
const step01 = (up: number, tall: number): number => smoothstep(-0.85 * tall, 0, up)
// The dusk, the city and the tower, which hardly move. Alpha: how much of the stars shows.
const STAGE: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  if (!isDue(p.cell, p.point)) {
    return STAGE.at(p.cell)
  }
  const H = size.y
  const down = HORIZON - p.uv.y
  if (down > 0) {
    return vec4(0)
  }
  const up = max(p.uv.y - HORIZON, 0)
  // With a used-up limit the night falls over the last of the dusk, and the city goes dark, pane by pane.
  const wake1 = wakeAt(p.uv.x * size.x)
  const hush = hushAt(wake1)
  const near = nearAt(p.point, 110)
  const dark = max(hush, near)
  let color = dusk(mix(up, 0.44 + 0.5 * up, hush))
  // Long thin clouds, lit from under by the city.
  const c = vec2(p.uv.x * size.x / H, p.uv.y)
  const bank = noise(vec2(c.x * 1.6 + time * 0.006, c.y * 8)) * 0.6 + noise(vec2(c.x * 4.2 + time * 0.01 + 5, c.y * 21)) * 0.4
  const cloud = smoothstep(0.5, 0.78, bank) * smoothstep(0.03, 0.14, up) * smoothstep(0.62, 0.3, up)
  color = vec3(mix(color, vec3(vec3(0.2, 0.085, 0.13) * exp(-up * 3.4) * (1 - 0.9 * hush) + vec3(0.014, 0.013, 0.038)), cloud * 0.7))

  // The city. Its windows go on and off as people come home and leave; near a pointer more of them wake.
  const wall = CITY.at(p.cell)
  const isWall = smoothstep(0.02, 0.09, wall.w)
  let glow = 1 - 0.86 * hush
  if (wall.w > 0.19) {
    const own = (wall.w - 0.2) * 1.25
    glow = 0.12 + 0.88 * smoothstep(-0.55, -0.4, sin(time * (0.03 + 0.05 * own) + own * 300)) + 2.2 * near + 0.25 * busy()
    // One in twenty stays on. The rest come back in a wave, each a little before or after its neighbor.
    const late = wake1 + 0.9 * own
    glow = (own > 0.95 ? 1 : 1 - 0.96 * smoothstep(own * 0.7, own * 0.7 + 0.3, turns().x) * hushAt(late)) * glow + 1.6 * crestAt(late)
    // Compacting presses the light down through the floors, beat by beat; when it is done it leaps up again.
    glow = glow * mix(1, 0.14 + 1.9 * exp(-5 * fract(up * 4.2 + 0.4 * noise(vec2(p.point.x * 0.02, 4)) + time * 0.55)), packing()) + 2 * doneAt(0.2 + up * 3)
  }
  const city = vec3(wall.rgb * wall.rgb * glow)
  color = vec3(mix(color, city, isWall))
  // One World Trade Center, over the roofs.
  const wx = floor(towerAt() / CELL) * CELL
  const q = vec2(p.point.x - wx, 0)
  const w = tower(vec2(q.x / H, up), vec2(floor(q.x / CELL), floor(up * H / CELL)))
  color = vec3(mix(color, w.rgb * (1 - 0.7 * hush), w.w * smoothstep(0.035, 0.075, up)))
  return keep(color, p.pixel, (1 - cloud) * (1 - isWall) * (1 - w.w * smoothstep(0.035, 0.075, up)))
})
const PIX: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  const H = size.y
  const down = HORIZON - p.uv.y
  const isWater = down > 0 ? 1 : 0
  let uv = p.uv
  let chop = 0
  if (isWater > 0.5) {
    const deep = 1 / (down * 9 + 0.12)
    const f = vec2((p.uv.x - 0.5) * size.x / H * deep * 10, deep * 7 + time * 0.16)
    const wave = vec2(noise(vec2(f * vec2(1.2, 4))) - 0.5, noise(vec2(f * vec2(2.4, 9) + 7)) - 0.5)
    chop = wave.x + wave.y
    uv = vec2(p.uv.x + wave.x * 0.012 * smoothstep(0, 0.1, down), HORIZON + down * 1.25 + wave.y * 0.07 * smoothstep(0, 0.1, down))
  }
  const up = max(uv.y - HORIZON, 0)
  // With a used-up limit the night falls over the last of the dusk, and the city goes dark, pane by pane.
  const wake1 = wakeAt(uv.x * size.x)
  const hush = hushAt(wake1)
  const near = nearAt(p.point, 110)
  const dark = max(hush, near)
  let color = vec3(0)
  // One World Trade Center, over the roofs.
  const wx = floor(towerAt() / CELL) * CELL
  const q = vec2((isWater > 0.5 ? uv.x * size.x : p.point.x) - wx, 0)
  if (isWater > 0.5) {
    color = dusk(mix(up, 0.44 + 0.5 * up, hush))
    // Long thin clouds, lit from under by the city.
    const c = vec2(uv.x * size.x / H, uv.y)
    const bank = noise(vec2(c.x * 1.6 + time * 0.006, c.y * 8)) * 0.6 + noise(vec2(c.x * 4.2 + time * 0.01 + 5, c.y * 21)) * 0.4
    const cloud = smoothstep(0.5, 0.78, bank) * smoothstep(0.03, 0.14, up) * smoothstep(0.62, 0.3, up)
    color = vec3(mix(color, vec3(vec3(0.2, 0.085, 0.13) * exp(-up * 3.4) * (1 - 0.9 * hush) + vec3(0.014, 0.013, 0.038)), cloud * 0.7))

    const wall = CITY.sample(uv, 1.6)
    const isWall = smoothstep(0.02, 0.09, wall.w)
    const city = vec3(wall.rgb * wall.rgb * (1 - 0.86 * hush))
    color = vec3(mix(color, city * 1.5, isWall))
    const w = tower(vec2(q.x / H, up), vec2(floor(q.x / CELL), floor(up * H / CELL)))
    color = vec3(mix(color, w.rgb * (1 - 0.7 * hush), w.w * smoothstep(0.035, 0.075, up)))
  } else {
    const stage = STAGE.at(p.cell)
    color = vec3(stage.rgb * stage.rgb * 2)
    const cell = vec2(floor(p.cell))
    const star = hash(vec2(cell.x * 1.3, cell.y * 0.7))
    color = vec3(color + vec3(0.75, 0.82, 1) * (star > 0.9988 - 0.0022 * hush - 0.007 * near ? 1 + dark : 0) * smoothstep(0.24 - 0.2 * dark, 0.6 - 0.4 * dark, up) * (0.25 + 0.3 * sin(time * 0.9 + star * 90000)) * stage.w)
  }
  const lamp = length(vec2((q.x - 0.5 * CELL) / H, up - 0.393))
  color = vec3(color + vec3(1, 0.09, 0.07) * (0.18 + beacon()) * (0.3 * exp(-lamp / 0.014) + 0.1 * exp(-lamp / 0.05) + (lamp < 0.0042 ? 1.6 : 0)))
  color = vec3(color + vec3(0.3, 0.13, 0.06) * exp(-up * 34) * (1 - isWater) * 0.2 * (1 - hush))

  if (isWater > 0.5) {
    // The river: darker than what it mirrors, with long glints on its swell.
    const deep = smoothstep(0, 0.26, down)
    color = vec3(color * mix(0.62, 0.3, deep) * (0.75 + 0.9 * chop) + vec3(0.006, 0.01, 0.026))
    const spark = smoothstep(0.32, 0.5, chop) * exp(-down * 7)
    color = vec3(color + vec3(0.5, 0.28, 0.16) * spark * 0.16 * (1 - 0.7 * hush))
    color = vec3(color * smoothstep(-0.03, 0.004, down))
  }
  const b = BRIDGE.at(p.cell)
  color = vec3(color * (1 - b.w) + b.rgb * b.rgb * 2)
  return vec4(develop(max(color, vec3(0)), p.uv), 1)
})

// A jet seen from below, counted in pixels from its middle, its nose to the right: its light, and whether it is there.
const jet = (q: vec2): vec4 => {
  const wing = abs(q.y)
  const isBody = wing < 0.6 && q.x > -8 && q.x < 6 || wing < 1.6 && q.x > -3 && q.x < 4
  const isWing = wing < 9.5 && q.x < 2.4 - wing * 0.72 && q.x > -0.6 - wing * 0.62
  const isTail = wing < 3.6 && q.x < -5 - wing * 0.6 && q.x > -7.4 - wing * 0.5
  const lamp = wing > 8.4 ? 1 : 0
  return vec4(lamp > 0.5 ? (q.y > 0 ? vec3(1, 0.15, 0.12) : vec3(0.2, 1, 0.5)) : mix(vec3(0.62, 0.66, 0.8), vec3(1, 0.8, 0.66), isBody ? 0.8 : 0.2), isBody || isWing || isTail ? 1 : 0)
}
// The flight paths of an instrument, each from its start to its end, in shares of the instrument's width and height.
const ROUTES = table([[0, 0.06, 0.66, 0.5], [1, 0.16, 0.36, 0.82], [0.03, 0.42, 0.8, 0.97], [0.93, 0.5, 0.12, 0.93], [0.3, 0.03, 1, 0.74]])
// The dial: every flight stands for a fifth. Flights that are done leave a wide soft trail, one is on its way, the rest are
// dotted lines on a chart.
const dial = (at: vec2, g: vec4, side: number, level: number, near: number, t: number, hue: vec3): vec4 => {
  const wide = max(g.y - g.x, 1)
  const tall = size.y * 0.985 - g.z
  const full = clamp(level * 0.05, 0, 5)
  const now = floor(min(full, 4.999))
  let light = vec3(0)
  let hide = 0
  for (let k = 0; k < 5; k++) {
    const r = ROUTES.at(k)
    const isMirror = side > 0.5
    const a = vec2(g.x + (isMirror ? 1 - r.x : r.x) * wide, g.z + r.y * tall)
    const b = vec2(g.x + (isMirror ? 1 - r.z : r.z) * wide, g.z + r.w * tall)
    const long = length(vec2(b - a))
    const n = vec2((b - a) / long)
    const v = vec2(at - a)
    const s = dot(v, n)
    const o = v.y * n.x - v.x * n.y
    const head = clamp(full - k, 0, 1) * long
    const age = head - s
    if (s > 0 && s < long) {
      if (age > 0) {
        // Two threads behind the engines, which melt into one ragged band and drift apart.
        const w = 1.7 + min(age, 260) * 0.03
        const puff = noise(vec2(s * 0.085 - t * 0.25, k * 9 + o * 0.16)) * 0.65 + noise(vec2(s * 0.23 - t * 0.4, k * 5 + o * 0.4)) * 0.35
        const pair = abs(abs(o) - 3) < 1.1 ? smoothstep(60, 10, age) : 0
        const band = exp(-sq((o + (puff - 0.5) * w * 1.4) / w)) * smoothstep(8, 60, age) * (0.45 + 0.9 * puff)
        const pulse1 = busy() * exp(-sq((fract(s / 260 - time * 0.35) - 0.5) * 9)) * 0.5
        const pack = side < 0.5 ? packing() * exp(-7 * fract(s / long + time * 0.6 + k * 0.2)) * 1.2 : 0
        const power = max(pair, band) * (0.5 + 0.5 * exp(-age / 150) + pulse1 + pack + 0.8 * stirAt(at)) * smoothstep(0, 24, s)
        light = vec3(light + mix(hue, vec3(1), 0.12 + 0.5 * exp(-age / 45)) * power)
        hide = max(hide, 0.3 * min(power, 1))
      } else if (abs(o) < 1 && fract(s / 9) < 0.23) {
        light = vec3(light + vec3(0.5, 0.6, 0.85) * (0.5 + 0.4 * near))
      }
    }
    if (k === now && level > -1) {
      // The jet, seen from below, on whole pixels.
      const q = vec2(floor((s - head - 9) / CELL + 0.5), floor(o / CELL + 0.5))
      const plane = jet(q)
      if (plane.w > 0.5) {
        light = plane.rgb
        hide = 1
      }
      light = vec3(light + vec3(1, 0.95, 0.85) * exp(-length(vec2(s - head - 9, o)) / 7) * sq(0.5 + 0.5 * sin(time * 2.6 + side * 2)) * 0.7)
    }
  }
  return vec4(light, hide)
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

// ---- on the river --------------------------------------------------------------------------------------------------

// A yellow water taxi on its round, and the old pier's piles, which stand in the water at both sides of the conversation.
const taxiAt = (): number => mix(-120, size.x + 120, fract(time / 95 + 0.62))
const river = shapes({ count: 4, instances: 3, draw: 'strip', into: PIX, cover: 0.14 }, (v: number, i: number) => {
  const r = room()
  const c = column()
  const x = i < 0.5 ? floor(taxiAt() / CELL) * CELL : i < 1.5 ? floor(mix(0.04 * size.x, r.x + 0.3 * (c.x - r.x), r.w) / CELL) * CELL : floor(mix(0.97 * size.x, c.y + 0.62 * (r.y - c.y), r.w) / CELL) * CELL
  const y = floor((i < 0.5 ? 0.205 * size.y + 1.4 * sin(time * 0.9) : 0.05 * size.y) / CELL) * CELL
  const m = i < 0.5 ? corner(v, vec2(-60, -34), vec2(60, 34)) : corner(v, vec2(-130, -50), vec2(130, 80))
  return { at: onto(vec2(vec2(x, y) + m)), a: vec4(m, i, x) }
}, (p: Spot): vec4 => {
  const c = vec2(floor(p.a.xy / CELL))
  if (p.a.z < 0.5) {
    const x = c.x
    const y = c.y >= 0 ? c.y : -1 - c.y + floor(1.6 * sin(c.y * 1.7 + time * 2.4))
    const wet = c.y < 0 ? 0.42 : 1
    const isHull = y >= 0 && y < 4 && x > -17 + y * 0.3 && x < 14 + y * 1.4
    const isRoom = y >= 4 && y < 9 && x > -13 && x < 9 - (y > 7 ? 1 : 0)
    const isTop = y >= 9 && y < 12 && x > 0 && x < 7
    const isPane = isRoom && y > 5 && y < 8 && mod(x + 40, 4) > 0.5 && x < 8 || isTop && y < 11 && y > 9 && x > 1
    const isCheck = isHull && y > 1 && y < 3.5 && mod(floor(x / 2) + floor(y), 2) < 0.5
    const mast = x === 3 && y >= 12 && y < 17
    const bulb = exp(-length(vec2(x - 3, c.y - 17)) / 2.2)
    const isOn = isHull || isRoom || isTop || mast
    const paint = isPane ? vec3(1, 0.86, 0.55) : isCheck ? vec3(0.07, 0.06, 0.08) : mast ? vec3(0.35, 0.32, 0.36) : y < 1 ? vec3(0.2, 0.13, 0.1) : vec3(0.72, 0.5, 0.16) * (isRoom ? 1.05 : isTop ? 0.9 : 0.8)
    const wake = c.y < 1 && c.y > -4 && x < -14 ? smoothstep(-30, -14, x) * smoothstep(0.45, 0.7, noise(vec2(x * 0.3 + time * 4, c.y * 1.3))) : 0
    const cover = isOn ? (c.y < 0 ? 0.55 : 1) : 0
    return vec4(vec3(paint * wet * cover) + vec3(0.55, 0.6, 0.72) * wake * 0.6 + vec3(1, 0.9, 0.7) * bulb * (c.y > 8 ? 0.8 : 0), max(cover, wake * 0.5))
  }
  // Piles: each in its own place, dark wood with a lit side, a pale cap and a broken picture below.
  const k = floor((c.x + 65) / 9)
  const own = hash(vec2(k, p.a.z * 9))
  const mid = k * 9 - 65 + 2 + floor(own * 5)
  const foot = floor(-20 + 26 * hash(vec2(k + 5, p.a.z * 3)))
  const tall = 7 + 12 * hash(vec2(k + 9, p.a.z * 5))
  const up = c.y - foot
  const sway = up < 0 ? floor(1.5 * sin(up * 0.9 + time * 1.6 + own * 9) + 0.5) : 0
  const x = c.x - mid - sway
  if (own < 0.24 || x < 0 || x > 2 || up > tall || up < -0.8 * tall) {
    return vec4(0)
  }
  const wood = vec3((x > 1 ? vec3(0.4, 0.27, 0.25) : x < 1 ? vec3(0.09, 0.08, 0.13) : vec3(0.18, 0.13, 0.17)) * (up > tall - 1.5 ? 1.5 : 0.7 + 0.4 * hash(c)))
  return up < 0 ? vec4(wood * 0.35, 0.6 * step01(up, tall)) : vec4(wood, 1)
})

// ---- what a press sets off ----------------------------------------------------------------------------------------

// Fireworks: a press on the bare picture lets one go off there. Eight more celebrate a limit that is filled again.
const fireworks = shapes({ count: 4, instances: 12, draw: 'strip', into: PIX, cover: 0.5 }, (v: number, i: number) => {
  const f = press(min(i, 2))
  const m = corner(v, vec2(-170, -200), vec2(170, 170))
  if (i > 3.5) {
    // They rise beside the conversation first, then over all the river.
    const k = i - 4
    const age = turns().y - 2.4 - 0.62 * k - 0.3 * hash(vec2(k, 71))
    const side = mod(k, 2) < 0.5 ? towerAt() + (hash(vec2(k, 73)) - 0.4) * 0.5 * size.y : bridgeAt() + (hash(vec2(k, 73)) - 0.3) * 0.6 * size.y
    const spot = vec2(k > 4.5 ? mix(bridgeAt(), towerAt(), (k - 4) / 4) : side, size.y * (0.46 + 0.18 * hash(vec2(k, 79))))
    return { at: onto(vec2(spot + m)), a: vec4(m, age, mod(k, 3)), hide: age < 0 || age > 1.7 }
  }
  return {
    at: onto(vec2(f.xy + m)),
    a: vec4(m, f.z, floor(hash(vec2(floor(f.xy / 7))) * 3)),
    hide: i > 2.5 || f.z > 1.7,
  }
}, (p: Spot): vec4 => {
  const age = p.a.z
  const q = vec2(p.a.x, p.a.y + 34 * age * age)
  const r = length(q)
  let light = vec3(0)
  for (let ring = 0; ring < 3; ring++) {
    const count = 11 + ring * 6
    const turn = atan(q.y, q.x) / (2 * PI) * count
    const k = floor(turn + 0.5)
    const own = hash(vec2(k + 30, ring + 2))
    const reach = (62 + 44 * ring) * (0.86 + 0.28 * own) * (1 - exp(-3.4 * age))
    const off = abs(turn - k) / count * 2 * PI * r
    const tail = r < reach ? exp((r - reach) / (6 + 22 * exp(-2 * age))) : 0
    const isTip = r < reach + 2 && r > reach - 3
    const fade = smoothstep(1.7, 0.7, age) * (0.7 + 0.3 * sin(age * 9 + own * 30))
    light = vec3(light + (off < 1.6 ? 1 : 0) * fade * (tail * 0.8 + (isTip ? 0.9 : 0)) * (p.a.w < 0.5 ? vec3(1, 0.72, 0.3) : p.a.w < 1.5 ? vec3(0.45, 0.72, 1) : vec3(1, 0.36, 0.34)))
  }
  return vec4(light + vec3(1, 0.85, 0.6) * exp(-r / 16) * exp(-age * 6) * smoothstep(0, 0.12, age), 0)
})

// While the conversation is compacted a jet writes a lying eight into the evening, again and again: its smoke, puff by puff.
const LAP = 0.13
const smoke = shapes({ count: 1, instances: 900, draw: 'points', into: PIX, cover: 0.06 }, (v: number, i: number) => {
  const own = vec2(hash(vec2(i, 3)) - 0.5, hash(vec2(i, 7)) - 0.5)
  const age = fract(time * LAP - i / 900)
  const on = packing() * smoothstep(1, 0.72, age) * smoothstep(0, 0.012, age)
  // It rolls and spreads as it grows old, and all of it blows away when the work is done.
  const at = vec2(knot(i / 900) + own * (3 + 26 * age + 160 * (1 - packing()) * (turns().w > -0.5 ? 1 : 0)) + vec2(9 * age, 5 * sin(i * 0.05 + time * 0.4) * age))
  const lit = 0.35 + 0.65 * exp(-7 * age)
  return { at: onto(snap(at)), size: age < 0.03 ? 1 : hash(vec2(i, 11)) > 0.6 ? 3 : 2, a: vec4(mix(vec3(0.5, 0.36, 0.52), vec3(1, 0.9, 0.86), lit), on * (0.35 + 0.5 * lit)), hide: on < 0.02 }
}, (p: Spot): vec4 => vec4(p.a.rgb * p.a.a, p.a.a))
const writer = shapes({ count: 4, draw: 'strip', into: PIX, cover: 0.01 }, (v: number, i: number) => {
  const at = knot(time * LAP + i)
  const way = vec2(knot(time * LAP + 0.004) - at)
  const m = corner(v, vec2(-26, -26), vec2(26, 26))
  return { at: onto(vec2(at + m)), a: vec4(m, way / max(length(way), 0.001)), hide: packing() < 0.3 }
}, (p: Spot): vec4 => {
  const q = vec2(floor(dot(p.a.xy, p.a.zw) / CELL + 0.5), floor((p.a.y * p.a.z - p.a.x * p.a.w) / CELL + 0.5))
  const plane = jet(q)
  return vec4(plane.rgb * plane.w, plane.w)
})

export default shader({ fps: 30, passes: [GLYPH, PAIRS, CITY, PULSE, BRIDGE, STAGE, PIX, river, smoke, writer, fireworks, instruments, PAINT, view] })
