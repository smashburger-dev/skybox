// Rio de Janeiro. The sun goes down behind the city, seen over the bay from the hill of Sao Francisco in Niteroi: Sugarloaf and
// its cable car on the left, Corcovado with Christ on the right, and between them the hills of the south. In front the green slope
// and the beach of Icarai with its high houses. The two instruments are pipas, the paper kites that fly over every hill here: one for each tenth.
//#include head

const NIGHT = vec3(0.006, 0.026, 0.024)
const LOOP = 2
// How many windows the instruments may cover.
const INK = 0.18
const SHADE = 0.5
const SWAY = 0.5
const HORIZON = 0.335
// How long the cable car takes from hill to hill, in seconds, and how long it waits there.
const voyage = (): number => 26
const REST = 7

//#include frame
//#include develop

// Leaf green for the context, mango for the hours. Both burn to red as they run out.
const tone = (side: number, level: number): vec3 => {
  const calm = side > 0.5 ? vec3(1, 0.6, 0.08) : vec3(0.36, 0.95, 0.2)
  const warm = side > 0.5 ? vec3(1, 0.36, 0.1) : vec3(1, 0.74, 0.12)
  return vec3(mix(mix(calm, warm, smoothstep(66, 78, level)), vec3(1, 0.1, 0.1), smoothstep(82, 96, level)))
}
const step2 = (edge: number, x: number): number => (x > edge ? 1 : 0)
const artPixel = (): number => max(floor(size.y / 900 + 0.35), 1) * CELL
const scaleOf = (): number => size.y / CELL / 450

// ---- the last night of the year --------------------------------------------------------------------------------------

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
const LAST = 15
const partyAge = (): number => SHOW.at(vec2(0)).x
// Night comes within half a second, and the evening returns slowly.
const partyOf = (age: number): number => smoothstep(0, 0.55, age) * smoothstep(LAST, LAST - 2.5, age)
// The colors of the kites' ribbons, by a number that runs on for ever.
const samba = (k: number): vec3 => {
  const n = mod(floor(k), 5)
  return vec3(n < 0.5 ? vec3(0.14, 0.95, 0.4) : n < 1.5 ? vec3(1, 0.82, 0.14) : n < 2.5 ? vec3(1, 0.22, 0.52) : n < 3.5 ? vec3(0.16, 0.66, 1) : vec3(1, 0.46, 0.12))
}

// ---- the hills ----------------------------------------------------------------------------------------------------

// Where the two summits stand, in points.
const loafAt = (): number => floor(mix(0.24 * size.x, 0.5 * (column().x + room().x) + 0.02 * size.y, room().w) / CELL) * CELL
const christAt = (): number => floor(mix(0.8 * size.x, 0.5 * (column().y + room().y) + 0.012 * size.y, room().w) / CELL) * CELL
// Sugarloaf stands so many window heights over the bay; all outlines are measured in it, in hundredths.
const TALL = 0.205
const OUTLINES = table([
  [-400, 6], [-210, 7], [-165, 10], [-112, 10], [-92, 13], [-83, 20], [-66, 38], [-50, 57], [-31, 82], [-17, 94], [-6, 99], [10, 99], [18, 93], [24, 76], [29, 53], [33, 47], [58, 45], [72, 44], [90, 50], [108, 54], [130, 47], [146, 36], [158, 21], [163, 0],
  [150, 0], [160, 30], [178, 55], [190, 50], [212, 34], [232, 22], [258, 35], [280, 29], [330, 12], [420, 9], [900, 7],
  [-900, 5], [-190, 5], [-160, 20], [-150, 42], [-143, 51], [-130, 64], [-110, 63], [-101, 50], [-86, 60], [-77, 64], [-50, 55], [-20, 40], [30, 10],
  [-900, 4], [-120, 6], [-70, 19], [-46, 29], [-22, 50], [-12, 64], [-7, 87], [-3, 96], [2, 96], [6, 90], [20, 82], [45, 73], [62, 72], [90, 80], [115, 88], [126, 88], [150, 78], [175, 82], [195, 84], [230, 80], [262, 71], [290, 62], [302, 70], [320, 80], [335, 84], [350, 76], [390, 60], [440, 42], [520, 28], [900, 16],
  [-900, 3], [-110, 4], [-60, 16], [-24, 36], [10, 28], [50, 12], [90, 20], [130, 13], [220, 20], [300, 45], [330, 49], [380, 35], [460, 20], [900, 10],
  [175, 0], [210, 25], [225, 45], [235, 51], [245, 42], [260, 34], [277, 38], [310, 20], [360, 10], [460, 0],
])
// The height of the outline that lies in the table's rows from a to b, at x.
const ridge = (x: number, from: number, to: number): number => {
  let high = 0
  for (let k = 0; k < 40; k++) {
    if (from + k < to - 0.5) {
      const a = OUTLINES.at(from + k)
      const b = OUTLINES.at(from + k + 1)
      if (x >= a.x && x < b.x) {
        const t = (x - a.x) / max(b.x - a.x, 1)
        high = mix(a.y, b.y, mix(t, t * t * (3 - 2 * t), 0.5))
      }
    }
  }
  return high
}
// In February and in October it sets, seen from here, right behind the statue.
const sunPlace = (): vec2 => vec2(christAt(), (HORIZON + 0.986 * TALL) * size.y)
// The evening sky: hot orange over the hills, then rose and violet, then the deep blue of the night. x is counted from the sun.
const sky = (up: number, x: number): vec3 => {
  const glow = exp(-abs(x) * 2)
  const low = vec3(mix(vec3(0.62, 0.15, 0.11), vec3(1.1, 0.36, 0.15), glow))
  const rose = vec3(mix(vec3(0.33, 0.06, 0.14), vec3(0.78, 0.16, 0.15), glow))
  const violet = vec3(mix(vec3(0.085, 0.04, 0.17), vec3(0.2, 0.06, 0.2), glow))
  const a = vec3(mix(low, rose, smoothstep(0, 0.13, up)))
  const b = vec3(mix(a, violet, smoothstep(0.09, 0.27, up)))
  const c = vec3(mix(b, vec3(0.016, 0.034, 0.13), smoothstep(0.22, 0.42, up)))
  return vec3(mix(c, vec3(0.004, 0.012, 0.048), smoothstep(0.38, 0.66, up)))
}
// Our slope: low before the conversation, higher at both sides of it.
const bankOf = (dx: number): number => 0.012 - 0.15 * smoothstep(0, 0.27, dx / size.y) + 0.125 * smoothstep(-0.16, 0.24, -1 * dx / size.y) + 0.012 * noise(vec2(dx * 0.009 + 40, 5))
const bankAt = (x: number): number => bankOf(x - column().x)
// The treetops of the slope: rows of crowns, near ones over far ones, at a place counted from the conversation's left edge. The
// answer is light, and 1 where there is one; 0.6 where a small house shows between the leaves, whose lamp comes on at night.
const canopy = (at: vec2): vec4 => {
  const unit = artPixel()
  const c = vec2(floor(at / unit))
  let light = vec4(0)
  for (let row = 0; row < 8; row++) {
    const wide = 24 + 7 * row
    const i = floor(c.x / wide + row * 0.37)
    for (let k = -1; k < 2; k++) {
      const n = i + k
      const h1 = hash(vec2(n, row + 81))
      const h2 = hash(vec2(n, row + 91))
      const h3 = hash(vec2(n, row + 97))
      const x = (n - row * 0.37 + 0.5 + 0.4 * (h1 - 0.5)) * wide
      const r = wide * (0.52 + 0.2 * h2)
      const y = bankOf(x * unit) * size.y / unit - r * 0.78 - row * 15 + 7 * h3
      const d = vec2(c.x - x, c.y - y)
      // A ragged edge, and clumps of leaves that each catch the light.
      const rough = 5.4 * (noise(vec2(c * 0.23 + n * 7.1)) - 0.5) + 2.4 * (hash(vec2(c + n)) - 0.5)
      const far = length(vec2(d.x, d.y * 1.18))
      if (far < r + rough) {
        const clump = noise(vec2(c * 0.27 + n * 3.7)) * 0.65 + noise(vec2(c * 0.62 + n)) * 0.35
        const shade = (d.x * 0.5 + d.y * 0.95) / r + 2.1 * (clump - 0.5) + 0.3 * (hash(vec2(c * 1.7)) - 0.5)
        const isGold = h3 > 0.83 && row < 2.5
        const isRose = h3 < 0.09
        const deep = max(1 - 0.13 * row, 0.45)
        const leaf = vec3(isGold ? (shade > 0.62 ? vec3(1, 0.86, 0.32) : shade > 0.1 ? vec3(0.82, 0.53, 0.07) : shade > -0.4 ? vec3(0.34, 0.18, 0.03) : vec3(0.07, 0.05, 0.015))
          : isRose ? (shade > 0.6 ? vec3(0.95, 0.42, 0.55) : shade > 0.1 ? vec3(0.55, 0.1, 0.24) : shade > -0.4 ? vec3(0.17, 0.03, 0.08) : vec3(0.03, 0.03, 0.02))
          : shade > 0.78 ? mix(vec3(0.42, 0.42, 0.08), vec3(0.24, 0.42, 0.09), h1) : shade > 0.28 ? mix(vec3(0.1, 0.17, 0.035), vec3(0.055, 0.18, 0.06), h1) : shade > -0.25 ? vec3(0.018, 0.06, 0.028) : vec3(0.006, 0.022, 0.014))
        // Houses climb the slope between the trees: a wall, a door of light, a roof.
        const long = 7 + floor(h1 * 5)
        const tall = 5 + floor(h2 * 5)
        const o = vec2(c.x - floor(x) + 5, c.y - floor(y + r * 0.3))
        const isHouse = noise(vec2(x * unit / size.y * 9 + 40, 3)) > 0.52 && row < 3.5 && o.x >= 0 && o.x < long && o.y >= 0 && o.y < tall && h3 > 0.09 && h3 < 0.83
        const isPane = isHouse && (h1 > 0.5 ? o.x > 1.5 && o.x < 4.5 && o.y > 0.5 && o.y < 3.5 : o.x > long - 3.5 && o.x < long - 1.5 && o.y > tall - 4.5 && o.y < tall - 1.5)
        const paint = h1 > 0.75 ? vec3(0.34, 0.12, 0.05) : h1 > 0.45 ? vec3(0.42, 0.26, 0.2) : h1 > 0.2 ? vec3(0.08, 0.2, 0.26) : vec3(0.4, 0.1, 0.16)
        light = isHouse ? vec4(isPane ? vec3(0.1, 0.055, 0.03) : vec3(paint * (o.y > tall - 1.5 ? 0.4 : o.x > long - 1.5 ? 1.35 : 0.8)), isPane ? 0.6 : 1) : vec4(leaf * deep, 1)
      }
    }
  }
  return light
}

