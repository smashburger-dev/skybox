// Teton. The range at the end of an autumn day: the last light on the peaks, the Snake River in golden grass, bison that graze
// around an old barn, and flocks on their way to the night. The two instruments are flocks that gather:
// a wedge of cranes, one for every tenth, and a wave of mountain bluebirds, one for every twentieth.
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
  [10, 18, 36], [16, 29, 54], [27, 44, 76], [43, 60, 97], [69, 73, 111],
  [107, 90, 125], [148, 106, 128], [191, 125, 120], [224, 151, 109], [243, 182, 107],
  [251, 214, 140], [255, 240, 192], [28, 26, 48], [44, 40, 70], [66, 58, 94],
  [94, 79, 116], [138, 90, 94], [185, 106, 74], [226, 132, 74], [255, 173, 110],
  [255, 210, 166], [85, 97, 140], [132, 144, 181], [185, 195, 218], [238, 242, 248],
  [29, 26, 22], [53, 42, 26], [84, 64, 31], [122, 90, 38], [165, 122, 46],
  [207, 159, 62], [238, 196, 99], [12, 23, 24], [20, 38, 42], [30, 58, 58],
  [50, 84, 74], [85, 115, 89], [26, 16, 16], [48, 28, 22], [78, 46, 32],
  [117, 70, 41], [160, 104, 60], [122, 31, 34], [214, 58, 50], [255, 122, 86],
  [28, 74, 120], [61, 132, 196], [127, 192, 240], [200, 232, 255],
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

const NIGHT = vec3(0.014, 0.02, 0.05)
const LOOP = 1
// How many windows the instruments may cover.
const INK = 0.18
const SHADE = 0.62
const SWAY = 0.6
const HORIZON = 0.35
// How long the geese take to pass, in seconds, and how long the sky stays without them.
const voyage = (): number => 15 + size.x / 200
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

// Gold for the context, glacier blue for the hours. Both burn to red as they run out.
const tone = (side: number, level: number): vec3 => {
  const calm = side > 0.5 ? vec3(0.36, 0.68, 1) : vec3(1, 0.62, 0.24)
  const warm = side > 0.5 ? vec3(1, 0.68, 0.3) : vec3(1, 0.4, 0.2)
  return vec3(mix(mix(calm, warm, smoothstep(66, 78, level)), vec3(1, 0.1, 0.1), smoothstep(82, 96, level)))
}
const step2 = (edge: number, x: number): number => (x > edge ? 1 : 0)
const artPixel = (): number => max(floor(size.y / 900 + 0.35), 1) * CELL

// ---- the range ----------------------------------------------------------------------------------------------------

const middle = (): number => floor(room().z / CELL) * CELL
// Each peak: where it stands, how high, how steep.
const PEAKS = table([[-1.62, 0.19, 0.7], [-1.3, 0.165, 0.6], [-1.02, 0.215, 0.8], [-0.74, 0.175, 0.7], [-0.5, 0.232, 0.95], [-0.29, 0.236, 1.05], [-0.155, 0.268, 1.3], [-0.01, 0.327, 1.62], [0.13, 0.262, 1.4], [0.255, 0.236, 1.05], [0.44, 0.185, 0.8], [0.64, 0.212, 0.85], [0.88, 0.242, 0.62], [1.17, 0.175, 0.6], [1.5, 0.21, 0.7]])
const sky = (up: number, x: number): vec3 => {
  const low = vec3(mix(vec3(0.8, 0.44, 0.17) * (0.72 + 0.4 * exp(-abs(x + 0.5) * 1.2)), vec3(0.42, 0.19, 0.19), smoothstep(0.05, 0.24, up)))
  const mid = vec3(mix(low, vec3(0.075, 0.075, 0.17), smoothstep(0.18, 0.4, up)))
  return vec3(mix(mid, vec3(0.009, 0.0175, 0.048), smoothstep(0.32, 0.68, up)))
}
// Where the river runs: its middle and half its width at a depth below the horizon, in window heights.
const river = (down: number): vec2 => vec2(0.1 + (0.03 + down * 0.85) * sin(sqrt(down) * 17.5 - 2.4) - down * 0.25, 0.0035 + 0.42 * down * down + 0.02 * down)

