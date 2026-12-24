// Nordpol. The North Pole on Christmas night: a fjord under the northern lights, a lit cabin in the snow, and the sleigh out
// for a stroll below the North Star. The two instruments are curtains of the aurora.
//#include head

const NIGHT = vec3(0.012, 0.02, 0.06)
const LOOP = 0
// How many windows the instruments may cover.
const INK = 0.58
const SHADE = 0.5
const SWAY = 1
// How long the sleigh takes to cross the window, in seconds, and how long it stays away.
const voyage = (): number => 26 + size.x / 45
const REST = 30

//#include frame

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
//#include hem

//#include develop
// The picture before it is painted: the far things here, then the near ones drawn onto it as shapes.
const PIX: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  const back = BACK.at(p.cell)
  return vec4(develop(vec3(back.rgb * back.rgb * 2), p.uv), 1)
})

//#include ink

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