// The beach of Icarai on our side of the bay, in the right margin: an arc of sand with a wall of high houses behind it. It is laid
// out on the ground. w says how far below the horizon a spot lies, in window heights: twice as low is twice as near and as large.
const inland = (w: number): number => 0.15 - 0.75 * w
const shore = (w: number): number => 0.165 + 0.6 * w + 0.13 * smoothstep(0.055, 0.032, w)
// A spot on the sand in points, from its distance to the right edge and its w.
const ground = (off: number, w: number): vec2 => vec2(room().y - off * size.y, (HORIZON - w) * size.y)
// The middle of the ring of players.
const ringAt = (): vec2 => ground(0.147, 0.297)
const coast = (at: vec2): vec4 => {
  const H = size.y
  const off = (size.x - at.x) / H
  const y = at.y / H
  const w = HORIZON - y
  if (off > 0.42 || y > 0.62 || off < -0.02) {
    return vec4(0)
  }
  const cell = vec2(floor(at / CELL))
  // Almond trees and palms along the avenue, before the houses.
  const wt = (0.168 - off) / 0.75
  if (wt > 0.042 && wt < 0.225) {
    const grow = (y - HORIZON + wt) / wt
    const crown = 0.2 + 0.2 * noise(vec2(log(wt) * 26, 3)) + 0.1 * (hash(vec2(cell.x, 5)) - 0.5)
    if (grow > 0 && grow < crown) {
      const leaf = noise(vec2(cell * 0.45)) + 0.9 * (grow / crown - 0.5)
      return vec4(grow < 0.09 ? vec3(0.03, 0.022, 0.014) : leaf > 0.85 ? vec3(0.42, 0.36, 0.06) : leaf > 0.5 ? vec3(0.06, 0.13, 0.03) : vec3(0.01, 0.036, 0.018), 1)
    }
  }
  // The houses, from the nearest to the farthest. Their fronts look over the water into the sun, the walls toward us lie in shade.
  let near1 = 0.196
  for (let k = 0; k < 8; k++) {
    const far1 = near1 * 0.83
    const own = hash(vec2(k, 71))
    const two = hash(vec2(k, 73))
    const high = 1.25 + 0.75 * own
    const wf = (0.15 - off) / 0.75
    const isFront = wf <= near1 && wf > far1
    const isWall = off <= inland(near1) && off > inland(near1) - 0.95 * near1
    const mid = isFront ? wf : near1
    const t = (y - HORIZON + mid) / mid / high
    if ((isFront || isWall) && t >= 0 && t < 1) {
      const floors = 11 + floor(4 * two)
      const storey = floor(t * floors)
      const f = fract(t * floors)
      const paint = vec3(two < 0.25 ? vec3(0.9, 0.62, 0.38) : two < 0.5 ? vec3(0.86, 0.74, 0.52) : two < 0.75 ? vec3(0.78, 0.42, 0.28) : vec3(0.62, 0.66, 0.46))
      if (isFront) {
        // Balconies on every floor; the glass behind them holds the sunset.
        const glass = hash(vec2(k * 31 + storey, floor((wf - far1) / (near1 - far1) * 3)))
        return vec4(f < 0.36 || t > 0.965 ? paint * 0.98 : f < 0.5 ? paint * 0.3 : glass > 0.4 ? vec3(1, 0.5, 0.17) : vec3(0.22, 0.09, 0.09), glass > 0.3 && f >= 0.5 && t <= 0.965 ? 0.6 : 1)
      }
      const u = (inland(near1) - off) / near1 / 0.95 * 6
      const isPane = f > 0.34 && f < 0.8 && fract(u) > 0.28 && fract(u) < 0.78
      const isOn = hash(vec2(k * 31 + storey, floor(u) + 9)) > 0.5
      return vec4(isPane ? (isOn ? vec3(1, 0.66, 0.26) * (0.6 + 0.4 * hash(vec2(storey, floor(u)))) : vec3(0.04, 0.035, 0.07)) : paint * (f < 0.12 ? 0.3 : 0.17) + vec3(0.008, 0.004, 0.02), isPane && isOn ? 0.6 : 1)
    }
    near1 = far1 * 0.96
  }
  // The headland at the far end of the sand: the island of Boa Viagem with its white chapel.
  const m = (off - 0.262) / 0.062
  const mound = -0.036 + 0.05 * sqrt(max(1 - m * m, 0)) * (0.85 + 0.3 * noise(vec2(cell.x * 0.11, 8)))
  if (abs(m) < 1 && -1 * w < mound && w < 0.036) {
    const leaf = noise(vec2(cell * 0.4)) - 0.5 + 8 * (mound + w) * -4 + 0.35
    return vec4(w > 0.032 ? vec3(0.32, 0.18, 0.07) : leaf > 0.2 ? vec3(0.12, 0.15, 0.03) : leaf > -0.2 ? vec3(0.03, 0.07, 0.025) : vec3(0.01, 0.03, 0.016), 1)
  }
  const roof = vec2(cell.x - floor((size.x - 0.258 * H) / CELL), cell.y - floor((HORIZON + 0.012) * H / CELL))
  if (roof.x > -4.5 && roof.x < 4.5 && roof.y >= 0 && roof.y < 5 - (abs(roof.x + 2) > 1.5 ? 1 : 0) || roof.x === -2 && roof.y >= 5 && roof.y < 8) {
    return vec4(roof.y > 2.5 && roof.x > -0.5 ? vec3(0.7, 0.2, 0.07) : roof.x === -2 && roof.y < 2 ? vec3(0.1, 0.06, 0.03) : vec3(1, 0.78, 0.46), 1)
  }
  const edge = shore(w) + 0.05 * w * (noise(vec2(w * 60, 4)) - 0.5)
  if (w < 0.031 || off > edge) {
    return vec4(0)
  }
  // The pavement along the avenue is laid in black and white waves.
  const lane = (off - inland(w)) / w
  if (lane < 0.13) {
    const z = 1 / w
    return vec4(lane < -0.02 ? vec3(0.07, 0.06, 0.05) : fract(z * 1.3 + 0.3 * sin(lane * 60)) > 0.5 ? vec3(0.62, 0.44, 0.24) : vec3(0.05, 0.045, 0.04), 1)
  }
  // Sand in low ripples, trodden, gold where it faces the sun and dark where the last wave wet it.
  const z = 1 / w
  const wet = smoothstep(0.16, 0.06, (edge - off) / w)
  const lump = noise(vec2(off * z * 26, z * 7)) * 0.5 + noise(vec2(off * z * 70, z * 19)) * 0.5
  const step = hash(vec2(floor(cell * vec2(0.5, 1))))
  const dry = vec3(mix(vec3(0.42, 0.2, 0.1), vec3(0.88, 0.48, 0.22), 0.35 + 0.65 * smoothstep(0.34, 0.66, lump)) * (step > 0.965 ? 0.72 : 1))
  return vec4(mix(dry, vec3(0.3, 0.17, 0.05) + vec3(0.42, 0.17, 0.09) * smoothstep(0.5, 0.7, noise(vec2(off * z * 5, z * 24))), wet), 0.8)
}

// Everything that never changes, drawn once. Below the beach, at the window's right edge. Over it our slope, moved up.
// Alpha: 0.6 for a lamp that comes on when night falls, 0.8 for sand.
const LIFT = 0.63
const groveAt = (): number => floor(0.46 * size.x / CELL)
const liftAt = (): number => floor(LIFT * size.y / CELL)
const LAND: Buffer = buffer({ scale: 0.5, once: true, filter: 'nearest' }, (p: Pixel): vec4 => {
  const cell = vec2(floor(p.cell))
  if (cell.y < liftAt()) {
    const light = coast(p.point)
    return vec4(sqrt(max(light.rgb, vec3(0))), light.w)
  }
  const light = canopy(vec2(p.point.x - groveAt() * CELL, p.point.y - liftAt() * CELL))
  return vec4(sqrt(light.rgb), light.w)
})
// The outlines of the hills, a texel for each hundredth from -900 on: below as counted from Corcovado, above as from Sugarloaf.
const HILLS: Buffer = buffer({ size: [1800, 2], float: 16, once: true, filter: 'nearest' }, (p: Pixel): vec4 => {
  const x = floor(p.cell.x) - 900
  return p.cell.y < 1 ? vec4(ridge(x, 35, 47), ridge(x, 48, 77), ridge(x, 78, 91), 1) : vec4(ridge(x, 92, 101), ridge(x, 24, 34), ridge(x, 0, 23), 1)
})
const outline = (x: number, row: number): vec3 => {
  const at = clamp(x + 900, 0, 1798)
  return vec3(mix(HILLS.at(vec2(floor(at), row)).rgb, HILLS.at(vec2(floor(at) + 1, row)).rgb, fract(at)))
}
const coastShift = (): number => floor(size.x / CELL) - floor(room().y / CELL)

