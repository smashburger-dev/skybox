// Teton. The range at the end of an autumn day: the last light on the peaks, the Snake River in golden grass, bison that graze
// around an old barn, and flocks on their way to the night. The two instruments are flocks that gather:
// a wedge of cranes, one for every tenth, and a wave of mountain bluebirds, one for every twentieth.
//#include head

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

//#include frame
//#include develop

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

//#include ink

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