// The sky, the range and the woods before it, which hardly move. Alpha: how much of the stars shows.
const FAR: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  if (!isDue(p.cell, p.point)) {
    return FAR.at(p.cell)
  }
  const H = size.y
  const at = p.point
  const cell = vec2(floor(p.cell))
  const y = at.y / H - HORIZON
  const x = (at.x - middle()) / H
  // A used-up limit brings the night and the Milky Way. The new day begins at the summits and climbs down to the meadow.
  const wake = y > 0 ? 0.5 + 4.2 * abs(0.33 - y) : 1.9 - y * 1.2
  const hush = hushAt(wake)
  const near = nearAt(at, 115)
  let color = vec3(0)
  if (y < 0) {
    return vec4(0)
  }
  const up = y
  color = sky(up, x)
  // Mackerel clouds: rows of small ripples, gold below and gray above.
  const w = vec2(x + 5 + time * 0.0035, up)
  const field = noise(vec2(w.x * 1.5, w.y * 6)) * 0.7 + noise(vec2(w.x * 4, w.y * 13 + 3)) * 0.3
  const row = noise(vec2(w.x * 13 + w.y * 30, w.y * 46)) * 0.62 + noise(vec2(w.x * 31, w.y * 88)) * 0.38
  const under = noise(vec2(w.x * 13 + (w.y - 0.008) * 30, (w.y - 0.008) * 46)) * 0.62 + noise(vec2(w.x * 31, (w.y - 0.008) * 88)) * 0.38
  const cloud = smoothstep(0.42, 0.68, field * 0.62 + row * 0.42) * smoothstep(0.12, 0.26, up) * smoothstep(0.64, 0.4, up)
  color = vec3(mix(color, mix(vec3(0.1, 0.085, 0.17), vec3(0.95, 0.42, 0.22) * exp(-up * 1.7), clamp((row - under) * 5 + 0.42, 0, 1)), cloud * 0.55 * (1 - 0.65 * hush)))
  // The Milky Way: a slanting band of cloud with dark lanes, and the finest stars in it.
  const m = (up - 0.42 - 0.42 * (x + 0.1)) * 0.92
  const band = exp(-sq(m / 0.085)) * hush
  if (hush > 0) {
    const dust = noise(vec2(x * 9 + up * 5, m * 26)) * 0.6 + noise(vec2(x * 24, m * 60 + 5)) * 0.4
    color = vec3(moonlight(color, hush) + vec3(0.11, 0.125, 0.24) * band * smoothstep(0.3, 0.75, dust) + vec3(0.13, 0.08, 0.13) * band * smoothstep(0.55, 0.85, dust))
  }
  let clear = 1 - cloud

  // The peaks: which of them stands highest over a place is the one it belongs to.
  const jag = 0.026 * (noise(vec2(x * 13, 2)) - 0.5) + 0.013 * (noise(vec2(x * 41, 5)) - 0.5) + 0.006 * (noise(vec2(x * 110, 7)) - 0.5)
  let top = 0
  let own = vec2(0)
  let best = 0
  // Where two peaks meet, the seam wanders as a gully does.
  const xs = x + 0.075 * (noise(vec2(y * 21, x * 3)) - 0.5) + 0.02 * (noise(vec2(y * 70, 9)) - 0.5)
  for (let k = 0; k < 15; k++) {
    const f = PEAKS.at(k)
    const h = f.y - f.z * abs(x - f.x) * (0.62 + 0.38 * smoothstep(0.13, 0, abs(x - f.x))) + jag * (1.2 - f.z * 0.2)
    top = max(top, h)
    const reach = f.y - f.z * abs(xs - f.x) * (0.62 + 0.38 * smoothstep(0.13, 0, abs(xs - f.x)))
    if (reach > best) {
      best = reach
      own = vec2(f.x, f.y)
    }
  }
  if (up < top) {
    clear = 0
    const g = (x - own.x) / (own.y - up + 0.045)
    const bend = 0.2 * (noise(vec2(up * 26, own.x * 40)) - 0.5)
    // Buttresses, ribs on them, and cracks: three sizes of rock, all running down from the summit.
    const f = g + bend
    const a = noise(vec2(f * 5 + own.x * 90, up * 24)) * 0.4 + noise(vec2(f * 15, up * 52 + own.x * 30)) * 0.33 + noise(vec2(f * 38 + up * 50, up * 120)) * 0.27
    const b = noise(vec2((f + 0.07) * 5 + own.x * 90, up * 24 - 0.15)) * 0.4 + noise(vec2((f + 0.07) * 15, up * 52 - 0.3 + own.x * 30)) * 0.33 + noise(vec2((f + 0.02) * 38 + up * 50, up * 120 - 0.3)) * 0.27
    const sun = smoothstep(0.34, 0.6, 0.5 - g * 0.5 + (b - a) * 2.6)
    // The shadow of the earth has climbed the lower slopes already.
    const last = smoothstep(0.045, 0.15, up + 0.035 * (a - 0.5))
    const crag = noise(vec2(x * 150, up * 105))
    const isSnow = smoothstep(0.52, 0.58, noise(vec2(f * 11 + own.x * 50, up * 26)) * 0.62 + noise(vec2(f * 29 - up * 40, up * 88)) * 0.38 + 1.15 * (up - 0.165) + (b - a) * -0.3)
    const shade1 = mix(vec3(0.046, 0.044, 0.115), vec3(0.17, 0.19, 0.36), isSnow)
    const glow = mix(vec3(0.62, 0.25, 0.105), vec3(1.05, 0.6, 0.36), isSnow)
    color = vec3(mix(shade1 * (0.8 + 0.4 * crag), glow * (0.72 + 0.5 * crag), sun * last))
    color = vec3(mix(color, vec3(0.3, 0.19, 0.24), 0.75 * exp(-up * 24)))
    color = vec3(color + vec3(0.5, 0.25, 0.12) * smoothstep(0.0035, 0.0005, top - up) * step2(0.12, up) * (1 - sun))
    color = vec3(moonlight(color, hush * 0.93) + vec3(1, 0.36, 0.2) * crestAt(wake) * (0.25 + 0.7 * sun))
  }
  // Wooded foothills, and a line of firs before them.
  const hill = 0.02 + 0.034 * noise(vec2(x * 3.1 + 30, 1)) + 0.02 * smoothstep(0.4, 1, abs(x))
  if (up < hill + 0.004 * hash(vec2(floor(x * H / 4), 3))) {
    color = vec3(vec3(0.035, 0.052, 0.078) * (0.7 + 0.6 * noise(vec2(x * 90, up * 130))) + vec3(0.13, 0.08, 0.085) * exp(-up * 50))
  }
  const k = floor(x * H / 7)
  const tree = (0.006 + 0.019 * hash(vec2(k, 17)) * (0.35 + 0.9 * noise(vec2(x * 4, 12)))) * (1 - 0.72 * abs(2 * fract(x * H / 7) - 1))
  if (up < tree) {
    color = vec3(vec3(0.012, 0.024, 0.028) * (fract(x * H / 7) < 0.5 ? 1.7 : 1))
  }
  if (up < max(hill + 0.004, tree)) {
    clear = 0
    color = vec3(moonlight(color, hush))
  }
  // Evening mist over the meadow.
  const mist = smoothstep(0.4, 0.68, noise(vec2(x * 3.4 - time * 0.01, up * 26)) * 0.7 + 0.3 * noise(vec2(x * 9 + time * 0.014, up * 60))) * smoothstep(0.034, 0.008, up)
  color = vec3(mix(color, moonlight(vec3(0.52, 0.32, 0.27), hush), mist * 0.62))
  return keep(color, p.pixel, clear)
})
const PIX: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  const H = size.y
  const at = p.point
  const cell = vec2(floor(p.cell))
  const t = time + clocks().y
  const y = at.y / H - HORIZON
  const x = (at.x - middle()) / H
  // A used-up limit brings the night and the Milky Way. The new day begins at the summits and climbs down to the meadow.
  const wake = y > 0 ? 0.5 + 4.2 * abs(0.33 - y) : 1.9 - y * 1.2
  const hush = hushAt(wake)
  const near = nearAt(at, 115)
  let color = vec3(0)
  if (y >= 0) {
    const up = y
    const far = FAR.at(p.cell)
    color = vec3(far.rgb * far.rgb * 2)
    const star = hash(vec2(cell * vec2(0.9, 1.3)))
    const m = (up - 0.42 - 0.42 * (x + 0.1)) * 0.92
    const band = exp(-sq(m / 0.085)) * hush
    color = vec3(color + vec3(0.82, 0.88, 1) * (star > 0.9987 - 0.0024 * hush - 0.014 * band - 0.007 * near ? 1 + max(hush, near) : 0) * smoothstep(0.34 - 0.3 * hush, 0.58 - 0.4 * max(hush, near), up) * (0.25 + 0.25 * sin(time + star * 90000)) * far.w)
  } else {
    // The meadow: a plane that comes toward us, combed by the wind.
    const down = -y
    const z = 1 / (down * 6 + 0.03)
    const g = vec2(x * z * 6, z * 7)
    const gust = noise(vec2(g.x * 0.35 - t * 0.35, g.y * 0.5 + t * 0.1))
    const patch1 = noise(vec2(g * vec2(0.3, 0.75) + 3))
    const tuft = noise(vec2(x * 130, down * 330)) * 0.55 + noise(vec2(x * 300, down * 560)) * 0.45
    const gold = mix(vec3(0.12, 0.072, 0.04), vec3(0.5, 0.275, 0.09), clamp(tuft * 0.75 + gust * 0.4 - 0.16 + 0.5 * near, 0, 1))
    color = vec3(gold * (0.68 + 0.6 * patch1) * mix(1.1, 0.6, smoothstep(0.02, 0.34, down)))
    // Sagebrush in loose rows.
    const cell2 = vec2(g.x * 3.4, g.y * 2.6)
    const id = vec2(floor(cell2))
    const o = vec2(fract(cell2) - 0.5)
    if (hash(id) > 0.74 && length(vec2(o.x, o.y * 1.1)) < 0.2 + 0.2 * hash(vec2(id + 9))) {
      color = vec3(o.y < -0.02 && o.x < 0.12 ? vec3(0.19, 0.18, 0.13) : vec3(0.04, 0.05, 0.05))
    }
    // The river holds what is left of the day.
    const r = river(down)
    const off = abs(x - r.x + 0.006 * (noise(vec2(down * 130, 4)) - 0.5) * (1 + down * 8)) - r.y
    if (off < 0.0025 + 0.01 * down) {
      const wave = noise(vec2(x * z * 13, z * 26 + t * 0.35)) - 0.5
      const water = sky(clamp(0.04 + down * 1.5 + wave * 0.12, 0, 1), x)
      const shine = smoothstep(0.2, 0.42, wave)
      color = vec3(off < 0 ? water * 0.8 + vec3(0.9, 0.55, 0.28) * shine * 0.28 * exp(-down * 4) + vec3(0.01, 0.02, 0.045) : vec3(0.05, 0.035, 0.03))
      // The bank's dark picture along the near edge.
      color = vec3(color * (off < 0 ? mix(0.42, 1, smoothstep(0, -0.35 * r.y - 0.002, off)) : 1))
    }
    color = vec3(moonlight(color, hush) + vec3(1, 0.5, 0.2) * crestAt(wake) * 0.09)
  }
  // Tall grass right before us bends with every gust, and away from a pointer.
  let push = 0
  for (const f of pointers) {
    const d = at.x - f.at.x
    push = push + d * 0.36 * exp(-sq(d / 85)) * smoothstep(0.3 * H, 0.12 * H, f.at.y) * smoothstep(0.6, 0, f.gone)
  }
  for (let k = 0; k < 2; k++) {
    const wide = k < 0.5 ? 5 : 7
    const sway = 5 * sin(t * 1.1 + at.x * 0.011) + 2.5 * sin(t * 2.3 + at.x * 0.03) + push
    const base = at.x + sway * sq(at.y / (0.09 * H)) * -1
    const i = floor(base / wide)
    const h1 = hash(vec2(i, k + 51))
    const tall = H * (0.026 + 0.072 * h1 * (0.35 + 0.9 * noise(vec2(at.x * 0.006, k + 9))))
    const thin = abs(fract(base / wide) - 0.5) * wide
    if (at.y < tall && thin < 1.2 * (1 - at.y / tall) + 0.7) {
      color = vec3(mix(vec3(0.03, 0.022, 0.018), k < 0.5 ? vec3(0.33, 0.18, 0.065) : vec3(0.72, 0.42, 0.14), sq(at.y / tall) * (0.5 + 0.5 * h1)))
      color = vec3(moonlight(color, hush))
    }
  }
  return vec4(develop(max(color, vec3(0)), p.uv), 1)
})