// The sky, the hills, the town at their feet, and our slope, which hardly move. Alpha: over the bay how much of the stars shows,
// on our side 1 where there are trees.
const STAGE: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  if (!isDue(p.cell, p.point) && !(partyAge() < LAST && mod(frame + p.cell.y, 2) < 0.5)) {
    return STAGE.at(p.cell)
  }
  const H = size.y
  const at = p.point
  const cell = vec2(floor(p.cell))
  const S = scaleOf()
  const near = nearAt(at, 110)
  const age = partyAge()
  const party = partyOf(age)
  const dusk = vec3(mix(vec3(1), vec3(0.2, 0.22, 0.36), party))
  const grove = LAND.at(vec2(cell.x - floor(column().x / CELL) + groveAt(), cell.y + liftAt()))
  if (at.y < 0.24 * H && at.x < 0.5 * (column().x + column().y) && grove.w > 0.5) {
    // The lamps of the houses come on up the slope, one after the other.
    const lamp = grove.w < 0.7 ? max(max(party * smoothstep(0, 0.3, age - 0.15 - 4 * at.y / H - 0.5 * hash(vec2(floor(cell / 4)))), near), 0.8 * hushAt(2.6 + hash(vec2(floor(cell / 4))))) : 0
    return keep(vec3(moonlight(vec3(grove.rgb * grove.rgb * (1 + 0.6 * near)), hushAt(2.4)) * dusk + vec3(1.1, 0.66, 0.24) * lamp), p.pixel, 1)
  }
  const sand = LAND.at(vec2(cell.x + coastShift(), cell.y))
  if (at.y < 0.62 * H && sand.w > 0.5) {
    const isLamp = sand.w < 0.7 ? 1 : 0
    // Floodlights stand over the ring of players.
    const o = vec2(at - ringAt())
    const flood = (sand.w < 0.9 ? 1 : 0.35) * party * exp(-1 * dot(o, o * vec2(1, 3.2)) / sq(0.13 * H))
    const paint = vec3(sand.rgb * sand.rgb)
    return keep(vec3(mix(moonlight(paint, hushAt(2.2)) * dusk, paint, max(0.6 * isLamp, 0.9 * party * isLamp)) * (1 + 0.5 * near) + paint * vec3(0.95, 0.92, 0.85) * flood), p.pixel, 1)
  }
  const up = at.y / H - HORIZON
  if (up < 0) {
    return vec4(0)
  }
  const sun = sunPlace()
  const x = (at.x - sun.x) / H
  const glow = exp(-abs(x) * 1.6)
  // Night falls with a used-up limit, and only Christ and the lamps along the shore stay bright. The new day spreads from there.
  const wake = 0.6 + 1.5 * length(vec2(at.x - christAt(), at.y - (HORIZON + 0.2) * H)) / H
  const hush = hushAt(wake)
  let color = vec3(mix(sky(up, x), vec3(0.004, 0.012, 0.042) + vec3(0.05, 0.018, 0.075) * exp(-up / 0.13), 0.95 * party))
  // Long high veils that catch the sun from under, and heaps of cloud low over the hills.
  const w = vec2(x + 7 + time * 0.0025, up)
  const bend = w.y + 0.03 * sin(w.x * 2.3)
  const veil = noise(vec2(w.x * 1.5 + bend * 2, bend * 15)) * 0.58 + noise(vec2(w.x * 5 - bend * 3, bend * 40)) * 0.42
  const low1 = noise(vec2(w.x * 1.5 + bend * 2, (bend - 0.013) * 15)) * 0.58 + noise(vec2(w.x * 5 - bend * 3, (bend - 0.013) * 40)) * 0.42
  const cloud = smoothstep(0.52, 0.72, veil) * smoothstep(0.1, 0.2, up) * smoothstep(0.62, 0.4, up)
  const lit = clamp((veil - low1) * 7 + 0.42, 0, 1)
  color = vec3(mix(color, mix(vec3(0.05, 0.03, 0.12), mix(vec3(1, 0.25, 0.16), vec3(1, 0.46, 0.13), pow(glow, 5)) * (0.32 + 0.68 * glow) * (1 - party) + vec3(0.03, 0.016, 0.07) * party, lit) * (1 - 0.45 * party), cloud * 0.8))
  const heap = smoothstep(0.46, 0.6, noise(vec2(w.x * 1.7 + 9, 1))) * (0.075 + 0.06 * noise(vec2(w.x * 3.1 + 2, 3)) + 0.03 * noise(vec2(w.x * 11, 5)) + 0.01 * noise(vec2(w.x * 34, 8)))
  const isHeap = up < heap
  if (isHeap) {
    const f = (heap - up) / 0.05
    color = vec3(mix(mix(vec3(0.95, 0.2, 0.3), vec3(1, 0.5, 0.2), glow), mix(vec3(0.34, 0.07, 0.25), vec3(0.42, 0.11, 0.09), glow), smoothstep(0, 0.9, f + 0.8 * (noise(vec2(w.x * 22, up * 60)) - 0.5))) * (0.36 + 0.7 * glow) * (1 - party) + vec3(0.03, 0.014, 0.055) * party)
  }
  color = vec3(moonlight(color, hush))
  // The sun, and the glow about it.
  const d = length(vec2(x, up - (sun.y / H - HORIZON)))
  const day = 1 - hush
  color = vec3(color + ((vec3(1, 0.42, 0.07) * (0.9 * exp(-d / 0.03) + 0.32 * exp(-d / 0.08)) + vec3(0.3, 0.05, 0.03) * exp(-d / 0.2) + (d < 0.034 ? mix(vec3(1.5, 0.34, 0.02), vec3(2.2, 1.25, 0.24), room().w) : vec3(0))) * (1 - party)) * day)
  if (hush > 0) {
    // A thin moon in its place.
    const m = length(vec2(x + 0.02, up - 0.305))
    const bite = length(vec2(x + 0.032, up - 0.316))
    color = vec3(color + (m < 0.026 && bite > 0.024 ? vec3(0.95, 0.95, 0.82) : vec3(0.05, 0.1, 0.11) * exp(-m / 0.07)) * hush)
  }
  let clear = (1 - cloud) * (isHeap ? 0 : 1)

  // The hills, from the farthest to the nearest, each a little darker, all with the gold of the haze at their feet.
  const u = (at.x - christAt()) / H / TALL * 100
  const v = (at.x - loafAt()) / H / TALL * 100
  const h = up / TALL * 100
  const rough = 3.2 * (noise(vec2(at.x / H * 46, 2)) - 0.5) + 1.8 * (noise(vec2(at.x / H * 150, 4)) - 0.5)
  const haze = exp(-up / 0.045)
  const back = vec3(mix(vec3(0.2, 0.055, 0.12), vec3(0.6, 0.15, 0.12), glow))
  const one = outline(u, 0)
  const two = outline(v, 1)
  let hill = -1
  if (h < max(one.x, two.x) + 0.3 * rough) {
    color = vec3(mix(vec3(0.085, 0.045, 0.12), back, 0.25 + 0.5 * haze))
    hill = 0
  }
  const main = one.y + 0.5 * rough
  if (h < main) {
    // Corcovado: forest in folds; its steep side takes the sun.
    const fold = noise(vec2(u * 0.13 + h * 0.05, h * 0.09)) * 0.6 + noise(vec2(u * 0.34, h * 0.24 + 5)) * 0.4
    const edge = smoothstep(5, 0, main - h)
    color = vec3(mix(mix(vec3(0.01, 0.032, 0.03), vec3(0.022, 0.07, 0.042), smoothstep(0.38, 0.64, fold)), back, 0.05 + 0.32 * haze) * vec3(0.75, 0.6, 0.8) + vec3(0.03, 0.006, 0.05) * (1 - party) + vec3(1, 0.42, 0.13) * edge * 0.9 * exp(-abs(x) * 5) * (1 - party))
    hill = 1
  }
  if (h < max(one.z, two.y) + 0.7 * rough) {
    const fold = noise(vec2(at.x / H * 60, h * 0.3))
    color = vec3(mix(mix(vec3(0.01, 0.026, 0.03), vec3(0.02, 0.056, 0.04), smoothstep(0.4, 0.65, fold)), back, 0.05 + 0.3 * haze))
    hill = 2
  }
  // The town: high white blocks along the shore, their windows lit, and small houses up the lower slopes.
  const town = smoothstep(160, 180, v)
  const ty = floor(up * H / CELL)
  for (let row = 0; row < 2; row++) {
    const wide = (row < 0.5 ? 8 : 6) * S
    const n = floor((cell.x + row * 31) / wide)
    const own = hash(vec2(n, 61 + row))
    const tall = floor((row < 0.5 ? 6 + 30 * own * sq(noise(vec2(n * 0.21, 6))) : 3 + 6 * own) * S * town)
    const px1 = floor(mod(cell.x + row * 31, wide) / S)
    const py1 = floor(ty / S)
    if (ty < tall && px1 < wide / S - (own > 0.4 ? 1 : 0)) {
      const isPane = mod(px1, 2) > 0.5 && mod(py1, 2) > 0.5 && hash(vec2(n * 7 + px1, py1 + row * 40)) > 0.42
      const face = vec3(mix(vec3(0.06, 0.045, 0.085), vec3(0.24, 0.1, 0.09), own) * (px1 < 1.5 ? 1.5 : 0.85))
      color = vec3(isPane ? vec3(1, 0.62, 0.26) * (0.55 + 0.5 * own + 0.5 * party) : face * (0.25 + 0.75 * day) * (1 - 0.7 * party))
      hill = 3
    }
  }
  // Lamps of the small houses: along the feet of the hills in the evening, and high up the slopes when the great night begins.
  if (hill > 0.5 && hill < 2.5 && town > 0.5 && h < 46) {
    const knot1 = smoothstep(0.46, 0.7, noise(vec2(cell * vec2(0.05, 0.07)))) * smoothstep(165, 215, v)
    const climb = party * smoothstep(0, 0.35, age - 0.25 - h * 0.035 - 0.4 * hash(vec2(cell.yx)))
    const own = hash(vec2(cell * vec2(1.1, 2.3)))
    if ((h < 13 || climb > 0.02) && own > 0.965 - 0.16 * knot1 * (h < 13 ? 1 : 0) - 0.3 * knot1 * climb * smoothstep(50, 26, h)) {
      const tint = hash(vec2(cell.yx * 1.7))
      color = vec3((tint > 0.86 ? vec3(0.62, 0.86, 1) : tint > 0.74 ? vec3(1, 0.42, 0.26) : vec3(1, 0.7, 0.32)) * (0.35 + 0.6 * hash(cell)) * max((h < 13 ? 1 : 0), climb))
      hill = 3
    }
  }
  // Sugarloaf and Urca: bare rock on the steep sides, forest on the back and at the foot.
  const crest = two.z + (v < -14 || v > 26 ? 0.8 : 0.22) * rough
  if (h < crest && v > -390) {
    // Bare granite where it is steep, washed dark by the rain; bushes hold on in the cracks and close over the back and the foot.
    const crack = noise(vec2(v * 0.14 + 2.2 * noise(vec2(v * 0.05, h * 0.05)), h * 0.06 + 3)) * 0.6 + noise(vec2(v * 0.4, h * 0.2)) * 0.4
    const steep = v > 26 ? 0.1 * smoothstep(60, 100, v) : smoothstep(-64, -22, v + 0.35 * h - 12) + 0.25
    const isRock = smoothstep(0.5, 0.58, crack * 0.75 + 0.42 * steep - 0.42 * smoothstep(26, 2, h) - (v < 10 ? 0.4 * smoothstep(5, 0, crest - h) : 0))
    const streak = noise(vec2(v * 0.3 + 2.4 * noise(vec2(v * 0.09, h * 0.045)), h * 0.04)) * 0.65 + noise(vec2(v * 0.75 + h * 0.03, h * 0.12)) * 0.35
    const side = smoothstep(-40, 32, v)
    const rock = vec3(mix(vec3(0.028, 0.03, 0.046), vec3(0.21, 0.088, 0.055), clamp(side * side * 0.85 + 0.18 + (streak - 0.5) * 1.25, 0, 1)))
    const leaf = noise(vec2(cell * 0.32))
    const wood = vec3(mix(vec3(0.006, 0.026, 0.017), vec3(0.026, 0.068, 0.026), smoothstep(0.4, 0.72, leaf + 0.18 * smoothstep(4, 0, crest - h))))
    color = vec3(mix(wood, rock, isRock) + vec3(1, 0.52, 0.11) * smoothstep(3, 0, crest - h) * (v > 4 ? 0.8 : 0.1) * (1 - party))
    color = vec3(mix(color, vec3(0.24, 0.08, 0.09), 0.3 * exp(-up / 0.03)))
    hill = 4
  }
  if (hill > -0.5) {
    clear = 0
    if (hill !== 3) {
      color = vec3(moonlight(color, hush) * mix(vec3(1), vec3(0.14, 0.19, 0.34), party))
    }
    color = vec3(color * (1 + 0.6 * near))
  }
  return keep(color, p.pixel, clear)
})

