// Fuji. The mountain across a still lake at first light, a five-storied pagoda among cherry trees, a white express at the far
// shore, and petals on the wind. The two instruments are gusts:
// every tenth that is used sends one more petal on its way, and its trail stays in the air.
//#include head

const NIGHT = vec3(0.014, 0.014, 0.046)
const LOOP = 1
// How many windows the instruments may cover.
const INK = 0.18
const SHADE = 0.44
const SWAY = 0.6
const HORIZON = 0.36
const TRAIL = vec3(1, 0.86, 0.92)
// How long the express takes to pass, in seconds, and how long the line stays empty.
const voyage = (): number => 8 + size.x / 700
const REST = 18

//#include frame
//#include develop

// Cherry for the context, wisteria for the hours. Both burn to red as they run out.
const tone = (side: number, level: number): vec3 => {
  const calm = side > 0.5 ? vec3(0.58, 0.42, 1) : vec3(1, 0.42, 0.62)
  const warm = side > 0.5 ? vec3(1, 0.5, 0.36) : vec3(1, 0.62, 0.3)
  return vec3(mix(mix(calm, warm, smoothstep(66, 78, level)), vec3(1, 0.1, 0.1), smoothstep(82, 96, level)))
}
const step2 = (edge: number, x: number): number => (x > edge ? 1 : 0)
const artPixel = (): number => max(floor(size.y / 900 + 0.35), 1) * CELL

// ---- the far shore ------------------------------------------------------------------------------------------------

// The mountain stands in the right third of what is in view.
const middle = (): number => floor(mix(room().x, room().y, 0.715) / CELL) * CELL
// The mountain's outline: long even slopes that steepen to a flat, notched top.
const cone = (x: number): number => 0.292 * exp(-max(abs(x + 0.004) - 0.03, 0) / 0.235) + (abs(x) < 0.034 ? 0.006 * noise(vec2(x * 130, 3)) : 0)
const sky = (up: number, x: number): vec3 => {
  const low = vec3(mix(vec3(0.74, 0.37, 0.25) * (0.75 + 0.35 * exp(-abs(x - 0.35) * 1.4)), vec3(0.42, 0.18, 0.27), smoothstep(0, 0.15, up)))
  const mid = vec3(mix(low, vec3(0.105, 0.072, 0.19), smoothstep(0.1, 0.34, up)))
  return vec3(mix(mid, vec3(0.0115, 0.014, 0.05), smoothstep(0.28, 0.68, up)))
}
// The bank on our side, in window heights: low before the conversation, higher at both sides of it.
const bankAt = (x: number): number => {
  const c = column()
  const off = (abs(x - 0.5 * (c.x + c.y)) - 0.5 * (c.y - c.x)) / size.y
  return 0.028 + 0.105 * smoothstep(-0.14, 0.2, off) + 0.012 * noise(vec2(x * 0.012, 5)) + 0.004 * noise(vec2(x * 0.11, 8))
}

