// ---- letters ------------------------------------------------------------------------------------------------------

/*TEXT*/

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
  const row = WORDS.at(LEXICON + mod(floor(live.lang + 0.5), 7) * 3 + floor(word / 3 + 0.01))
  const at = mod(word, 3)
  const w = WORDS.at(at < 0.5 ? row.x : at < 1.5 ? row.y : row.z)
  const k = mod(j, 4)
  const code = mod(floor((j < 3.5 ? w.x : j < 7.5 ? w.y : w.z) / (k < 0.5 ? 1 : k < 1.5 ? 64 : k < 2.5 ? 4096 : 262144)), 64)
  return j < -0.5 || j > 11.5 || code < 0.5 ? BLANK : code - 1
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
  // What the figure shows: 0 the level, 1 the lying eight, 2 the time at which a used-up limit is filled again,
  // or a sum of money.
  const mode = i < 0.5 ? (live.pack > 0.5 && live.pack < 1.5 ? 1 : 0) : live.reset > 9999 || live.pack > 1.5 && live.pack < 2.5 && live.reset > -1 ? 2 : 0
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
  // A sum of money is written the same way: dollars, a dot and cents, which it leaves out from a hundred dollars on.
  const isMoney = live.reset > 9999
  const isDate = live.reset > 1999 && !isMoney
  const isTwelve = mod(floor(live.lang / 7 + 0.01), 2) > 0.5
  const kind = floor(live.lang / 14 + 0.01)
  const raw = isMoney ? live.reset - 10000 : isDate ? live.reset - 2000 : max(live.reset, 0)
  const base = isMoney ? 100 : isDate ? 40 : 60
  const whole = floor(raw / base + 0.001)
  const isBig = isMoney && whole > 99.5
  const one = isTwelve && !isDate && !isMoney ? mod(whole + 11, 12) + 1 : isBig ? floor(raw / base + 0.501) : whole
  const two = raw - whole * base
  const ones = isTwelve || isDate || isMoney ? digits(one) : 2
  const em = floor(emOf(g) / CELL) * CELL
  const foot = snap(vec2(g.x + 2, g.z - 0.034 * size.y - em * 1.06))
  const q = vec2((at - foot) / em)
  const n = floor(clamp(level, 0, 100) + 0.5)
  const count = known > 0.5 ? digits(n) : 1
  const broad = isBig ? ones * 0.78 : isClock ? (ones + 2) * 0.78 + 0.34 : count * 0.78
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
        mark = isBig ? 9 : isMoney ? length(vec2(m.x, m.y - 0.04)) : isDate ? (isTwelve ? toLine(m, vec2(-0.08, 0), vec2(0.1, 1)) : length(vec2(m.x, m.y - 0.04))) : min(length(vec2(m.x, m.y - 0.26)), length(vec2(m.x, m.y - 0.72)))
      } else if (k > -0.5 && k < (i < ones ? ones : isBig ? 0 : 2)) {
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
  const numeral = row < 1.5 ? (side < 0.5 ? live.free : isMoney ? -1 : isClock ? 100 : live.reset) : live.week
  const name = side < 0.5 ? 0 : kind < 0.5 ? 1 : kind < 1.5 ? 4 : kind < 2.5 ? 6 : 7
  const m = floor(numeral + 0.5)
  if (isSign > 0.5) {
    cap = isClock && isMoney ? (j > -0.5 && j < 0.5 ? DOLLAR : BLANK) : isClock ? (isTwelve && !isDate ? (j > -0.5 && j < 0.5 ? (whole > 11.5 ? LETTER_P : LETTER_A) : j > 0.5 && j < 1.5 ? LETTER_M : BLANK) : BLANK)
      : known > 0.5 && !isPacking && j > -0.5 && j < 0.5 ? PERCENT : BLANK
  } else if (q.y < -0.2 && j > -0.5 && row > -0.5 && row < 2.5) {
    const c = digits(m)
    // Which word the line holds, and where in the line it starts.
    const isFree = side < 0.5 && row > 0.5 && row < 1.5
    const word = row < 0.5 ? (isClock && !isMoney ? 3 : name) : isFree ? 2 : row < 1.5 ? (isClock ? name : 3) : 4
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
  const extra = isClock ? 0.5 : isFine && side > 0.5 && kind < 0.5 ? max(((isTwelve ? 164 : 140) / em - 2.5) * 0.5, 0) : 0
  const shade = SHADE * smoothstep(2.1, 0.5, abs(q.x - (isClock ? 1.75 : 1.2 + extra)) - extra) * smoothstep(isFine ? (side > 0.5 ? -104 : -84) : -58, isFine ? -44 : -20, at.y - foot.y) * smoothstep(1.8, 0.7, q.y)
  const paint = small < 0.5 ? vec3(mix(ink, vec3(1), 0.3)) : vec3(mix(vec3(0.81, 0.88, 0.96), hue, row > 0.5 ? 0.12 : 0) * (row > 0.5 ? 0.9 + 0.1 * near : 1))
  return vec4(light * (1 - word) + NIGHT * shade * (1 - word) * (1 - min(loop, 1)) + paint * word, 1 - (1 - word) * (1 - shade) * (1 - face.w))
})

// ---- painting -------------------------------------------------------------------------------------------------------

/*PALETTE*/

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