// Christ, five pixels high as he is from here, always lit; on Sugarloaf's top the cable's house.
const PIX: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  const H = size.y
  const S = max(floor(scaleOf() + 0.4), 1)
  const at = p.point
  const cell = vec2(floor(p.cell))
  const up = at.y / H - HORIZON
  const near = nearAt(at, 110)
  const age = partyAge()
  const party = partyOf(age)
  const sun = sunPlace()
  const stage = STAGE.at(p.cell)
  let color = vec3(stage.rgb * stage.rgb * 2)
  if (up >= 0) {
    const hush = hushAt(1.6)
    const dark = max(max(hush, near), 0.7 * party)
    const star = hash(vec2(cell * vec2(1.2, 0.8)))
    if (stage.w < 0.999 || at.y > 0.24 * H) {
      color = vec3(color + vec3(0.85, 0.95, 0.9) * (star > 0.9992 - 0.0028 * hush - 0.007 * near ? 0.5 + dark : 0) * smoothstep(0.34 - 0.25 * hush, 0.6 - 0.3 * dark, up) * (0.28 + 0.25 * sin(time * 0.9 + star * 90000)) * stage.w)
    }
    const o = vec2(cell.x - floor(christAt() / CELL), cell.y - floor((HORIZON + 0.965 * TALL) * H / CELL))
    const q = vec2(floor(o / S))
    const isBody = q.x === 0 && q.y >= 0 && q.y < 6 || abs(q.x) < 1.5 && q.y >= 0 && q.y < 1
    const isArms = abs(q.x) < 2.6 && q.y === 4
    // While the great night lasts his light passes slowly from white to gold, rose, blue and green.
    const turn1 = age * 0.75
    const hue = vec3(mix(vec3(1, 0.93, 0.76), vec3(0.62 + 0.42 * sin(turn1 + 1.2), 0.6 + 0.34 * sin(turn1 - 0.9), 0.62 + 0.42 * sin(turn1 + 3.3)), party))
    const far = length(vec2(o.x, o.y - 3 * S)) / S
    if (isBody || isArms) {
      // By day he stands dark before the sun.
      color = vec3(mix(vec3(0.09, 0.02, 0.02), hue * 1.5, max(hush, party)))
    } else {
      color = vec3(color + hue * (0.34 * max(max(hush, party), near) * exp(-far / 3.4) + (0.14 * party + 0.2 * hush) * exp(-far / 14) + 0.2 * party * exp(-1 * length(vec2(o.x, (o.y + 9 * S) * 0.8)) / S / 13) * (stage.w > 0.02 ? 0.2 : 1)) + vec3(0.8, 0.3, 0.08) * crestAt(0.3) * exp(-far / 22))
    }
    // The cable from Sugarloaf to Urca, and the car on it.
    const a = vec2(loafAt() + 0.1 * TALL * H, (HORIZON + 0.99 * TALL) * H)
    const b = vec2(loafAt() + 1.04 * TALL * H, (HORIZON + 0.55 * TALL) * H)
    const t = (at.x - a.x) / (b.x - a.x)
    if (t > 0 && t < 1) {
      const rope = floor((mix(a.y, b.y, t) - 0.012 * H * 4 * t * (1 - t)) / CELL)
      if (cell.y === rope) {
        color = vec3(mix(color, vec3(0.05, 0.05, 0.035), 0.75))
      }
      const pulse = clocks()
      const go = pulse.w < 1.5 ? 1 - smoothstep(0, 1, pulse.z / voyage()) : smoothstep(0, 1, pulse.z / voyage())
      const cx = floor(mix(a.x, b.x, 0.03 + 0.94 * go) / CELL)
      const cy = floor((mix(a.y, b.y, 0.03 + 0.94 * go) - 0.012 * H * 4 * go * (1 - go)) / CELL)
      const r = vec2(cell.x - cx, cell.y - cy)
      if (abs(r.x) < 2.5 * S && r.y < 0 && r.y > -4 * S) {
        color = vec3(r.y > -3 * S && r.y < -1 ? vec3(1, 0.85, 0.5) : vec3(0.75, 0.2, 0.12))
      }
    }
    const top = vec2(cell.x - floor((loafAt() + 0.02 * TALL * H) / CELL), cell.y - floor((HORIZON + 0.985 * TALL) * H / CELL))
    if (abs(top.x) < 5 * S && top.y >= 0 && top.y < 2 * S + (abs(top.x - 2) < 1.5 ? 1 : 0)) {
      color = vec3(mod(top.x, 3) < 1.5 ? vec3(1, 0.8, 0.44) : vec3(0.3, 0.25, 0.18))
    }
  } else if (stage.w < 0.5) {
    // The bay: it keeps the sky's gold, broken by a light wind, and under the sun a road of sparks.
    const down = -1 * up
    const deep = 1 / (down * 8 + 0.1)
    const x = (at.x - sun.x) / H
    const f = vec2(x * deep * 9, deep * 8 + time * 0.2)
    const chop = noise(vec2(f * vec2(1, 3.4))) - 0.5
    const fine = noise(vec2(f.x * 2.6 + 9, deep * 27 - time * 0.35)) - 0.5
    const far = STAGE.sample(vec2((at.x + (chop * 14 + fine * 7) * smoothstep(0, 0.06, down)) / size.x, HORIZON + down * 1.25 + (chop * 0.055 + fine * 0.02) * smoothstep(0, 0.08, down) + 0.003), 0)
    const hush = hushAt(1.9)
    const ripple = chop + 0.55 * fine
    color = vec3(far.rgb * far.rgb * 2 * mix(vec3(0.84, 0.78, 0.86), vec3(0.42, 0.46, 0.68), smoothstep(0, 0.26, down)) * (0.95 + 0.7 * ripple) + vec3(0.003, 0.009, 0.026))
    const road = exp(-sq(x / (0.07 + 0.42 * down))) * smoothstep(0.02, 0.32, ripple + 0.24 * exp(-down * 7))
    const glint = smoothstep(0.4, 0.6, ripple) * exp(-down * 6)
    color = vec3(color + moonlight(vec3(1, 0.5, 0.18), hush) * (road * 1.1 * smoothstep(0.24, 0.12, down) + glint * 0.22) * (1 - 0.93 * party) + vec3(1, 0.9, 0.5) * near * smoothstep(0.1, 0.45, ripple) * 0.5)
    // Small waves run up the beach and leave a line of foam.
    const off = (floor(room().y / CELL) * CELL - at.x) / H
    if (off < 0.4 && down > 0.031) {
      const dist = (off - shore(down)) / down
      const surf = 0.07 + 0.06 * sin(time * 0.55 + down * 30) + 0.05 * (noise(vec2(off * 40, time * 0.3)) - 0.5)
      const foam = exp(-sq((dist - surf) / 0.028)) + 0.45 * exp(-sq((dist - surf - 0.15 - 0.03 * sin(down * 60)) / 0.014)) * smoothstep(0.42, 0.6, noise(vec2(down * 40, time * 0.2)))
      color = vec3(mix(color, moonlight(vec3(1, 0.84, 0.58), hush) * (1 - 0.5 * party), clamp(foam * 1.1, 0, 1)))
    }
  }
  return vec4(develop(max(color, vec3(0)), p.uv), 1)
})
const dial = (at: vec2, g: vec4, side: number, level: number, near: number, t: number, hue: vec3): vec4 => vec4(0)

//#include ink

// ---- on the bay ---------------------------------------------------------------------------------------------------

