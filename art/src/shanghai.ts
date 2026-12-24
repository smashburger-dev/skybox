// Shanghai. Pudong across the Huangpu at night, seen from a roof terrace at the south end of the Bund: the Oriental Pearl Tower on
// the left, then Jin Mao, the World Financial Center and the twisted Shanghai Tower. Barges and a lit sightseeing boat on the
// river. The two instruments are dragons made of lights, which face each other and fill from tail to head.
//#include head

const NIGHT = vec3(0.005, 0.014, 0.026)
const LOOP = 1
// How many windows the instruments may cover.
const INK = 0.18
const SHADE = 0.52
const SWAY = 0.5
// Where the far bank meets the water, in window heights.
const HORIZON = 0.3
// How long the sightseeing boat takes to pass, in seconds, and how long the river stays without it.
const voyage = (): number => 26 + size.x / 90
const REST = 14

//#include frame
//#include develop

// Jade for the context, magenta for the hours. Both burn to red as they run out.
const tone = (side: number, level: number): vec3 => {
  const calm = side > 0.5 ? vec3(1, 0.2, 0.58) : vec3(0.1, 0.95, 0.58)
  const warm = side > 0.5 ? vec3(1, 0.42, 0.16) : vec3(1, 0.72, 0.2)
  return vec3(mix(mix(calm, warm, smoothstep(66, 78, level)), vec3(1, 0.1, 0.09), smoothstep(82, 96, level)))
}
const step2 = (edge: number, x: number): number => (x > edge ? 1 : 0)
const within = (x: number, low: number, high: number): number => (x >= low && x < high ? 1 : 0)
const artPixel = (): number => max(floor(size.y / 900 + 0.35), 1) * CELL
// Drawings are measured in pixels of a window 900 points high.
const scaleOf = (): number => size.y / CELL / 450

// The feet of the two landmarks, in cells: each in the middle of its margin.
const pearlAt = (): number => floor(mix(0.14 * size.x, 0.5 * (column().x + room().x), room().w) / CELL)
const tallAt = (): number => floor((mix(0.86 * size.x, 0.5 * (column().y + room().y), room().w) + 0.054 * size.y) / CELL)

// ---- the show: which figure, since when ---------------------------------------------------------------------------

// Texel 0. x: the figure the drones form, 0 to 4. y: seconds since they were called, 99 for long ago.
// Texels 1 to 8: how far the show on a front has come out, because a pointer is on it.
const SHOW: Buffer = buffer({ size: [9, 1], float: 32 }, (p: Pixel): vec4 => {
  const was = SHOW.at(p.cell)
  if (p.cell.x > 0.5) {
    const k = floor(p.cell.x)
    let on = 0
    for (const f of pointers) {
      // In drawing pixels from the foot of the Pearl Tower for the last three, from that of Shanghai Tower for the others.
      const o = vec2(vec2(f.at.x - (k > 5.5 ? pearlAt() : tallAt()) * CELL, f.at.y - HORIZON * size.y) / CELL / scaleOf())
      const box = k < 1.5 ? vec4(-88, 0, -59, 80) : k < 2.5 ? vec4(-47, 0, -13, 75) : k < 3.5 ? vec4(-15, 52, 16, 170) : k < 4.5 ? vec4(-60, 0, -47, 95)
        : k < 5.5 ? vec4(-35, 75, -18, 104) : k < 6.5 ? vec4(-47, 0, -23, 55) : k < 7.5 ? vec4(33, 0, 48, 45) : vec4(-16, 0, 17, 130)
      if (o.x > box.x && o.x < box.z && o.y > box.y && o.y < box.w && f.gone < 0.2 && f.over < 0.5) {
        on = 1
      }
    }
    return vec4(first ? 0 : clamp(was.x + dt * (on > 0.5 ? 2.2 : -0.9), 0, 1), 0, 0, 1)
  }
  if (first) {
    return vec4(4, 99, 0, 1)
  }
  let called = 0
  for (const f of pointers) {
    if (f.down > 0.5 && f.over < 0.5 && f.age <= 0) {
      called = 1
    }
  }
  return called > 0.5 ? vec4(mod(was.x + 1, 5), 0, 0, 1) : vec4(was.x, min(was.y + dt, 99), 0, 1)
})
const HOLD = 15
const playing = (k: number): number => SHOW.at(vec2(k, 0)).x
const isUp = (): number => {
  const age = SHOW.at(vec2(0)).y
  return smoothstep(0, 1.4, age) * smoothstep(HOLD + 2, HOLD, age)
}

// What lies in the middle is covered by the conversation. So while there is one the drones part: two whole figures, one in each
// margin, that face each other. Without one, or without margins, all of them form a single great figure. 1 for a pair.
const isPair = (): number => (PULSE.at(vec2(1, 0)).z > 0.5 && room().w > 0.5 ? 1 : 0)
// Which margin drone i belongs to, -1 or 1, and 0 for the great figure.
const wing = (i: number): number => (isPair() < 0.5 ? 0 : i < 799.5 ? -1 : 1)
// Which part of the figure it is. Each half of a pair takes two drones, leaves two out, and so keeps all lines whole.
const part = (i: number): number => {
  const j = mod(i, 800)
  const q = floor(j / 2)
  // The planks of the junk lie four by four, so there it changes sides.
  return isPair() < 0.5 ? i : q * 4 + mod(j, 2) + (j > 619.5 && SHOW.at(vec2(0)).x === 3 ? 2 * mod(q, 2) : 0)
}

// ---- the city -----------------------------------------------------------------------------------------------------


const plot = (i: number, wide: number, row: number): number => floor((i + 0.5 * hash(vec2(i, row * 7 + 3))) * wide)
// The rest of the city, once: walls and windows. Alpha: 0 is sky, 0.1 a wall, above that a window with a number of its own.
const CITY: Buffer = buffer({ scale: 0.5, once: true, filter: 'nearest' }, (p: Pixel): vec4 => {
  const c = vec2(floor(p.cell))
  const S = size.y / CELL / 450
  const y = c.y - floor(HORIZON * size.y / CELL)
  let color = vec3(0)
  let kind = 0
  if (y >= 0 && y < 110 * S) {
    for (let row = 0; row < 3; row++) {
      const wide = floor((row < 0.5 ? 12 : row < 1.5 ? 17 : 24) * S)
      const x = c.x + row * 173
      let i = floor(x / wide)
      if (x < plot(i, wide, row)) {
        i = i - 1
      }
      const low = plot(i, wide, row)
      const high = plot(i + 1, wide, row)
      const h1 = hash(vec2(i, row + 51))
      const h2 = hash(vec2(i + 40, row + 63))
      const crowd = 0.35 + 0.95 * noise(vec2(x / (80 * S), row * 5 + 9))
      // Many low ones, some tall ones, and now and then one that rises over all.
      const rare = row < 1.5 && hash(vec2(i + 7, row + 71)) > 0.86 ? 1.5 : 1
      const top = floor(S * ((row < 0.5 ? 18 : row < 1.5 ? 11 : 5) + (row < 0.5 ? 58 : row < 1.5 ? 40 : 15) * h1 * (0.35 + 0.65 * h1) * crowd * rare))
      const f = y / top
      const wide1 = high - low
      const mid = 0.5 * (low + high)
      const u = 2 * abs(x - mid) / wide1
      // Pyramids, stepped crowns, slanted roofs, a pair of horns, vaults, a ball on a neck, a crown of ribs, and flat ones.
      const cut = h2 > 0.88 ? u * 11 * S : h2 > 0.76 ? floor(u * 3.2) * 4 * S : h2 > 0.66 ? (x - low) / wide1 * 7 * S : h2 > 0.58 ? (1 - u) * 6 * S : h2 > 0.5 ? 6 * S * u * u : h2 > 0.42 ? (u > 0.3 ? 6 * S : 0) : h2 > 0.34 && y > top - 6 * S && mod(x - low, 3) > 0.5 ? 6 * S : 0
      const over = cut * (row > 1.5 ? 0.4 : 1)
      const isBall = h2 > 0.42 && h2 < 0.5 && row < 1.5 && length(vec2(x - floor(mid), y - top - 2.4 * S)) < 3.4 * S
      const isIn = y < top - over && x >= low && x < high - 1 || isBall
      const isMast = (h2 < 0.2 || h2 > 0.88 || h2 > 0.76 && h2 < 0.82) && row < 1.5 && y >= top - 1 && y < top + (6 + 9 * h1) * S && abs(x - floor(mid)) < 0.5
      if (isIn || isMast) {
        const across = (x - low) / wide1
        const near = row / 2
        const wall = vec3(mix(vec3(0.014, 0.044, 0.066), vec3(0.006, 0.014, 0.024), near))
        color = vec3(wall * (across > 0.62 ? 0.62 : 1.1) * (0.75 + 0.6 * h2) + vec3(0.02, 0.06, 0.055) * exp(-y / (16 * S)))
        kind = 0.1
        const grid = row > 1.5 ? vec2(3, 3) : vec2(2, 3)
        const q = vec2(x - low - 1, y)
        const w = vec2(floor(q / grid))
        const r = vec2(mod(q, grid))
        const pick = hash(vec2(w.x + i * 17.3, w.y + row * 31.7))
        const storey = hash(vec2(i * 3.1 + row, w.y * 1.7))
        if (isIn && r.x < 0.5 && r.y > 0.5 && r.y < 1.5 && f < 0.95 && (pick < 0.24 + 0.34 * h1 || storey > 0.92)) {
          const tint = hash(vec2(i * 2.3, row + 5))
          const glow = tint > 0.72 ? vec3(0.4, 0.95, 0.9) : tint > 0.5 ? vec3(0.95, 0.9, 0.75) : vec3(1, 0.66, 0.28)
          color = vec3(glow * (0.2 + 0.75 * sq(hash(vec2(w.x + 3.3, w.y * 3.7 + i)))) * (across > 0.62 ? 0.6 : 1))
          kind = 0.2 + 0.8 * hash(vec2(w.x * 1.9 + i * 7, w.y * 4.1 + row))
        }
        // The slopes of pyramids and stepped crowns stand in light.
        if (isIn && h2 > 0.76 && y > top - (h2 > 0.88 ? 11 : 12) * S * (row > 1.5 ? 0.4 : 1) && kind < 0.15) {
          color = vec3(color + vec3(0.2, 0.13, 0.05) * (x < mid ? 1 : 0.4))
        }
        // Many a roof wears a line of light, and some walls one from top to foot.
        const paint = h1 < 0.3 ? vec3(0.2, 0.95, 0.75) : h1 < 0.55 ? vec3(0.95, 0.25, 0.62) : h1 < 0.8 ? vec3(0.25, 0.7, 1) : vec3(1, 0.72, 0.3)
        const isRim = isIn && y > top - over - 1.5 && h2 > 0.34 || isIn && h2 > 0.88 && x < low + 1
        if (isRim) {
          color = vec3(paint * (0.8 - 0.25 * (1 - near)))
          kind = 0.2 + 0.7 * h2
        }
        if (isBall) {
          color = vec3(paint * (0.35 + 0.65 * smoothstep(3, -3, x - mid + top - y)))
          kind = 0.2 + 0.7 * h2
        }
        if (isMast && !isIn) {
          color = vec3(0.03, 0.05, 0.075)
        }
      }
    }
  }
  return vec4(sqrt(max(color, vec3(0))), kind)
})