// The sky, the mountain and the hills, which hardly move. Alpha: how much of the stars shows.
const FAR: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  if (!isDue(p.cell, p.point)) {
    return FAR.at(p.cell)
  }
  const H = size.y
  const at = p.point
  const cell = vec2(floor(p.cell))
  const y = at.y / H - HORIZON
  if (y < 0) {
    return vec4(0)
  }
  const x = (at.x - middle()) / H
  const up = y
  // With a used-up limit it is night, with a full moon. When it is filled again the sun stands on the summit for a moment, and
  // its light spreads from there.
  const peak = vec2(x, up - 0.287)
  const wake = 0.5 + 1.5 * length(peak)
  const hush = hushAt(wake)
  const near = nearAt(at, 110)
  let color = sky(up, x)
  // Bars of cloud, lit from under, and the last stars.
  const w = vec2(x + 3 + time * 0.003, up)
  const puff = noise(vec2(w.x * 1.9, w.y * 13)) * 0.6 + noise(vec2(w.x * 5.4 + 3, w.y * 33)) * 0.4
  const low = noise(vec2(w.x * 1.9, (w.y - 0.011) * 13)) * 0.6 + noise(vec2(w.x * 5.4 + 3, (w.y - 0.011) * 33)) * 0.4
  const cloud = smoothstep(0.52, 0.7, puff) * smoothstep(0.1, 0.2, up) * smoothstep(0.56, 0.34, up)
  color = vec3(mix(color, mix(vec3(0.13, 0.08, 0.2), vec3(0.78, 0.34, 0.36) * exp(-up * 1.8), clamp((puff - low) * 7 + 0.4, 0, 1)), cloud * 0.75))
  color = vec3(moonlight(color, hush))
  if (hush > 0) {
    const m = length(vec2(x + 0.2, up - 0.31 - 0.03 * turns().x))
    const sea = noise(vec2(x * 60 + 4, up * 60)) * 0.6 + noise(vec2(x * 140, up * 140)) * 0.4
    color = vec3(color + (m < 0.034 ? vec3(0.95, 0.93, 0.8) * (0.72 + 0.5 * smoothstep(0.35, 0.65, sea)) : vec3(0.2, 0.24, 0.36) * (exp(-(m - 0.034) / 0.03) * 0.9 + exp(-(m - 0.034) / 0.14) * 0.3)) * hush)
  }
  const sunny = smoothstep(0.1, 1.1, turns().y) * smoothstep(6.5, 3, turns().y)
  if (sunny > 0) {
    // Long rays, uneven as the haze is, and a white heart that the summit cuts.
    const ray = pow(0.5 + 0.5 * cos(atan(peak.y, peak.x) * 7 + 0.5), 5) * 0.8 + pow(0.5 + 0.5 * cos(atan(peak.y, peak.x) * 11 - 1), 9) * 0.5
    const r = length(peak)
    color = vec3(color + (vec3(1, 0.9, 0.62) * (exp(-r / 0.014) * 3 + smoothstep(0.019, 0.015, r)) + vec3(1, 0.5, 0.34) * (exp(-r / 0.07) * 0.75 + ray * exp(-r / 0.1) * 0.8)) * sunny)
  }
  let clear = 1 - cloud
  // The mountain: gullies run down from the top; snow lies as deep as they let it, and the sun comes from the right.
  if (up < cone(x)) {
    clear = 0
    const g = x / (0.334 - up)
    const rib = noise(vec2(g * 10 + 5, up * 5)) * 0.62 + noise(vec2(g * 25, up * 13 + 2)) * 0.38
    const next = noise(vec2((g + 0.03) * 10 + 5, up * 5)) * 0.62 + noise(vec2((g + 0.03) * 25, up * 13 + 2)) * 0.38
    const sun = clamp(0.5 + g * 0.85 + (rib - next) * 3.4, 0, 1)
    const isSnow = smoothstep(-0.008, 0.008, up - 0.145 - 0.3 * (rib - 0.5) - 0.03 * noise(vec2(g * 60, up * 60)))
    const snow = mix(vec3(0.12, 0.155, 0.33), vec3(0.88, 0.5, 0.46), smoothstep(0.28, 0.85, sun))
    const rock = mix(vec3(0.028, 0.036, 0.1), vec3(0.24, 0.115, 0.17), smoothstep(0.25, 0.95, sun))
    color = vec3(mix(rock, snow, isSnow))
    color = vec3(mix(color, vec3(0.46, 0.25, 0.3), 0.8 * exp(-up * 17)))
    color = vec3(moonlight(color, hush * 0.94) + vec3(0.9, 0.5, 0.25) * sunny * exp(-length(peak) / 0.06) * 0.7)
  }
  // Mist that lies around its foot, then the hills before it.
  const mist = smoothstep(0.36, 0.66, noise(vec2(x * 2.6 - time * 0.012, up * 19)) * 0.7 + 0.3 * noise(vec2(x * 7 - time * 0.02, up * 48))) * smoothstep(0.03, 0.06, up) * smoothstep(0.125, 0.075, up)
  color = vec3(mix(color, moonlight(vec3(0.6, 0.34, 0.37), hush), mist * 0.62))
  const hill1 = 0.022 + 0.05 * noise(vec2(x * 2.3 + 20, 1)) + 0.012 * noise(vec2(x * 11, 2)) + 0.03 * smoothstep(0.45, 0.9, abs(x))
  const hill2 = 0.012 + 0.026 * noise(vec2(x * 3.7 + 40, 4)) + 0.007 * hash(vec2(floor(x * H / 6), 7)) + 0.02 * smoothstep(0.55, 1, abs(x))
  if (up < hill1) {
    const fold = noise(vec2(x * 30, up * 50))
    color = vec3(mix(vec3(0.1, 0.08, 0.17), vec3(0.24, 0.13, 0.19), fold) + vec3(0.12, 0.06, 0.07) * exp(-up * 40))
  }
  if (up < hill2) {
    color = vec3(vec3(0.026, 0.04, 0.06) * (0.7 + 0.6 * noise(vec2(x * 70, up * 120))) + vec3(0.1, 0.05, 0.065) * exp(-up * 90))
  }
  if (up < max(hill1, hill2)) {
    clear = 0
    color = vec3(moonlight(color, hush))
  }
  return keep(color, p.pixel, clear)
})
const PIX: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  const H = size.y
  const at = p.point
  const cell = vec2(floor(p.cell))
  const y = at.y / H - HORIZON
  const isLake = y < 0
  let x = (at.x - middle()) / H
  let up = abs(y)
  let chop = 0
  if (isLake) {
    const z = 1 / (up * 8 + 0.1)
    chop = noise(vec2(x * z * 7, z * 9 + time * 0.22)) - 0.5
    const fine = noise(vec2(x * z * 16 + 9, z * 24 - time * 0.3)) - 0.5
    x = x + (chop * 0.014 + fine * 0.006) * smoothstep(0, 0.07, up)
    up = up * 1.06 + (chop * 0.03 + fine * 0.012) * smoothstep(0, 0.09, up)
    chop = chop + 0.5 * fine
  }
  up = max(up, 0)
  // With a used-up limit it is night, with a full moon. When it is filled again the sun stands on the summit for a moment, and
  // its light spreads from there.
  const peak = vec2(x, up - 0.287)
  const wake = 0.5 + 1.5 * length(peak)
  const hush = hushAt(wake)
  const near = nearAt(at, 110)
  let color = vec3(0)
  if (isLake) {
    // The lake holds the picture of all that, broken by its ripples.
    const far = FAR.sample(vec2((x * H + middle()) / size.x, HORIZON + up), 0)
    color = vec3(far.rgb * far.rgb * 2)
  } else {
    const far = FAR.at(p.cell)
    color = vec3(far.rgb * far.rgb * 2)
    const star = hash(vec2(cell * vec2(1.1, 0.9)))
    color = vec3(color + vec3(0.8, 0.86, 1) * (star > 0.9987 - 0.002 * hush - 0.007 * near ? 1 + max(hush, near) : 0) * smoothstep(0.32 - 0.25 * hush, 0.58 - 0.35 * max(hush, near), up) * (0.25 + 0.25 * sin(time * 1.1 + star * 90000)) * far.w)
  }
  // The village: small warm windows, and the express on its line.
  const px1 = floor(x * H / CELL)
  const py1 = floor(up * H / CELL)
  if (py1 < 6 && py1 > 0 && hash(vec2(px1, py1)) > 0.962 && noise(vec2(px1 * 0.03, 9)) > 0.4) {
    color = vec3(vec3(1, 0.62, 0.28) * (0.6 + 0.3 * sin(time * 0.7 + px1)))
  }
  const pulse = clocks()
  const way = pulse.w < 1.5 ? 1 : -1
  const long = 188
  const run = mix(-0.5 * size.x / CELL - 40, 0.5 * size.x / CELL + long + 260, pulse.z / voyage())
  const q = run - (px1 + (middle() - 0.5 * size.x) / CELL) * way
  const v = py1 - 7
  if (v === -1 || v < -1 && v > -5 && mod(px1, 12) < 1.5) {
    color = vec3(v === -1 ? vec3(0.34, 0.26, 0.33) : vec3(0.16, 0.12, 0.18))
  }
  if (pulse.z < voyage() && q >= 0 && q < long && v >= 0 && v < 6) {
    const nose = min(q, long - 1 - q)
    if (v < 1 + nose * 0.55) {
      const isPane = v === 4 && nose > 8 && mod(q, 4) > 0.5 && mod(q, 24) > 1.5
      color = vec3(isPane || v === 4 && nose > 5 && nose <= 8 ? vec3(1, 0.8, 0.5) : v === 2 ? vec3(0.08, 0.16, 0.5) : v === 0 ? vec3(0.2, 0.2, 0.3) : vec3(0.9, 0.86, 0.9) * (v > 4.5 ? 1 : 0.8))
    }
  }
  if (isLake) {
    const deep = -y
    color = vec3(color * mix(0.72, 0.4, smoothstep(0, 0.3, deep)) * (0.95 + 0.55 * chop) + vec3(0.008, 0.016, 0.045))
    const glint = smoothstep(0.42, 0.62, chop) * exp(-deep * 7)
    color = vec3(color + moonlight(vec3(0.75, 0.4, 0.32), hush) * glint * 0.4 + vec3(1, 0.62, 0.5) * near * smoothstep(0.1, 0.5, chop) * 0.5)
    color = vec3(color + moonlight(vec3(0.5, 0.26, 0.27), hush) * exp(-deep * 220) * 0.7)
  }
  // Our bank: long grass, a path of light between the trees, and fallen petals.
  const bank = bankAt(at.x)
  const d = bank - at.y / H
  const blade = 0.0085 * hash(vec2(cell.x, 5)) * step2(0.5, hash(vec2(floor(cell.x / 2), 11)))
  if (d > -1 * blade) {
    const tuft = noise(vec2(cell.x * 0.16, cell.y * 0.4)) * 0.6 + noise(vec2(cell.x * 0.5, cell.y * 0.9)) * 0.4
    color = vec3(mix(vec3(0.014, 0.03, 0.037), vec3(0.07, 0.105, 0.075), smoothstep(0.42, 0.72, tuft)) * (0.75 + 0.5 * exp(-d * 34)) + vec3(0.18, 0.1, 0.1) * smoothstep(0.008, 0, d) * tuft)
    const drift1 = noise(vec2(at.x * 0.011, d * 14 + 3))
    const petal = hash(vec2(cell.x, cell.y * 1.7))
    if (petal > 0.985 - 0.16 * smoothstep(0.45, 0.75, drift1)) {
      color = vec3(petal > 0.995 ? vec3(0.95, 0.66, 0.74) : vec3(0.6, 0.27, 0.4) * (0.7 + 0.5 * petal))
    }
    color = vec3(moonlight(color, hush))
  }
  return vec4(develop(max(color, vec3(0)), p.uv), 1)
})

