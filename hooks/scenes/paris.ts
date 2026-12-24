// Paris. The hour between gold and blue, seen from the Pont de la Concorde down the Seine to the west: the Eiffel Tower over the
// zinc roofs of the left bank, the Pont Alexandre III with its lamps and its four gilded pylons, and on the right the glass roofs
// of the Grand Palais. The two instruments are balloons, which people first flew in here: five on each side, a fifth each.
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
  [7, 10, 20], [13, 19, 34], [22, 31, 52], [34, 48, 74], [50, 68, 99],
  [71, 92, 124], [98, 122, 151], [132, 153, 176], [172, 188, 203], [42, 35, 56],
  [64, 50, 76], [92, 69, 96], [124, 90, 114], [158, 115, 132], [192, 142, 150],
  [220, 170, 166], [240, 198, 184], [90, 74, 80], [124, 102, 96], [160, 132, 116],
  [196, 164, 138], [226, 198, 164], [244, 226, 196], [255, 248, 234], [42, 22, 12],
  [78, 42, 18], [124, 70, 26], [172, 106, 38], [216, 146, 58], [246, 185, 84],
  [255, 216, 132], [255, 236, 180], [28, 26, 28], [46, 42, 44], [69, 64, 68],
  [98, 92, 96], [134, 128, 132], [176, 170, 172], [12, 22, 20], [22, 38, 31],
  [36, 57, 43], [58, 82, 56], [92, 112, 72], [58, 16, 32], [110, 26, 52],
  [176, 44, 76], [232, 80, 108], [255, 138, 150], [255, 184, 188], [23, 48, 92],
  [44, 90, 152], [92, 148, 208], [122, 36, 22], [192, 69, 42], [240, 118, 74],
])
const COLORS = 55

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

const NIGHT = vec3(0.01, 0.017, 0.042)
const LOOP = 2
// How many windows the instruments may cover.
const INK = 0.18
const SHADE = 0.5
const SWAY = 0.5
const HORIZON = 0.3
// How long the lit boat takes past the window, in seconds, and how long the river then lies quiet.
const voyage = (): number => 46
const REST = 9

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

// Rose for the context, champagne for the hours. Both turn red as they run out.
const tone = (side: number, level: number): vec3 => {
  const calm = side > 0.5 ? vec3(1, 0.68, 0.22) : vec3(1, 0.36, 0.44)
  const warm = side > 0.5 ? vec3(1, 0.46, 0.14) : vec3(1, 0.5, 0.18)
  return vec3(mix(mix(calm, warm, smoothstep(66, 78, level)), vec3(1, 0.1, 0.09), smoothstep(82, 96, level)))
}
// The angle whose sine is x.
const arc = (x: number): number => atan(x, sqrt(max(1 - x * x, 0.0001)))
const step2 = (edge: number, x: number): number => (x > edge ? 1 : 0)
const artPixel = (): number => max(floor(size.y / 900 + 0.35), 1) * CELL
const scaleOf = (): number => size.y / CELL / 450

// ---- the tower's great hour -----------------------------------------------------------------------------------------

// Texel 0. x: seconds since somebody called it, 99 for long ago.
const SHOW: Buffer = buffer({ size: [1, 1], float: 32 }, (p: Pixel): vec4 => {
  const was = SHOW.at(vec2(0))
  let now = vec4(first ? 99 : min(was.x + dt, 99), 0, 0, 1)
  for (const f of pointers) {
    if (f.down > 0.5 && f.over < 0.5 && f.age <= 0) {
      now = vec4(0, 0, 0, 1)
    }
  }
  return now
})
const LAST = 14
const partyOf = (age: number): number => smoothstep(0, 0.6, age) * smoothstep(LAST, LAST - 2.5, age)

// ---- the city -------------------------------------------------------------------------------------------------------

// Where the tower stands, and the two ends of the bridge, in cells: the great things keep to the margins.
const towerAt = (): number => floor(mix(0.17 * size.x, column().x - 0.55 * (column().x - room().x), room().w) / CELL)
const westEnd = (): number => floor(towerAt() + 0.118 * size.y / CELL)
const eastEnd = (): number => floor(mix(0.8 * size.x, column().y + 0.024 * size.y, room().w) / CELL)
const TALL = 0.338
const FOOT = 0.332
// Half the tower's width at a height in meters, and half the gap between its legs.
const outer = (m: number): number =>
  m < 57 ? mix(62.5, 34, pow(max(m, 0) / 57, 0.85)) : m < 115 ? mix(34, 19, pow((m - 57) / 58, 0.8)) : m < 276 ? 4.6 + 14.4 * pow(1 - (m - 115) / 161, 1.75) : m < 302 ? 4 : 1.1