// A wall with a grid of windows: its light at cell c. share is how many are lit.
const panes = (c: vec2, grid: vec2, own: number, share: number, wall: vec3, glow: vec3): vec3 => {
  const w = vec2(floor(c / grid))
  const r = vec2(mod(c, grid))
  const pick = hash(vec2(w.x * 1.7 + own, w.y * 2.9 + own))
  const isPane = r.x < grid.x - 1.5 && r.y > 0.5 && r.y < 1.5
  return vec3(isPane && pick < share ? glow * (0.35 + 0.65 * hash(vec2(w.y + own, w.x * 3.1))) : isPane ? wall * 1.7 : wall)
}

// The distance to a line from a to b.
const limb = (p: vec2, a: vec2, b: vec2): number => {
  const d = vec2(b - a)
  return length(vec2(p - a - d * clamp(dot(vec2(p - a), d) / dot(d, d), 0, 1)))
}
// What runs on the two screens: q is 0 to 1 across and up. With a pointer on it a screen shows its own piece.
const silk = (own: number, q: vec2, t: number): vec3 => {
  if (own < 0.5) {
    // Slow bands of silk.
    const k = sin(q.x * 3 + sin(q.y * 5 + t * 0.5) * 1.3 + t * 0.4)
    return vec3(mix(vec3(0.7, 0.05, 0.3), vec3(1, 0.62, 0.2), 0.5 + 0.5 * k) * (0.55 + 0.45 * smoothstep(0.6, 1, abs(k))))
  }
  const k = floor((q.y * 3 + 0.35 * sin(q.x * 5 + t * 0.6) - t * 0.12) * 5) / 5
  return vec3(mix(vec3(0.03, 0.2, 0.5), vec3(0.2, 0.95, 0.85), 0.5 + 0.5 * sin(k * 5)) * 0.75)
}
// Two koi rise through dark water, seen from above. m counts from the screen's middle, in drawing pixels.
const pond = (m: vec2): vec3 => {
  let color = vec3(mix(vec3(0.004, 0.07, 0.12), vec3(0.02, 0.3, 0.34), smoothstep(0.5, 0.72, noise(vec2(m.x * 0.16 + time * 0.2, m.y * 0.3 - time * 0.5)))))
  for (let k = 0; k < 2; k++) {
    const u = fract(time * 0.085 + 0.5 * k)
    const a = (m.y - mix(-26, 26, u)) / 7
    const bend = 1.3 * sin(a * 2.2 - time * 4.4 + k * 2) * (1 - a) * 0.6
    const x = abs(m.x - (k < 0.5 ? 4.4 : -4.4) - 3 * sin(u * 8 + k * 2) - bend)
    const wide = 2.9 * sqrt(max(1 - a * a, 0)) * (a < 0 ? 1 + 0.55 * a : 1)
    const isFin = a > 0 && a < 0.35 && x < wide + 2.2 || a < -0.75 && a > -1.6 && x < 0.6 - 2.6 * (a + 0.75)
    if (abs(a) < 1 && x < wide) {
      color = vec3(sin(a * 5.2 + k * 2.4 + 1.2 * sin(m.x + k)) > 0.1 ? vec3(1.1, 0.24, 0.03) : vec3(1.3, 1.24, 1.16))
    } else if (isFin) {
      color = vec3(1, 0.62, 0.42)
    }
  }
  return color
}
// A panda dances among bamboo.
const panda = (m: vec2): vec3 => {
  const beat = time * 3.4
  const sway = sin(beat)
  const o = vec2(abs(m.x - 1.6 * sway), m.y + 19 - 1.2 * abs(sway))
  const side = m.x - 1.6 * sway > 0 ? 1 : -1
  const stalk = mod(m.x + 3, 8)
  let color = vec3(stalk < 2 ? vec3(0.16, 0.5, 0.12) * (mod(m.y + 5 * floor((m.x + 3) / 8), 9) < 1 ? 0.4 : 1) : vec3(0.012, 0.12, 0.07))
  if (m.y < -18) {
    color = vec3(0.9, 0.5, 0.14)
  }
  const black = vec3(0.012, 0.012, 0.024)
  const white = vec3(0.96, 0.95, 0.9)
  if (length(vec2(o.x / 7.2, (o.y - 8.5) / 8)) < 1) {
    color = vec3(o.y > 11.5 ? black : white)
  }
  const isLimb = length(vec2(o.x - 4.4, o.y - 1.6 - 2.6 * max(side * sway, 0))) < 2.9 || limb(o, vec2(5, 13), vec2(10, 14 + 5.5 * side * sway)) < 2 || length(vec2(o.x - 6, o.y - 27.5)) < 2.6
  if (isLimb) {
    color = black
  }
  if (length(vec2(o.x / 8, (o.y - 21.5) / 7)) < 1) {
    const isPatch = length(vec2(o.x - 3.4, (o.y - 21.6) * 0.8)) < 2
    color = vec3(isPatch && !(o.x > 2.4 && o.x < 3.6 && o.y > 21.4 && o.y < 22.6) || o.x < 1.3 && o.y > 18 && o.y < 19.4 ? black : o.x > 4.6 && o.y < 19.6 ? vec3(1, 0.5, 0.5) : white)
  }
  return color
}
// A branch of plum in bloom, and its petals on the wind.
const bloom = (m: vec2): vec3 => {
  let color = vec3(mix(vec3(0.16, 0.012, 0.1), vec3(0.03, 0.03, 0.14), clamp(m.y / 46, 0, 1)))
  const sway = 0.7 * sin(time * 0.8 + m.y * 0.1)
  const twig = min(limb(vec2(m.x + sway, m.y), vec2(-2, 12), vec2(9, 30)), min(limb(vec2(m.x + sway, m.y), vec2(9, 30), vec2(5, 44)), limb(vec2(m.x + sway, m.y), vec2(5, 23), vec2(15, 27))))
  if (twig < 0.9) {
    color = vec3(0.3, 0.12, 0.07)
  }
  const n = vec2(floor(vec2(m.x + sway, m.y) / 5))
  const o = vec2(mod(vec2(m.x + sway, m.y), 5) - 2)
  if (twig < 4.6 && hash(n) > 0.32 && abs(o.x) + abs(o.y) < 2.6) {
    color = vec3(abs(o.x) + abs(o.y) < 0.6 ? vec3(1, 0.8, 0.3) : vec3(0.95, 0.2 + 0.3 * hash(vec2(n.yx)), 0.46))
  }
  const fall = vec2(floor(m.x + 2.4 * sin(time * 0.9 + m.y * 0.16)), floor(m.y + time * 6))
  return hash(fall) > 0.968 ? vec3(1, 0.66, 0.78) : color
}

// The left group, counted from the Pearl Tower's foot, in drawing pixels; c is the same in whole cells. The answer is light, and
// how far a used-up limit may dim it: 0 nothing there, 1 a wall.
const west = (q: vec2, c: vec2, t: number): vec4 => {
  const x = q.x
  const y = q.y
  let light = vec4(0)
  if (x > 178 || x < -47 || y > 130 || y < 0) {
    return light
  }
  // Two shafts of green glass with a pair of slanted roofs, a slab, a brick hotel, a bank with a dome.
  if (x >= 118 && x < 138 && y < 60 + abs(x - 128) * 0.9) {
    const isRim = y > 58.5 + abs(x - 128) * 0.9 || abs(x - 128) < 0.6
    light = vec4(isRim ? vec3(0.3, 0.95, 0.7) : panes(c, vec2(2, 3), 5, 0.5, vec3(0.012, 0.05, 0.05), vec3(0.35, 0.85, 0.62)) * (x > 128 ? 0.7 : 1), 1)
  }
  if (x >= 120 && x < 136 && y >= 60 && y < 77 - 0.12 * (x - 120) && light.w < 0.5) {
    light = vec4(panes(c, vec2(2, 3), 8, 0.35, vec3(0.012, 0.03, 0.055), vec3(0.6, 0.8, 0.95)), 1)
  }
  if (x >= 151 && x < 171 && y < 69 - 0.02 * sq(x - 161)) {
    light = vec4(panes(c, vec2(2, 3), 3, 0.4, vec3(0.012, 0.045, 0.045), vec3(0.8, 0.85, 0.55)) * (x > 164 ? 0.65 : 1), 1)
  }
  if (x >= 106 && x < 123 && y < 50) {
    const isTop = y > 46
    light = vec4(isTop ? vec3(0.95, 0.66, 0.24) : panes(c, vec2(2, 3), 11, 0.6, vec3(0.13, 0.055, 0.022), vec3(1, 0.62, 0.24)) * (x > 117 ? 0.65 : 1), 1)
  }
  const d = x - 75
  const isDome = y >= 41 && y < 52 && length(vec2(d, (y - 41) * 0.75)) < 7.4
  const isBank = abs(d) < 27 && y < 17 || abs(d) < 19 && y < 23 || abs(d) < 8.6 && y < 41 || isDome || abs(d) < 0.6 && y < 57
  if (isBank) {
    const isLedge = abs(y - 16) < 0.8 || abs(y - 22) < 0.8 || abs(y - 40) < 1 || abs(y - 31) < 0.6 && abs(d) < 8.6
    light = vec4(isDome ? vec3(1, 0.7, 0.26) * (0.3 + 0.75 * smoothstep(6, -6, d)) * (mod(c.x, 3) < 0.5 ? 0.55 : 1) : isLedge ? vec3(1, 0.72, 0.32) * 0.85 : panes(c, vec2(3, 3), 15, 0.55, vec3(0.1, 0.05, 0.022), vec3(1, 0.68, 0.3)), 1)
  }
  // A round tower with a wide cap, and a block of blue light.
  if (abs(x - 25) < 6 && y < 41 || abs(x - 25) < 8 && y >= 35 && y < 38 || abs(x - 25) < 4 && y >= 41 && y < 44) {
    light = vec4(y >= 35 && y < 38 ? vec3(0.95, 0.66, 0.3) : panes(c, vec2(2, 3), 21, 0.3, vec3(0.05, 0.03, 0.035), vec3(1, 0.68, 0.36)) * (x > 27 ? 0.6 : 1), 1)
  }
  if (x >= 34 && x < 47 && y < 44) {
    // The block of blue light; its bars can rise and fall like music.
    const bar = floor((x - 34) / 3)
    const high = 42 * (0.2 + 0.8 * noise(vec2(bar * 3.7, time * 1.9)) * (0.85 + 0.35 * sin(time * 2.6 + bar)))
    const isOn = y < high && mod(x - 34, 3) > 0.8 && mod(c.y, 3) > 0.5
    const bars = vec3(isOn ? mix(vec3(0.1, 1, 0.5), mix(vec3(1, 0.85, 0.2), vec3(1, 0.2, 0.55), smoothstep(18, 36, y)), smoothstep(6, 20, y)) : vec3(0.008, 0.012, 0.04))
    light = vec4(y > 42.6 ? vec3(0.35, 0.75, 1) : mix(mod(c.x, 3) < 0.5 ? vec3(0.1, 0.4, 0.95) * (0.5 + 0.5 * sin(y * 0.3 - t * 0.8 + floor(c.x / 3))) + vec3(0.02, 0.05, 0.12) : vec3(0.012, 0.03, 0.075), bars, playing(7)), 1)
  }
  if (x >= -46 && x < -24 && y < 54 || x >= -24 && x < -16 && y < 30) {
    // A broad front that can break into bloom.
    const isRim = y > 52.6 || x > -25 && y > 28.6
    light = vec4(isRim ? vec3(1, 0.42, 0.66) : x > -26 || x < -44 || y > 51 || y < 5 || y > 51 * playing(6) ? panes(c, vec2(2, 3), 33, 0.42, vec3(vec3(0.034, 0.02, 0.05) * (x > -26 ? 0.6 : 1)), vec3(1, 0.66, 0.6)) : bloom(vec2(floor(x) + 44, floor(y) - 3)), 1)
  }
  return light
}
// The Pearl Tower: legs, three shafts, eleven spheres, a needle. up is the share of its height; its lights climb it by that.
const pearl = (q: vec2, c: vec2, t: number): vec4 => {
  const x = q.x
  const y = q.y
  const a = abs(x)
  if (a > 16 || y < 0 || y > 130) {
    return vec4(0)
  }
  let light = vec4(0)
  const skin1 = vec3(0.26, 0.16, 0.5)
  const isLeg = y < 24 && abs(a - (13 - y * 0.46)) < 1.3
  const isShaft = y < 90 && (a < 1.1 || abs(a - 3.2) < 1.1) && (y < 80 || a < 1.6)
  if (isLeg || isShaft) {
    const lit = 0.35 + 0.65 * exp(-mod(y, 40) / 22)
    light = vec4(skin1 * (x > 0.6 ? 0.55 : 1) * lit + vec3(0.16, 0.06, 0.2) * (mod(c.y, 4) < 0.5 ? 1 : 0), 1)
  }
  // Five small spheres between the great ones.
  const bead = vec2(x, mod(y - 36.5, 6.6) - 3.3)
  if (y > 36.5 && y < 69.5 && length(bead) < 2.3) {
    light = vec4(vec3(0.95, 0.24, 0.55) * (bead.y > 0 ? 1 : 0.5), 1)
  }
  for (let k = 0; k < 3; k++) {
    const r = k < 0.5 ? 8.6 : k < 1.5 ? 7.7 : 3.1
    const o = vec2(x, y - (k < 0.5 ? 26 : k < 1.5 ? 76 : 97))
    const d = length(o)
    if (d < r) {
      // Ruby facets, a belt of windows, light that turns round the ball.
      const facet = mod(c.x + 2 * floor(c.y / 2), 4) < 1.5 ? 1 : 0.62
      const shade = clamp(0.62 - o.x / r * 0.35 + o.y / r * 0.42, 0.12, 1.1)
      const sweep = 0.75 + 0.45 * sin(o.x / r * 3 + t * 0.9 + k * 2)
      const isBelt = abs(o.y + 0.12 * r) < (k > 1.5 ? 0.6 : 1.1)
      light = vec4(isBelt ? vec3(1, 0.82, 0.62) * (mod(c.x, 2) < 0.5 ? 1 : 0.55) : mix(vec3(0.95, 0.1, 0.42), vec3(0.6, 0.16, 0.95), 0.5 + 0.5 * sin(t * 0.23 + k)) * shade * facet * sweep + vec3(1, 0.7, 0.85) * exp(-sq(length(vec2(o.x + 0.36 * r, o.y - 0.42 * r)) / (0.24 * r))) * 0.8, 1)
    }
  }
  if (light.w > 0.5 && playing(8) > 0) {
    // Rings of every color run up through its balls.
    const k = y * 0.075 - time * 1.1
    const ring = vec3(0.5 + 0.5 * sin(k * 2), 0.5 + 0.5 * sin(k * 2 + 2.1), 0.5 + 0.5 * sin(k * 2 + 4.2))
    light = vec4(mix(light.rgb, (0.12 + ring) * (0.35 + 0.65 * dot(light.rgb, vec3(0.6, 0.3, 0.4))) * (mod(c.y, 4) < 0.5 ? 0.4 : 1.15), playing(8)), 1)
  }
  const mast = y > 90 && y < 129 && a < (y < 104 ? 1.3 : y < 116 ? 0.8 : 0.5)
  if (mast && light.w < 0.5) {
    light = vec4(vec3(0.75, 0.36, 0.72) * (mod(c.y, 5) < 1.5 ? 1.1 : 0.55), 1)
  }
  return light
}