// The dial is drawn as shapes of its own, the gusts below.
const dial = (at: vec2, g: vec4, side: number, level: number, near: number, t: number, hue: vec3): vec4 => vec4(0)

//#include ink

// ---- what stands on our bank --------------------------------------------------------------------------------------

// The crown of a cherry tree: puffs of blossom, the nearer ones over the farther. x, y and size of each, in pixels.
const PUFFS = table([[-26, 60, 15], [25, 58, 15], [-8, 74, 17], [14, 76, 15], [-36, 46, 12], [37, 45, 12], [2, 60, 17], [-20, 47, 13], [22, 46, 13], [-3, 47, 12]])
// The pagoda on the right, trees on both sides, and two stone lanterns.
const grove = shapes({ count: 4, instances: 6, draw: 'strip', into: PIX, cover: 0.62 }, (v: number, i: number) => {
  const c = column()
  const r = room()
  const unit = artPixel()
  const isLeft = i > 2.5 && i < 4.5
  const wide = isLeft ? c.x - r.x : r.y - c.y
  const f = i < 0.5 ? 0.86 : i < 1.5 ? 0.45 : i < 2.5 ? 1 : i < 3.5 ? 0.36 : i < 4.5 ? 0.74 : 0.13
  const slim = i < 0.5 ? 0.99 : i < 1.5 ? 0.89 : i < 2.5 ? 1.02 : i < 3.5 ? 0.055 : i < 4.5 ? 0.17 : 0.79
  const x = mix(slim * size.x, isLeft ? r.x + f * wide : c.y + f * wide, r.w)
  const drop = i < 1.5 && i > 0.5 ? 0.004 : i > 4.5 || i > 3.5 && i < 4.5 ? 0.035 : 0.016
  const o = snap(vec2(x, (bankAt(x) - drop) * size.y))
  const m = i > 0.5 && i < 1.5 ? corner(v, vec2(-32, -2), vec2(32, 140)) : i > 3.5 ? corner(v, vec2(-12, -2), vec2(12, 26)) : corner(v, vec2(-56, -2), vec2(56, 98))
  return { at: onto(vec2(o + m * unit)), a: vec4(o, unit, i), b: vec4(i < 0.5 ? 0.86 : i < 2.5 ? 1 : 1.06, 0, 0, 0) }
}, (p: Spot): vec4 => {
  const q = vec2(floor((p.point - p.a.xy) / p.a.z))
  const i = p.a.w
  if (i > 0.5 && i < 1.5) {
    // Five stories, each a little smaller: a rail, white walls between red posts, a lit door, a wide roof with lifted eaves.
    const k = clamp(floor((q.y - 6) / 19), 0, 4)
    const y = q.y - 6 - k * 19
    const a = abs(q.x)
    const body = 14 - 1.5 * k
    const eave = 27 - 2.4 * k
    const sunny = q.x > 0 ? 1 : 0.62
    if (q.y >= 0 && q.y < 6 && a < 19) {
      return afterDark(vec4(vec3(0.3, 0.24, 0.27) * (mod(q.y, 3) < 0.5 ? 0.6 : 1) * sunny, 1), 1.6, 1)
    }
    if (q.y >= 6 && q.y < 101) {
      const lift = max(a - eave + 6, 0) * 0.42
      const r = y - 11 - lift
      const isRoof = r >= 0 && y < 19 && a < eave - max(r, 0) * 2.1 - (r > 3 ? 1 : 0)
      if (isRoof) {
        return afterDark(vec4(vec3(r < 1 ? vec3(0.62, 0.32, 0.2) : vec3(0.13, 0.16, 0.24) * (mod(q.x, 3) < 0.5 ? 0.65 : 1.15)) * (r > 4 ? 1.5 : 1) * sunny, 1), 1.6, 1)
      }
      if (y < 13 && a < body) {
        const isRail = y < 3
        const isPost = mod(a, 6) < 1.2 || a > body - 1.5
        const isDoor = a < 4.5 && y >= 3 && y < 10
        return afterDark(vec4(isRail ? vec3(0.75, 0.13, 0.09) * (y === 1 && mod(q.x, 2) < 0.5 ? 0.3 : 1) * sunny : isDoor ? vec3(1, 0.7, 0.32) * (mod(q.x, 3) < 0.5 || y === 7 ? 0.45 : 1) : isPost ? vec3(0.72, 0.12, 0.08) * sunny : y > 9.5 ? vec3(0.42, 0.08, 0.07) * sunny : vec3(0.85, 0.62, 0.55) * sunny, 1), 1.6, 1)
      }
      if (y < 3 && a < body + 3) {
        return afterDark(vec4(vec3(0.7, 0.12, 0.08) * (y === 1 && mod(q.x, 2) < 0.5 ? 0.4 : 1) * sunny, 1), 1.6, 1)
      }
      return vec4(0)
    }
    const isSpire = q.y >= 101 && q.y < 134 && a < 0.8 || q.y >= 104 && q.y < 126 && mod(q.y, 3) < 0.5 && a < 4.6 - (q.y - 104) * 0.13 || q.y > 128 && q.y < 132 && a < 1.8
    return afterDark(isSpire ? vec4(vec3(0.95, 0.62, 0.32) * sunny, 1) : vec4(0), 1.6, 1)
  }
  if (i > 3.5) {
    // A stone lantern with a small flame.
    const a = abs(q.x + 0.5)
    const isOn = q.y >= 0 && (q.y < 2 && a < 6 || q.y >= 2 && q.y < 9 && a < 2 || q.y >= 9 && q.y < 11 && a < 5 || q.y >= 11 && q.y < 16 && a < 4 || q.y >= 16 && q.y < 20 && a < 8 - (q.y - 16) * 1.8 || q.y >= 20 && q.y < 23 && a < 1)
    const isFire = q.y >= 12 && q.y < 15 && a < 2.4
    const glow = 0.86 + 0.14 * sin(time * 2.3 + i * 3) * sin(time * 1.1)
    if (isOn) {
      return afterDark(vec4(isFire ? vec3(1, 0.74, 0.34) * glow : vec3(0.3, 0.28, 0.33) * (q.x > 0 ? 1.1 : 0.6), 1), 1.6, 1)
    }
    return afterDark(vec4(vec3(1, 0.55, 0.22) * 0.32 * glow * exp(-length(vec2(q.x, q.y - 13)) / 4.2), 0), 1.6, 1)
  }
  // A cherry tree.
  const s = vec2(q / p.b.x)
  const sway = 0.7 * sin(time * 0.6 + i) * smoothstep(20, 80, s.y)
  const rough = noise(vec2(s * 0.19 + i * 7)) * 6.5 + hash(vec2(q + i * 9)) * 2.4 - 4.4
  let hit = -1
  let lit = 0
  for (let k = 0; k < 10; k++) {
    const f = PUFFS.at(k)
    const d = vec2(s.x - f.x - sway, s.y - f.y)
    if (length(vec2(d.x, d.y * 1.12)) < f.z + rough) {
      hit = k
      lit = (d.x * 0.55 + d.y * 0.9) / f.z
    }
  }
  if (hit > -0.5) {
    const speck = hash(vec2(q * 1.3 + i * 5))
    const tint = lit + 0.62 * (speck - 0.5) + 0.02 * (hit - 5)
    return afterDark(vec4(tint > 0.62 ? vec3(1, 0.78, 0.8) : tint > 0.22 ? vec3(0.88, 0.5, 0.6) : tint > -0.25 ? vec3(0.56, 0.24, 0.38) : vec3(0.24, 0.1, 0.22), 1), 1.6, 1)
  }
  const trunk = 2.6 * sin(s.y * 0.075 + i)
  const isTrunk = s.y >= 0 && s.y < 52 && abs(s.x - trunk) < 5.2 - s.y * 0.055 + 3 * exp(-s.y / 4)
  const limb = min(toLine(s, vec2(0, 26), vec2(-30, 50)), min(toLine(s, vec2(1, 30), vec2(29, 48)), toLine(s, vec2(0, 38), vec2(8, 66))))
  return afterDark(isTrunk || limb < 1.7 ? vec4((s.x > trunk + 1 ? vec3(0.26, 0.145, 0.14) : vec3(0.06, 0.036, 0.06)) * (0.7 + 0.6 * noise(vec2(s * 0.8))), 1) : vec4(0), 1.6, 1)
})