// Three flat barges lie at anchor where the margins are open: from them the last night of the year is lit.
const barge = (k: number): vec2 => {
  const c = column()
  const r = room()
  const wide = max(c.x - r.x, 0.15 * size.x)
  return vec2(k < 1.5 ? r.x + (k < 0.5 ? 0.24 : 0.82) * wide : r.y - 0.285 * size.y, (HORIZON - (k < 0.5 ? 0.075 : k < 1.5 ? 0.05 : 0.062)) * size.y)
}
// Four small sails and the ferry between the two cities, each over its own picture in the water.
const boatOf = (at0: vec2, a0: vec4, b0: vec4): vec4 => {
  if (a0.w > 7.5) {
    const q = vec2(floor((at0 - a0.xy) / a0.z))
    const long = b0.y > 0.5 ? 4 : 3
    const isHull = q.y >= 0 && q.y < 2 && abs(q.x) < long + q.y * 0.6
    const isBloom = q.y === 2 && abs(q.x) < long - 0.5 && q.x !== 0
    const flick = 0.85 + 0.15 * sin(time * 7 + a0.w * 3)
    const flame = q.x === 0 && q.y > 2 && q.y < 5
    const halo = exp(-1 * length(vec2(q.x, q.y - 3.5)) / 2.6) * 0.42 * flick
    const wet = q.y < 0 ? exp(-1 * abs(q.x - sin(q.y * 1.3 + time * 2)) * 1.1) * exp(q.y / 6) * 0.6 : 0
    const paint = flame ? vec3(1.2, 0.95, 0.55) * flick : isBloom ? vec3(0.9, 0.86, 0.82) * 0.8 : isHull ? (q.y > 0.5 ? vec3(0.62, 0.66, 0.74) : b0.z > 0.5 ? vec3(0.1, 0.3, 0.6) : vec3(0.4, 0.42, 0.5)) * 0.8 : vec3(0)
    const on = flame || isBloom || isHull ? 1 : 0
    return vec4(vec3(paint + vec3(1, 0.55, 0.2) * (halo + wet)) * b0.x, on * b0.x)
  }
  const c = vec2(floor((at0 - a0.xy) / a0.z))
  const isWet = c.y < 0
  const x = floor(c.x * b0.x + (isWet ? sin(c.y * 1.4 + time * 2) : 0) + 0.5)
  const y = isWet ? -1 - c.y : c.y
  const fade = isWet ? 0.4 : 1
  const off = hushAt(1.8)
  if (a0.w < 0.5) {
    const isHull = y < 3 && x > -19 + y && x < 18 + y
    const isDeck = y >= 3 && y < 7 && x > -16 && x < 15 || y >= 7 && y < 9 && x > 4 && x < 12
    const isPane = isDeck && (y === 4 || y === 5 || y === 8) && mod(x + 60, 3) > 0.5
    return isHull || isDeck ? vec4(vec3(isPane ? vec3(1, 0.8, 0.44) : y < 1 ? vec3(0.02, 0.05, 0.08) : moonlight(isHull ? vec3(0.06, 0.2, 0.34) : vec3(0.6, 0.46, 0.28), off)) * fade, isWet ? 0.4 : 1) : vec4(0)
  }
  if (a0.w > 4.5) {
    const isDeck = y < 3 && abs(x) < 13 + y * 0.6
    const isTube = y >= 3 && y < 6 && abs(x) < 10 && mod(x + 60, 4) < 1.5
    const lamp = y >= 3 && y < 5 && abs(x) > 11 && abs(x) < 13
    return isDeck || isTube || lamp ? vec4(vec3(lamp ? vec3(1, 0.4, 0.2) : moonlight(y > 1.5 && isDeck ? vec3(0.2, 0.1, 0.1) : vec3(0.045, 0.03, 0.05), off)) * fade, isWet ? 0.4 : 1) : vec4(0)
  }
  const s = a0.w > 2.5 ? 1 : 0.72
  const isHull = y < 2 && abs(x) < 5 * s + y
  const isMain = y >= 2 && y < 15 * s && x > -0.5 && x < 6 * s * (1 - y / 15 / s) + 1
  const isJib = y >= 2 && y < 12 * s && x < -0.5 && x > -5 * s * (1 - y / 12 / s) - 1
  const paint = isHull ? vec3(0.24, 0.13, 0.07) : isMain ? vec3(1, 0.86, 0.6) : vec3(0.85, 0.55, 0.28)
  return isHull || isMain || isJib ? vec4(moonlight(paint, off) * fade, isWet ? 0.35 : 1) : vec4(0)
}

// ---- what stands on our slope -------------------------------------------------------------------------------------

// Palms that rise over the treetops: a thin leaning trunk and a crown of long feathers.
const palmOf = (at0: vec2, a0: vec4, b0: vec4): vec4 => {
  const q = vec2(floor((at0 - a0.xy) / a0.z))
  const own = b0.y
  const tall = b0.x
  const wind1 = sin(wind() * 0.7 + a0.w * 1.3 + a0.x * 0.004)
  const lean = (own - 0.5) * 12
  const bow = lean * sq(clamp(q.y / tall, 0, 1)) + 0.8 * wind1 * sq(clamp(q.y / tall, 0, 1))
  const top = vec2(q.x - lean - 0.8 * wind1, q.y - tall)
  const sunny = a0.x < sunPlace().x ? 1 : -1
  const off = hushAt(2.2)
  let light = vec4(0)
  if (q.y < tall && abs(q.x - bow) < 1.1) {
    light = vec4(vec3((q.x - bow) * sunny > 0.2 ? vec3(0.42, 0.27, 0.11) : vec3(0.06, 0.05, 0.03)) * (mod(q.y, 4) < 0.5 ? 0.6 : 1), 1)
  }
  if (length(top) < 2.4) {
    light = vec4(0.16, 0.1, 0.03, 1)
  }
  for (let k = 0; k < 11; k++) {
    // A feather leaves the heart at its own angle and bends down under its weight; its leaflets hang from it like a comb.
    const a = -0.45 + k / 10 * (PI + 0.9) + 0.12 * (hash(vec2(k, a0.w)) - 0.5)
    const long = 19 + 6 * hash(vec2(k + 20, a0.w))
    const dir = cos(a) + 0.05 * wind1
    const s = top.x / (abs(dir) < 0.12 ? 0.12 * sign(dir + 0.0001) : dir)
    if (s > 0 && s < long) {
      const y = sin(a) * s * 1.05 - 0.036 * s * s
      const drop = y - top.y
      const hang = 5.2 * sin(PI * min(s / long * 0.9 + 0.12, 1))
      if (drop > -1.1 && drop < hang && (drop < 0.8 || mod(q.x + floor(drop * 0.6) + k, 2) < 0.5)) {
        const lit = dir * sunny > 0 ? 1 : 0
        light = vec4(drop < 0.8 ? mix(vec3(0.13, 0.22, 0.045), vec3(0.72, 0.62, 0.14), lit) : mix(vec3(0.014, 0.052, 0.024), vec3(0.09, 0.2, 0.05), lit), 1)
      }
    }
  }
  return vec4(moonlight(light.rgb, off) * light.w, light.w)
}
// A house with a flat roof on the left, and on it two children with kites.
const roofOf = (at0: vec2, a0: vec4, b0: vec4): vec4 => {
  const q = vec2(floor((at0 - a0.xy) / a0.z))
  const off = hushAt(2.2)
  let light = vec4(0)
  // Two children at the edge of the roof.
  const kid = vec2(q.x - 12, q.y - 20)
  for (let k = 0; k < 2; k++) {
    const b = vec2(kid.x - 7 * k, kid.y)
    const lift = sin(time * 1.6 + k * 2) > 0 ? 1 : 0
    const isLeg = b.y >= 0 && b.y < 3 && (b.x === 0 || b.x === 2)
    const isTop = b.y >= 3 && b.y < 7 && b.x >= 0 && b.x < 3
    const isHead = b.y >= 7 && b.y < 9 && b.x >= 0.5 && b.x < 2.5
    const isArm = b.x === -1 && b.y === 6 + lift || b.x === 3 && b.y === 6 || b.x === -2 && b.y === 7 + lift
    if (isLeg || isTop || isHead || isArm) {
      light = vec4(isTop ? (k < 0.5 ? vec3(0.95, 0.72, 0.08) : vec3(0.12, 0.4, 0.75)) : isLeg && b.y > 1.5 ? vec3(0.08, 0.12, 0.3) : vec3(0.26, 0.13, 0.07), 1)
    }
  }
  if (light.w > 0.5) {
    return vec4(moonlight(light.rgb, off), 1)
  }
  // Bare brick, one window, stairs, and the blue water tank.
  const isWall = abs(q.x) < 24 && q.y >= 0 && q.y < 18
  const isEdge = abs(q.x) < 26 && q.y >= 18 && q.y < 20
  const isTank = q.x > -21 && q.x < -9 && q.y >= 20 && q.y < 29 || q.x > -20 && q.x < -10 && q.y === 29
  const isPane = q.y > 6 && q.y < 14 && (q.x > -16 && q.x < -7 || q.x > 4 && q.x < 13)
  const isWire = q.y === 26 && q.x > -8 && q.x < 11 || q.x === 11 && q.y >= 20 && q.y < 27
  const isCloth = q.y > 21 && q.y < 26 && q.x > -7 && q.x < 9 && mod(q.x + 7, 5) < 3.5
  const course = floor(q.y / 3)
  const isJoint = mod(q.y, 3) < 0.5 || mod(q.x + 3 * mod(course, 2) + 60, 6) < 0.5
  if (isPane) {
    const isBar = q.x === -12 || q.x === 8
    return vec4(isBar ? vec3(0.2, 0.09, 0.03) : vec3(1, 0.7, 0.28) * (q.y > 11 ? 0.75 : 1), 1)
  }
  if (isWall || isEdge) {
    return vec4(moonlight(vec3(isEdge ? vec3(0.42, 0.34, 0.24) : vec3(vec3(isJoint ? vec3(0.2, 0.1, 0.05) : vec3(0.42, 0.15, 0.06)) * (0.75 + 0.3 * hash(vec2(floor((q.x + 3 * mod(course, 2)) / 6), course))))), off), 1)
  }
  if (isTank) {
    return vec4(moonlight(vec3(vec3(0.05, 0.28, 0.6) * (q.x > -13 ? 1.7 : q.x < -19 ? 0.5 : 1) * (q.y > 27.5 ? 0.7 : 1)), off), 1)
  }
  if (isCloth || isWire) {
    const k = floor((q.x + 7) / 5)
    return vec4(moonlight(isWire ? vec3(0.12, 0.1, 0.08) : k < 0.5 ? vec3(0.9, 0.85, 0.7) : k < 1.5 ? vec3(0.85, 0.2, 0.3) : vec3(0.95, 0.7, 0.15), off), 1)
  }
  return vec4(0)
}