// The right group, counted from the foot of Shanghai Tower.
const east = (q: vec2, c: vec2, t: number): vec4 => {
  const x = q.x
  const y = q.y
  let light = vec4(0)
  if (x < -90 || x > 36 || y > 170 || y < 0) {
    return light
  }
  // Shanghai Tower: it narrows and turns as it climbs; a notch winds round it; nine zones are parted by bands of light.
  const f = y / 168
  const lean = 1.6 * sin(f * 2.6)
  const half = mix(14.5, 7.4, pow(f, 0.85)) + 0.5 * sin(f * 9)
  const s = (x - lean) / half
  if (abs(s) < 1 && y < 168 - 3.4 * (1 - s)) {
    const notch = cos(PI * (0.06 + 0.86 * f))
    const isNotch = abs(s + notch) * half < 0.6
    const isFront = s > -1 * notch
    const zone = mod(y, 18.6)
    const round = sqrt(max(1 - s * s, 0))
    const isStrip = mod(c.y, 3) < 0.5
    const roll = 0.5 + 0.5 * sin(f * 9 - t * 0.7 + s * 1.4)
    const glass = mix(vec3(0.012, 0.05, 0.085), vec3(0.016, 0.1, 0.12), f) * (0.5 + 0.8 * round) * (isFront ? 1.15 : 0.7)
    const strip = mix(vec3(0.1, 0.5, 0.62), vec3(0.2, 0.9, 0.7), roll) * (0.2 + 0.55 * roll) * (isFront ? 1 : 0.6) * (0.35 + 0.65 * round) * (hash(vec2(floor(c.y / 3), floor(c.x / 3))) > 0.24 ? 1 : 0.35)
    const isCrown = y > 160
    light = vec4(isNotch ? vec3(0.42, 0.95, 0.86) * (0.35 + 0.6 * f) : zone < 1.2 ? vec3(0.55, 0.92, 0.95) * 0.75 : isCrown ? mix(vec3(0.3, 0.95, 0.8), vec3(0.85, 1, 0.95), s * 0.5 + 0.5) * (mod(c.x, 2) < 0.5 ? 1 : 0.6) : isStrip ? strip + glass : glass, 1)
    if (playing(3) > 0) {
      // A dragon of gold winds up around the tower.
      const turn1 = 0.5 - atan(s, max(round, 0.02)) / PI
      const head = mod(time * 24, 268) - 6
      const n = max(floor((head - y) / 30 - 0.5 * turn1 + 0.5), 0)
      const behind = 30 * (n + 0.5 * turn1)
      const far = abs(y - head + behind)
      const thick = 3.5 * smoothstep(96, 40, behind) + (behind < 7 ? 2 : 0)
      const on1 = playing(3) * (y < 168 && behind < 96 ? 1 : 0)
      light = vec4(mix(light.rgb * (1 - 0.6 * playing(3)), far < thick ? (behind > 2 && behind < 5 && y > head - behind && far < 2 ? vec3(0.02, 0.01, 0.01) : far > thick - 1.3 ? vec3(1, 0.24, 0.06) : mod(c.y + floor(behind), 3) < 0.5 ? vec3(0.7, 0.3, 0.04) : vec3(1, 0.78, 0.26)) : vec3(0.5, 0.2, 0.03) * exp(-1 * (far - thick) / 3), far < thick + 7 ? on1 : 0), 1)
    }
  }
  // The World Financial Center: a blade with an opening under its edge.
  const b = x + 26.5
  const roof = 102 - 0.34 * (7.5 - b)
  if (light.w < 0.5 && abs(b) < 7.5 && y < roof) {
    const isHole = y > 90.5 && y < roof - 3 && b > -4.6 + (roof - 3 - y) * 0.16 && b < 4.8 - (roof - 3 - y) * 0.16
    if (!isHole) {
      const isEdge = abs(b) > 6.6 || y > roof - 1.4 || y > 88.8 && y < 102 && abs(b) < 5.6
      light = vec4(isEdge ? vec3(0.42, 0.66, 1) * (0.3 + 0.7 * f / 0.6) : panes(c, vec2(2, 3), 41, 0.24, vec3(vec3(0.02, 0.04, 0.1) * (b > 1 ? 0.7 : 1.15)), vec3(0.62, 0.78, 1)) + vec3(0.5, 0.62, 0.8) * playing(5) * exp(-4 * fract(y / 24 + time * 0.6)), 1)
    } else if (length(vec2(b, y - 95)) < 5.6 * playing(5)) {
      // The moon stands in the opening.
      light = vec4(mix(vec3(1, 0.95, 0.76), vec3(0.72, 0.66, 0.5), step2(0.55, noise(vec2(b * 0.6 + 4, y * 0.6)))), 1)
    }
  }
  // Jin Mao: a pagoda of steel, its steps closer the higher they are, floodlit in gold.
  const j = abs(x + 52)
  const tier = y < 36 ? 7.4 : y < 50 ? 6.7 : y < 59 ? 5.9 : y < 65.5 ? 5 : y < 70 ? 4 : y < 73.5 ? 2.9 : y < 76 ? 1.8 : y < 93 ? 0.5 : -1
  if (j <= tier) {
    const isStep = y > 34 && y < 36 || y > 48.4 && y < 50 || y > 57.4 && y < 59 || y > 64 && y < 65.5 || y > 68.6 && y < 70 || y > 72 && y < 76
    const flood = smoothstep(28, 74, y)
    const rib = mod(c.x, 2) < 0.5 ? 1 : 0.5
    light = vec4(y > 76 ? vec3(1, 0.86, 0.55) : isStep ? vec3(1, 0.86, 0.5) : mix(vec3(0.05, 0.04, 0.05), vec3(0.95, 0.62, 0.24), flood * rib) * (x > -50 ? 0.7 : 1) + vec3(0.55, 0.36, 0.16) * (mod(c.y, 3) > 1.5 && hash(vec2(c * 1.3)) > 0.7 ? 0.8 : 0), 1)
    // Lanterns are hung out storey by storey, red and gold.
    const hung = playing(4) * step2(y / 96, fract(time * 0.22) * 1.5)
    const o = vec2(mod(c.x + 3 * floor(c.y / 6), 6), mod(c.y, 6))
    light = vec4(mix(light.rgb, y > 76 ? vec3(1, 0.3, 0.12) : o.x > 0.5 && o.x < 4.5 && o.y > 0.5 && o.y < 4.5 ? (o.y > 1.5 && o.y < 3.5 ? vec3(1, 0.16, 0.06) : vec3(1, 0.72, 0.24)) : vec3(0.16, 0.03, 0.02), hung), 1)
  }
  // Two houses on the bank carry screens on their fronts: a golden one with a round roof, a dark one of glass.
  const g = x + 73
  if (abs(g) < 14.6 && y < 79 - 0.017 * g * g) {
    const isTop = y > 76.6 - 0.017 * g * g
    const fin = mod(c.x, 3) < 0.5 ? 1 : 0.62
    light = vec4(isTop ? vec3(1, 0.9, 0.62) : vec3(0.8, 0.46, 0.13) * fin * (0.32 + 0.4 * exp(-y / 20) + 0.4 * smoothstep(58, 78, y)) * (g > 9 ? 0.6 : 1), 1)
  }
  if (x >= -47 && x < -13 && y < 75) {
    const isRim = y > 73
    light = vec4(isRim ? vec3(0.75, 1, 0.95) : panes(c, vec2(2, 3), 47, 0.55, vec3(0.012, 0.035, 0.045), vec3(0.45, 0.85, 0.78)) * (x > -19 ? 0.6 : 1), 1)
  }
  // Homes at the river's bend.
  if (x >= -7 && x < 13 && y < 52 || x >= 15 && x < 34 && y < 57) {
    const isTop = x < 14 ? y > 50 : y > 55
    light = vec4(isTop ? vec3(0.95, 0.72, 0.4) * 0.8 : panes(c, vec2(3, 3), 59, 0.42, vec3(vec3(0.05, 0.036, 0.036) * (mod(floor(x / 5), 2) < 0.5 ? 1 : 0.6)), vec3(1, 0.7, 0.36)), 1)
  }
  return light
}
// The sky, the city and its towers, which hardly move. Alpha: how much of the stars shows.
const STAGE: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  if (!isDue(p.cell, p.point)) {
    return STAGE.at(p.cell)
  }
  const H = size.y
  const S = scaleOf()
  const up = p.uv.y - HORIZON
  if (up < 0) {
    return vec4(0)
  }
  const cell = vec2(floor(p.cell))
  const y = cell.y - floor(HORIZON * H / CELL)
  const t = time + 0.5 * clocks().y
  const w = vec2(cell.x - pearlAt(), y)
  const e = vec2(cell.x - tallAt(), y)
  const near = nearAt(p.point, 110)
  // The light goes out over the river, and comes back from the Pearl Tower outward.
  const late = 1.9 + 0.9 * abs(p.point.x - pearlAt() * CELL) / H
  const hush = hushAt(late)
  // Night, with jade in the haze over the roofs, rose over the Pearl Tower and cyan about the tall ones.
  const x = p.point.x / H
  const rose = exp(-sq((p.point.x / CELL - pearlAt()) / S / 120)) * exp(-sq((up - 0.16) / 0.17))
  const teal = exp(-sq((p.point.x / CELL - tallAt() + 30 * S) / S / 130)) * exp(-sq((up - 0.2) / 0.24))
  const dim = (1 - 0.82 * hush)
  let color = vec3(mix(vec3(0.022, 0.105, 0.115), vec3(0.012, 0.042, 0.078), smoothstep(0, 0.2, up)))
  color = vec3(mix(color, vec3(0.0035, 0.0085, 0.023), smoothstep(0.12, 0.56, up)))
  color = vec3(color * (1 - 0.6 * hush) + (vec3(0.14, 0.018, 0.15) * rose + vec3(0.008, 0.072, 0.09) * teal + vec3(0.03, 0.12, 0.1) * exp(-up / 0.055)) * dim)
  // Low cloud drifts past the tall towers and catches their light.
  const drift1 = noise(vec2(x * 1.7 + time * 0.007, up * 9)) * 0.6 + noise(vec2(x * 4.6 - time * 0.005 + 4, up * 24)) * 0.4
  const under = noise(vec2(x * 1.7 + time * 0.007, (up - 0.012) * 9)) * 0.6 + noise(vec2(x * 4.6 - time * 0.005 + 4, (up - 0.012) * 24)) * 0.4
  const cloud = smoothstep(0.46, 0.7, drift1) * smoothstep(0.08, 0.2, up) * smoothstep(0.66, 0.36, up)
  const lit = clamp((drift1 - under) * 6 + 0.45, 0, 1)
  color = vec3(mix(color, vec3(0.012, 0.03, 0.05) + (vec3(0.2, 0.03, 0.2) * rose + vec3(0.02, 0.17, 0.19) * teal + vec3(0.02, 0.055, 0.07)) * lit * dim, cloud * 0.8))

  const house = CITY.at(p.cell)
  let clear = 1 - cloud
  if (house.w > 0.05) {
    let glow = 1 - 0.8 * hush
    if (house.w > 0.19) {
      const own = (house.w - 0.2) * 1.25
      glow = (0.12 + 0.88 * smoothstep(-0.6, -0.4, sin(time * (0.03 + 0.05 * own) + own * 300)) + 1.6 * near + 0.25 * busy()) * (own > 0.96 ? 1 : 1 - 0.95 * smoothstep(own * 0.7, own * 0.7 + 0.3, turns().x) * hushAt(late + 0.9 * own))
      glow = glow * mix(1, 0.2 + 1.7 * exp(-5 * fract(up * 4.2 + time * 0.55)), packing()) + 1.4 * crestAt(late + 0.9 * own) * step2(0.2, own) + 1.6 * doneAt(0.2 + up * 3)
    }
    color = vec3(house.rgb * house.rgb * glow)
    clear = 0
  }
  // The two groups, each lamp by lamp: walls keep a little of the night's own light.
  const group = west(vec2(w / S), w, t)
  const other = east(vec2(e / S), e, t)
  const ball = pearl(vec2(w / S), w, t)
  // The Pearl Tower wakes first, sphere by sphere.
  const climb = 0.5 + 1.9 * w.y / S / 130
  const pack1 = mix(1, 0.35 + 1.4 * exp(-4 * fract(up * 3 + time * 0.8)), packing()) + 1.2 * doneAt(up * 2)
  if (group.w > 0.5) {
    color = vec3(group.rgb * (1 - 0.94 * hushAt(late) + 1.1 * crestAt(late) + 0.5 * near) * pack1 + vec3(0.004, 0.008, 0.013))
    clear = 0
  }
  if (other.w > 0.5) {
    const c = vec2(e / S)
    color = vec3(other.rgb * pack1)
    // Their screens.
    const one = vec2((c.x + 85) / 23, (c.y - 30) / 32)
    const two = vec2((c.x + 44) / 24, (c.y - 24) / 42)
    if (one.x > 0 && one.x < 1 && one.y > 0 && one.y < 1) {
      color = vec3(one.y < playing(1) ? pond(vec2(floor(c.x) + 73, floor(c.y) - 46)) : silk(0, one, t))
    }
    if (two.x > 0 && two.x < 1 && two.y > 0 && two.y < 1) {
      color = vec3(two.y < playing(2) ? panda(vec2(floor(c.x) + 32, floor(c.y) - 45)) : silk(1, two, t))
    }
    color = vec3(color * (1 - 0.94 * hushAt(late + 0.3) + 1.1 * crestAt(late) + 0.4 * near * (1 - max(playing(1), playing(2)))) + vec3(0.004, 0.008, 0.013))
    clear = 0
  }
  if (ball.w > 0.5) {
    color = vec3(ball.rgb * (1 - 0.95 * hushAt(climb) + 1.4 * crestAt(climb) + 0.5 * near) * pack1 + vec3(0.005, 0.006, 0.013))
    clear = 0
  }
  // Trees and lamps along the far bank.
  const shrub = 3.5 * S + 3.6 * S * noise(vec2(cell.x * 0.16 / S, 3)) + 1.6 * hash(vec2(floor(cell.x / 2), 9))
  if (y < shrub) {
    const lamp = mod(cell.x, 11) < 1 && y >= 3 && y < 5
    color = vec3(lamp ? vec3(1, 0.76, 0.42) * (1 - 0.5 * hush) : vec3(0.006, 0.022, 0.02) * (0.6 + noise(vec2(cell * 0.5))) + vec3(0.05, 0.045, 0.018) * exp(-abs(mod(cell.x + 5, 11) - 5) / 2) * (1 - hush))
    clear = 0
  }
  if (y < 2) {
    color = vec3(y < 1 ? vec3(0.02, 0.035, 0.04) : vec3(0.7, 0.5, 0.24) * (0.45 + 0.4 * hash(vec2(floor(cell.x / 5), 4))) * (1 - 0.8 * hush))
  }
  return keep(color, p.pixel, clear)
})