// ---- petals -------------------------------------------------------------------------------------------------------

// Loose petals all over the picture. They part before a pointer. While the conversation is compacted they whirl round a lying
// eight, and when a limit is filled again a storm of them blows through.
const petals = shapes({ count: 1, instances: 640, draw: 'points', into: PIX, cover: 0.04 }, (v: number, i: number) => {
  const h1 = hash(vec2(i, 1))
  const h2 = hash(vec2(i, 2))
  const h3 = hash(vec2(i, 3))
  const isExtra = i > 149.5
  const t = time + clocks().y * 0.7
  const near = (0.5 + h3) * (isExtra ? 2.6 : 1)
  const storm = rushOf(turns().y - 0.6)
  let at = vec2(mod(h1 * size.x + t * 26 * near + 16 * sin(t * 0.9 + h2 * 40), size.x + 40) - 20, size.y * 1.02 - mod(h2 * size.y + t * 19 * near + 5 * sin(t * 2.1 + h1 * 30), size.y * 1.04))
  const pull = smoothstep(0.35 * h2, 0.35 * h2 + 0.65, packing())
  const u = h1 + time * (0.07 + 0.06 * h2)
  if (pull > 0) {
    const ring = vec2(knot(u) + vec2(cos(time * 1.6 + h2 * 40), sin(time * 1.6 + h2 * 40)) * (2 + 11 * h3 * h3))
    at = vec2(mix(at, ring, pull * pull * (3 - 2 * pull)))
  }
  // Some leave the wind and dance round a pointer.
  const host = guest()
  const dance = isExtra && i < 200 ? host.z * (1 - pull) : 0
  if (dance > 0) {
    const a = time * (1.1 + 1.5 * h2) + i * 2.4
    at = vec2(host.xy + vec2(cos(a), 0.62 * sin(a)) * (26 + 58 * h1 + 9 * sin(time * 1.3 + i)) * (1 + 2 * (1 - dance)))
  }
  const shown = dance > 0 ? dance : isExtra ? max(pull, smoothstep(h2 * 0.7, h2 * 0.7 + 0.3, storm)) : 1
  for (const f of pointers) {
    const d = vec2(at - f.at)
    at = vec2(at + d / max(length(d), 1) * 46 * exp(-dot(d, d) / 5200) * smoothstep(0.6, 0, f.gone) * smoothstep(0, 0.3, f.age) * (dance > 0 ? 0 : 1))
  }
  return { at: onto(at), size: dance > 0 && h3 > 0.4 ? 3 : h3 > 0.72 || pull > 0.5 || isExtra && h3 > 0.4 ? 2 : 1, a: vec4(h3, max(sin(t * (1.6 + h1 * 2) + h2 * 20), dance > 0 ? 0.8 : isExtra ? 0.3 : 2 * pull - 1), shown * mix(1, min(0.45 + lapAt(u), 1), pull), hushAt(1.5)), hide: shown < 0.02 }
}, (p: Spot): vec4 => {
  const face = 0.5 + 0.5 * p.a.y
  const on = (0.55 + 0.45 * p.a.x) * p.a.z
  return vec4(moonlight(mix(vec3(0.62, 0.3, 0.44), vec3(1, 0.78, 0.84), face), 0.6 * p.a.w) * on, on)
})
//#include wind

