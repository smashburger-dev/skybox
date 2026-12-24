// Tokyo. A wet avenue at night, drawn like a photograph with a long shutter: the cars leave ribbons of light, red ones going,
// white ones coming. Neon on both sides, Tokyo Tower behind the roofs. The two instruments are a
// car's dials: a scale, a needle, and a red zone.
//#include head

//#include kana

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

//#include frame
//#include develop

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

//#include ink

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