// Red lamps on the tall roofs: they breathe, and stay on when the rest is dark.
const beacon = (at: vec2, spot: vec2, late: number): vec3 => {
  const d = length(vec2(at - spot))
  return vec3(vec3(1, 0.1, 0.08) * (0.25 + 0.75 * sq(0.5 + 0.5 * sin(time * 1.9 + late))) * (exp(-d / 5) * 0.4 + (d < 2.4 ? 1.1 : 0)))
}
const PIX: Buffer = buffer({ scale: 0.5, filter: 'nearest' }, (p: Pixel): vec4 => {
  const H = size.y
  const S = scaleOf()
  const at = p.point
  const cell = vec2(floor(p.cell))
  const down = HORIZON - p.uv.y
  const near = nearAt(at, 110)
  let color = vec3(0)
  // Behind each of a pair of figures it is darkest, whatever stands there.
  const o = vec2(at.x - 0.5 * (at.x < room().z ? room().x + column().x : room().y + column().y), at.y - 0.5 * H)
  const veil = isPair() * isUp() * smoothstep(1.35, 0.5, length(vec2(o.x / (0.27 * H), o.y / (0.26 * H))))
  if (down <= 0) {
    const stage = STAGE.at(p.cell)
    color = vec3(stage.rgb * stage.rgb * 2)
    const hush = hushAt(1.8)
    const star = hash(vec2(cell * vec2(1.3, 0.7)))
    color = vec3(color + vec3(0.7, 0.9, 1) * (star > 0.9993 - 0.0028 * hush - 0.007 * near ? 0.6 + max(hush, near) : 0) * smoothstep(0.25 - 0.2 * hush, 0.6 - 0.35 * max(hush, near), -down) * (0.28 + 0.25 * sin(time * 0.9 + star * 90000)) * stage.w)
    // For the show the city turns its lights off, from the roofs down; only the beacons stay.
    color = vec3(color * (1 - (isPair() > 0.5 ? 0.8 : 0.5) * isUp() * smoothstep(-0.42, -0.2, down) - 0.35 * isUp() * smoothstep(-0.2, -0.42, down)) * (1 - 0.82 * veil))
    const base = HORIZON * H
    color = vec3(color + beacon(at, vec2((pearlAt() + 0.5) * CELL, base + 129 * S * CELL), 0) + beacon(at, vec2((tallAt() + 1.6 * S + 5 * S) * CELL, base + 168 * S * CELL), 2) + beacon(at, vec2((tallAt() - 52 * S + 0.5) * CELL, base + 93 * S * CELL), 4))
  } else {
    // The river draws every light out into a long trembling column.
    const deep = 1 / (down * 8 + 0.14)
    const f = vec2((p.uv.x - 0.5) * size.x / H * deep * 9, deep * 7 + time * 0.14)
    const wave = vec2(noise(vec2(f * vec2(1.1, 4))) - 0.5, noise(vec2(f * vec2(2.3, 9) + 7)) - 0.5)
    const chop = wave.x + wave.y
    const x = p.uv.x + wave.x * 0.011 * smoothstep(0, 0.1, down)
    const from = HORIZON + down * 0.92 + wave.y * 0.09 * smoothstep(0, 0.08, down)
    const long = 0.05 * smoothstep(0, 0.16, down)
    const a = STAGE.sample(vec2(x, from), 0)
    const b = STAGE.sample(vec2(x, from + 0.5 * long), 0)
    const c = STAGE.sample(vec2(x, max(from - 0.5 * long, HORIZON + 0.004)), 0)
    const d = STAGE.sample(vec2(x, from + long), 0)
    const sum = vec3((a.rgb * a.rgb + b.rgb * b.rgb + c.rgb * c.rgb + d.rgb * d.rgb) * 0.5)
    color = vec3(sum * mix(1.05, 0.62, smoothstep(0, 0.24, down)) * max(0.8 + 1.25 * chop, 0.42) + vec3(0.002, 0.009, 0.017))
    const glint = smoothstep(0.34, 0.52, chop) * exp(-down * 8)
    color = vec3(color + vec3(0.2, 0.62, 0.58) * glint * 0.2 * (1 - 0.8 * hushAt(1.8)) + vec3(0.4, 0.95, 0.85) * near * smoothstep(0.1, 0.5, chop) * 0.5)
    color = vec3(color * (1 - (isPair() > 0.5 ? 0.66 : 0.4) * isUp()))
    color = vec3(color * smoothstep(-0.02, 0.004, down))
  }
  return vec4(develop(max(color, vec3(0)), p.uv), 1)
})