// ---- the instruments: ten gusts each ------------------------------------------------------------------------------

// An instrument's color now: gold breathes through it while Claude waits for an answer.
const hueOf = (side: number): vec3 => vec3(mix(moonlit(side, tone(side, levelOf(side))), vec3(1, 0.72, 0.26), asking() * (0.4 + 0.4 * sin(time * 2.4))))
// The room for ten gusts: from, to, foot and height. It is wider than the words: it reaches in over the conversation's edge.
const spread = (side: number): vec4 => {
  const g = gauge(side > 0.5)
  const more = 0.8 * (g.y - g.x) * g.w
  return vec4(side > 0.5 ? max(g.x - more, room().z + 40) : g.x, side > 0.5 ? g.y : min(g.y + more, room().z - 40), g.z + 4, min(size.y - g.z - 40, 150))
}
// How far gust k has blown, 0 to 1. The tenths before the level are all the way there, the one it stands in only partly.
const blown = (k: number, side: number): number => clamp(levelOf(side) / 10 - k, 0, 1)
// A place on gust k, s from its tail to its petal. The petals of finished gusts lie at 10, 20, 30 percent and so on; their
// heights follow the golden ratio, which never lets two neighbors come close.
const gustAt = (k: number, side: number, s: number, t: number): vec2 => {
  const f = spread(side)
  const wide = f.y - f.x
  const lane = fract(0.3 + k * 0.618 + side * 0.37)
  const long = min(wide * (0.34 + 0.12 * fract(k * 0.382 + side * 0.5)), (k + 1) * 0.1 * wide + 26)
  const back = 1 - s
  const turn = mod(k + side, 3) > 1.5 ? 2 * PI * smoothstep(0.4, 0.74, s) : 0
  const r = 0.095 * f.w
  const x = f.x + (k + 1) * 0.1 * wide - long * back + r * sin(turn)
  const y = f.z + (0.08 + 0.8 * lane) * f.w - r * (1 - cos(turn)) * (lane > 0.5 ? 1 : -1) + 0.17 * f.w * sin(back * 3.4 + k * 2.1) * back + 2.6 * sin(t * 0.8 - back * 3 + k * 1.7)
  return vec2(x, y)
}
const breeze = shapes({ count: 72, instances: 20, draw: 'strip', into: PIX, cover: 0.15 }, (v: number, i: number) => {
  const side = i > 9.5 ? 1 : 0
  const k = i - side * 10
  const far = blown(k, side)
  const u = floor(v / 2) / 35
  const t = time + clocks().y
  const at = gustAt(k, side, u * far, t)
  const to = vec2(gustAt(k, side, u * far + 0.01, t) - at)
  const n = vec2(vec2(-1 * to.y, to.x) / max(length(to), 0.001))
  const wide = 0.5 + 0.95 * smoothstep(0, 0.6, u)
  return { at: onto(vec2(at + n * (mod(v, 2) > 0.5 ? wide : -1 * wide))), a: vec4(hueOf(side), u), b: vec4(k, side, stirAt(at), 0), hide: far < 0.02 }
}, (p: Spot): vec4 => {
  const u = p.a.w
  // Light runs along the trail toward the petal; while the context is packed it runs fast.
  const run = exp(-9 * fract(time * (0.16 + 0.1 * busy() + 0.5 * packing() * (1 - p.b.y)) + p.b.x * 0.37 - u))
  const on = smoothstep(0, 0.75, u) * (0.82 + 0.3 * p.b.z)
  return vec4(mix(p.a.rgb, vec3(1), 0.12 + 0.3 * sq(u) + 0.4 * run) * on, on)
})
// The petals: a large one at the head of each gust and three small ones in its trail; a faint speck marks each tenth to come.
const bloom = shapes({ count: 4, instances: 80, draw: 'strip', into: PIX, cover: 0.12 }, (v: number, i: number) => {
  const side = i > 39.5 ? 1 : 0
  const k = floor((i - side * 40) / 4)
  const j = mod(i, 4)
  const far = blown(k, side)
  const t = time + clocks().y
  const own = hash(vec2(i, 83))
  const isHead = j < 0.5
  const s = isHead ? 1 : 0.1 + 0.22 * j + 0.1 * own
  const lies = gustAt(k, side, isHead ? (far > 0.02 ? far : 1) : s * far, t)
  const at = snap(vec2(lies + (isHead ? vec2(0) : vec2(0, (own > 0.5 ? 1 : -1) * (7 + 7 * own) + 2 * sin(t * 1.3 + i)))))
  return { at: onto(vec2(at + corner(v, vec2(-13, -13), vec2(13, 13)))), a: vec4(at, isHead ? 1 : 0, far), b: vec4(hueOf(side), own), hide: !isHead && far < s }
}, (p: Spot): vec4 => {
  const q = vec2(vec2(floor((p.point - p.a.xy) / CELL) + 0.5))
  if (p.a.w < 0.02) {
    return abs(q.x) + abs(q.y) < 2.1 ? vec4(p.b.rgb * 0.5 + 0.12, 0.9) : vec4(0)
  }
  const t = time + clocks().y
  const r = turn2(q, 0.5 * sin(t * 0.9 + p.b.w * 20) + p.b.w * 5)
  if (p.a.z < 0.5) {
    return length(vec2(r.x * 0.75, r.y * 1.2)) < 1.5 ? vec4(mix(p.b.rgb, vec3(1), 0.4), 1) : vec4(0)
  }
  // Round at the stalk, wide, and notched at the tip, folded along its middle.
  const wide = 2.7 * sqrt(max(1 - sq((r.x - 0.6) / 4), 0))
  const isNotch = r.x > 2.7 && abs(r.y) < (r.x - 2.4) * 0.7
  return abs(r.y) < wide && !isNotch ? vec4(mix(p.b.rgb, vec3(1), r.x < -2 ? 0.02 : r.y > 0.4 ? 0.68 : 0.38), 1) : vec4(0)
})

