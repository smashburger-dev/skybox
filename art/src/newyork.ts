// New York. Lower Manhattan after sunset, seen from the Brooklyn side: One World Trade Center with its red beacon, and the
// lit bridge with a train crossing it. The two instruments are air traffic: five
// flights each, whose trails fill the sky one after the other.
//#include head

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

//#include frame
//#include develop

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

//#include ink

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
