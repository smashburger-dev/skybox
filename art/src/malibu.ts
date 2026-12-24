// Malibu. The last light over the Pacific: surf running up a beach, a lifeguard tower with the flag in the wind, houses on the
// bluff, leaves on the breeze, and a pod of dolphins that comes by. The two instruments are evening clouds:
// the sun lights them from below as far as they are full.
//#include head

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

//#include frame
//#include develop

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

//#include ink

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

//#include wind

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