const leaves = shapes({ count: 4, instances: 6, draw: 'strip', into: PIX, cover: 0.01 }, (v: number, i: number) => {
  const t = airborne(i)
  const o = snap(drift(i, t))
  return { at: onto(vec2(o + corner(v, vec2(-11, -11), vec2(11, 11)))), a: vec4(o, t, hash(vec2(i, 5))) }
}, (p: Spot): vec4 => {
  // A petal: round, notched at its tip.
  const q = vec2(vec2(floor((p.point - p.a.xy) / CELL) + 0.5))
  const r = turn2(q, -1 * p.a.z * (1.5 + p.a.w) - p.a.w * 20)
  const flat = 0.4 + 0.6 * abs(cos(p.a.z * 2.3 + p.a.w * 9))
  const d = length(vec2(r.x * (r.x > 0 ? 0.8 : 1), r.y / flat))
  const isNotch = r.x > 2 && abs(r.y) < 0.6
  return d < 3 && !isNotch ? vec4(r.x < -1 ? vec3(0.86, 0.42, 0.56) : vec3(1, 0.8, 0.86), 1) : vec4(0)
})

// ---- what a press sets off ----------------------------------------------------------------------------------------

// A press shakes a cloud of petals loose.
const gusts = shapes({ count: 4, instances: 3, draw: 'strip', into: PIX, cover: 0.33 }, (v: number, i: number) => {
  const f = press(i)
  const m = corner(v, vec2(-170, -190), vec2(190, 150))
  return { at: onto(vec2(f.xy + m)), a: vec4(m, f.z, floor(hash(vec2(floor(f.xy / 5))) * 50)), hide: f.z > 1.9 }
}, (p: Spot): vec4 => {
  const age = p.a.z
  let light = vec4(0)
  for (let k = 0; k < 22; k++) {
    const h1 = hash(vec2(k, p.a.w))
    const h2 = hash(vec2(k + 40, p.a.w))
    const a = (k + h1) / 22 * 2 * PI
    const go = (46 + 96 * h2) * (1 - exp(-2.6 * age))
    const o = vec2(cos(a) * go + 24 * age * age + 6 * sin(age * 5 + k), sin(a) * go * 0.85 - 34 * age * age)
    const d = vec2(abs(p.a.xy - o))
    if (d.x + d.y * (0.7 + 0.6 * abs(sin(age * 4 + k))) < 4.2 && age < 1.2 + 0.7 * h1) {
      light = vec4(h2 > 0.5 ? vec3(1, 0.8, 0.86) : vec3(0.92, 0.5, 0.63), 1)
    }
  }
  return light
})