// ---- the drone show -----------------------------------------------------------------------------------------------

// A point of figure k for drone i: x, y and depth, in shares of the show's half width; w picks its color, 0 to 1. t runs.
// A phoenix with beating wings and five long feathers.
const phoenix = (i: number, t: number): vec4 => {
  const own = hash(vec2(i, 7))
  if (i < 1080) {
    const s = i < 540 ? 1 : -1
    const j = mod(i, 540)
    const isLong = j < 364
    // Along the wing: shoulder, wrist, tip. Fourteen long feathers leave it, over them eleven short ones; its edge is drawn twice.
    const isEdge = j > 495.5
    const k = isLong ? floor(j / 26) : isEdge ? 0 : floor((j - 364) / 12)
    const u = isLong ? (j - k * 26) / 25 : isEdge ? 0 : (j - 364 - k * 12) / 11
    const a = isLong ? (k + 0.5) / 14 : isEdge ? (j - 496) / 43 : (k + 0.5) / 11
    const arm = vec2(0.06 + 0.6 * a, 0.1 + 0.38 * sin(2.25 * a) + 0.02 * a)
    const way = isLong ? mix(-1.86, 0.2, a * a * 0.35 + a * 0.65) : mix(-1.7, -0.25, a)
    const long = (isLong ? mix(0.3, 0.45, sin(a * 2.4)) : 0.13) * u
    const bow = way - 0.42 * u * u * (1 - 0.6 * a)
    const w = vec2(arm + vec2(cos(bow), sin(bow)) * long)
    const lift = (0.2 * sin(t * 1.5) - 0.02) * (1 + 0.45 * w.x)
    if (isPair() > 0.5) {
      const up = vec2(turn2(vec2(w - vec2(0.05, 0.1)), 0.2 + 0.8 * lift) + vec2(0.05, 0.1))
      return vec4(s * up.x, up.y, 0.2 + 0.4 * lift, isEdge ? 0.04 : isLong ? 0.24 + 0.72 * u : 0.1 + 0.2 * u)
    }
    return vec4(s * (w.x * cos(lift) - (w.y - 0.1) * 0.4 * sin(lift)), w.y + w.x * sin(lift) * 0.8, 0.12 + w.x * sin(lift) * 0.7, isEdge ? 0.04 : isLong ? 0.24 + 0.72 * u : 0.1 + 0.2 * u)
  }
  if (i < 1190) {
    const u = (i - 1080) / 110
    const a = i * 2.4
    return vec4(0.08 * sqrt(u) * cos(a), 0.06 + 0.19 * sqrt(u) * sin(a), 0.2, 0.04 + 0.22 * u)
  }
  if (i < 1290) {
    // Neck, head, beak and a crest of three plumes.
    const u = (i - 1190) / 100
    if (u < 0.42) {
      const v = u / 0.42
      return vec4(0.05 * sin(v * 4.6) + (mod(i, 2) - 0.5) * 0.055 * (1.25 - v), 0.23 + 0.24 * v, 0.2, 0.05)
    }
    if (u < 0.66) {
      const a = i * 2.4
      const f = sqrt((u - 0.42) / 0.24)
      return vec4(-0.055 + 0.04 * f * cos(a), 0.5 + 0.033 * f * sin(a), 0.2, 0.02)
    }
    if (u < 0.74) {
      const v = (u - 0.66) / 0.08
      return vec4(-0.095 - 0.06 * v, 0.496 - 0.028 * v, 0.2, 0.3)
    }
    const k = mod(i, 3)
    const v = (u - 0.74) / 0.26
    return vec4(-0.03 + v * (0.045 + 0.055 * k), 0.525 + v * (0.15 - 0.035 * k) + 0.01 * sin(t * 2 + k), 0.2, 0.55 + 0.4 * v)
  }
  // Five tail feathers, each with an eye at its end.
  const j = i - 1290
  const k = mod(j, 5) - 2
  const u = floor(j / 5) / 61
  const v = min(u / 0.72, 1)
  const mid = vec2(k * (0.035 + 0.1 * v) + (0.17 + 0.012 * k) * sin(v * 4.6 + 0.3 * sin(t * 0.7)) * v + 0.02 * sin(t * 1.4 - v * 5 + k) * v, -0.12 - (0.66 - 0.07 * abs(k - 0.6)) * v)
  if (u > 0.72) {
    const a = j * 2.4
    const r = 0.056 * sqrt(own)
    return vec4(mid + vec2(cos(a) * r, sin(a) * r * 1.25 - 0.05), 0.1, r < 0.03 ? 0.02 : 0.95)
  }
  return vec4(mid + vec2((own - 0.5) * 0.024, 0), 0.1, 0.24 + 0.62 * v)
}
// A magnolia, the city's flower, from the side: seven petals like a cup that opens, a twig with a bud and a leaf. The petals behind
// are drawn only as far down as the ones before them leave them in sight.
const magnolia = (i: number, t: number, age: number): vec4 => {
  const open = smoothstep(0.8, 5, age)
  const sway = 0.05 * sin(t * 0.7)
  const foot = vec2(0.03, -0.36)
  if (i < 1190) {
    const k = floor(i / 170)
    const j = i - k * 170
    const isLeft = mod(k, 2) < 0.5 ? -1 : 1
    // Two in front, two that fall outward, three behind.
    const lean = (k < 1.5 ? 0.3 : k < 3.5 ? 1.18 : k < 5.5 ? 0.66 : 0) * isLeft * mix(0.35, 1, open) + sway
    const long = k < 1.5 ? 0.78 : k < 3.5 ? 0.86 : k < 5.5 ? 1.02 : 1.12
    const wide = k < 1.5 ? 0.25 : k < 3.5 ? 0.17 : 0.23
    const from = k < 1.5 ? 0 : k < 3.5 ? 0.16 : k < 5.5 ? 0.42 : 0.6
    const isEdge = j < 110
    const u = isEdge ? mix(from, 1, floor(j / 2) / 54) : mix(from + 0.05, 0.9, floor((j - 110) / 2) / 30)
    const v = (mod(j, 2) - 0.5) * (isEdge ? 2 : 0.62)
    // Round below, with a short tip, and bent back a little at the end.
    const w = wide * pow(sin(PI * pow(u, 0.86)), 0.72) * v
    const a = lean + isLeft * (k > 5.5 ? 0 : 1) * (k > 1.5 && k < 3.5 ? 0.5 : -0.16) * u * open
    // The inner edges of the petals behind lie hidden by the front ones.
    const at = vec2(foot + vec2(sin(a) * u * long + cos(a) * w, cos(a) * u * long - sin(a) * w))
    return vec4(at.x, at.y, isEdge ? 0.1 : -0.1, isEdge ? 0.22 + 0.56 * u : 0.12 + 0.36 * u)
  }
  if (i < 1390) {
    // The twig: a gentle bow from the lower left, two strands thick.
    const u = floor((i - 1190) / 2) / 99
    const at = vec2(mix(-0.86, foot.x, u), mix(-0.86, foot.y - 0.02, u) - 0.15 * sin(PI * u) + (mod(i, 2) - 0.5) * 0.022)
    return vec4(at.x, at.y, -0.1, 0.05)
  }
  if (i < 1490) {
    // A bud on a short shoot.
    const j = i - 1390
    const u = floor(j / 2) / 49
    const w = u < 0.3 ? 0.012 : 0.075 * pow(sin(PI * pow((u - 0.3) / 0.7, 0.8)), 0.8)
    const o = vec2(turn2(vec2((mod(j, 2) - 0.5) * 2 * w, 0.5 * u), 0.32 - sway))
    return vec4(-0.52 + o.x, -0.75 + o.y, 0, u < 0.3 ? 0.05 : 0.2 + 0.4 * u)
  }
  // The leaf.
  const j = i - 1490
  const u = floor(j / 2) / 54
  const o = vec2(turn2(vec2((mod(j, 2) - 0.5) * 2 * 0.09 * pow(sin(PI * pow(u, 0.8)), 0.8), 0.52 * u), -1.25 + sway))
  return vec4(-0.2 + o.x, -0.66 + o.y, 0, 1)
}
// Two koi that circle each other, seen from above.
const koi = (i: number, t: number): vec4 => {
  const own = hash(vec2(i, 13))
  if (i > 1439.5) {
    // Rings on the water.
    const a = i * 2 * PI / 160
    const r = 0.25 + 0.62 * fract(t * 0.1 + mod(i, 2) * 0.5)
    return vec4(r * cos(a) * 1.25, r * sin(a), -0.3, 0.98)
  }
  const s = i < 720 ? 0 : 1
  const j = mod(i, 720)
  let b = 0
  let v = 0
  let tint = 0.3
  if (j < 150) {
    b = floor(j / 2) / 74 * 0.78
    v = mod(j, 2) * 2 - 1
  } else if (j < 430) {
    b = 0.05 + 0.7 * fract(j * 0.618)
    v = 1.5 * (own - 0.5) * 1.1
    tint = noise(vec2(b * 7 + s * 5, v * 1.6 + 3)) > 0.5 ? 0.05 : 0.6
  }
  const wide = 0.125 * pow(sin(PI * clamp(0.025 + b * 1.25, 0, 1)), 0.75) + 0.006
  let side = v * wide
  if (j >= 430 && j < 547) {
    // The tail, a veil of nine rays.
    const k = mod(j, 9) - 4
    const u = floor((j - 430) / 9) / 12
    b = 0.76 + 0.34 * u * (1 - 0.05 * abs(k))
    side = k * 0.042 * u + 0.05 * u * sin(t * 2.6 - u * 2)
    tint = 0.35 + 0.5 * u
  } else if (j >= 547) {
    // Four fins.
    const k = mod(j, 4)
    const u = floor((j - 547) / 4) / 43
    const ray = fract(u * 5)
    const f = floor(u * 5) / 5
    const near = k < 1.5
    b = (near ? 0.2 : 0.52) + ray * ((near ? 0.1 : 0.07) + 0.1 * f)
    side = (mod(k, 2) * 2 - 1) * ((near ? 0.11 : 0.075) + ray * (near ? 0.2 : 0.11) * (1 - 0.5 * f) * (1 + 0.12 * sin(t * 1.9 + s)))
    tint = 0.45 + 0.45 * ray
  }
  // The body lies on a circle, and beats from side to side toward the tail.
  const swim = side + 0.05 * b * sin(t * 2.6 - b * 5 + s * 2)
  const a = s * PI + t * 0.3 - (b - 0.35) * 1.9
  const r = 0.46 + swim
  return vec4(r * cos(a) * 1.25, r * sin(a), 0.1 * cos(b * 3), tint * 0.5 + (s > 0.5 ? 0.5 : 0))
}
// A junk under three battened sails.
const junk = (i: number, t: number): vec4 => {
  const own = hash(vec2(i, 17))
  const roll = 0.035 * sin(t * 0.9)
  let q = vec2(0)
  let tint = 0.6
  if (i < 900) {
    const k = i < 260 ? 0 : i < 640 ? 1 : 2
    const j = i - (k < 0.5 ? 0 : k < 1.5 ? 260 : 640)
    const n = k > 0.5 && k < 1.5 ? 380 : 260
    const foot = k < 0.5 ? vec2(-0.5, -0.14) : k < 1.5 ? vec2(-0.06, -0.18) : vec2(0.42, -0.12)
    const tall = k < 0.5 ? 0.52 : k < 1.5 ? 0.86 : 0.5
    const wide = k < 0.5 ? 0.3 : k < 1.5 ? 0.46 : 0.28
    // Battens first, then the two edges.
    const isBatten = j < n * 0.7
    const v = isBatten ? floor(mod(j, 7)) / 6 : fract(j * 0.618)
    const u = isBatten ? floor(j / 7) / (n * 0.1 - 1) : mod(j, 2)
    const belly = 0.05 * sin(PI * v) + 0.02 * sin(t * 1.2 + v * 3 + k)
    const span = wide * (1 - 0.42 * v * v)
    q = vec2(foot + vec2(-0.34 * span + u * span + belly * u + 0.1 * v * u, tall * v + 0.13 * u * (1 - 0.2 * v) - 0.05 * sin(PI * u)))
    tint = 0.05 + 0.3 * v + 0.15 * u
  } else if (i < 1150) {
    // The hull rises at both ends.
    const u = floor((i - 900) / 5) / 49
    const v = mod(i, 5) / 4
    const x = mix(-0.78, 0.8, u)
    q = vec2(x * (1 - 0.16 * v), mix(-0.24 + 0.3 * pow(abs(x + 0.05), 2.4), -0.46 + 0.1 * pow(abs(x), 3), v))
    tint = v > 0.9 || v < 0.1 ? 0.5 : 0.42
  } else if (i < 1240) {
    const k = mod(i, 3)
    const v = floor((i - 1150) / 3) / 29
    q = vec2((k < 0.5 ? -0.5 : k < 1.5 ? -0.06 : 0.42) + (v > 0.75 ? (v - 0.75) * 0.6 : 0), (k < 0.5 ? 0.38 : k < 1.5 ? 0.7 : 0.38) + 0.1 * min(v, 0.75) + (v > 0.75 ? 0.02 * sin(t * 4 + v * 20) : 0))
    tint = 0.02
  } else {
    const k = mod(i, 4)
    const x = mix(-1.05, 1.05, floor((i - 1240) / 4) / 89)
    return vec4(x, -0.5 - 0.1 * k + 0.03 * sin(x * 11 + t * 1.6 + k * 1.7), 0.2 * k - 0.2, 0.75 + 0.07 * k)
  }
  const r = turn2(q, roll)
  return vec4(r.x, r.y, 0.2 * sin(r.x * 2 + 0.6), tint)
}
// A silk lantern that turns, with a tassel.
const lantern = (i: number, t: number): vec4 => {
  if (i < 1080) {
    const k = floor(i / 60)
    const u = (i - k * 60) / 59
    const a = k / 18 * 2 * PI + t * 0.45
    const v = (u - 0.5) * PI * 0.86
    return vec4(0.6 * cos(v) * cos(a), 0.12 + 0.42 * sin(v), 0.6 * cos(v) * sin(a), 0.1 + 0.3 * abs(u - 0.5))
  }
  if (i < 1240) {
    const s = i < 1160 ? 1 : -1
    const a = mod(i, 40) / 40 * 2 * PI + t * 0.45
    const r = mod(i, 2) > 0.5 ? 0.15 : 0.12
    return vec4(r * cos(a), 0.12 + s * (0.42 + (mod(i, 2) > 0.5 ? 0 : 0.045)), r * sin(a), 0.02)
  }
  if (i < 1504) {
    const k = mod(i, 11)
    const v = floor((i - 1240) / 11) / 23
    const a = k / 11 * 2 * PI + t * 0.45
    const r = 0.05 + 0.02 * v
    return vec4(r * cos(a) + 0.05 * v * v * sin(t * 1.3), -0.36 - 0.48 * v, r * sin(a), 0.62 + 0.3 * v)
  }
  const a = (i - 1504) / 96 * PI
  return vec4(0.14 * cos(a), 0.58 + 0.2 * sin(a), 0, 0.02)
}
const figure = (k: number, i: number, t: number, age: number): vec4 =>
  k < 0.5 ? phoenix(i, t) : k < 1.5 ? magnolia(i, t, age) : k < 2.5 ? koi(i, t) : k < 3.5 ? junk(i, t) : lantern(i, t)