const inner = (m: number): number => (m < 57 ? mix(37, 16, m / 57) : m < 115 ? mix(16, 7, (m - 57) / 58) : max(7 * (1 - (m - 115) / 66), 0))
// The tower at a cell counted from the middle of its foot. x: what is there, 0 air, 1 lattice, 2 an edge, 3 a platform; y: meters.
const tower = (o: vec2): vec2 => {
  const unit = 330 / (TALL * size.y / CELL)
  const m = o.y * unit
  const x = abs(o.x) * unit
  if (m < 0 || m > 330 || x > 68) {
    return vec2(0, m)
  }
  if (m > 53 && m < 61 && x < 38 || m > 112 && m < 119 && x < 22.5 || m > 272 && m < 281 && x < 7.4) {
    return vec2(3, m)
  }
  const w = outer(m)
  if (x > w + 0.5 * unit) {
    return vec2(0, m)
  }
  if (m < 57) {
    const e = length(vec2(x / 37.5, m / 41))
    if (e < 1) {
      return vec2(0, m)
    }
    if (e < 1.11) {
      return vec2(2, m)
    }
    if (x < inner(m) && m < 47) {
      return vec2(0, m)
    }
  } else if (x < inner(m)) {
    return vec2(0, m)
  }
  if (x > w - unit || m > 57 && abs(x - inner(m)) < 0.7 * unit && m < 178) {
    return vec2(2, m)
  }
  const c = vec2(floor(o))
  return vec2(mod(c.x + c.y, 5) < 0.5 || mod(c.x - c.y + 500, 5) < 0.5 || mod(c.y, 9) < 0.5 ? 1.6 : 1, m)
}
const sky = (up: number, x: number): vec3 => {
  const glow = exp(-1 * sq((x + 0.05) / 0.75))
  const low = vec3(mix(vec3(0.42, 0.22, 0.2), vec3(1, 0.56, 0.3), glow))
  const rose = vec3(mix(vec3(0.21, 0.14, 0.2), vec3(0.58, 0.29, 0.29), glow))
  const a = vec3(mix(low, rose, smoothstep(0, 0.15, up)))
  const b = vec3(mix(a, vec3(0.1, 0.115, 0.2), smoothstep(0.1, 0.33, up)))
  const c = vec3(mix(b, vec3(0.036, 0.06, 0.125), smoothstep(0.28, 0.48, up)))
  return vec3(mix(c, vec3(0.012, 0.023, 0.06), smoothstep(0.42, 0.7, up)))
}
// Trees along a quay: 1 in x where a crown is, and its light in y.
const crowns = (cell: vec2, foot: number, high: number, wide: number, own: number): vec2 => {
  const i = floor(cell.x / wide)
  let best = vec2(0)
  for (let k = -1; k < 2; k++) {
    const h1 = hash(vec2(i + k, own))
    const x = (i + k + 0.5 + 0.35 * (h1 - 0.5)) * wide
    const r = wide * (0.62 + 0.16 * h1)
    const d = vec2(cell.x - x, (cell.y - foot - high * (0.72 + 0.28 * h1) + r * 0.8) * 1.05)
    const rough = 3 * (noise(vec2(cell * 0.34)) - 0.5) + 2 * (hash(vec2(cell * 1.3)) - 0.5)
    if (length(d) < r + rough || abs(d.x) < 1 && d.y < 0 && cell.y > foot) {
      best = vec2(1, (d.y * 0.9 - 0.35 * d.x) / r + 1.9 * (noise(vec2(cell * 0.42 + 7)) - 0.5))
    }
  }
  return best
}
// Behind the conversation it is later in the evening: the sky there turns from rose to dusk blue and violet, and keeps its clouds.
// It does so over a very long way to both sides and upward, so that no edge shows.
const evening = (at: vec2, c: vec3): vec3 => {
  const line = PULSE.at(vec2(1, 0))
  const reach = clamp(1.1 * (line.x - room().x), 240, 760)
  const share = line.z * smoothstep(line.x - 90 - reach, line.x - 50, at.x) * smoothstep(line.y + 90 + reach, line.y + 50, at.x) * smoothstep(0.98, 0.6, at.y / size.y)
  const light = max(dot(c, vec3(0.3, 0.59, 0.11)), 0.0001)
  const hue = vec3(mix(mix(vec3(0.76, 0.93, 2.03), vec3(1.2, 0.76, 1.75), smoothstep(0.05, 0.36, light)), c / light, 0.22))
  return vec3(mix(c, hue * light / (1 + light / 0.056), share))
}
// All that hardly moves: sky, city, bridge, and the parapet in front. Alpha: how much of the stars shows; 1 in the foreground.
const STAGE: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  const age = SHOW.at(vec2(0)).x
  if (!isDue(p.cell, p.point) && !(age < LAST + 1 && mod(frame + p.cell.y, 2) < 0.5)) {
    return STAGE.at(p.cell)
  }
  const H = size.y
  const S = scaleOf()
  const at = p.point
  const cell = vec2(floor(p.cell))
  const near = nearAt(at, 110)
  const party = partyOf(age)
  const base = floor(HORIZON * H / CELL)
  const y = cell.y - base
  const up = at.y / H - HORIZON
  // The lamps go out one by one with a used-up limit and come back from the bridge on.
  const mid = 0.5 * (westEnd() + eastEnd())
  const late = 1.2 + 1.7 * abs(cell.x - mid) * CELL / H
  const hush = hushAt(late)
  const on = 1 - 0.93 * hush
  const crest = crestAt(late)
  // The parapet of the bridge we stand on, and the pavement before it.
  const wall = floor(0.092 * H / CELL)
  if (cell.y < wall) {
    const lampL = exp(-1 * sq((cell.x - towerAt() + 44 * S) / 46 / S))
    const lampR = exp(-1 * sq((cell.x - eastEnd() - 104 * S) / 46 / S))
    const glow = (lampL + lampR) * on
    const down = wall - cell.y
    const isCap = down < 6 * S
    const foot = 30 * S
    let stone = vec3(0)
    if (down < foot) {
      const block = isCap ? 64 : 40
      const joint = mod(cell.x + (isCap ? 0 : 13), block * S)
      const grain = 0.8 + 0.4 * noise(vec2(cell * vec2(0.4, 0.8)))
      stone = vec3(vec3(0.21, 0.17, 0.18) * grain * (down < 1.5 ? 1.7 : isCap ? 1.15 : down < 8 * S ? 0.35 : 0.72) * (joint < 1 ? 0.5 : 1))
      // Balusters below the cap.
      const b = mod(cell.x, 9 * S) / S
      if (!isCap && down > 8 * S && down < 26 * S && mod(cell.x + 13, 40 * S) > 5 * S) {
        const t = (down / S - 8) / 18
        const w = 1.7 + 1.5 * sq(sin(t * 5.2 + 0.5))
        stone = vec3(abs(b - 4.5) < w ? stone * (b < 4.5 ? 1.5 : 1) : vec3(0.02, 0.025, 0.045))
      }
    } else {
      const row = floor((down - foot) / 4 / S)
      stone = vec3(vec3(0.11, 0.095, 0.115) * (0.7 + 0.5 * hash(vec2(floor((cell.x + 5 * mod(row, 2)) / 10 / S), row))) * (mod(down - foot, 4 * S) < 1 ? 0.55 : 1))
    }
    return keep(vec3(moonlight(vec3(stone * (1 + 0.4 * near)), hush) + stone * vec3(3.4, 2, 0.9) * glow), p.pixel, 1)
  }
  if (up < 0) {
    return vec4(0)
  }
  const x = (cell.x - towerAt()) * CELL / H
  let color = vec3(mix(sky(up, x), vec3(0.012, 0.022, 0.062) + vec3(0.075, 0.035, 0.075) * exp(-1 * up / 0.12), 0.9 * party))
  // Small clouds in rows, rose under and blue over, as they often come up from the sea in the evening.
  const w = vec2(x + 9 + time * 0.0022, up)
  const bend = 0.05 * noise(vec2(w.x * 3.1, w.y * 8 + 2)) + 0.02 * noise(vec2(w.x * 11 + 5, w.y * 25))
  const r1 = vec2(w.x + 1.7 * bend, w.y + bend)
  const r2 = vec2(r1.x + 0.004, r1.y - 0.013)
  const row1 = noise(vec2(r1.x * 2 + r1.y * 2.4, r1.y * 8 - r1.x * 0.7)) * 0.58 + noise(vec2(r1.x * 6.3 - r1.y * 7, r1.y * 21 + r1.x * 2.3)) * 0.29 + noise(vec2(r1.x * 17 + r1.y * 21, r1.y * 47 - r1.x * 6)) * 0.13
  const row2 = noise(vec2(r2.x * 2 + r2.y * 2.4, r2.y * 8 - r2.x * 0.7)) * 0.58 + noise(vec2(r2.x * 6.3 - r2.y * 7, r2.y * 21 + r2.x * 2.3)) * 0.29 + noise(vec2(r2.x * 17 + r2.y * 21, r2.y * 47 - r2.x * 6)) * 0.13
  const cloud = smoothstep(0.5, 0.66, row1) * smoothstep(0.08, 0.2, up) * smoothstep(0.68, 0.42, up)
  const lit = clamp((row1 - row2) * 7 + 0.42, 0, 1)
  const warm = exp(-1 * sq(x / 0.85))
  color = vec3(mix(color, mix(mix(vec3(0.085, 0.09, 0.16), mix(vec3(0.42, 0.22, 0.27), vec3(1, 0.5, 0.38), warm), lit), mix(vec3(0.016, 0.026, 0.06), vec3(0.075, 0.075, 0.15), lit), 0.92 * party), cloud * 0.8))
  color = vec3(moonlight(color, hush))
  let clear = 1 - cloud
  if (hush > 0) {
    const q = vec2((cell.x - eastEnd()) * CELL / H - 0.05, up - 0.35)
    const m = length(q)
    color = vec3(color + (m < 0.027 && length(vec2(q.x + 0.012, q.y - 0.007)) > 0.024 ? vec3(0.95, 0.93, 0.85) : vec3(0.05, 0.07, 0.12) * exp(-m / 0.07)) * hush)
  }

  let kind = 0
  // Far off behind the bridge the hill of Chaillot, blue in the haze.
  const hill = (11 + 9 * noise(vec2(cell.x / S * 0.022, 4)) + 3 * noise(vec2(cell.x / S * 0.11, 6))) * S
  if (y < hill) {
    color = vec3(moonlight(mix(vec3(0.15, 0.115, 0.16), vec3(0.4, 0.25, 0.22), 0.6 * warm * smoothstep(1, 0, y / hill)), hush))
    const own = hash(vec2(cell * vec2(1.3, 1.9)))
    color = vec3(own > 0.93 + 0.05 * hush ? vec3(1, 0.7, 0.36) * (0.3 + 0.6 * on) : color)
    kind = 1
  }
  color = vec3(mix(evening(at, color), color, hush))
  // The tower, lit from inside.
  const foot = floor(FOOT * H / CELL)
  const part = tower(vec2(cell.x - towerAt(), cell.y - foot))
  if (part.x > 0.5) {
    const g = 0.5 + 0.5 * exp(-1 * part.y / 70) + 0.18 * sin(part.y * 0.11) + 0.35 * near
    const gold = vec3(part.x > 2.5 ? vec3(1, 0.74, 0.34) * 1.05 : part.x > 1.8 ? vec3(1, 0.6, 0.2) * (0.55 + 0.45 * g) : part.x > 1.3 ? vec3(0.86, 0.44, 0.12) * (0.5 + 0.5 * g) : vec3(0.2, 0.085, 0.035) * (0.5 + 0.9 * g))
    color = vec3(mix(gold * (1 + 0.5 * crest), vec3(0.035, 0.035, 0.055), hush))
    kind = 5
  } else {
    // Its light in the haze.
    const q = vec2((cell.x - towerAt()) * CELL / H, (cell.y - foot) * CELL / H)
    color = vec3(color + vec3(0.3, 0.13, 0.045) * exp(-1 * abs(q.x) / (0.03 + 0.09 * smoothstep(0.34, 0, q.y))) * smoothstep(0.42, 0, q.y) * on * 0.6)
  }
  // The houses of the left bank: pale stone, tall windows, and over them the zinc roofs with their dormers and red chimney pots.
  const west = westEnd() - 8 * S
  for (let row = 0; row < 2; row++) {
    const wide = floor((row < 0.5 ? 31 : 26) * S)
    const cx = cell.x + row * 17
    const n = floor(cx / wide)
    const own = hash(vec2(n, 171 + row))
    const u = mod(cx, wide)
    const eave = floor((row < 0.5 ? 27 + 9 * own : 17 + 7 * own) * S)
    const roof = eave + floor((7 + 2 * own) * S)
    const slope = max(y - eave, 0) * 0.35
    const isIn = cell.x < west - 14 * row * S || row > 0.5 && cell.x < west
    if (isIn && y >= 0 && y < roof && u > slope && u < wide - slope - 1) {
      const cu = floor(u / S)
      const cy = floor(y / S)
      const isRoof = y >= eave
      const pane = mod(cu, 4)
      const storey = mod(cy, 6)
      const isPane = isRoof ? pane > 0.5 && pane < 2.5 && cy - floor(eave / S) > 0.5 && cy - floor(eave / S) < 4 && mod(floor(cu / 4), 2) > 0.5 : pane > 0.5 && pane < 2.5 && storey > 0.5 && storey < 4.5
      const lamp = hash(vec2(floor(cu / 4) + n * 9, floor(cy / 6) + row * 30))
      const isLit = lamp > 0.52 && (hush < 0.5 || lamp > 0.985)
      const face = vec3(isRoof ? vec3(0.16, 0.2, 0.29) * (cy === floor(roof / S) - 1 ? 1.7 : mod(cu, 4) < 0.5 ? 1.25 : 1) : vec3(0.4, 0.28, 0.24) * (storey > 4.5 ? 0.7 : 1) * (0.75 + 0.4 * own))
      color = vec3(isPane ? (isLit ? vec3(1, 0.68, 0.3) * (0.65 + 0.4 * lamp) : vec3(0.06, 0.07, 0.11)) : moonlight(vec3(face * (1 - 0.35 * party)), hush))
      color = vec3(color * (row < 0.5 ? 0.82 : 1) + (row < 0.5 ? vec3(0.03, 0.018, 0.022) : vec3(0)))
      kind = 2
    } else if (isIn && y >= roof && y < roof + 6 * S && mod(floor(u / S), 13) > 7.5 && mod(floor(u / S), 13) < 11.5) {
      const t = floor((y - roof) / S)
      if (t < 4 || mod(floor(u / S), 2) < 0.5) {
        color = vec3(moonlight(vec3(t < 4 ? vec3(0.26, 0.17, 0.15) : vec3(0.62, 0.2, 0.09)), hush))
        kind = 2
      }
    }
  }
  // A spire among them, a little to the right of the tower.
  const sp = vec2(cell.x - westEnd() + 21 * S, y)
  if (abs(sp.x) < 3.6 * S && y < 40 * S || y >= 40 * S && y < 72 * S && abs(sp.x) < 3.4 * S * (1 - (y - 40 * S) / 32 / S) + 0.5) {
    const isPane = abs(sp.x) < 1.2 * S && y > 29 * S && y < 36 * S
    color = vec3(isPane ? vec3(1, 0.7, 0.32) * on : moonlight(vec3(sp.x < 0 ? vec3(0.38, 0.27, 0.25) : vec3(0.19, 0.15, 0.18)), hush))
    kind = 2
  }
  // The Grand Palais: a long vault of iron and glass with a dome in its middle, glowing from inside like a lantern.
  const px1 = (cell.x - eastEnd() - 79 * S) / S
  const py1 = (y - 34 * S) / S
  const vault = 21 * sqrt(max(1 - sq(max(abs(px1) - 60, 0) / 20), 0))
  const dome = abs(px1) < 29 ? 17 + 27 * pow(max(1 - sq(px1 / 29), 0), 0.6) : 0
  const top = max(vault, dome)
  if (cell.x > eastEnd() + 6 * S && py1 < top && abs(px1) < 80 && y > 0) {
    const isDome = dome >= vault && abs(px1) < 28.5
    if (py1 < 0) {
      const col = mod(floor(px1 + 200), 8)
      color = vec3(moonlight(col < 1.5 ? vec3(0.62, 0.46, 0.36) : col < 3 || col > 6 ? vec3(0.28, 0.2, 0.18) : vec3(0.05, 0.05, 0.075), hush) + (col >= 3 && col <= 6 ? vec3(0.9, 0.52, 0.2) * 0.6 * on : vec3(0)))
    } else {
      const bend = isDome ? arc(clamp(px1 / 29.5 / max(sqrt(max(1 - sq(max(py1 - 17, 0) / 28), 0.01)), 0.1), -1, 1)) * 13 : px1
      const isRib = fract(bend / 4 + 50) < 0.27 || fract(py1 / 7) < 0.14 || top - py1 < 1.4
      const heat = (0.55 + 0.45 * smoothstep(40, 0, py1)) * (0.75 + 0.35 * noise(vec2(floor(bend / 4), floor(py1 / 7) + 3)))
      color = vec3(isRib ? moonlight(vec3(0.2, 0.27, 0.27), hush) : mix(vec3(0.05, 0.07, 0.12), vec3(1, 0.54, 0.2) * heat * (0.92 + 0.8 * crest + 0.5 * near + 0.35 * party), max(on, 0.04)))
    }
    kind = 3
  }
  const mast = vec2(floor(px1), floor(py1 - 44))
  if (mast.x === 0 && mast.y >= 0 && mast.y < 15) {
    color = vec3(0.3, 0.28, 0.3)
    kind = 3
  }
  if (mast.x > 0 && mast.x < 10 && mast.y - 9 - floor(1.2 * sin(mast.x * 0.7 - time * 2.4)) >= 0 && mast.y - 9 - floor(1.2 * sin(mast.x * 0.7 - time * 2.4)) < 6) {
    color = vec3(moonlight(mast.x < 3.5 ? vec3(0.05, 0.14, 0.45) : mast.x < 6.5 ? vec3(0.85, 0.8, 0.76) : vec3(0.75, 0.08, 0.1), hush))
    kind = 3
  }
  // Quay walls with lamps on both sides, and trees over them.
  const isEast = cell.x > eastEnd()
  const isWest = cell.x < westEnd()
  if (isEast || isWest) {
    const high = (isEast ? 11 : 8) * S
    const t = isEast ? crowns(vec2(cell / S), (base + 9 * S) / S, 33, 21, 31) : crowns(vec2(cell / S), (base + 7 * S) / S, 14, 11, 37)
    if (t.x > 0.5 && y > high - 1) {
      const leaf = t.y
      color = vec3(moonlight(vec3(vec3(isEast ? (leaf > 0.75 ? vec3(0.5, 0.24, 0.12) : leaf > 0.2 ? vec3(0.1, 0.095, 0.05) : leaf > -0.35 ? vec3(0.032, 0.052, 0.04) : vec3(0.013, 0.021, 0.028)) : (leaf > 0.7 ? vec3(0.27, 0.16, 0.09) : leaf > 0.1 ? vec3(0.065, 0.07, 0.05) : vec3(0.02, 0.03, 0.034))) * (1 - 0.4 * party)), hush))
      kind = 4
    }
    if (y < high) {
      const wide = 26 * S
      const g = mod(cell.x, wide) - 0.5 * wide
      const pool = exp(-1 * sq(g / 6 / S)) * exp(-1 * (high - y) / 7 / S)
      color = vec3(moonlight(vec3(vec3(0.17, 0.125, 0.14) * (mod(y, 4 * S) < 1 ? 0.75 : 1) * (y > high - 2 ? 1.5 : 1)), hush) + vec3(0.75, 0.36, 0.11) * pool * on)
      kind = 4
    }
    const g = mod(cell.x, 26 * S) - floor(13 * S)
    if (y >= high && y < high + 9 * S && (g === 0 || y > high + 6 * S && abs(g) < 1.5 * S)) {
      color = vec3(y > high + 6 * S ? mix(vec3(0.12, 0.12, 0.16), vec3(1.25, 0.95, 0.55), on) : vec3(0.05, 0.05, 0.07))
      kind = 4
    }
  }
  // The Pont Alexandre III: one flat arch of steel with garlands, a balustrade, and lamps with their arms full of light.
  const e = (cell.x - mid) / (0.5 * (eastEnd() - westEnd()))
  if (abs(e) < 1) {
    const bow = 1 - e * e
    const low = floor((2 + 17 * bow) * S)
    const high = floor((22 + 5 * bow) * S)
    const u = floor((cell.x - mid) / S)
    if (y >= low && y < high + 4 * S) {
      const t = (y - low) / S
      const isRim = t < 2.5
      const isRail = y >= high
      const isPost = mod(u, 7) < 1
      const swag = abs((high - y) / S - 2.6 - 1.6 * sq(mod(u, 14) / 7 - 1) * -1 - 1.6)
      color = vec3(isRail ? (y > high + 3 * S - 1 ? vec3(0.5, 0.38, 0.36) : mod(u, 2) < 0.5 ? vec3(0.24, 0.19, 0.24) : vec3(0.035, 0.035, 0.07)) : isRim ? vec3(0.2, 0.21, 0.32) * (t < 1 ? 0.6 : 1.2) : swag < 0.8 ? vec3(0.95, 0.62, 0.22) : isPost ? vec3(0.13, 0.13, 0.21) : vec3(0.026, 0.028, 0.06))
      // The gilded shield in the middle.
      if (abs(u) < 7 && abs(t - 5) < 5 - 0.4 * abs(u)) {
        color = vec3(vec3(1, 0.68, 0.24) * (0.6 + 0.5 * hash(vec2(u, floor(t)))))
      }
      color = vec3(moonlight(vec3(color * (1 - 0.3 * party)), hush) + vec3(0.5, 0.28, 0.1) * exp(-1 * abs((high + 5 * S - y) / 9 / S)) * exp(-1 * sq((mod(u + 200, 32) - 16) / 7)) * on)
      kind = 6
    }
    const g = mod(u + 208, 32) - 16
    const hy = floor((y - high) / S) - 4
    if (hy >= 0 && hy < 24 && abs(u - g) < (eastEnd() - westEnd()) / 2 / S - 12) {
      const isLamp = hy > 8 && hy < 12 && abs(abs(g) - 4) < 1.5 || hy > 11 && hy < 15 && abs(g) < 1.5
      if (isLamp) {
        color = vec3(mix(vec3(0.16, 0.17, 0.22), vec3(1.3, 1.02, 0.62), on))
        kind = 6
      } else if (g === 0 && hy < 9 || hy === 8 && abs(g) < 5) {
        color = vec3(0.09, 0.075, 0.08)
        kind = 6
      } else {
        color = vec3(color + vec3(0.42, 0.23, 0.09) * exp(-1 * length(vec2(g, hy - 11)) / 5) * smoothstep(15, 0, length(vec2(g, hy - 11))) * on)
      }
    }
  }
  // Its four pylons, each with a winged horse of gold.
  for (let k = 0; k < 4; k++) {
    const cx = k < 0.5 ? westEnd() - 2 * S : k < 1.5 ? westEnd() - 17 * S : k < 2.5 ? eastEnd() + 4 * S : eastEnd() + 21 * S
    const far1 = k === 1 || k === 3 ? 1 : 0.9
    const o = vec2(floor((cell.x - cx) / S / far1), floor((y - 20 * S) / S / far1))
    if (abs(o.x) < 6.5 && o.y > -20 && o.y < 68) {
      const isBody = o.y < 41 && (abs(o.x) < 4.5 || o.y < 5 || o.y > 36)
      const col = abs(abs(o.x) - 3) < 0.6
      const s = k < 1.5 ? 1 : -1
      const q = vec2(o.x * s, o.y - 42)
      // Horse, wing and the figure that holds it.
      const body = min(min(toLine(q, vec2(-3, 6), vec2(2, 8)) - 1.7, toLine(q, vec2(2, 8), vec2(4, 13)) - 1.1), min(toLine(q, vec2(4, 13), vec2(5.8, 12)) - 0.8, min(toLine(q, vec2(-3, 6), vec2(-3.4, 0)) - 0.7, min(toLine(q, vec2(2, 7), vec2(5, 4)) - 0.6, toLine(q, vec2(-4, 6), vec2(-6, 3)) - 0.6))))
      const wing = min(toLine(q, vec2(0, 9), vec2(-4, 18)) - 1.2, min(toLine(q, vec2(0, 9), vec2(-1.5, 19)) - 0.9, toLine(q, vec2(1, 0), vec2(1, 5)) - 0.9))
      if (isBody) {
        color = vec3(moonlight(vec3(o.y > 36 && o.y < 39 ? vec3(0.85, 0.55, 0.22) : col ? vec3(0.72, 0.52, 0.4) : o.x > 0 ? vec3(0.26, 0.19, 0.2) : vec3(0.44, 0.31, 0.27)), hush) + vec3(0.5, 0.28, 0.12) * exp(-1 * o.y / 9) * on * 0.8)
        kind = 6
      } else if (body < 0 || wing < 0) {
        const shine = noise(vec2(o * 0.7))
        color = vec3(mix(vec3(0.62, 0.34, 0.08), vec3(1.2, 0.86, 0.36), smoothstep(0.3, 0.7, shine + 0.25 * (wing < 0 ? 1 : 0))) * (0.35 + 0.65 * on))
        kind = 6
      }
    }
  }
  if (kind > 0.5) {
    clear = 0
    color = vec3(color * (1 + 0.45 * near * (kind > 4.5 ? 0.4 : 1)))
  }
  return keep(color, p.pixel, clear)
})
// The tower's top, in points.
const crown = (): vec2 => vec2((towerAt() + 0.5) * CELL, (FOOT + 0.962 * TALL) * size.y)
// The two beams that turn in the tower's top, as light at a place: they sweep out low over the roofs, fade as they turn
// towards us, and come round. They stay under the words beside the tower.
const beams = (at: vec2, more: number): number => {
  const o = vec2(at - crown())
  const a = time * 0.42
  let sum = 0
  for (let k = 0; k < 2; k++) {
    const turn = a + k * PI
    const dir = vec2(cos(turn), 0.018 + 0.05 * sin(turn))
    const long = length(dir)
    const n = vec2(dir / long)
    const along = dot(o, n) / size.y
    const side = abs(o.x * n.y - o.y * n.x) / size.y
    if (along > 0) {
      const wide = 0.0022 + 0.05 * along
      sum = sum + smoothstep(1, 0.25, side / wide) * exp(-1 * along / (0.12 + 0.75 * long)) * (0.5 + 0.8 * sq(sin(turn) * 0.5 - 0.5)) * smoothstep(0.2, 0.6, abs(cos(turn)))
    }
  }
  return sum * more
}
const PIX: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  const H = size.y
  const at = p.point
  const cell = vec2(floor(p.cell))
  const near = nearAt(at, 110)
  const age = SHOW.at(vec2(0)).x
  const party = partyOf(age)
  const down = HORIZON - p.uv.y
  const stage = STAGE.at(p.cell)
  let color = vec3(stage.rgb * stage.rgb * 2)
  const hush = hushAt(1.8)
  if (cell.y < floor(0.092 * H / CELL)) {
    return vec4(develop(color, p.uv), 1)
  }
  if (down <= 0) {
    const dark = max(max(hush, near), 0.6 * party)
    const star = hash(vec2(cell * vec2(1.3, 0.7)))
    color = vec3(color + vec3(0.85, 0.9, 1) * (star > 0.9993 - 0.0026 * dark ? 0.55 + dark : 0) * smoothstep(0.3 - 0.2 * hush, 0.62 - 0.3 * dark, -1 * down) * (0.28 + 0.25 * sin(time * 0.9 + star * 90000)) * stage.w)
    const beam = beams(at, (0.3 + 0.7 * party) * (1 - 0.96 * hush))
    color = vec3(color + vec3(0.62, 0.66, 0.78) * beam * (0.12 + 0.43 * smoothstep(0, 0.3, stage.w)))
    const tip = length(vec2(at - crown())) / CELL
    color = vec3(color + vec3(1, 0.9, 0.7) * (exp(-1 * tip / 2) + 0.25 * exp(-1 * tip / 9)) * (0.5 + 0.7 * party) * (1 - 0.9 * hush))
  } else {
    // The Seine: slow, with short soft waves; the lamps stand in it as long trembling strokes.
    const deep = 1 / (down * 8 + 0.14)
    const f = vec2((p.uv.x - 0.5) * size.x / H * deep * 8, deep * 7 + time * 0.12)
    const wave = vec2(noise(vec2(f * vec2(1.2, 4))) - 0.5, noise(vec2(f * vec2(2.6, 9) + 7)) - 0.5)
    const chop = wave.x + wave.y
    const x = p.uv.x + wave.x * 0.01 * smoothstep(0, 0.1, down)
    const from = HORIZON + down * 1.75 + wave.y * 0.1 * smoothstep(0, 0.08, down)
    const long = 0.05 * smoothstep(0, 0.14, down)
    const a = STAGE.sample(vec2(x, from), 0)
    const b = STAGE.sample(vec2(x, from + 0.5 * long), 0)
    const c = STAGE.sample(vec2(x, max(from - 0.5 * long, HORIZON + 0.004)), 0)
    const d = STAGE.sample(vec2(x, from + long), 0)
    const sum = vec3((a.rgb * a.rgb + b.rgb * b.rgb + c.rgb * c.rgb + d.rgb * d.rgb) * 0.5)
    color = vec3(sum * mix(vec3(0.98, 0.92, 0.95), vec3(0.6, 0.62, 0.74), smoothstep(0, 0.2, down)) * max(0.85 + 1.15 * chop, 0.45) + vec3(0.006, 0.01, 0.022))
    const glint = smoothstep(0.3, 0.5, chop) * exp(-1 * down * 7)
    color = vec3(color + vec3(1, 0.62, 0.45) * glint * 0.2 * (1 - 0.8 * hush) + vec3(1, 0.85, 0.65) * near * smoothstep(0.1, 0.5, chop) * 0.5)
    // While the tower sparkles the river under it does too.
    const col = exp(-1 * sq((at.x / CELL - towerAt()) / (9 + 70 * down) / scaleOf()))
    const seed = hash(vec2(cell.x, floor(cell.y / 2)))
    color = vec3(color + vec3(1, 0.93, 0.74) * col * party * step2(0.93, seed) * pow(0.5 + 0.5 * sin(time * 4.4 + seed * 900), 6) * 1.3)
    color = vec3(color * smoothstep(-0.02, 0.004, down))
  }
  return vec4(develop(max(color, vec3(0)), p.uv), 1)
})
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