// ---- the people on the beach --------------------------------------------------------------------------------------

// Altinha: five friends in a ring keep a ball in the air. Every HOP seconds it reaches the next one, across the ring.
const HOP = 1.25
const mate = (j: number): vec2 => vec2(43 * cos(j * 1.2566 + 0.5), 11 * sin(j * 1.2566 + 0.5))
const skin = (k: number): vec3 => vec3(k < 0.3 ? vec3(0.17, 0.07, 0.03) : k < 0.6 ? vec3(0.36, 0.16, 0.07) : k < 0.8 ? vec3(0.55, 0.28, 0.13) : vec3(0.78, 0.45, 0.24))
const cloth = (k: number): vec3 => vec3(k < 0.2 ? vec3(0.95, 0.78, 0.1) : k < 0.4 ? vec3(0.1, 0.42, 0.8) : k < 0.6 ? vec3(0.85, 0.12, 0.3) : k < 0.8 ? vec3(0.1, 0.5, 0.22) : vec3(0.92, 0.9, 0.84))
// Twelve who stroll along the water, six sunshades, the five and their ball: from far to near.
const personOf = (at0: vec2, a0: vec4, b0: vec4): vec4 => {
  const q = vec2(floor((at0 - a0.xy) / a0.z))
  const i = a0.w
  const own = b0.x
  const tall = b0.z
  const off = hushAt(2.2)
  // By night the floodlight keeps the five as bright as day.
  const late = 1 - (i > 17.5 ? 0.1 : 0.6) * partyOf(partyAge())
  if (i > 22.5) {
    return length(q) < 1.6 ? vec4(q.y > -0.5 ? vec3(1, 1, 0.94) : vec3(0.8, 0.62, 0.42), 1) : length(q) < 2.4 ? vec4(0.06, 0.03, 0.02, 0.8) : vec4(0)
  }
  // The long shadow falls toward us, away from the low sun.
  const back = -1 * q.y / 0.42
  const foot = vec2(q.x - 0.72 * back, back)
  if (i > 11.5 && i < 17.5) {
    // A sunshade, its cloth in two colors, a towel and somebody on it.
    const r = 0.52 * tall
    const dome = q.y - 0.62 * tall
    const isTop = dome >= 0 && length(vec2(q.x, dome * 1.15)) < r
    const isPole = q.x === 0 && q.y >= 0 && dome < 0
    const isBody = q.y >= 0 && q.y < 2 && q.x > 0.35 * r && q.x < 0.35 * r + 5 || q.y >= 2 && q.y < 4 && q.x > 0.35 * r + 3 && q.x < 0.35 * r + 5
    if (isTop || isPole) {
      const wedge = mod(floor((q.x + 40) / max(floor(r * 0.42), 1)), 2)
      const dye = vec3(wedge < 0.5 ? cloth(own) : own > 0.8 ? vec3(0.9, 0.2, 0.1) : vec3(1, 0.86, 0.6))
      return vec4(moonlight(vec3(isPole ? vec3(0.2, 0.13, 0.08) : vec3(dye * (q.x < 0 ? 1 : 0.62))), off) * late, 1)
    }
    if (isBody) {
      return vec4(moonlight(skin(b0.y), off) * late, 1)
    }
    return length(vec2((q.x - 0.3 * tall) / r, (q.y + 1.5) / 2.6)) < 1 ? vec4(vec3(0.02, 0.012, 0.01), 0.5) : vec4(0)
  }
  let part1 = 0
  if (i < 11.5) {
    // Somebody far off: head, body, legs that walk.
    const y = q.y / tall
    const step = sin(time * 3.2 + own * 40) > 0 ? 1 : 0
    const wide = tall > 7 ? 1 : 0
    const isIn = q.x >= 0 && q.x <= wide
    part1 = isIn && y >= 0 && y < 0.4 && (tall < 6 || wide < 0.5 || q.x === step) ? 1 : isIn && y >= 0.4 && y < 0.8 ? 2 : isIn && y >= 0.8 && y < 1 ? 3 : 0
    if (part1 < 0.5) {
      return q.y < 0 && foot.y < tall && foot.x >= -0.5 && foot.x < 1.5 ? vec4(vec3(0.02, 0.012, 0.01), 0.45) : vec4(0)
    }
    return vec4(moonlight(vec3(part1 > 1.5 && part1 < 2.5 ? cloth(b0.y) : skin(own)), off) * late, 1)
  }
  // One of the five. He looks to the middle, and lifts a foot when the ball comes.
  const j = i - 18
  const n = floor(time / HOP + 0.5)
  const isMine = mod(n * 2, 5) === j ? 1 : 0
  const kick = isMine * smoothstep(0.42, 0.08, abs(fract(time / HOP + 0.5) - 0.5))
  const face = mate(j).x > 0 ? -1 : 1
  const bob = isMine > 0.5 ? 0 : sin(time * 2.2 + own * 20) > 0.4 ? 1 : 0
  const s = vec2(vec2(q.x * face, q.y) / 1.36)
  const cast = vec2(foot / 1.36)
  const hip = vec2(0, 6 - 0.4 * bob)
  const neck = vec2(-0.9 * kick, 10.6 - 0.6 * bob)
  const knee = vec2(mix(vec2(1.6, 3), vec2(3.4, 6), vec2(kick)))
  const toe = vec2(mix(vec2(2.4, 0), vec2(6, 7), vec2(kick)))
  const legs = min(min(toLine(s, hip, vec2(-1.2, 3)), toLine(s, vec2(-1.2, 3), vec2(-1.8, 0))), min(toLine(s, hip, knee), toLine(s, knee, toe)))
  const arms = min(min(toLine(s, neck, vec2(3.2, 8.6 + kick)), toLine(s, vec2(3.2, 8.6 + kick), vec2(4.6, 10.2 + 2 * kick))), min(toLine(s, neck, vec2(-3.2, 8.6 + kick)), toLine(s, vec2(-3.2, 8.6 + kick), vec2(-4.8, 9.6 + 2.4 * kick))))
  const trunk = toLine(s, hip, neck)
  const head = length(vec2(s - neck - vec2(0.2, 2.6)))
  const isShort = toLine(s, vec2(0, 6.4), vec2(mix(vec2(0.6, 4.4), knee, vec2(0.4)))) < 1.5
  const isTop = own > 0.55 && trunk < 1.35 && s.y > 8
  if (head < 1.75) {
    return vec4(moonlight(vec3(s.y > neck.y + 3 || s.x < -0.6 ? vec3(0.03, 0.016, 0.01) : skin(own)), off) * late, 1)
  }
  if (isShort || isTop) {
    return vec4(moonlight(cloth(fract(b0.y * 3 + j * 0.2)), off) * late, 1)
  }
  if (trunk < 1.35 || legs < 0.72 || arms < 0.66) {
    // The sun behind them draws a gold line down one side.
    return vec4(moonlight(vec3(skin(own) * (q.x < -0.5 ? 1.9 : 1)), off) * late, 1)
  }
  return q.y < 0 && cast.y < tall && abs(cast.x) < (cast.y > 5 && cast.y < 11 ? 1.8 : 1.2) ? vec4(vec3(0.02, 0.012, 0.01), 0.5) : vec4(0)
}