// The color of a tint in figure k.
const dye = (k: number, c: number): vec3 => {
  if (k < 0.5) {
    return vec3(mix(mix(vec3(1, 0.86, 0.45), vec3(1, 0.36, 0.2), smoothstep(0.02, 0.35, c)), mix(vec3(1, 0.16, 0.6), vec3(0.3, 0.9, 1), smoothstep(0.62, 0.95, c)), smoothstep(0.3, 0.66, c)))
  }
  if (k < 1.5) {
    return vec3(c > 0.95 ? vec3(0.2, 0.95, 0.55) : c < 0.1 ? vec3(0.8, 0.42, 0.16) : mix(vec3(1, 0.3, 0.62), vec3(1, 0.94, 0.98), smoothstep(0.2, 0.75, c)))
  }
  if (k < 2.5) {
    return vec3(c > 0.97 ? vec3(0.1, 0.5, 0.6) : c < 0.5 ? mix(vec3(1, 0.28, 0.12), vec3(1, 0.93, 0.86), smoothstep(0.03, 0.2, c)) : mix(vec3(0.95, 0.66, 0.16), vec3(0.66, 1, 0.94), smoothstep(0.53, 0.72, c)))
  }
  if (k < 3.5) {
    return vec3(c > 0.7 ? mix(vec3(0.1, 0.55, 0.85), vec3(0.4, 0.98, 0.9), (c - 0.75) * 4) : mix(vec3(1, 0.25, 0.16), vec3(1, 0.8, 0.36), smoothstep(0.05, 0.5, c)))
  }
  return vec3(c < 0.05 ? vec3(1, 0.85, 0.42) : mix(vec3(1, 0.34, 0.18), vec3(1, 0.14, 0.3), smoothstep(0.1, 0.5, c)))
}
// Every drone's place: it flies in a curve toward the one it is given. w: how bright it shines.
const PLACES: Buffer = buffer({ size: [40, 40], float: 32 }, (p: Pixel): vec4 => {
  const was = PLACES.at(p.cell)
  const c = vec2(floor(p.cell))
  const i = c.x + 40 * c.y
  const own = hash(vec2(i, 23))
  const show = SHOW.at(vec2(0))
  // On the ground they stand in rows on the far bank, under the show's middle.
  const home = vec3((c.x - 19.5) / 19.5 * 0.9, -1.15, 0)
  if (first || show.y > HOLD + 6) {
    return vec4(home, 0)
  }
  const isBack = show.y > HOLD
  const goal = figure(show.x, part(i), time, show.y)
  const to = isBack ? home : vec3(goal.xyz)
  const wait = isBack ? HOLD + 1.6 * own : (was.w < 0.05 ? 0.1 + 0.015 * c.y : 0) + 0.7 * own
  const go = smoothstep(wait, wait + 1.2, show.y)
  const d = vec3(to - was.xyz)
  const step = min(dt * (isBack ? 1.3 : 2.7 + 1.2 * own) * go, 1)
  const curl = 0.7 * (own - 0.3) * exp(-3 / max(length(d) * 6, 0.01))
  return vec4(was.xyz + (d + vec3(-1 * d.y, d.x, 0) * curl) * step, clamp(was.w + dt * (isBack ? (show.y > HOLD + 2.4 ? -0.8 : 0) : go > 0 ? 1.4 : 0), 0, 1))
})
// The middle of a figure and its half width, in points.
const heart = (side: number): vec3 => {
  const c = column()
  const r = room()
  if (side !== 0) {
    const wide = side < 0 ? c.x - r.x : r.y - c.y
    // How large each figure can be in a field of 0.33 window heights, and where its middle lies.
    const k = SHOW.at(vec2(0)).x
    const f = vec2(k < 0.5 ? vec2(0.168, 0.5) : k < 1.5 ? vec2(0.165, 0.49) : k < 2.5 ? vec2(0.158, 0.505) : k < 3.5 ? vec2(0.172, 0.505) : vec2(0.2, 0.515))
    return vec3(side < 0 ? r.x + 0.5 * wide : r.y - 0.5 * wide, f.y * size.y, min(f.x, 0.7 * wide / size.y) * size.y)
  }
  return vec3(0.5 * (c.x + c.y), mix(0.61, 0.715, r.w) * size.y, min(mix(0.22, 0.325, r.w) * size.y, mix(0.44, 0.5, r.w) * (r.y - r.x) * mix(1, 0.62, r.w)))
}
// The drones, and before them their picture in the river.
const drones = shapes({ count: 1, instances: 3200, draw: 'points', into: PIX, cover: 0.78, blend: 'add' }, (v: number, i: number) => {
  const j = mod(i, 1600)
  const isWet = i < 1599.5
  const place = PLACES.at(vec2(mod(j, 40), floor(j / 40)))
  const show = SHOW.at(vec2(0))
  const own = hash(vec2(j, 29))
  const side = wing(j)
  const h = heart(side)
  const deep = 1 / (1 - 0.22 * place.z)
  const x = h.x + place.x * h.z * deep * (side > 0 ? -1 : 1)
  const y = h.y + place.y * h.z * deep
  const base = HORIZON * size.y
  const wave = noise(vec2(x * 0.02, y * 0.05 - time * 1.1)) - 0.5
  const at = isWet ? vec2(x + 22 * wave, base - 0.4 * max(y - base, 0) + 9 * wave) : vec2(x, y)
  const hue = dye(show.x, figure(show.x, part(j), time, show.y).w)
  // They twinkle a little, each by itself, and a slow light runs across the figure.
  const run = 0.8 + 0.2 * sin(time * (0.8 + own) + own * 40) + 0.55 * exp(-sq(place.x + place.y * 0.6 + 1.9 - 4 * fract(time * 0.16)) * 9)
  const power = place.w * run * mix(0.55, 1, room().w) * (0.6 + 0.4 * smoothstep(-0.5, 0.4, place.z)) * (isWet ? 0.42 * (0.35 + 1.3 * step2(-0.05, wave)) : 1.15)
  return { at: onto(snap(at)), size: (isWet ? 3 : place.z > (side !== 0 ? 0.3 : 0.12) ? 9 : 7) * (0.6 + 0.2 * artPixel()), a: vec4(hue * power, isWet ? 1 : 0), hide: place.w < 0.01 || place.y < -1.1 && !isWet }
}, (p: Spot): vec4 => {
  if (p.a.w > 0.5) {
    return vec4(p.a.rgb * (abs(p.coord.y - 0.5) < 0.2 ? 1 : 0.35), 0)
  }
  // A white heart, a colored body, a faint halo.
  const d = length(vec2(p.coord - 0.5)) * 8
  if (isPair() > 0.5) {
    return vec4(p.a.rgb * (d < 1.3 ? 0.8 : 0.07 * exp(-d * 0.4)), 0)
  }
  return vec4(p.a.rgb * (d < 1.15 ? 1.1 : 0.13 * exp(-d * 0.55)) + dot(p.a.rgb, vec3(0.3, 0.4, 0.3)) * (d < 0.6 ? 0.5 : 0), 0)
})

// ---- the dragons --------------------------------------------------------------------------------------------------