// Thousands of lamps on the tower's edges, each flaring for itself for a moment, never two at once in step.
const sparks = shapes({ count: 1, instances: 300, draw: 'points', into: PIX, cover: 0.04, blend: 'add' }, (v: number, i: number) => {
  const age = SHOW.at(vec2(0)).x
  // Each lamp takes a new place after every flare.
  const rate = 0.78
  const beat = time * rate + hash(vec2(i, 211))
  const turn = floor(beat)
  const f = fract(beat)
  const h1 = hash(vec2(i, turn * 0.37 + 3))
  const h2 = hash(vec2(i + 700, turn * 0.53 + 5))
  // Few enough everywhere that the iron stays visible between them, none before the roofs at the feet.
  const m = 50 + 268 * h1
  const w = mix(min(inner(m) + 1, outer(m)), outer(m), h2)
  const s = hash(vec2(i, turn + 9)) > 0.5 ? 1 : -1
  const unit = TALL * size.y / 330
  const at = vec2((towerAt() + 0.5) * CELL + s * w * unit, FOOT * size.y + m * unit)
  const power = smoothstep(0, 0.07, f) * smoothstep(0.3, 0.1, f) * smoothstep(0, 0.12, age) * smoothstep(LAST, LAST - 2.5, age) * step2(m / 330 - 0.02, 0.2 + smoothstep(-0.2, 0.75, age))
  return { at: onto(snap(at)), size: hash(vec2(i, 213)) > 0.86 && m > 110 ? 10 : 5, a: vec4(vec3(1, 0.95, 0.8) * power, 1), hide: power < 0.02 }
}, (p: Spot): vec4 => {
  const d = vec2(abs(p.coord - 0.5) * 10)
  const cross = d.x < 1 && d.y < 1 ? 1.5 : d.x < 1 || d.y < 1 ? 0.75 : 0.1
  return vec4(p.a.rgb * cross, 0)
})