// The dial is drawn as shapes of its own, the flocks below.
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

// ---- in the meadow ------------------------------------------------------------------------------------------------

// The old barn with its cottonwoods, and a fence that runs away from it.
const barn = shapes({ count: 4, instances: 2, draw: 'strip', into: PIX, cover: 0.27 }, (v: number, i: number) => {
  const c = column()
  const r = room()
  const unit = artPixel()
  const x = mix((i < 0.5 ? 0.86 : 0.1) * size.x, i < 0.5 ? c.y + 0.5 * (r.y - c.y) : r.x + 0.3 * (c.x - r.x), r.w)
  const o = snap(vec2(x, (HORIZON - (i < 0.5 ? 0.088 : 0.034)) * size.y))
  const m = i < 0.5 ? corner(v, vec2(-74, -8), vec2(78, 84)) : corner(v, vec2(-46, -4), vec2(46, 54))
  return { at: onto(vec2(o + m * unit)), a: vec4(o, unit, i) }
}, (p: Spot): vec4 => {
  const q = vec2(floor((p.point - p.a.xy) / p.a.z))
  const i = p.a.w
  // Cottonwoods in their autumn gold.
  let leaf = 0
  let lit = 0
  const rough = noise(vec2(q * 0.24 + i * 5)) * 5 + hash(vec2(q + 3)) * 2 - 3.4
  for (let k = 0; k < 7; k++) {
    const own = hash(vec2(k, i + 81))
    const mid = i < 0.5 ? vec2((k < 3.5 ? 47 : -52) + (own - 0.5) * 24, 27 + mod(k, 4) * 9 + 3 * own) : vec2((k - 3) * 11, 15 + 17 * own)
    const d = vec2(q - mid - vec2(0.8 * sin(time * 0.8 + k), 0))
    const big = i < 0.5 ? 10 : 8
    if (length(vec2(d.x, d.y * 0.9)) < big + rough) {
      leaf = 1
      lit = (d.y * 0.8 - d.x * 0.6) / big
    }
  }
  const isBarn = i < 0.5
  // Walls of gray-brown boards under a tall gable with a lean-to at each side.
  const a = abs(q.x)
  const isHall = isBarn && a < 17 && q.y >= 0 && q.y < 24
  const roofAt = 24 + (17 - a) * 1.25
  const isGable = isBarn && a < 17 && q.y >= 24 && q.y < roofAt
  const isRoof = isBarn && a < 20 && q.y >= roofAt - 1.6 && q.y < roofAt + 2.4 && q.y > 19
  const lean = 20 - (a - 17) * 0.62
  const isLean = isBarn && a >= 17 && a < 32 && q.y >= 0 && q.y < lean
  const isShed = isBarn && a >= 16 && a < 34 && q.y >= lean - 0.6 && q.y < lean + 2
  const sunny = q.x < 0 ? 1 : 0.72
  if (isRoof || isShed) {
    return afterDark(vec4(vec3(0.5, 0.36, 0.34) * (hash(vec2(floor(q.x / 3), q.y)) * 0.35 + 0.75) * sunny, 1), 1.7, 0)
  }
  if (isHall || isGable || isLean) {
    const board = hash(vec2(q.x, 4)) * 0.4 + 0.72
    const isGap = mod(q.x, 3) < 0.5
    const isDoor = isHall && a < 8 && q.y < 17
    const isLoft = isGable && a < 4 && q.y > 27 && q.y < 35
    // Someone has hung a lantern in the loft for the night.
    if (isLoft && hushAt(1.7) > 0.5) {
      return vec4(vec3(1, 0.7, 0.33) * (0.85 + 0.15 * sin(time * 1.3)), 1)
    }
    const beam = isDoor && (abs(a - 7.5) < 0.6 || q.y > 15.4 || abs(a * 2 - q.y) < 1.1)
    return afterDark(vec4(isLoft ? vec3(0.07, 0.045, 0.05) : beam ? vec3(0.7, 0.46, 0.3) * sunny : isDoor ? vec3(0.22, 0.12, 0.09) : vec3(0.55, 0.32, 0.2) * board * (isGap ? 0.55 : 1) * sunny * (isLean ? 0.8 : 1), 1), 1.7, 0)
  }
  if (leaf > 0.5) {
    const tint = lit + 0.7 * (hash(vec2(q * 1.7 + 2)) - 0.5)
    return afterDark(vec4(tint > 0.6 ? vec3(1, 0.85, 0.5) : tint > 0.12 ? vec3(0.86, 0.58, 0.2) : tint > -0.35 ? vec3(0.52, 0.3, 0.1) : vec3(0.2, 0.13, 0.08), 1), 1.7, 0)
  }
  const isTrunk = isBarn && q.y >= 0 && q.y < 32 && (abs(q.x - 47 - 0.06 * q.y) < 1.6 || abs(q.x + 52 + 0.05 * q.y) < 1.6) || !isBarn && q.y >= 0 && q.y < 16 && mod(q.x + 33, 11) < 1.5 && abs(q.x) < 36
  if (isTrunk) {
    return afterDark(vec4(0.16, 0.1, 0.09, 1), 1.7, 0)
  }
  const isPost = isBarn && q.x > 34 && mod(q.x, 9) < 1.5 && q.y >= -3 && q.y < 7
  const isRail = isBarn && q.x > 34 && (q.y === 1 || q.y === 5)
  if (isPost || isRail) {
    return afterDark(vec4(vec3(0.36, 0.24, 0.18) * (isPost ? 1 : 0.75), 1), 1.7, 0)
  }
  const isShade = isBarn && q.y < 0 && q.y > -5 && a < 40 - q.y * -2
  return afterDark(isShade ? vec4(0.03, 0.02, 0.02, 0.45) : vec4(0), 1.7, 0)
})