// The room a dragon flies in: from, to, foot and height. It reaches in over the conversation's edge.
const lair = (side: number): vec4 => {
  const g = gauge(side > 0.5)
  const more = 0.42 * (g.y - g.x) * g.w
  return vec4(side > 0.5 ? max(g.x - more, room().z + 40) : g.x, side > 0.5 ? g.y : min(g.y + more, room().z - 40), g.z + 2, size.y - g.z - 14)
}
// How large a dragon's pixels are, in points: half thickness and head follow it.
const unitOf = (side: number): number => (side > 1.5 ? artPixel() : max(floor(lair(side).w / 160 * 2 + 0.3) * 0.5, 0.5) * CELL)
// A place on a dragon, u from tail to neck. The third one flies the lying eight.
const spine = (side: number, u: number, t: number): vec2 => {
  if (side > 1.5) {
    return knot(time * 0.075 - (1 - u) * 0.8)
  }
  const f = lair(side)
  const wide = f.y - f.x
  const w = u * 2 * PI * 1.62 - 2.65
  const x = wide * (0.03 + 0.79 * u) - 0.035 * wide * sin(2 * w + 0.4)
  const high = 0.27 * f.w * (0.8 + 0.2 * u)
  return vec2(side > 0.5 ? f.y - x : f.x + x, f.z + 0.5 * f.w + high * sin(w + 0.22 * sin(t * 0.55 + side) * (1 - 0.7 * u)) + 0.02 * f.w * sin(t * 0.9 + side * 2))
}
// How thick it is there, in its own pixels.
const girth = (u: number): number => 1 + 5.6 * smoothstep(0, 0.45, u) - 1.6 * smoothstep(0.75, 1, u)
const hueOf = (side: number): vec3 => vec3(mix(moonlit(side, tone(side, levelOf(side))), vec3(1, 0.72, 0.26), asking() * (0.4 + 0.4 * sin(time * 2.4))))
// The light of a dragon's skin: shade 0 dark to 1 pale; on is how much of it is lit.
const scales = (hue: vec3, shade: number, on: number): vec3 => {
  const full = vec3(shade < 0.4 ? hue * hue * 0.34 : shade < 0.7 ? hue * 0.85 : mix(hue, vec3(1, 0.97, 0.86), 0.62))
  const dull = vec3(hue * (shade < 0.4 ? 0.03 : shade < 0.7 ? 0.2 : 0.42) + vec3(0.004, 0.008, 0.012))
  return vec3(mix(dull, full, on))
}
const dragons = shapes({ count: 132, instances: 3, draw: 'strip', into: PIX, cover: 0.26 }, (v: number, i: number) => {
  const t = time + clocks().y
  const u = floor(v / 2) / 65
  const at = spine(i, u, t)
  const to = vec2(spine(i, u + 0.006, t) - spine(i, u - 0.006, t))
  const flip = i > 0.5 && i < 1.5 ? -1 : 1
  const n = vec2(vec2(-1 * to.y, to.x) / max(length(to), 0.001)) * flip
  const unit = unitOf(i)
  const reach = girth(u) + 4.5
  const s = mod(v, 2) > 0.5 ? 1 : -1
  return { at: onto(vec2(at + n * s * reach * unit)), a: vec4(u, s * reach, i, unit), b: vec4(i > 1.5 ? packing() : 1, 0, 0, 0), hide: i > 1.5 && packing() < 0.02 }
}, (p: Spot): vec4 => {
  const u = p.a.x
  const v = p.a.y
  const i = floor(p.a.z + 0.5)
  const isLoop = i > 1.5
  const f = lair(min(i, 1))
  // Along the body, in its own pixels.
  const s = u * (isLoop ? 400 : 1.55 * (f.y - f.x) / p.a.w)
  const thick = girth(u)
  const hue = vec3(isLoop ? mix(tone(0, 0), tone(1, 0), smoothstep(0.1, 0.9, u)) : hueOf(i))
  // Nine tenths of the scale are the body, the last one is the head.
  const on = isLoop ? p.b.x : litAt(u * 0.9, levelOf(i))
  const row = floor(v + 0.5)
  const along = floor(s)
  // A crest of flames along the back, scales in rows, ribs along the belly.
  const isCrest = v > thick && v < thick + 1 + 2.6 * fract(along / 5) && u < 0.97 && u > 0.05
  const isBelly = v < -0.45 * thick
  const isEdge = v > thick - 1 || v < 1 - thick
  if (v > thick && !isCrest || v < -1 * thick || p.a.x < 0.004) {
    const far = max(abs(v) - thick, 0)
    return vec4(hue * 0.13 * on * exp(-far * 0.6), 0)
  }
  const k = mod(along + 2 * mod(floor(row / 2), 2), 4)
  const shade = isCrest ? (v > thick + 1.4 ? 0.9 : 0.55) : isBelly ? (mod(along, 3) < 0.5 ? 0.2 : 0.95) : isEdge ? 0.55 : k < 0.5 ? 0.2 : k < 1.5 && mod(row, 2) < 0.5 ? 0.95 : 0.55
  // Light runs toward the head, fast while the context is packed.
  const run = exp(-7 * fract(time * (0.14 + 0.14 * busy()) - u)) * on
  const paint = scales(hue, shade, on)
  return vec4(paint * (1 + 0.45 * run + 0.4 * stirAt(p.point) * on), mix(0.72, 1, on) * p.b.x)
})
const DRAGON = table([
  [0, 12291, 0], [3072, 199691, 0], [61488, 207912, 2], [164800, 174758, 26], [108556, 174762, 426],
  [170736, 153254, 2730], [109056, 65962, 10103], [170032, 422, 13104], [109504, 21866, 0], [158220, 223898, 7645],
  [173744, 174697, 27306], [158336, 154278, 43690], [170508, 128682, 39338], [109296, 218794, 43691], [68096, 256682, 49066],
  [126976, 195322, 12170], [249792, 179215, 2560], [64752, 7936, 0], [3852, 960, 0], [960, 240, 0],
  [240, 48, 0], [48, 12, 0],
])
// Their heads, with whiskers that wave, a tail of flames each, and four claws.
const headOf = (at0: vec2, a0: vec4, b0: vec4): vec4 => {
  const side = floor(b0.x + 0.5)
  const flip = side < 0.5 || side > 1.5 && b0.y > 0 ? 1 : -1
  const q = vec2(floor((at0 - a0.xy) / a0.z + 0.5))
  const hue = vec3(side > 1.5 ? (a0.w > 0.5 ? tone(0, 0) : tone(1, 0)) : hueOf(side))
  const isHead = a0.w < 0.5
  const on = side > 1.5 ? b0.w : isHead ? max(litAt(0.955, levelOf(side)), 0.12) : litAt(0.01, levelOf(side))
  // The head keeps level; the lying eight's turns with the flight, in steps of an eighth.
  const a = side > 1.5 ? floor(atan(b0.z, b0.y * flip) / (PI / 8) + 0.5) * PI / 8 : 0
  const r = turn2(vec2(q.x * flip, q.y), -1 * a)
  if (isHead) {
    const c = vec2(floor(r + vec2(7.5, 9.5)))
    if (c.x >= 0 && c.x < 27 && c.y >= 0 && c.y < 22) {
      const rows = DRAGON.at(c.y)
      const part = floor(c.x / 9)
      const ink = mod(floor((part < 0.5 ? rows.x : part < 1.5 ? rows.y : rows.z) / pow(4, c.x - part * 9) + 0.001), 4)
      if (ink > 0.5) {
        const isEye = c.x > 13.5 && c.x < 17.5 && c.y > 10.5 && c.y < 13.5 && ink < 1.5
        const isHorn = c.y > 14.5 && c.x < 17
        const paint = isEye ? vec3(1, 0.98, 0.8) : scales(vec3(isHorn && ink > 2.5 ? vec3(1, 0.76, 0.3) : hue), ink < 1.5 ? 0.2 : ink < 2.5 ? 0.55 : 0.95, on)
        return vec4(paint * b0.w, mix(0.8, 1, on) * b0.w)
      }
    }
    // Two whiskers from the lip.
    const x = r.x - 14
    const w1 = 4 + 0.018 * x * x + 2.4 * sin(x * 0.28 - time * 1.8)
    const w2 = -3 - 0.012 * x * x + 2 * sin(x * 0.24 - time * 1.5 + 1)
    if (x > 0 && x < 19 && (abs(r.y - w1) < 0.75 || abs(r.y - w2) < 0.75)) {
      return vec4(scales(vec3(1, 0.8, 0.42), 0.9, max(on, 0.3)) * b0.w, b0.w)
    }
    return vec4(hue * 0.12 * on * exp(-length(r) / 9), 0)
  }
  if (a0.w > 1.5) {
    // A leg that reaches forward, with four claws.
    const o = vec2(r.x, r.y + 3)
    const go = 1.6 * sin(time * 0.9 + a0.w * 2)
    const knee = vec2(5, -7)
    const foot = vec2(12 + go, -9)
    const limb = min(toLine(o, vec2(0, 0), knee) - 1.9, toLine(o, knee, foot) - 1.1)
    const claw = min(min(toLine(o, foot, vec2(foot + vec2(5, 2))), toLine(o, foot, vec2(foot + vec2(6, -2)))), min(toLine(o, foot, vec2(foot + vec2(3, -5))), toLine(o, foot, vec2(foot + vec2(-3, -3))))) - 0.6
    const lit1 = side > 1.5 ? b0.w : litAt(a0.w < 2.5 ? 0.28 : 0.612, levelOf(side))
    return limb < 0 ? vec4(scales(hue, limb > -0.9 ? 0.9 : 0.55, lit1) * b0.w, b0.w) : claw < 0 ? vec4(scales(vec3(1, 0.8, 0.42), 0.9, max(lit1, 0.3)) * b0.w, b0.w) : vec4(0)
  }
  // The tail: three plumes that stream back and curl.
  const back = turn2(q, -1 * atan(-1 * b0.z, -1 * b0.y))
  let plume = 9
  for (let k = 0; k < 3; k++) {
    const x = clamp(back.x, 0, 15 - 3 * abs(k - 1))
    const bow = (k - 1) * (1.2 + 2.6 * sin(x * 0.17)) + 1.1 * sin(x * 0.4 - time * 1.6 + k)
    plume = min(plume, length(vec2(back.x - x, back.y - bow)) - 1.7 * sin(0.4 + x * 0.17))
  }
  return plume < 0 ? vec4(scales(hue, plume > -0.7 ? 0.9 : 0.55, on) * b0.w, b0.w) : vec4(0)
}
// The dial is drawn as shapes of its own, the dragons above.
const dial = (at: vec2, g: vec4, side: number, level: number, near: number, t: number, hue: vec3): vec4 => vec4(0)

//#include ink

// ---- on the river -------------------------------------------------------------------------------------------------