// ---- on the river ---------------------------------------------------------------------------------------------------

// The long glass boat, and two barges people live on, moored on the right.
const boatOf = (at0: vec2, a0: vec4, b0: vec4): vec4 => {
  const c = vec2(floor((at0 - a0.xy) / a0.z))
  const isWet = c.y < 0
  const y = isWet ? -1 - c.y : c.y
  const x = c.x * b0.x + (isWet ? floor(1.6 * sin(c.y * 1.1 + time * 1.7)) : 0)
  const fade = isWet ? 0.5 - 0.02 * y : 1
  const off = hushAt(1.9)
  const on = 1 - 0.9 * off
  if (a0.w > 1.5) {
    const isHull = y < 4 && x > -56 + y * 0.7 && x < 50 + y * 2.4
    const glass = 11 - 5 * sq(max(abs(x + 4) - 32, 0) / 17)
    const isGlass = y >= 4 && y < glass && x > -52 && x < 46
    const isRoof = y >= glass - 1 && y < glass + 0.5 && isGlass
    const isDeck = y >= 11 && y < 14 && x > -34 && x < 12 && (y === 13 || mod(x + 60, 4) < 0.5)
    const isFolk = y >= 11 && y < 15 && x > -33 && x < 11 && hash(vec2(floor(x / 2), 5)) > 0.55
    const isLamp = y > 1.5 && y < 3.5 && mod(x + 60, 12) < 1.5 && isHull
    if (isHull || isGlass || isDeck || isFolk) {
      const paint = vec3(isLamp ? vec3(1.2, 1, 0.7) : isHull ? (y > 2.5 ? vec3(0.75, 0.6, 0.5) : vec3(0.1, 0.11, 0.17)) : isRoof ? vec3(0.8, 0.68, 0.6) : isGlass ? (mod(x + 60, 6) < 0.5 ? vec3(0.3, 0.2, 0.16) : vec3(1, 0.7, 0.36) * (0.62 + 0.4 * hash(vec2(floor(x / 6), 7)) - (y < 6.5 && hash(vec2(floor(x / 2), 9)) > 0.5 ? 0.38 : 0))) : isFolk && !isDeck ? vec3(0.09, 0.07, 0.1) : vec3(0.3, 0.26, 0.28))
      return vec4(paint * fade * (0.25 + 0.75 * on), isWet ? 0.62 : 1)
    }
    // Its floodlights run along the water.
    const far = max(abs(x) - 44, 0) / 16 + abs(y - 3) / 7
    return vec4(vec3(0.5, 0.34, 0.2) * exp(-1 * far * 1.4) * 0.34 * on, 0)
  }
  const s = a0.w < 0.5 ? 0.8 : 1
  const isHull = y < 5 * s && abs(x) < 25 * s + y * 0.8
  const isCabin = y >= 5 * s && y < 10 * s && x > -17 * s && x < 12 * s
  const isTop = y >= 10 * s && y < 13 * s && x > -14 * s && x < -5 * s
  const isPot = y >= 10 * s && y < 13 * s && x > 0 && x < 9 * s && hash(vec2(x, y)) > 0.35
  const isPane = isCabin && mod(x + 60, 5) > 1.5 && y > 6 * s && y < 9 * s
  if (isHull || isCabin || isTop || isPot) {
    const paint = vec3(isPane ? vec3(1, 0.7, 0.34) * (0.4 + 0.6 * on) : isPot ? (hash(vec2(x, y + 3)) > 0.6 ? vec3(0.8, 0.2, 0.26) : vec3(0.08, 0.16, 0.1)) : isHull ? (y > 5 * s - 1.5 ? vec3(0.66, 0.5, 0.42) : a0.w < 0.5 ? vec3(0.09, 0.17, 0.26) : vec3(0.3, 0.07, 0.1)) : isTop ? vec3(0.5, 0.36, 0.3) : vec3(0.42, 0.3, 0.27))
    return vec4(moonlight(vec3(paint), isPane ? 0 : off) * fade, isWet ? 0.55 : 1)
  }
  return vec4(0)
}