// Bison, some with their heads down in the grass, some looking up, a calf close to its mother.
const herd = shapes({ count: 4, instances: 9, draw: 'strip', into: PIX, cover: 0.14 }, (v: number, i: number) => {
  const c = column()
  const r = room()
  const own = hash(vec2(i, 91))
  const isLeft = i < 4.5
  // Far ones first, so that near ones stand before them.
  const deep = i < 1.5 ? 0.052 + 0.012 * i : i < 4.5 ? 0.095 + 0.036 * (i - 2) : i < 6.5 ? 0.06 + 0.02 * (i - 5) : 0.15 + 0.03 * (i - 7)
  const f = i < 0.5 ? 0.62 : i < 1.5 ? 0.88 : i < 2.5 ? 0.24 : i < 3.5 ? 0.66 : i < 4.5 ? 0.86 : i < 5.5 ? 1.7 : i < 6.5 ? 1.45 : i < 7.5 ? 0.2 : 0.72
  const slow = 9 * sin(time * 0.05 + own * 20)
  const wide = i > 4.5 && i < 6.5
  const x = wide ? c.x + (f - 1) * (c.y - c.x) + slow : mix((isLeft ? 0.24 * f : 0.76 + 0.24 * f) * size.x, isLeft ? r.x + f * (c.x - r.x) : c.y + f * (r.y - c.y), r.w) + slow
  const unit = size.y / 900 * CELL * (0.42 + deep * 5.2) * (i > 3.5 && i < 4.5 ? 0.62 : 1)
  const o = snap(vec2(x, (HORIZON - deep) * size.y))
  const way = own > 0.5 ? 1 : -1
  return { at: onto(vec2(o + corner(v, vec2(-22, -3), vec2(22, 22)) * unit)), a: vec4(o, unit, way), b: vec4(own, i, 0, 0) }
}, (p: Spot): vec4 => {
  const s = vec2((snap(p.point) - p.a.xy) / p.a.z)
  const own = p.b.x
  // By night they lie down, one after the other, and rest their heads.
  const lies = smoothstep(0.3 + 0.4 * own, 0.6 + 0.4 * own, turns().x) * hushAt(2.2 + own)
  const q = vec2(s.x * p.a.w, s.y + 4.6 * lies)
  const isCalf = p.b.y > 3.5 && p.b.y < 4.5
  // It eats for a while, then looks up and chews.
  const eats = max(smoothstep(-0.35, 0.05, sin(time * (0.16 + 0.1 * own) + own * 40)) * (1 - lies), 0.45 * lies)
  const nod = eats * (0.5 * sin(time * 2.6 + own * 9))
  const head = vec2(mix(14.6, 13.8, eats), mix(10.6, 3.6, eats) + nod)
  const hump = length(vec2((q.x - 4.5) / 8.6, (q.y - 11.2) / 7.2))
  const rump = length(vec2((q.x + 7) / 8.6, (q.y - 9.8) / 5.2))
  const neck = toLine(q, vec2(7, 11.5), head)
  const face = length(vec2((q.x - head.x) / 3.7, (q.y - head.y) / 4.2))
  const beard = q.y < head.y - 2 && q.y > head.y - 6.4 && abs(q.x - head.x + 1) < 1.8 - 0.25 * (head.y - 2 - q.y)
  const step = 0.6 * sin(time * 0.9 + own * 30)
  const legs = s.y > -0.6 && q.y < 8 && (abs(q.x + 12 - step) < 1.2 || abs(q.x + 8.4 + step) < 1.1 || abs(q.x - 3.6 - step) < 1.4 || abs(q.x - 7.4 + step) < 1.3)
  const tail = toLine(q, vec2(-15, 11.5), vec2(-17.4 + 1.6 * sin(time * 1.9 + own * 20), 6.4)) < 0.62
  const horn = toLine(q, vec2(head.x - 1.4, head.y + 3.2), vec2(head.x - 0.4, head.y + 6)) < 0.62
  const isFront = hump < 1 || neck < 3.6 || face < 1 || beard
  if (horn && !isCalf) {
    return afterDark(vec4(0.86, 0.72, 0.58, 1), 1.9, 0)
  }
  if (!(isFront || rump < 1 || legs || tail)) {
    const shade = length(vec2(q.x / 17, (s.y + 0.6) / 1.7))
    return afterDark(shade < 1 ? vec4(0.03, 0.02, 0.015, 0.5) : vec4(0), 1.9, 0)
  }
  const wool = noise(vec2(q * 0.75 + own * 30))
  const back = q.y > 10.8 + (hump < 1 ? 5 * (1 - sq((q.x - 4.5) / 8.6)) : 1.4) ? 1 : 0
  const coat = isCalf ? vec3(0.6, 0.34, 0.17) : hump < 1 || neck < 3.6 && face > 1 ? vec3(0.3, 0.17, 0.11) : face < 1 || beard ? vec3(0.12, 0.07, 0.06) : vec3(0.4, 0.23, 0.14)
  const isEye = length(vec2(q.x - head.x - 0.6, q.y - head.y - 0.8)) < 0.6
  return afterDark(vec4(isEye ? vec3(0.75, 0.55, 0.4) : legs && q.y < 5.5 ? vec3(0.08, 0.05, 0.05) : coat * (0.65 + 0.6 * wool) * (q.y < 6.5 ? 0.6 : 1) + vec3(0.6, 0.34, 0.16) * back * 0.7, 1), 1.9, 0)
})