// Boats, far ones first: three long barges with one lantern each, and the sightseeing boat, all of it lights.
const boatOf = (at0: vec2, a0: vec4, b0: vec4): vec4 => {
  const c = vec2(floor((at0 - a0.xy) / a0.z))
  const isWet = c.y < 0
  const x = floor(c.x * b0.x + (isWet ? 1.4 * sin(c.y * 1.3 + time * 2) : 0) + 0.5)
  const y = isWet ? floor(-0.8 * c.y - 1) : c.y
  const fade = isWet ? 0.42 * exp(c.y / 9) : 1
  if (a0.w < 2.5) {
    // A river barge: low and long, coal or sand under covers, the wheelhouse aft.
    const long = 30 + 6 * a0.w
    const isHull = y < 3 && x > -1 * long && x < long + y * 1.5
    const isLoad = y >= 3 && y < 5 + (mod(floor((x + 60) / 9), 2) < 0.5 ? 1 : 0) && x > -1 * long + 13 && x < long - 5
    const isRoom = y >= 3 && y < 9 && x > -1 * long + 2 && x < -1 * long + 11
    const isPane = isRoom && y > 5.5 && y < 7.5 && mod(x + 60, 3) > 0.5
    const isMast = x === long - 3 && y >= 3 && y < 10
    const lamp = length(vec2(x - long + 3, y - 10))
    const stern = length(vec2(x + long - 6, y - 10))
    const glow = (exp(-lamp / 1.8) + (lamp < 0.8 ? 1 : 0) + 0.8 * exp(-stern / 1.6)) * (0.9 + 0.1 * sin(time * 1.3 + a0.w))
    const on = isHull || isLoad || isRoom || isMast ? (isWet ? 0.5 : 1) : 0
    const paint = isPane ? vec3(1, 0.7, 0.34) : isRoom ? vec3(0.1, 0.1, 0.11) : isLoad ? vec3(0.03, 0.035, 0.04) : y > 1.5 ? vec3(0.07, 0.085, 0.095) : vec3(0.05, 0.016, 0.018)
    return vec4(paint * on * fade + vec3(1, 0.72, 0.36) * glow * fade, on)
  }
  // The sightseeing boat: three decks outlined in light, a small roof with lifted eaves over the top one.
  const deck = floor((y - 3) / 4)
  const isHull = y < 3 && x > -29 + y * 0.6 && x < 28 + y * 2.2
  const low = -26 + 5 * deck
  const high = 24 - 9 * deck
  const isDeck = y >= 3 && y < 15 && x > low && x < high
  const a = abs(x + 7)
  const isRoof = y >= 15 && y < 19 && a < 12 - (y - 15) * 2.6 + (y < 16 ? 1 : 0) || y === 16 && a > 11 && a < 14
  const isLine = isDeck && mod(y - 3, 4) > 2.5 || isHull && y > 1.5
  const isPost = isDeck && mod(x + 60, 7) < 0.5
  const hue = deck < -0.5 ? vec3(0.15, 0.95, 0.75) : deck < 0.5 ? vec3(1, 0.3, 0.6) : deck < 1.5 ? vec3(1, 0.7, 0.28) : vec3(0.3, 0.85, 1)
  const chase = 0.55 + 0.45 * sin(x * 0.4 - time * 2 + deck)
  const isPane = isDeck && !isLine && !isPost && mod(y - 3, 4) > 0.5
  const on = isHull || isDeck || isRoof ? (isWet ? 0.55 : 1) : 0
  const paint = isRoof ? vec3(1, 0.68, 0.26) * (y < 16.5 ? 1 : 0.5) : isLine ? hue * (0.5 + 0.6 * chase) : isPane ? vec3(1, 0.8, 0.48) * (0.3 + 0.5 * hash(vec2(floor(x / 2), deck + 3))) : isDeck ? vec3(0.1, 0.08, 0.08) : vec3(0.06, 0.09, 0.11)
  const far = max(max(abs(x) - 26, 0), abs(y - 8) - 8)
  return vec4(paint * on * fade + vec3(0.6, 0.35, 0.3) * 0.14 * exp(-max(far, 0) / 4) * fade, on)
}

// ---- the promenade ------------------------------------------------------------------------------------------------

// The Bund below us: a stone rail over the water, lamps, and small people who walk or stand and look across.
const quayOf = (at0: vec2, a0: vec4, b0: vec4): vec4 => {
  const unit = artPixel()
  const c = vec2(floor(at0 / unit))
  const top = floor(0.066 * size.y / unit)
  const off = hushAt(1.4)
  const lampAt = floor(c.x / 46) * 46 + 23
  const dx = c.x - lampAt
  let color = vec3(0)
  let hide = 0
  if (c.y < top) {
    // Paving in warm pools of light, planters with clipped hedges at its foot.
    const pool = exp(-sq(dx / 17)) * exp(-sq((c.y - top + 9) / 9))
    const tile = mod(c.x + 3 * floor(c.y / 3), 7) < 0.5 || mod(c.y, 3) < 0.5 ? 0.78 : 1
    color = vec3((vec3(0.04, 0.045, 0.058) + vec3(0.55, 0.34, 0.16) * pool * (1 - 0.75 * off)) * tile)
    const hedge = top - 21 + 2 * noise(vec2(c.x * 0.3, 2))
    if (c.y < hedge) {
      const bloom1 = hash(vec2(c.x, c.y * 1.7)) > 0.72 && c.y > hedge - 5 ? 1 : 0
      color = vec3(vec3(0.014, 0.055, 0.04) * (0.5 + 1.1 * noise(vec2(c * 0.6))) + vec3(0.13, 0.12, 0.035) * exp(-sq(dx / 14)) * (1 - off) * noise(vec2(c * 0.9)) + (mod(floor(c.x / 23), 2) < 0.5 ? vec3(0.62, 0.07, 0.09) : vec3(0.6, 0.38, 0.08)) * bloom1 * (0.35 + 0.65 * exp(-sq(dx / 14))) * (1 - 0.8 * off))
    }
    hide = 1
  }
  const post = c.y - top + 3
  if (post >= 0 && post < 5) {
    const isRail = post > 3.5 || post < 0.5 || mod(c.x, 3) < 0.5
    if (isRail) {
      color = vec3(vec3(0.075, 0.08, 0.095) * (post > 3.5 ? 1.7 : 0.8) + vec3(0.4, 0.24, 0.11) * exp(-sq(dx / 10)) * (1 - 0.75 * off) * (post > 3.5 ? 1 : 0.5))
      hide = 1
    }
  }
  // People: six pixels tall, as they are from up here.
  for (let k = 0; k < 2; k++) {
    const wide = 15 + 6 * k
    const pace = k < 0.5 ? 0 : (time * 1.1)
    const x = c.x - pace
    const n = floor(x / wide)
    const own = hash(vec2(n, 31 + k))
    const px1 = x - n * wide - floor(own * (wide - 5)) - 2
    const y = c.y - (top - 8 - 7 * k + (k < 0.5 ? 3 : 0))
    const step = k > 0.5 && y < 2 ? (mod(floor(time * 3 + own * 9), 2) < 0.5 ? 0 : 1) : 0
    const isBody = y >= 0 && y < 5 && (px1 === 0 || px1 === 1) || y >= 5 && y < 7 && (px1 === 0 || px1 === 1)
    if (own > 0.42 && isBody && !(y < 1.5 && px1 === step && k > 0.5)) {
      const coat = own > 0.86 ? vec3(0.7, 0.14, 0.16) : own > 0.74 ? vec3(0.14, 0.42, 0.5) : own > 0.6 ? vec3(0.62, 0.58, 0.52) : vec3(0.02, 0.026, 0.04)
      color = vec3(y > 5.5 ? vec3(0.03, 0.02, 0.02) : y > 4.5 ? vec3(0.62, 0.42, 0.32) : coat * (0.7 + 0.9 * exp(-sq(dx / 16)) * (1 - off)))
      hide = 1
    }
    if (own > 0.8 && k < 0.5 && y === 6 && px1 === 1) {
      color = vec3(0.6, 0.85, 1)
      hide = 1
    }
  }
  // Lamps: a post with three globes.
  const h = c.y - top + 9
  const isPole = abs(dx) < 0.6 && h >= 0 && h < 22 || abs(dx) < 1.6 && h >= 0 && h < 2 || abs(h - 19) < 0.6 && abs(dx) < 4
  if (isPole) {
    color = vec3(0.03, 0.045, 0.045)
    hide = 1
  }
  const globe = min(length(vec2(abs(dx) - 4, h - 21)), length(vec2(dx, h - 24)))
  const burn = 1 - 0.35 * off
  if (globe < 1.3) {
    color = vec3(vec3(1, 0.88, 0.62) * burn)
    hide = 1
  }
  color = vec3(color + vec3(1, 0.62, 0.28) * 0.4 * exp(-globe / 3.2) * burn * (globe < 1.3 ? 0 : 1))
  return vec4(color, hide)
}
// Boats, the quay before them, and the heads and claws of the dragons: one pass, from far to near.
const places = shapes({ count: 4, instances: 17, draw: 'strip', into: PIX, cover: 1.16 }, (v: number, i: number) => {
  if (i < 3.5) {
    const who = i - 0
    const unit = artPixel()
    const isBarge = who < 2.5
    const pulse = clocks()
    const way = isBarge ? (mod(who, 2) < 0.5 ? 1 : -1) : pulse.w < 1.5 ? 1 : -1
    const run = isBarge ? fract(time / (150 + 40 * who) + 0.31 + 0.37 * who) : pulse.z / voyage()
    const x = way > 0 ? mix(-160, size.x + 160, run) : mix(size.x + 160, -160, run)
    const y = size.y * (who < 0.5 ? 0.272 : who < 1.5 ? 0.232 : who < 2.5 ? 0.148 : 0.19) + 0.8 * sin(time * 0.8 + who)
    const o = snap(vec2(x, y))
    const m = corner(v, vec2(-46, -26), vec2(46, 24))
    return { at: onto(vec2(o + m * unit)), a: vec4(o, unit, i), b: vec4(way, 0, 0, 0), hide: !isBarge && pulse.z > voyage() }
  }
  if (i < 4.5) {
    const who = i - 4
    return { at: onto(corner(v, vec2(0), vec2(size.x, 0.066 * size.y + 26 * artPixel()))), a: vec4(0, 0, 0, i), b: vec4(0), hide: i < 0 }
  }
  const who = i - 5
  const t = time + clocks().y
  const kind = floor(who / 3)
  const side = mod(who, 3)
  const u = kind < 0.5 ? 1 : kind < 1.5 ? 0 : kind < 2.5 ? 0.31 : 0.68
  const at = snap(spine(side, u, t))
  const to = vec2(spine(side, u + 0.004, t) - spine(side, u - 0.01, t))
  const d = vec2(to / max(length(to), 0.001))
  const unit = unitOf(side)
  // The two gauges keep level and need little room; what flies the lying eight turns.
  const isWest = side < 0.5
  const low = side > 1.5 ? vec2(kind < 0.5 ? -36 : -22) : kind < 0.5 ? vec2(isWest ? -16 : -35, -17) : kind < 1.5 ? vec2(-21) : vec2(isWest ? -5 : -22, -20)
  const high = side > 1.5 ? vec2(kind < 0.5 ? 36 : 22) : kind < 0.5 ? vec2(isWest ? 35 : 16, 22) : kind < 1.5 ? vec2(21) : vec2(isWest ? 22 : 5, 5)
  return { at: onto(vec2(at + corner(v, low, high) * unit)), a: vec4(at, unit, 5 + kind), b: vec4(side, d, side > 1.5 ? packing() : 1), hide: side > 1.5 && packing() < 0.02 }
}, (p: Spot): vec4 => {
  const n = floor(p.a.w + 0.5)
  if (n < 3.5) {
    return boatOf(p.point, vec4(p.a.xyz, n - 0), p.b)
  }
  if (n < 4.5) {
    return quayOf(p.point, vec4(p.a.xyz, n - 4), p.b)
  }
  return headOf(p.point, vec4(p.a.xyz, n - 5), p.b)
})

export default shader({ fps: 30, passes: [GLYPH, PAIRS, CITY, PULSE, SHOW, PLACES, STAGE, PIX, drones, dragons, places, instruments, PAINT, view] })