// ---- on our bridge --------------------------------------------------------------------------------------------------

// Two street lamps, a bicycle that leans on the parapet with flowers in its basket, and a cat that watches the river.
const nearOf = (at0: vec2, a0: vec4, b0: vec4): vec4 => {
  const q = vec2(floor((at0 - a0.xy) / a0.z))
  const off = hushAt(0.7 + a0.w)
  const on = 1 - 0.94 * off
  if (a0.w < 1.5) {
    // Cast iron, ringed and fluted, with a crown and a lantern of four panes.
    const y = q.y
    const x = abs(q.x)
    const isFoot = y < 14 && x < 5 - floor(y / 4)
    const isPole = y >= 14 && y < 88 && x < (y < 40 ? 1.6 : 1.1) || (y > 38 && y < 42 || y > 84 && y < 88) && x < 3.2 || y > 78 && y < 80 && x < 6
    const g = y - 88
    const isGlass = g >= 0 && g < 15 && x < 4.2 + g * 0.2
    const isCap = g >= 15 && g < 21 && x < 8.5 - (g - 15) * 1.5 || g >= 21 && g < 24 && x < 0.6
    const isBar = isGlass && (x > 3.2 + g * 0.2 || q.x === 0 && g > 11 || g < 1)
    if (isGlass && !isBar) {
      const flame = exp(-1 * length(vec2(q.x, (g - 6) * 0.7)) / 3)
      return vec4(mix(vec3(0.1, 0.12, 0.17), vec3(1, 0.72, 0.36) * 0.9 + vec3(0.5, 0.42, 0.3) * flame, on), 1)
    }
    if (isFoot || isPole || isCap || isBar) {
      return vec4(moonlight(q.x < -0.5 ? vec3(0.15, 0.13, 0.15) : vec3(0.045, 0.045, 0.06), off) + vec3(0.3, 0.17, 0.07) * exp(-1 * abs(y - 88) / 9) * on * (q.x < 0 ? 1 : 0.4), 1)
    }
    return vec4(vec3(0.62, 0.36, 0.15) * exp(-1 * length(vec2(q.x, g - 7)) / 6.5) * on * smoothstep(22, 14, x), 0)
  }
  if (a0.w < 2.5) {
    const r1 = length(vec2(q.x + 16, q.y - 12))
    const r2 = length(vec2(q.x - 17, q.y - 12))
    const tire = min(abs(r1 - 11.5), abs(r2 - 11.5))
    const spoke = min(r1, r2) < 11 ? min(abs(sin(atan(q.y - 12, q.x + (q.x < 0 ? 16 : -17)) * 4)) * min(r1, r2), 9) : 9
    const crank = vec2(-3, 11)
    const seat = vec2(-7, 28)
    const head1 = vec2(12, 27)
    const tubes = min(min(toLine(q, crank, seat), toLine(q, crank, head1)), min(min(toLine(q, vec2(-16, 12), crank), toLine(q, vec2(-16, 12), vec2(-6, 24))), min(toLine(q, vec2(-6, 23), vec2(12, 24)) + (q.x > -6 ? 0.2 : 0), toLine(q, vec2(17, 12), vec2(12, 30)))))
    const bar = min(toLine(q, vec2(12, 30), vec2(11, 33)), toLine(q, vec2(11, 33), vec2(6, 34)))
    const saddle = toLine(q, vec2(-11, 30), vec2(-4, 30))
    const isBasket = q.x > 13 && q.x < 25 && q.y > 23 && q.y < 32
    const bloom = q.x > 12 && q.x < 26 && q.y >= 32 && q.y < 38 - abs(q.x - 19) * 0.45
    const loaf = toLine(q, vec2(23, 30), vec2(28, 42))
    if (loaf < 1.5 && q.y > 31) {
      return vec4(moonlight(mod(q.y, 3) < 0.5 ? vec3(1, 0.76, 0.42) : vec3(0.72, 0.4, 0.15), off), 1)
    }
    if (bloom) {
      const h1 = hash(vec2(floor(q.x / 2), floor(q.y / 2)))
      return vec4(moonlight(vec3(h1 > 0.62 ? vec3(1, 0.42, 0.52) : h1 > 0.4 ? vec3(1, 0.86, 0.74) : vec3(0.1, 0.2, 0.1)), off), 1)
    }
    if (isBasket) {
      return vec4(moonlight(vec3(mod(q.x + q.y, 3) < 1 ? vec3(0.24, 0.12, 0.05) : vec3(0.62, 0.38, 0.17)), off), 1)
    }
    if (saddle < 1.3) {
      return vec4(moonlight(vec3(0.36, 0.17, 0.08), off), 1)
    }
    if (tubes < 0.9 || bar < 0.7) {
      return vec4(moonlight(vec3(bar < 0.7 ? vec3(0.7, 0.66, 0.68) : vec3(0.42, 0.72, 0.68)), off), 1)
    }
    if (tire < 0.8) {
      return vec4(moonlight(vec3(0.028, 0.026, 0.034), off), 1)
    }
    return spoke < 0.5 ? vec4(moonlight(vec3(0.34, 0.32, 0.36), off) * 0.7, 0.7) : vec4(0)
  }
  // The cat: back to us, ears that turn, a tail that hangs down the wall and swings.
  const look1 = vec2(b0.xy - a0.xy)
  const side = b0.z > 0.05 ? clamp(look1.x / 200, -1, 1) : sin(time * 0.21) > 0.6 ? 1 : sin(time * 0.17) < -0.7 ? -1 : 0
  const h = vec2(q.x - floor(1.6 * side + 0.5), q.y - 16)
  const body = length(vec2(q.x * 1.12, (q.y - 6) * 0.72))
  const isHead = length(vec2(h.x, h.y * 1.15)) < 4.6
  const isEar = h.y >= 3 && h.y < 8 && abs(abs(h.x) - 3) < 1.6 - (h.y - 3) * 0.32
  const swing = 2.4 * sin(time * 1.1) * smoothstep(0, -11, q.y)
  const tail = q.y < 2 && q.y > -12 ? abs(q.x - 5 - swing - 1.2 * sin(q.y * 0.32)) : 9
  if (isHead || isEar || body < 6.4 && q.y >= 0 || tail < 1.2) {
    const rim = q.x < (isHead || isEar ? -2 + 1.6 * side : -4) ? 1 : 0
    const eye = isHead && abs(side) > 0.5 && h.y === 0 && (h.x === 2 * sign(side) || h.x === 4 * sign(side))
    return vec4(eye ? vec3(0.95, 0.9, 0.36) : moonlight(vec3(rim > 0.5 ? vec3(0.62, 0.34, 0.2) : mod(q.y + floor(abs(q.x) * 0.4), 4) < 1 ? vec3(0.1, 0.075, 0.075) : vec3(0.045, 0.036, 0.045)), off), 1)
  }
  return vec4(0)
}