// ---- wings --------------------------------------------------------------------------------------------------------

// Three kinds of birds in one draw: a flock that swirls and never leaves, geese in a wedge that pass, and those that a press
// startles out of the grass. A hundred and forty more rise when a limit is filled again. While the conversation is compacted
// they and the flock draw one great lying eight together.
const wings = shapes({ count: 4, instances: 240, draw: 'strip', into: PIX, cover: 0.36 }, (v: number, i: number) => {
  const t = time + clocks().y * 0.5
  const h1 = hash(vec2(i, 101))
  const h2 = hash(vec2(i, 103))
  const pulse = clocks()
  const way = pulse.w < 1.5 ? 1 : -1
  const isFlock = i < 40
  const isMany = i > 99.5
  const isGoose = i >= 40 && i < 55
  // The flock's heart wanders; each bird circles it on a path of its own, squeezed and stretched together.
  const go = vec2(size.x * (0.5 + 0.44 * sin(t * 0.043 + 1)), size.y * (0.6 + 0.035 * sin(t * 0.19)))
  const turn = t * (0.5 + 0.16 * h1) + h2 * 2 * PI
  const wide = 74 + 34 * sin(t * 0.31)
  const swirl = vec2(go + vec2(wide * (0.3 + h1) * cos(turn) + 22 * sin(t * 0.8 + h2 * 9), 26 * (0.4 + h2) * sin(turn + 0.6 * sin(t * 0.4)) + 0.22 * wide * cos(turn)))
  const n = i - 40
  const arm = floor((n + 1) / 2)
  const lead = mix(-60, size.x + 420, pulse.z / voyage())
  const goose = vec2((way > 0 ? lead - arm * 25 : size.x - lead + arm * 25), size.y * 0.6 + (mod(n, 2) > 0.5 ? arm * 9 : arm * -7) + 3 * sin(time * 0.9 + n))
  const who = floor((i - 55) / 12)
  const g = press(clamp(who, 0, 2))
  const up = vec2(g.xy + vec2((h1 - 0.5) * 300 * g.z + (h1 - 0.5) * 30, (60 + 150 * h2) * g.z + 26 * sq(g.z)))
  // The many burst out of the meadow and sweep away over the peaks.
  const age = turns().y - 2.2 - 1.1 * h1
  const from = vec2(size.x * (0.5 + 0.9 * (hash(vec2(i, 107)) - 0.5)), size.y * (0.1 + 0.2 * h2))
  const burst = vec2(from + vec2((120 + 190 * h1) * age + 24 * sin(age * 2 + h2 * 9), 150 * age - 6 * age * age + 20 * sin(age * 3 + h1 * 9)))
  const pull = isFlock || isMany ? smoothstep(0.35 * h1, 0.35 * h1 + 0.65, packing()) : 0
  const loop = h2 + time * (0.055 + 0.02 * h1)
  const ring = vec2(knot(loop) + 15 * vec2(sin(i * 2.4 + time), cos(i * 1.7 + time * 1.2)) * h1)
  const free = isFlock ? swirl : isMany ? (packing() > 0 ? swirl : burst) : isGoose ? goose : up
  let place = vec2(mix(free, ring, pull * pull * (3 - 2 * pull)))
  // Birds in the air give way to a pointer.
  for (const h of pointers) {
    const d = vec2(place - h.at)
    place = vec2(place + d / max(length(d), 1) * (isFlock || isMany || isGoose ? 64 : 0) * exp(-dot(d, d) / 7000) * smoothstep(0.6, 0, h.gone))
  }
  const at = snap(place)
  const isHidden = isFlock ? false : isMany ? packing() < 0.05 && (age < 0 || age > 5) : isGoose ? pulse.z > voyage() : who > 2.5 || g.z > 3.2
  const span = isGoose ? 7 : isFlock || isMany ? 2 + 1.4 * h2 : 4
  const beat = isGoose ? 5.2 : 9 + 3 * h1
  return { at: onto(vec2(at + corner(v, vec2(-18, -12), vec2(18, 12)))), a: vec4(at, span, sin(time * beat + h2 * 30)), b: vec4(isGoose ? way : 0, isFlock || isGoose ? 1 : isMany ? (packing() > 0 ? smoothstep(0, 0.5, packing()) : smoothstep(5, 3.5, age)) : smoothstep(3.2, 2.2, g.z), h2, 0), hide: isHidden }
}, (p: Spot): vec4 => {
  const q = vec2(floor((p.point - p.a.xy) / CELL + 0.5))
  const a = abs(q.x)
  const lift = p.a.w
  const isWing = a <= p.a.z && abs(q.y - floor(a * lift * 0.62 - (a > p.a.z * 0.6 ? 1 : 0) + 0.5)) < 0.6
  const isBody = p.b.x !== 0 && q.y === 0 && q.x * p.b.x > -3 && q.x * p.b.x < 5
  const on = isWing || isBody ? p.b.y : 0
  return vec4(vec3(0.06, 0.055, 0.1) * on, on)
})