// Boats, then the people on the beach, the palms, and the house: one pass, from far to near.
const places = shapes({ count: 4, instances: 74, draw: 'strip', into: PIX, cover: 0.88 }, (v: number, i: number) => {
  if (i < 41.5) {
    const m = i - 0
    const unit = artPixel()
    if (m > 7.5) {
      // Small boats with a candle and white flowers, set on the water for the lady of the sea. They leave the shore and drift out.
      const age = partyAge()
      const h1 = hash(vec2(m - 8, 181))
      const h2 = hash(vec2(m - 8, 183))
      const c = column()
      const r = room()
      const isEast = m > 27.5
      const w = 0.055 + 0.2 * h2
      const drift = 0.0035 * min(age, LAST) + 0.004 * sin(time * 0.5 + m)
      const x = isEast ? r.y - (shore(w) + 0.022 + 0.13 * h1 + drift) * size.y : r.x + (c.x - r.x + 0.08 * size.y) * h1 + drift * size.y
      const y = (HORIZON - w) * size.y + 0.7 * sin(time * 1.1 + m * 2)
      const isDry = !isEast && y < (bankAt(x) + 0.028) * size.y
      const on = partyOf(age) * smoothstep(0, 0.5, age - 0.2 - 0.9 * (isEast ? h1 : 1 - h2))
      const o = snap(vec2(x, y))
      return { at: onto(vec2(o + corner(v, vec2(-6, -9), vec2(7, 9)) * unit)), a: vec4(o, unit, i), b: vec4(on, w > 0.12 ? 1 : 0, h1, 0), hide: isDry || on < 0.02 }
    }
    const own = hash(vec2(m, 41))
    const isFerry = m < 0.5
    const way = own > 0.5 || isFerry ? 1 : -1
    const run = fract(time / (isFerry ? 170 : 400 + 200 * own) + (isFerry ? 0.38 : 0.23 * m + 0.13))
    const x = way > 0 ? mix(-60, size.x + 60, run) : mix(size.x + 60, -60, run)
    const y = size.y * (HORIZON - (isFerry ? 0.042 : 0.02 + 0.035 * m * 0.55)) + 0.6 * sin(time * 0.7 + m)
    const o = snap(m > 4.5 ? barge(m - 5) : vec2(x, y))
    return { at: onto(vec2(o + corner(v, vec2(-22, -9), vec2(22, isFerry ? 10 : 16)) * unit)), a: vec4(o, unit, i), b: vec4(m > 4.5 ? 1 : way, own, 0, 0), hide: m > 4.5 && partyOf(partyAge()) < 0.02 || m < 4.5 && x > room().y - (isFerry ? 0.24 : 0.3) * size.y }
  }
  if (i < 65.5) {
    const m = i - 42
    const unit = artPixel()
    const own = hash(vec2(m, 131))
    const two = hash(vec2(m, 137))
    let at = vec2(0)
    let tall = 0
    if (m < 11.5) {
      const w = 0.055 + 0.15 * (m / 12) + 0.012 * sin(time * 0.03 * (own - 0.5) + own * 30)
      at = ground(mix(inland(w) + 0.25 * w, shore(w) - 0.1 * w, fract(own * 5 + time * 0.004 * (two - 0.5))), w)
      tall = max(0.08 * w * size.y / unit, 3)
    } else if (m < 17.5) {
      const w = 0.09 + 0.028 * (m - 12)
      at = ground(mix(inland(w) + 0.35 * w, shore(w) - 0.35 * w, mod(m, 2) < 0.5 ? 0.25 + 0.2 * own : 0.62 + 0.25 * own) - (m > 16.5 ? 0.07 : 0), w)
      tall = 0.13 * w * size.y / unit
    } else if (m < 22.5) {
      at = vec2(ringAt() + mate(m - 18) * unit)
      tall = 14
    } else {
      // The ball, on its way from one to the next.
      const n = floor(time / HOP)
      const f = fract(time / HOP)
      const from = mate(mod(n * 2, 5))
      const to = mate(mod(n * 2 + 2, 5))
      const more = nearAt(ringAt(), 90)
      at = vec2(ringAt() + (mix(from, to, vec2(f)) + vec2(0, 11 + (26 + 16 * more) * 4 * f * (1 - f))) * unit)
    }
    const o = snap(at)
    return { at: onto(vec2(o + corner(v, m < 17.5 ? vec2(-12, -6) : m < 22.5 ? vec2(-11, -8) : vec2(-3, -3), m < 17.5 ? vec2(14, 17) : m < 22.5 ? vec2(20, 23) : vec2(3, 3)) * unit)), a: vec4(o, unit, i), b: vec4(own, two, tall, 0), hide: i < 0 }
  }
  if (i < 72.5) {
    const m = i - 66
    const c = column()
    const r = room()
    const unit = artPixel()
    const isLeft = m < 3.5
    const f = m < 0.5 ? 0.06 : m < 1.5 ? 0.86 : m < 2.5 ? 0.3 : m < 3.5 ? 0.17 : m < 4.5 ? 0.93 : m < 5.5 ? 0.08 : 0.8
    const x = mix((isLeft ? 0.3 * f : 0.7 + 0.3 * f) * size.x, isLeft ? r.x + f * (c.x - r.x) : c.y + f * (r.y - c.y), r.w)
    const tall = 34 + 26 * hash(vec2(m, 43))
    const o = snap(isLeft ? vec2(x, (bankAt(x) - 0.035) * size.y) : m < 4.5 ? ground(0.012, 0.236) : m < 5.5 ? ground(0.062, 0.186) : ground(0.262, 0.3))
    return { at: onto(vec2(o + corner(v, vec2(-34, -4), vec2(34, tall + 10)) * unit)), a: vec4(o, unit, i), b: vec4(tall, hash(vec2(m, 47)), 0, 0), hide: i < 0 }
  }
  const m = i - 73
  const c = column()
  const r = room()
  const unit = artPixel()
  const x = mix(0.13 * size.x, r.x + 0.58 * (c.x - r.x), r.w)
  const o = snap(vec2(x, (bankAt(x) - 0.028) * size.y))
  return { at: onto(vec2(o + corner(v, vec2(-30, -2), vec2(30, 42)) * unit)), a: vec4(o, unit, i), b: vec4(0), hide: i < 0 }
}, (p: Spot): vec4 => {
  const n = floor(p.a.w + 0.5)
  if (n < 41.5) {
    return boatOf(p.point, vec4(p.a.xyz, n - 0), p.b)
  }
  if (n < 65.5) {
    return personOf(p.point, vec4(p.a.xyz, n - 42), p.b)
  }
  if (n < 72.5) {
    return palmOf(p.point, vec4(p.a.xyz, n - 66), p.b)
  }
  return roofOf(p.point, vec4(p.a.xyz, n - 73), p.b)
})

// ---- the kites ----------------------------------------------------------------------------------------------------

const hueOf = (side: number): vec3 => vec3(mix(moonlit(side, tone(side, levelOf(side))), vec3(1, 0.72, 0.26), asking() * (0.4 + 0.4 * sin(time * 2.4))))
const spread = (side: number): vec4 => {
  const g = gauge(side > 0.5)
  const more = 0.42 * (g.y - g.x) * g.w
  return vec4(side > 0.5 ? max(g.x - more, room().z + 40) : g.x, side > 0.5 ? g.y : min(g.y + more, room().z - 40), g.z + 8, size.y - g.z - 34)
}
// How large they are: in a narrow window smaller, so that each still has its own place in the sky, and in a flat one too, so that
// no tail hangs into the numbers.
const cut = (f: vec4): number => min(mix(clamp((f.y - f.x) / 450, 0.5, 1), 1, room().w), clamp(f.w / 89, 0.5, 1))
const flown = (k: number, side: number): number => clamp(levelOf(side) / 10 - k, 0, 1)
// Where kite k flies: ten places from left to right in three heights. One that is on its way comes up from below.
const berth = (k: number, side: number, t: number): vec2 => {
  const f = spread(side)
  const lane = mod(k * 2 + side, 3)
  const far = flown(k, side)
  const s = cut(f)
  const e = 2 - 2 * s
  return vec2(f.x + (k + 0.5) * 0.1 * (f.y - f.x) + mix(5, 1.5, e) * sin(t * 0.7 + k * 2.1 + side), f.z + f.w * (mix(0.26, 0.15, e) + mix(0.31, 0.47, e) * lane + 0.06 * (1 - e) * hash(vec2(k, 53 + side))) + mix(4, 1.5, e) * sin(t * 1.1 + k * 1.7) - (far > 0.01 ? 26 * s * (1 - far) : 0))
}
// A kite, counted in pixels from its middle, its nose up: paper in two colors over two crossed sticks. kind picks the pattern.
const paper = (q: vec2, kind: number, stick: number, one: vec3, two: vec3): vec4 => {
  const wide = q.y > 1 ? 6.4 - (q.y - 1) * 1.15 : 6.4 + (q.y - 1) * 0.72
  if (abs(q.x) > wide || q.y > 7 || q.y < -8) {
    return vec4(0)
  }
  const isStick = abs(q.x) < stick || abs(q.y - 1) < stick
  const isTwo = kind < 0.5 ? q.x * (q.y - 1) > 0 : kind < 1.5 ? abs(q.x) + abs(q.y - 1) * 0.8 < 3.6 : kind < 2.5 ? q.y < 1 : kind < 3.5 ? abs(abs(q.x) - 3) < 1.2 : length(vec2(q.x, q.y - 1)) < 2.7
  return vec4(vec3(isTwo ? two : one) * (isStick ? 0.55 : q.x > 0 ? 1 : 0.82), 1)
}
// The line down to the hand that holds it, bright near the kite and hardly there farther on.
const lines = shapes({ count: 96, instances: 26, draw: 'strip', into: PIX, cover: 0.37 }, (v: number, i: number) => {
  if (i > 19.5) {
    // While the conversation is compacted: the ribbons of the six that chase each other round the lying eight.
    const m = i - 20
    const s = floor(v / 2) / 47
    const u = m / 6 + time * 0.085 - s * 0.158
    const at = knot(u)
    const to = vec2(knot(u + 0.002) - knot(u - 0.002))
    const n = vec2(vec2(-1 * to.y, to.x) / max(length(to), 0.001))
    const flap = 5 * sin(s * 16 - time * 4 + m * 2) * s
    const wide = 5.5 * (1 - 0.75 * s)
    return { at: onto(vec2(at + n * (flap + (mod(v, 2) > 0.5 ? wide : -1 * wide)))), a: vec4(samba(m), s), b: vec4(mod(v, 2), 0, 0, 0), hide: packing() < 0.02 }
  }
  const side = i > 9.5 ? 1 : 0
  const k = i - side * 10
  const t = wind()
  const top = berth(k, side, t)
  const c = column()
  const r = room()
  const foot = vec2(side < 0.5 ? mix(0.15 * size.x, r.x + 0.64 * (c.x - r.x), r.w) : mix(0.9 * size.x, c.y + 0.52 * (r.y - c.y), r.w), 0.17 * size.y)
  const u = floor(v / 2) / 47
  const at = vec2(mix(top, foot, u) - vec2(0, 0.05 * size.y * 4 * u * (1 - u)))
  return { at: onto(vec2(at + vec2(mod(v, 2) > 0.5 ? 1 : -1, 0))), a: vec4(u, 0, 0, 0), b: vec4(0, 1, 0, 0), hide: flown(k, side) < 0.02 || levelOf(side) < 0 }
}, (p: Spot): vec4 => {
  if (p.b.y < 0.5) {
    const on = packing() * (p.a.w > 0.97 ? 0 : 1)
    const fold = 0.62 + 0.38 * sin(p.a.w * 16 - time * 4 + 1)
    return vec4(p.a.rgb * fold * on, on)
  }
  const thin = 0.06 + 0.6 * exp(-14 * p.a.x)
  return vec4(vec3(1, 0.94, 0.76) * thin * 0.8, thin * 0.8)
})
const kites = shapes({ count: 4, instances: 26, draw: 'strip', into: PIX, cover: 0.6 }, (v: number, i: number) => {
  if (i > 19.5) {
    // The six themselves: a kite of its own cut and color each.
    const m = i - 20
    const u = m / 6 + time * 0.085
    const at = snap(knot(u))
    const to = vec2(knot(u + 0.004) - knot(u))
    return { at: onto(vec2(at + corner(v, vec2(-12, -12), vec2(12, 12)) * artPixel())), a: vec4(at, 20 + m, atan(to.y, to.x)), b: vec4(samba(m), artPixel()), hide: packing() < 0.3 }
  }
  const side = i > 9.5 ? 1 : 0
  const k = i - side * 10
  const t = wind()
  const at = snap(berth(k, side, t))
  const unit = artPixel()
  const s = cut(spread(side))
  return { at: onto(vec2(at + corner(v, vec2(-17, -36), vec2(17, 17)) * unit * s)), a: vec4(at, k, flown(k, side)), b: vec4(hueOf(side), unit + s), hide: levelOf(side) < 0 }
}, (p: Spot): vec4 => {
  if (p.a.z > 19.5) {
    const m = floor(p.a.z - 19.5)
    const c = vec2(floor((p.point - p.a.xy) / p.b.w))
    return paper(vec2(floor(turn2(c, PI / 2 - p.a.w) + 0.5)), mod(m, 5), 0.5, vec3(p.b.rgb), vec3(1, 0.95, 0.78))
  }
  const unit = floor(p.b.w / CELL) * CELL
  const s1 = p.b.w - unit
  const q = vec2(floor((floor((p.point - p.a.xy) / unit) + 0.001) / s1 + 0.5))
  const k = p.a.z
  if (p.a.w < 0.01) {
    // One that is still to come: four dots and a faint edge.
    const e = abs(abs(q.x) * 0.95 + abs(q.y) * 0.8 - 8)
    return e < 0.5 / s1 ? vec4(p.b.rgb * 0.16 + 0.04, 0.32) : vec4(0)
  }
  const on = smoothstep(0, 0.25, p.a.w)
  const stir = stirAt(p.a.xy)
  const lean = 0.34 * (s1 > 0.6 ? 1 : 0.4) * sin(time * 0.9 + k * 1.9) + 0.5 * stir * sin(time * 2.6 + k)
  const r = vec2(turn2(q, -1 * lean) / 1.55)
  const pale = mod(k, 2) < 0.5 ? vec3(1, 0.95, 0.78) : vec3(p.b.rgb * p.b.rgb * 0.3 + vec3(0.0, 0.02, 0.02))
  const face = paper(r, mod(k * 3, 5), s1 > 0.6 ? 0.5 : 0, vec3(p.b.rgb), pale)
  if (face.w > 0.5) {
    // Light runs through them while Claude works.
    const run = 0.5 * busy() * exp(-sq((fract(time * 0.35 - k * 0.1) - 0.5) * 7))
    return vec4(face.rgb * (1 + run + 0.4 * stir) * on, on)
  }
  // The tail: strips of paper on a thread.
  const s = -11 - q.y
  const w = 0.42 * max(s, 0)
  const x = lean * -11 + min(w, 4.2) * sin(s * 0.33 - time * 2.2 + k)
  if (s > -1.5 && s < 23 * min(s1 + 0.25, 1) && abs(q.x - floor(x + 0.5)) < (mod(s, 5) < 2 ? 2.2 : 0.6)) {
    return vec4((mod(s, 5) < 2 ? (mod(floor(s / 5), 2) < 0.5 ? p.b.rgb : vec3(1, 0.95, 0.78)) : p.b.rgb * 0.5) * on * (1 - 0.02 * s), on)
  }
  return vec4(0)
})