// ---- the balloons ---------------------------------------------------------------------------------------------------

const hueOf = (side: number): vec3 => vec3(mix(moonlit(side, tone(side, levelOf(side))), vec3(1, 0.72, 0.26), asking() * (0.4 + 0.4 * sin(time * 2.4))))
// A balloon in units of its radius of 15, its middle at 0. fill: how far light has risen in it, 0 to 1. kind picks its dress.
const balloon = (q: vec2, fill: number, kind: number, hue: vec3, burn: number): vec4 => {
  const wide = q.y > -2 ? 15 * sqrt(max(1 - sq((q.y + 2) / 17), 0)) : 15 - 10.6 * pow(clamp((-2 - q.y) / 17, 0, 1), 1.45)
  if (q.y <= 15 && q.y > -19 && abs(q.x) < wide) {
    const a = arc(clamp(q.x / wide, -1, 1))
    const gore = floor(a * 3.2 + 40.5)
    const isAlt = mod(gore, 2) < 0.5
    const cream = vec3(1, 0.88, 0.7)
    const deep = kind < 2.5 ? vec3(0.13, 0.27, 0.62) : vec3(0.62, 0.12, 0.24)
    // Garlands and a belt, as the first ones wore them.
    const swag = abs(q.y - 7 + 2.6 * abs(sin(a * 3.2 + (kind > 1.5 ? 0 : 1.57)))) < 0.9
    const belt = abs(q.y + 3.5) < 1.5
    const zig = mod(kind, 2) > 0.5 && abs(q.y + 9 - 1.8 * abs(fract(a * 3.2 + 0.5) - 0.5) * 2) < 0.9
    let paint = vec3(isAlt ? hue : cream)
    if (mod(kind, 3) === 2) {
      paint = vec3(q.y > 5 ? hue : q.y > -8 ? (isAlt ? cream : mix(cream, hue, vec3(0.45))) : hue)
    }
    if (belt) {
      paint = vec3(deep)
    } else if (swag || zig) {
      paint = vec3(1, 0.72, 0.24)
    }
    const level = -19 + 34.5 * fill
    const isLit = q.y < level && fill > 0.005
    // Lit it glows from the flame up; without light it is a dark shape against the evening.
    const round1 = 0.55 + 0.45 * cos(a * 1.15 + 0.25)
    const heat = 0.74 + 0.42 * exp(-1 * length(vec2(q.x, q.y + 15)) / 11) * (0.8 + 0.4 * burn)
    const front1 = exp(-1 * abs(q.y - level) / 1.4) * (fill > 0.005 && fill < 0.995 ? 0.5 : 0)
    return vec4(isLit ? vec3(paint * round1 * heat + vec3(0.35, 0.18, 0.05) * exp(-1 * length(vec2(q.x, q.y + 17)) / 6)) : vec3(paint * vec3(0.15, 0.17, 0.24) * round1 + vec3(0.028, 0.036, 0.07) + hue * front1 * 0.5), 1)
  }
  // Ropes, flame and basket.
  const y = -19 - q.y
  if (y >= 0 && y < 6 && abs(abs(q.x) - 4 + y * 0.2) < 0.6) {
    return vec4(0.16, 0.12, 0.13, 1)
  }
  if (y > 0 && y < 4 && abs(q.x) < 1.4 - y * 0.2 && fill > 0.005) {
    return vec4(vec3(1, 0.85, 0.45) * (0.6 + 0.7 * burn), 1)
  }
  if (y >= 6 && y < 11 && abs(q.x) < 3.8 - (y > 9 ? 0.8 : 0)) {
    return vec4(vec3(y < 7 ? vec3(0.72, 0.42, 0.2) : mod(floor(q.x) + floor(y), 2) < 0.5 ? vec3(0.36, 0.19, 0.09) : vec3(0.22, 0.11, 0.06)), 1)
  }
  return vec4(0)
}
// Five on each side, and nine small ones that ride on the lying eight while the conversation is compacted.
const balloonOf = (at0: vec2, a0: vec4, b0: vec4): vec4 => {
  const cell = vec2(floor((at0 - a0.xy) / CELL) + 0.5)
  const stir = stirAt(a0.xy)
  const burn = 0.5 + 0.5 * sin(time * 1.3 + a0.w * 1.9) + stir + busy() * 0.4
  return balloon(vec2(turn2(cell, 0.05 * sin(time * 0.8 + a0.w) + 0.16 * stir * sin(time * 2)) / a0.z), b0.w, a0.w, vec3(b0.rgb), burn)
}
// Boats, what stands on our quay, and the balloons: one pass, from far to near.
const places = shapes({ count: 4, instances: 26, draw: 'strip', into: PIX, cover: 0.72 }, (v: number, i: number) => {
  if (i < 2.5) {
    const who = i - 0
    const unit = artPixel()
    const pulse = clocks()
    const way = pulse.w < 1.5 ? 1 : -1
    const run = pulse.z / voyage()
    const x = who > 1.5 ? mix(way > 0 ? -160 : size.x + 160, way > 0 ? size.x + 160 : -160, run) : (eastEnd() + (who < 0.5 ? 52 : 118) * scaleOf()) * CELL
    const y = size.y * (who > 1.5 ? HORIZON - 0.105 : HORIZON - (who < 0.5 ? 0.022 : 0.038)) + 0.5 * sin(time * 0.8 + who * 2)
    const o = snap(vec2(x, y))
    return { at: onto(vec2(o + corner(v, vec2(-64, -16), vec2(64, 22)) * unit)), a: vec4(o, unit, i), b: vec4(way, 0, 0, 0), hide: who > 1.5 && run > 1 }
  }
  if (i < 6.5) {
    const who = i - 3
    const unit = artPixel()
    const S = scaleOf() * CELL
    const wall = floor(0.092 * size.y / CELL) * CELL
    const x = who < 0.5 ? towerAt() * CELL - 44 * S : who < 1.5 ? eastEnd() * CELL + 104 * S : who < 2.5 ? towerAt() * CELL + 14 * S : eastEnd() * CELL + 62 * S
    const o = snap(vec2(x, who < 1.5 ? wall - 6 * CELL : who < 2.5 ? 5 * CELL : wall))
    const low = who < 1.5 ? vec2(-22, 0) : who < 2.5 ? vec2(-30, -2) : vec2(-14, -14)
    const high = who < 1.5 ? vec2(22, 118) : who < 2.5 ? vec2(32, 44) : vec2(16, 24)
    return { at: onto(vec2(o + corner(v, low, high) * unit)), a: vec4(o, unit, i), b: vec4(guest().xy * size, guest().z, 0), hide: i < 0 }
  }
  const who = i - 7
  const side = who < 4.5 ? 0 : who < 9.5 ? 1 : 2
  const k = who - side * 5
  const t = wind()
  const g = gauge(side > 0.5)
  const more = 0.36 * (g.y - g.x) * g.w
  const from = side > 0.5 ? max(g.x - more, room().z + 40) : g.x
  const to = side > 0.5 ? g.y : min(g.y + more, room().z - 40)
  const low = g.z + 8
  const room1 = size.y - low - 8
  const small = side > 1.5 ? 0.42 : max(min((to - from) / 5 / CELL / 34, room1 / CELL / 62), 0.35)
  const step = (to - from) / 5
  let at = vec2(from + (k + 0.5) * step + 3 * sin(t * 0.4 + k * 2 + side), low + room1 * (mod(k + side, 2) < 0.5 ? 0.62 : 0.5) + 3 * sin(t * 0.6 + k * 1.7 + side * 2))
  if (side > 1.5) {
    at = vec2(knot((who - 10) / 9 + time * 0.05) + vec2(0, 30 * small * CELL + sin(time + who)))
  }
  const o = snap(at)
  const fill = side > 1.5 ? 1 : clamp(levelOf(side) / 20 - k, 0, 1)
  const hue = vec3(side > 1.5 ? mix(vec3(1, 0.36, 0.44), vec3(1, 0.7, 0.26), mod(who, 2)) : hueOf(side))
  return { at: onto(vec2(o + corner(v, vec2(-16, -31), vec2(16, 17)) * small * CELL)), a: vec4(o, small, 7 + k), b: vec4(hue, fill), hide: side > 1.5 ? packing() < 0.3 : levelOf(side) < 0 }
}, (p: Spot): vec4 => {
  const n = floor(p.a.w + 0.5)
  if (n < 2.5) {
    return boatOf(p.point, vec4(p.a.xyz, n - 0), p.b)
  }
  if (n < 6.5) {
    return nearOf(p.point, vec4(p.a.xyz, n - 3), p.b)
  }
  return balloonOf(p.point, vec4(p.a.xyz, n - 7), p.b)
})