// ---- the instruments: two flocks ----------------------------------------------------------------------------------

// An instrument's color now: gold breathes through it while Claude waits for an answer.
const hueOf = (side: number): vec3 => vec3(mix(moonlit(side, tone(side, levelOf(side))), vec3(1, 0.72, 0.26), asking() * (0.4 + 0.4 * sin(time * 2.4))))
// Each bird has its place in the formation. Those before the level are there, the next one is just catching up, and a faint
// speck keeps each place that is still free.
const flocks = shapes({ count: 4, instances: 30, draw: 'strip', into: PIX, cover: 0.12 }, (v: number, i: number) => {
  const side = i > 9.5 ? 1 : 0
  const n = i - side * 10
  const g = gauge(side > 0.5)
  const wide = g.y - g.x
  const high = min(size.y - g.z - 44, 132)
  const t = time + clocks().y * 0.6
  const here = clamp((levelOf(side) / (side > 0.5 ? 5 : 10)) - n, 0, 1)
  // The cranes' wedge: a leader, and behind it one arm up and one arm down.
  const arm = floor((n + 1) / 2)
  const wedge = vec2(wide - 26 - arm * (wide - 56) / 5, high * (0.52 + (mod(n, 2) > 0.5 ? 0.098 : -0.105) * arm))
  // The bluebirds' wave: two strands that wind around each other.
  const u = floor(n / 2) / 9
  const wave = vec2(12 + u * (wide - 40) + (mod(n, 2) > 0.5 ? 13 : 0), high * (0.5 + 0.27 * sin(u * 7.4 - 0.5 + 0.25 * sin(t * 0.3)) + (mod(n, 2) > 0.5 ? -0.15 : 0.15)))
  const lies = vec2(g.xz + (side > 0.5 ? wave : wedge) + vec2(4 * sin(t * 0.35 + side), 3 * sin(t * 0.7 + n * 1.3)))
  const late = here > 0 ? 1 - here : 0
  const at = snap(vec2(lies - vec2(20, 7) * late))
  const stir = stirAt(at)
  // Wings beat, then rest a while: the beat runs through the flock from its head to its end.
  const beat = sin(t * (side > 0.5 ? 9 : 4.6) - n * 0.55) * (side > 0.5 ? smoothstep(-1.1, -0.6, sin(t * 1.3 + n * 1.9)) : 1)
  return { at: onto(vec2(at + corner(v, vec2(-28, -22), vec2(28, 24)))), a: vec4(at, beat, here), b: vec4(hueOf(side) * (1 + 0.3 * stir + (side < 0.5 ? 0.7 * packing() * exp(-5 * fract(time * 0.6 - n * 0.1)) : 0)), side) }
}, (p: Spot): vec4 => {
  const q = vec2(floor((p.point - p.a.xy) / CELL + 0.5))
  const hue = p.b.rgb
  const beat = p.a.z
  if (p.a.w <= 0.001) {
    return q.x === 0 && q.y === 0 || abs(q.x) === 1 && q.y === 1 ? vec4(hue * 0.45 + 0.16, 0.9) : vec4(0)
  }
  const glow = 0.62 + 0.38 * p.a.w
  const pale = vec3(mix(hue, vec3(1, 0.97, 0.9), 0.55) * glow)
  const full = vec3(hue * glow)
  const deep = vec3(hue * 0.42 * glow)
  if (p.b.w < 0.5) {
    // A crane: neck stretched ahead, legs behind, long fingered wings, a red crown.
    if (q.y === 1 && q.x >= 9 && q.x < 11) {
      return vec4(vec3(0.95, 0.2, 0.16) * glow, 1)
    }
    // Two wings, broad at the shoulder and fingered at the end; the far one is a little darker and stands a little ahead.
    const high = abs(beat) < 0.16 ? 1.5 : 10.5 * beat
    const w = (q.y - 0.5) / high
    const near = abs(q.x - 0.5 + 7.5 * w * w) < 3.1 * (1 - w) + 0.9 && w >= 0 && w < 1
    const w2 = w * 1.14
    const other = abs(q.x - 3.2 + 3.6 * w2 * w2) < 2.4 * (1 - w2) + 0.7 && w2 >= 0 && w2 < 1
    const isGlide = abs(beat) < 0.16 && q.y === 1 && q.x > -8 && q.x < 3
    if (near || isGlide) {
      return vec4(w > 0.66 || q.x < -5 ? deep : q.x > 0.5 - 7.5 * w * w ? pale : full, 1)
    }
    if (other) {
      return vec4(w2 > 0.7 ? deep : full * 0.72, 1)
    }
    if (length(vec2(q.x / 4.6, (q.y + 0.1) / 1.9)) < 1) {
      return vec4(q.y > 0 ? pale : full, 1)
    }
    if (q.x >= 4 && q.x < 11 && q.y === 0) {
      return vec4(pale, 1)
    }
    return q.x >= 11 && q.x < 13 && q.y === 0 || q.x > -11 && q.x < -4 && q.y === -1 ? vec4(deep, 1) : vec4(0)
  }
  // A bluebird: a round head, a rust breast, a white belly, a forked tail, short quick wings.
  const tall = abs(beat) < 0.2 ? 2 : 9 * beat
  const w = (q.y - 0.5) / tall
  const lead = 1.2 - 4.4 * w * w
  if (w >= 0 && w < 1 && q.x < lead + 0.6 && q.x > lead - 4.2 * (1 - w) - 1) {
    return vec4(w > 0.62 ? deep : q.x > lead - 1 ? pale : full, 1)
  }
  const isHead = length(vec2(q.x - 4, q.y - 1)) < 1.8
  const isBody = length(vec2((q.x - 0.4) / 4.4, (q.y - 0.1) / 2.3)) < 1
  if (isHead || isBody) {
    return vec4(q.x === 5 && q.y === 1 ? vec3(0.08, 0.07, 0.12) : q.y < 0 ? (q.x > 0 ? vec3(0.86, 0.36, 0.17) : vec3(0.92, 0.86, 0.85)) * glow : full, 1)
  }
  const isTail = q.x > -9 && q.x < -3 && (q.y === 0 || q.x < -6 && q.y === 1)
  return isTail ? vec4(deep, 1) : q.x === 6 && q.y === 1 ? vec4(0.1, 0.09, 0.12, 1) : vec4(0)
})