// ---- the lights of the last night ----------------------------------------------------------------------------------

// Reveillon. Nothing bursts into a ball here: palm trees of light grow from the barges, a golden trunk and long fronds that bend
// down to the water, fans of sparks stand at their feet, and gold pours down the fronts of the high houses, as it does on the last
// night of the year. What hangs over the water stands in it a second time.
const TREES = 4
const SPAN = 3.8
// Where spark j of tree k is, in points, and its light in w; z tells gold from green.
const palmAt = (k: number, j: number, age: number): vec4 => {
  const own = age - 0.02 - 0.95 * k
  const n = floor(max(own, 0) / SPAN)
  const t = own - n * SPAN
  const h1 = hash(vec2(k * 7 + n, 151))
  const from = barge(mod(k + n, 3))
  const high = (0.27 + 0.07 * h1 - (mod(k + n, 3) > 1.5 ? 0.02 : 0)) * size.y
  const top = vec2(from.x + (h1 - 0.5) * 0.05 * size.y, from.y + high)
  if (own < 0) {
    return vec4(0)
  }
  if (j < 40) {
    // The trunk: a rocket's thick tail, which stays and sinks a little.
    const u = j / 39
    const rise = 1 - exp(-4.2 * t)
    const y = min(u, rise)
    const sway = 0.012 * size.y * sin(u * 3.1) * (h1 - 0.5) * 2
    return vec4(mix(from.x, top.x, u) + sway + (hash(vec2(j, 9)) - 0.5) * 3, from.y + high * y - 5 * t * t, 0, (u > rise ? 0 : 1) * smoothstep(2.9, 0.9, t) * (0.7 + 0.3 * u))
  }
  const m = j - 40
  const arm = floor(m / 17)
  const q = (m - arm * 17) / 16
  // Fronds in all directions but straight down, each a drawn-out trail.
  const a = mix(-0.32, PI + 0.32, (arm + 0.5) / 13) + 0.16 * (hash(vec2(arm, k + n * 5)) - 0.5)
  const life = t - 0.48
  const lag = max(life - q * 0.85, 0)
  const far = (0.125 + 0.035 * hash(vec2(arm + 20, k + n))) * size.y * (1 - exp(-2.1 * lag))
  const at = vec2(top + vec2(cos(a) * 1.08, sin(a) * 0.78) * far - vec2(0, 0.036 * size.y * lag * lag))
  return vec4(at, 1, life < 0 || lag <= 0 ? 0 : smoothstep(3.1, 1.2, life) * (1 - 0.72 * q))
}
const SPARKS = 261
const FANS = 150
const FALL = 300
const lights = shapes({ count: 1, instances: 2988, draw: 'points', into: PIX, cover: 0.56, blend: 'add' }, (v: number, i: number) => {
  // First the sparks in the water, then those in the air.
  const isWet = i < 1493.5
  const j = isWet ? i : i - 1494
  const age = partyAge()
  const unit = artPixel()
  let at = vec2(0)
  let power = 0
  let hue = vec3(1, 0.68, 0.26)
  let foot = 0
  if (j < SPARKS * TREES) {
    const k = floor(j / SPARKS)
    const spark = palmAt(k, j - k * SPARKS, age)
    const n = floor(max(age - 0.02 - 0.95 * k, 0) / SPAN)
    at = vec2(spark.xy)
    power = spark.w * (0.78 + 0.34 * sin(age * 11 + j * 2.4))
    // Gold first, then the green of leaves, or silver.
    const leaf = mod(k + n * 3, 4)
    hue = vec3(spark.z < 0.5 ? vec3(1, 0.62, 0.22) : leaf > 1.5 && leaf < 2.5 ? mix(vec3(1, 0.8, 0.4), vec3(0.2, 0.95, 0.42), smoothstep(0.5, 1.5, age - 0.02 - 0.95 * k - n * SPAN)) : leaf < 1.5 ? vec3(1, 0.7, 0.28) : vec3(0.86, 0.92, 1))
    foot = barge(mod(k + n, 3)).y
  } else if (j < SPARKS * TREES + FANS) {
    // Fans at the barges: sparks that leap and fall back within a second.
    const m = j - SPARKS * TREES
    const k = mod(m, 3)
    const own = hash(vec2(m, 161))
    const t = fract(age * 1.05 + own)
    const a = PI / 2 + (hash(vec2(m, 163)) - 0.5) * 1.5
    const from = barge(k)
    at = vec2(from + vec2(cos(a) * 0.1 * t, 0.012 + sin(a) * 0.27 * t - 0.25 * t * t) * size.y)
    power = smoothstep(1, 0.45, t) * smoothstep(own * 0.25, own * 0.25 + 0.1, age)
    hue = vec3(mix(vec3(1, 0.74, 0.36), vec3(1, 0.42, 0.1), t) * (isWet ? 0.4 : 0.8))
    foot = from.y
  } else {
    // The golden fall: from the roofs of the houses behind the beach down to the trees.
    const m = j - SPARKS * TREES - FANS
    const string = floor(m / 25)
    const w = 0.19 * pow(0.3, (string + 0.5) / 12)
    const t = fract((m - string * 25 + age * 7 + hash(vec2(string, 171)) * 9) / 25)
    at = vec2(ground(inland(w) + 0.002, w) + vec2(0, w * size.y * 1.5 * (1 - t * 0.86)))
    power = smoothstep(1, 0.75, t) * smoothstep(0, 0.25, age - 0.25 - t * 0.7 - 0.07 * string) * (0.5 + 0.5 * hash(vec2(m, 173 + floor(age * 7))))
    hue = vec3(mix(vec3(1, 0.86, 0.5), vec3(1, 0.5, 0.12), t))
  }
  const lift = at.y - foot
  if (isWet) {
    const sway = noise(vec2(at.x * 0.03, at.y * 0.06 - age * 1.3)) - 0.5
    at = vec2(at.x + 16 * sway, foot - 6 - 0.5 * lift + 8 * sway)
    power = power * 0.62 * (0.35 + step2(-0.08, sway))
  }
  // Nothing is mirrored in the trees or on the sand.
  const w = HORIZON - at.y / size.y
  const isDry = isWet && (foot <= 0 || lift < 0 || at.y < (bankAt(at.x) + mix(0.13, 0.058, room().w)) * size.y && at.x < room().z || w < 0.012 || at.x > room().y - (shore(max(w, 0.03)) + 0.012) * size.y)
  const on = power * partyOf(age)
  return { at: onto(snap(at)), size: (isWet ? 2 : 2.5) * unit, a: vec4(hue * on, isWet ? 1 : 0), hide: on < 0.02 || isDry }
}, (p: Spot): vec4 => {
  const d = length(vec2(p.coord - 0.5)) * 5
  return vec4(p.a.rgb * (p.a.w > 0.5 ? 0.9 : d < 1.1 ? 1.15 : 0.22 * exp(-1 * d * 0.5)), 0)
})
export default shader({ fps: 30, passes: [GLYPH, PAIRS, LAND, HILLS, PULSE, SHOW, STAGE, PIX, places, lights, lines, kites, instruments, PAINT, view] })