// ---- the lights of the bridge ---------------------------------------------------------------------------------------

// They go onto the finished picture, after it has been held down behind the conversation: so the bridge stays alive there, and
// the ground under the words stays dark. For each lamp three things: its globes, the lights along the garland to the next lamp,
// and the stroke it draws on the river.
const lamps = shapes({ count: 4, instances: 213, draw: 'strip', into: PAINT, cover: 0.19 }, (v: number, i: number) => {
  if (i > 92.5) {
    // While the conversation is compacted: a garland of small warm lamps along the lying eight, from balloon to balloon. A brighter
    // stretch runs round it.
    const u = (i - 93) / 120
    const o = snap(knot(u))
    const run = exp(-5 * fract(time * 0.22 - u))
    return { at: onto(vec2(o + corner(v, vec2(-3.5 * CELL), vec2(3.5 * CELL)))), a: vec4(floor(o / CELL), 1, 3), b: vec4(packing(), run, mod(i, 3), 0), hide: packing() < 0.02 }
  }
  const S = scaleOf()
  const kind = floor(i / 31)
  const j = i - kind * 31 - 15
  const half = 0.5 * (eastEnd() - westEnd())
  const mid = floor(0.5 * (westEnd() + eastEnd()))
  const e = j * 32 * S / half
  const bow = 1 - e * e
  const top = HORIZON * size.y / CELL + floor((22 + 5 * bow) * S)
  const o = vec2(mid + j * 32 * S, kind > 1.5 ? floor(HORIZON * size.y / CELL) - 12 * S : floor(top))
  const from = kind < 0.5 ? vec2(-9, 4) : kind < 1.5 ? vec2(0, -7) : vec2(-4, -28)
  const to = kind < 0.5 ? vec2(10, 27) : kind < 1.5 ? vec2(32, 1) : vec2(5, 0)
  // One by one they go out with a used-up limit, and come back from the bridge on.
  const on = 1 - hushAt(0.6 + 1.2 * abs(e))
  const isOut = kind > 0.5 && kind < 1.5 ? max(abs(j), abs(j + 1)) * 32 * S > half : abs(j) * 32 >= half / S - 12
  return { at: onto(vec2((o + corner(v, from, to) * S) * CELL)), a: vec4(o, S, kind), b: vec4(on, j, 0, 0), hide: isOut || on < 0.02 }
}, (p: Spot): vec4 => {
  const S = p.a.z
  const cell = vec2(floor(p.point / CELL))
  const q = vec2(floor((cell - p.a.xy) / S))
  const weave = (mod(cell.x * 2 + cell.y * 3, 4) + 0.5) / 4
  const on = p.b.x
  if (p.a.w > 2.5) {
    const far = abs(q.x) + abs(q.y)
    const isBulb = p.b.z < 0.5
    const light = 0.62 + 0.38 * p.b.y
    const glow = (0.2 + 0.42 * p.b.y) * smoothstep(4.5, 1, far)
    return far < (isBulb ? 1.5 : 0.5) ? vec4(vec3(far < 0.5 && isBulb ? vec3(1, 0.93, 0.71) : vec3(0.98, 0.74, 0.36)) * light * on, on) : vec4(vec3(0.68, 0.4, 0.17) * (glow > weave * 0.5 ? 0.5 * on : 0), glow > weave * 0.5 ? 0.4 * on : 0)
  }
  if (p.a.w < 0.5) {
    const g = abs(q.x)
    const h = q.y - 4
    const isGlobe = h > 8 && h < 12 && abs(g - 4) < 1.5 || h > 11 && h < 15 && g < 1.5
    const isHeart = h === 10 && g === 4 || h === 13 && g === 0
    if (!isGlobe && (g < 0.5 && h < 9 || h === 8 && g < 5)) {
      return vec4(mix(vec3(0.1, 0.085, 0.1), vec3(0.42, 0.27, 0.13) * (0.45 + 0.07 * h), on), 1)
    }
    const far = length(vec2(q.x, h - 11.5))
    const halo = 0.62 * exp(-1 * far / 3.6) * smoothstep(10, 7, far)
    return isGlobe ? vec4(vec3(isHeart ? vec3(1, 0.93, 0.71) : vec3(0.98, 0.74, 0.36)) * on, on) : vec4(vec3(0.68, 0.4, 0.17) * (halo > weave * 0.42 ? 0.55 * on : 0), halo > weave * 0.42 ? 0.55 * on : 0)
  }
  if (p.a.w < 1.5) {
    const hang = -2 - floor(2.2 * (1 - sq(mod(q.x, 16) / 8 - 1)) + 0.5)
    const isBulb = mod(q.x, 4) < 0.5 && q.y === hang
    const glow = 0.72 + 0.28 * sin(time * 1.3 + q.x * 1.7 + p.b.y * 4)
    return isBulb ? vec4(vec3(1, 0.84, 0.5) * glow * on, on) : vec4(0)
  }
  // The stroke on the water: broken into short bars that never stand still.
  const deep = -1 * q.y
  const sway = noise(vec2(q.y * 0.55 + time * 0.9, p.b.y * 7)) - 0.5
  const wide = (1 + 1.6 * noise(vec2(q.y * 0.8 - time * 1.1, p.b.y * 3 + 40))) * smoothstep(28, 8, deep)
  const isBar = abs(q.x - sway * 5) < wide && noise(vec2(q.y * 1.3 - time * 0.8, p.b.y * 5)) > 0.4 + 0.012 * deep
  const light = 0.8 * on * smoothstep(28, 4, deep)
  return isBar ? vec4(vec3(0.86, 0.56, 0.3) * light, light) : vec4(0)
})

export default shader({ fps: 30, passes: [GLYPH, PAIRS, PULSE, SHOW, STAGE, PIX, sparks, places, instruments, PAINT, lamps, view] })