// Fireflies: over all the meadow while a limit is used up, otherwise only round a pointer that is held over the grass.
const fireflies = shapes({ count: 1, instances: 110, draw: 'points', into: PIX, cover: 0.01 }, (v: number, i: number) => {
  const h1 = hash(vec2(i, 111))
  const h2 = hash(vec2(i, 113))
  const isGuest = i > 85.5
  const f = guest()
  const roam = vec2(size.x * h1 + 30 * sin(time * 0.4 + i) + 12 * sin(time * 1.1 + h2 * 20), size.y * (0.03 + 0.3 * h2) + 14 * sin(time * 0.6 + h1 * 30))
  const about = vec2(f.xy + vec2((24 + 62 * h1) * cos(time * (0.5 + h2) + i), (14 + 40 * h2) * sin(time * (0.6 + h1) + i * 2)))
  const blink = sq(0.5 + 0.5 * sin(time * (0.9 + h1) + i * 5))
  const on = isGuest ? f.z * smoothstep(HORIZON + 0.03, HORIZON - 0.03, f.y / size.y) : smoothstep(0.5 + 0.4 * h1, 0.6 + 0.4 * h1, turns().x) * hushAt(1.4 + h2)
  return { at: onto(snap(isGuest ? about : roam)), size: isGuest && h2 > 0.4 ? 3 : h2 > 0.25 ? 2 : 1, a: vec4(vec3(vec3(1, 1, 0.62) * (0.25 + 0.85 * blink) * on), (0.2 + 0.8 * blink) * on), hide: on < 0.02 }
}, (p: Spot): vec4 => p.a)

export default shader({ fps: 30, passes: [GLYPH, PAIRS, PULSE, FAR, PIX, barn, herd, wings, fireflies, flocks, instruments, PAINT, view] })