// While a limit is used up paper lanterns drift over the lake, each over its own light in the water.
const lanterns = shapes({ count: 4, instances: 22, draw: 'strip', into: PIX, cover: 0.39 }, (v: number, i: number) => {
  const own = hash(vec2(i, 91))
  // Those at the back come first.
  const near = (i + 0.7 * own) / 22
  const unit = floor(mix(1, 3.4, near)) * 0.5 * artPixel()
  const down = mix(0.012, 0.2, near * near)
  const x = mod(hash(vec2(i, 97)) * 1.2 * size.x + time * (3 + 9 * near), 1.2 * size.x) - 0.1 * size.x
  const o = snap(vec2(x, (HORIZON - down) * size.y + 1.5 * near * sin(time * 0.9 + own * 30)))
  // They are lit one after the other, and carried off by the light of the new day.
  const on = smoothstep(0.1 + 0.6 * own, 0.35 + 0.6 * own, turns().x) * hushAt(1 + own)
  return { at: onto(vec2(o + corner(v, vec2(-14, -30), vec2(14, 22)) * unit)), a: vec4(o, unit, on), b: vec4(own, 0, 0, 0), hide: on < 0.02 }
}, (p: Spot): vec4 => {
  const q = vec2(floor((p.point - p.a.xy) / p.a.z))
  const glow = 0.85 + 0.15 * sin(time * 1.7 + p.b.x * 40)
  const isPaper = abs(q.x + 0.5) < 4.6 && q.y >= 1 && q.y < 11
  const isEdge = isPaper && (abs(q.x + 0.5) > 3.6 || q.y > 9.5)
  const isFoot = q.y >= -1 && q.y < 1 && abs(q.x + 0.5) < 6
  if (isPaper || isFoot) {
    const flame = exp(-length(vec2((q.x + 0.5) * 0.8, q.y - 4)) / 4)
    return vec4(vec3(isFoot ? vec3(0.3, 0.14, 0.08) : mix(vec3(0.95, 0.38, 0.12), vec3(1, 0.86, 0.5), flame) * glow * (isEdge ? 0.72 : 1)) * p.a.w, p.a.w)
  }
  // Its light on the water, broken by small waves, and its halo.
  const wave = q.y < -1 ? smoothstep(0.4, 0.62, noise(vec2(q.x * 0.18 + p.b.x * 50, q.y * 0.55 + time * 1.2))) * exp((q.y + 1) / 9) * smoothstep(8, 3, abs(q.x + 0.5)) : 0
  return vec4(vec3(1, 0.5, 0.18) * (0.75 * wave + 0.22 * exp(-length(vec2(q.x, q.y - 5)) / 5)) * glow * p.a.w, 0)
})

export default shader({ fps: 30, passes: [GLYPH, PAIRS, PULSE, FAR, PIX, lanterns, grove, petals, trails, leaves, gusts, breeze, bloom, instruments, PAINT, view] })
