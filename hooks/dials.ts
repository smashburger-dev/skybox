import { LABELS, LETTERS } from './letters.js'
import { type Clock, type Kind, type Readings, at as readingsAt, costText, mainLimit, resetText } from './readings.js'
import type { Lang, SceneId } from './words.js'

// The instruments of the still scenes, each a smaller drawing of what the shader shows. Lengths are the still's units,
// four points each; a pixel is half of one.

const PX = 0.5
type Place = { x: number; wide: number; hem: number; side: 0 | 1 }
type Pen = (color: string, points: Iterable<readonly [number, number]>, size?: number) => string

const at = (value: number): number => Math.round(value * 2) / 2
const short = (value: number): string => String(value).replace(/^(-?)0\./, '$1.')
// Points on a grid of pixels, joined to runs along each row.
const dots: Pen = (color, points, size = PX) => {
  const rows = new Map<number, Set<number>>()
  for (const [x, y] of points) {
    const row = rows.get(at(y)) ?? new Set<number>()
    for (let dx = 0; dx < size; dx += PX) {
      row.add(at(x) + dx)
    }
    rows.set(at(y), row)
  }
  // Each run starts from where the last one ended, which keeps the drawing small.
  let path = ''
  let from: readonly [number, number] = [0, 0]
  for (const [y, row] of rows) {
    for (const x of row) {
      if (!row.has(x - PX)) {
        let end = x
        while (row.has(end)) {
          end += PX
        }
        path += `m${short(x - from[0])} ${short(y - from[1])}h${short(end - x)}v${short(size)}h${short(x - end)}`
        from = [x, y + size]
      }
    }
  }
  return path === '' ? '' : `<path fill="${color}" d="${path}"/>`
}

function write(text: string, x: number, y: number, size: number): string {
  let path = ''
  let from: readonly [number, number] = [0, 0]
  ;[...text].forEach((letter, index) => {
    LETTERS[letter]?.split(' ').forEach((row, line) => {
      for (const run of row.matchAll(/#+/g)) {
        const wide = run[0].length * size
        const spot = [x + (index * 6 + run.index) * size, y + line * size] as const
        path += `m${short(spot[0] - from[0])} ${short(spot[1] - from[1])}h${short(wide)}v${short(size)}h${short(-wide)}`
        from = [spot[0], spot[1] + size]
      }
    })
  })
  return path
}

// Bright and deep, for the context and for the five hours, while there is plenty. Later both turn gold, then red.
const CALM: Record<SceneId, readonly [readonly [string, string], readonly [string, string]]> = {
  nordpol: [['#6ceaa8', '#20a876'], ['#d197e2', '#8f51b6']],
  newyork: [['#a9d2ff', '#4f7fc4'], ['#ffd9a0', '#c98a4a']],
  tokyo: [['#5ff0e0', '#1f8f96'], ['#ff8fc6', '#b0337c']],
  malibu: [['#ffc27a', '#d9704a'], ['#ff9aa0', '#b84a78']],
  fuji: [['#ffc4d8', '#e07aa4'], ['#d6c4ff', '#8c6cd8']],
  teton: [['#ffd896', '#d98b3a'], ['#9ad4ff', '#3d84c4']],
  shanghai: [['#5cf0ac', '#12935f'], ['#ff7abf', '#b52674']],
  rio: [['#a4ea62', '#3f8a2c'], ['#ffb84a', '#c8601c']],
  paris: [['#ff9e9a', '#c9525c'], ['#ffd68c', '#c4833a']],
}
const GOLD = ['#ffd98a', '#dc8c3e'] as const
const RED = ['#ff8a80', '#d63a4c'] as const

// Each dial draws itself above its hem, filled to `full`, 0 to 1.
type Dial = (place: Place, full: number, bright: string, deep: string) => string

const curtain: Dial = ({ x, wide, hem, side }, full, bright, deep) => {
  const top: [number, number][] = []
  const low: [number, number][] = []
  const thread: [number, number][] = []
  for (let i = 0; i < wide * full; i++) {
    // Rays are three wide, which keeps the drawing small.
    const ray = Math.floor(i / 3) * 3
    const y = hem + Math.round(2.6 * Math.sin((ray / wide) * 5.2 + side * 2.6))
    const tall = 18 + 20 * (0.5 + 0.5 * Math.sin(ray * 0.9 + side * 2) * Math.sin(ray * 0.37 + 1)) ** 2
    thread.push([x + i, y])
    for (let k = 1; k < tall; k++) {
      ;(k < tall * 0.45 ? low : top).push([x + i, y - k])
    }
  }
  return dots(deep, top, 1).replace('<path', '<path fill-opacity=".6"') + dots(bright, low, 1).replace('<path', '<path fill-opacity=".85"') + dots('#e6f7f3', thread, 1)
}
// Five flights, up and down in turn; each leaves a trail that stands for a fifth.
const flights: Dial = ({ x, wide, hem }, full, bright, deep) => {
  const trail: [number, number][] = []
  const glow: [number, number][] = []
  const plan: [number, number][] = []
  const heads: [number, number][] = []
  for (let k = 0; k < 5; k++) {
    const isUp = k % 2 === 0
    const from = [x + (isUp ? 0.02 : 0.98) * wide, hem - 3 - k * 5] as const
    const way = (isUp ? 0.9 : -0.9) * wide
    const far = Math.min(1, Math.max(0, full * 5 - k))
    for (let i = 0; i <= 60; i++) {
      const s = i / 60
      const p: [number, number] = [from[0] + way * s, from[1] - 13 * s]
      if (s < far) {
        trail.push(p)
        glow.push([p[0], p[1] + 1])
      } else if (i % 6 === 0) {
        plan.push(p)
      }
    }
    if (far > 0) {
      heads.push([from[0] + way * far, from[1] - 13 * far])
    }
  }
  return dots(deep, glow, 1).replace('<path', '<path fill-opacity=".55"') + dots(bright, trail, 1) + dots(deep, plan) + dots('#ffffff', heads, 1.5)
}
const speedometer: Dial = ({ x, wide, hem }, full, bright, deep) => {
  const r = Math.min(20, wide * 0.4)
  const [cx, cy] = [x + r + 1, hem - r + 2]
  const lit: [number, number][] = []
  const dark: [number, number][] = []
  const needle: [number, number][] = []
  const turn = (u: number) => ((225 - 270 * u) * Math.PI) / 180
  for (let k = 0; k <= 32; k++) {
    const a = turn(k / 32)
    for (const d of k % 4 === 0 ? [r, r - 1, r - 2, r - 3, r - 4] : [r, r - 1, r - 2]) {
      ;(k / 32 <= full ? lit : dark).push([cx + d * Math.cos(a), cy - d * Math.sin(a)])
    }
  }
  for (let d = 0; d < r - 4; d += 0.5) {
    needle.push([cx + d * Math.cos(turn(full)), cy - d * Math.sin(turn(full))])
  }
  return `<circle cx="${cx}" cy="${cy}" r="${r + 2}" fill="#0a0818" fill-opacity=".8"/>` + dots(deep, dark).replace('<path', '<path fill-opacity=".6"') + dots(bright, lit, 1) + dots('#fff2f2', needle, 1)
}
const cloud: Dial = ({ x, wide, hem, side }, full, bright, deep) => {
  const lit: [number, number][] = []
  const body: [number, number][] = []
  const dusk: [number, number][] = []
  const banks = [[0.5, 4, 0.5, 3.4], [0.3, 9, 0.29, 3.2], [0.68, 11, 0.28, 2.6], [0.45, 16, 0.15, 1.8]] as const
  for (const [mid, up, half, tall] of banks) {
    for (let i = 0; i < wide; i++) {
      const u = (side === 1 ? 1 - i / wide : i / wide) - mid
      const thick = tall * (1 - (u / half) ** 2) + 0.8 * Math.sin(i * 0.8 + up)
      for (let k = 0; k < thick; k++) {
        const place: [number, number] = [x + i, hem - up - k]
        ;(i > full * wide ? dusk : k < 1 ? lit : body).push(place)
      }
    }
  }
  return dots('#5b3f78', dusk, 1) + dots(deep, body, 1) + dots(bright, lit, 1)
}
// Ten gusts; the petals of the finished ones lie at 10, 20, 30 percent and so on, at heights the golden ratio gives.
const gusts: Dial = ({ x, wide, hem, side }, full, bright, deep) => {
  const trail: [number, number][] = []
  const petals: [number, number][] = []
  const plan: [number, number][] = []
  for (let k = 0; k < 10; k++) {
    const lane = (0.3 + k * 0.618 + side * 0.37) % 1
    const far = Math.min(1, Math.max(0, full * 10 - k))
    const long = Math.min(wide * 0.4, (k + 1) * 0.1 * wide + 5)
    const spot = (s: number): [number, number] => [x + (k + 1) * 0.1 * wide - long * (1 - s), hem - 4 - 26 * lane - 4 * Math.sin((1 - s) * 3.4 + k * 2.1) * (1 - s)]
    for (let i = 0; i < 50 * far; i++) {
      trail.push(spot(i / 50))
    }
    ;(far > 0 ? petals : plan).push(spot(far > 0 ? far : 1))
  }
  return dots(deep, trail) + dots(bright, petals.flatMap(([a, b]) => [[a - 0.5, b - 0.5], [a + 0.5, b], [a - 0.5, b + 0.5]] as const), 1) + dots(deep, plan)
}
// Ten cranes in a wedge, or twenty bluebirds in a wave.
const BIRD = [[0, 0], [1, 0], [2, 0], [3, 0], [-1, 0], [-2, 0.5], [0, -1], [-1, -2], [-2, -3]] as const
const flock: Dial = ({ x, wide, hem, side }, full, bright, deep) => {
  const here: [number, number][] = []
  const tips: [number, number][] = []
  const plan: [number, number][] = []
  const many = side === 0 ? 10 : 20
  for (let n = 0; n < many; n++) {
    const arm = Math.floor((n + 1) / 2)
    const u = Math.floor(n / 2) / 9
    const sign = n % 2 === 1 ? 1 : -1
    const [a, b] = side === 0 ? [x + wide - 6 - (arm * (wide - 12)) / 5, hem - 17 - sign * 3 * arm] : [x + 3 + u * (wide - 9) + (sign > 0 ? 3 : 0), hem - 17 - 8 * Math.sin(u * 7.4 - 0.5) + sign * 4]
    if (full * many > n) {
      BIRD.forEach(([dx, dy], i) => (i > 6 ? tips : here).push([a + dx * (side === 0 ? 1 : 0.5), b + dy * (side === 0 ? 1 : 0.5)]))
    } else {
      plan.push([a, b])
    }
  }
  const size = side === 0 ? 1 : 0.5
  return dots(bright, here, size) + dots(deep, tips, size) + dots(deep, plan)
}
// A dragon that fills with light from its tail to its head; the two look at each other.
const HEAD = ['gg..g......', '..gg.g.....', 'bbbbbbb....', 'bbbbwbbbbg.', 'bbbbbbbbbbg', 'bbbbbb.....', '.b..bbbb...', '..b....g...'] as const
const dragon: Dial = ({ x, wide, hem, side }, full, bright, deep) => {
  const lit: [number, number][] = []
  const scales: [number, number][] = []
  const dark: [number, number][] = []
  const gold: [number, number][] = []
  const eye: [number, number][] = []
  const turned = (u: number, size: number): number => (side === 0 ? x + u : x + wide - u - size)
  const long = wide - 8
  const spine = (u: number): number => hem - 18 - 9 * Math.sin((u / long) * 9.6 - 1.8) * Math.min(1, 0.4 + u / long)
  for (let u = 0; u < long; u += PX) {
    const s = u / long
    const half = 0.4 + 2 * Math.sin(Math.PI * Math.min(1, 0.05 + s * 0.78)) ** 0.8
    // Where the body climbs it is as thick as where it lies.
    const thick = half * Math.min(2, Math.hypot(1, spine(u + 0.5) - spine(u - 0.5)))
    for (let d = -thick; d <= thick; d += PX) {
      ;(s < full ? lit : dark).push([turned(u, PX), spine(u) + d])
    }
    if (s > 0.12 && s < full && Number.isInteger(u) && u % 2 === 0) {
      scales.push([turned(u, 1), spine(u) - thick + 1], [turned(u + 1, 1), spine(u + 1)], [turned(u, 1), spine(u) + thick - 1])
    }
    // The crest along its back.
    if (s > 0.1 && Number.isInteger(u) && u % 3 === 0) {
      ;(s < full ? lit : dark).push([turned(u, PX), spine(u) - thick - 0.5], [turned(u + 0.5, PX), spine(u) - thick - 0.5], [turned(u, PX), spine(u) - thick - 1])
    }
  }
  for (const s of [0, 1, 2]) {
    ;(full > 0 ? lit : dark).push([turned(-s, PX), spine(0) - s], [turned(-s, PX), spine(0) + s / 2])
  }
  // Two legs, each with three claws.
  for (const u of [0.3 * long, 0.66 * long]) {
    for (const [a, b] of [[0, 2], [0.5, 3], [1, 4], [1, 5], [0, 5.5], [2, 5.5], [3, 5], [1, 6]] as const) {
      gold.push([turned(u + a, 1), spine(u) + b])
    }
  }
  HEAD.forEach((row, line) => [...row].forEach((mark, k) => {
    for (const [a, b] of mark === '.' ? [] : [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]] as const) {
      ;(mark === 'g' ? gold : mark === 'w' ? eye : full > 0.94 ? lit : dark).push([turned(long - 2 + k + a, PX), spine(long) - 4 + line + b])
    }
  }))
  return dots(deep, dark).replace('<path', '<path fill-opacity=".5"') + dots(bright, lit) + dots(deep, scales, 1) + dots('#e0a040', gold, 1) + dots('#ffffff', eye)
}
// Ten paper kites in three heights, one for every tenth; outlines for those to come.
const kites: Dial = ({ x, wide, hem, side }, full, bright, deep) => {
  const paper: [number, number][] = []
  const pale: [number, number][] = []
  const sticks: [number, number][] = []
  const plan: [number, number][] = []
  for (let k = 0; k < 10; k++) {
    const [a, b] = [Math.round(x + (k + 0.5) * 0.1 * wide), hem - 28 + 9 * ((k * 2 + side) % 3)]
    const isHere = full * 10 > k
    for (let j = -8; j <= 9; j++) {
      const half = Math.floor(j < -1 ? 6 - (-1 - j) * 0.86 : 6 - (j + 1) * 0.6)
      if (!isHere) {
        plan.push([a - half / 2, b + j / 2], [a + half / 2, b + j / 2])
        continue
      }
      for (let i = -half; i <= half; i++) {
        paper.push([a + i / 2, b + j / 2])
        if (j % 2 === 0 && i < half && (k % 3 === 0 ? i >= 0 === j > -2 : k % 3 === 1 ? Math.abs(i + 0.5) + Math.abs(j + 1) < 5 : i >= 0)) {
          pale.push([a + i / 2, b + j / 2])
        }
      }
    }
    if (isHere) {
      sticks.push([a - 2, b - 0.5], [a - 1, b - 0.5], [a, b - 0.5], [a + 1, b - 0.5], [a + 2, b - 0.5], [a, b - 3], [a, b - 2], [a, b + 1], [a, b + 2])
      paper.push([a, b + 5], [a + 0.5, b + 5.5], [a + 1, b + 6], [a + 1.5, b + 6], [a + 0.5, b + 7], [a, b + 7.5], [a - 0.5, b + 8], [a, b + 8])
    }
  }
  return dots(deep, plan).replace('<path', '<path fill-opacity=".7"') + dots(bright, paper) + dots('#fff0c8', pale, 1) + dots(deep, sticks)
}
// Five hot-air balloons, a fifth each: light rises in one after another.
const balloons: Dial = ({ x, wide, hem, side }, full, bright, deep) => {
  const lit: [number, number][] = []
  const stripes: [number, number][] = []
  const dark: [number, number][] = []
  const basket: [number, number][] = []
  const flame: [number, number][] = []
  const r = Math.min(6, wide / 10 - 0.4)
  for (let k = 0; k < 5; k++) {
    const [a, b] = [Math.round(x + (k + 0.5) * 0.2 * wide), hem - 20 + ((k + side) % 2) * 6]
    const far = Math.min(1, Math.max(0, full * 5 - k))
    const low = Math.round(b + r * 1.35)
    for (let j = -r; j <= low - b; j += PX) {
      const half = j < 0 ? Math.sqrt(Math.max(0, r * r - j * j)) : r * Math.cos((j / (r * 1.35)) * 1.2)
      const isLit = (low - b - j) / (r * 2.35) < far
      for (let i = -half; i <= half; i += PX) {
        ;(isLit ? lit : dark).push([a + i, b + j])
      }
      // Stripes in rows twice as high, which keeps the drawing small.
      if (isLit && Number.isInteger(j + r) && half > 1.4) {
        for (const lane of [-0.72, 0, 0.72]) {
          for (let w = -half * 0.16; w <= half * 0.16 - PX; w += PX) {
            stripes.push([a + lane * half + w, b + j])
          }
        }
      }
    }
    if (far > 0) {
      flame.push([a - 0.5, low + 1])
    }
    for (let i = -1.5; i <= 1; i += PX) {
      basket.push([a + i, low + 2.5], [a + i, low + 3], [a + i, low + 3.5])
    }
  }
  return dots('#141a30', dark).replace('<path', '<path fill-opacity=".8"') + dots(bright, lit) + dots(side === 0 ? '#fff0e8' : deep, stripes, 1) + dots('#ffe9a0', flame, 1) + dots('#6b4d3c', basket)
}

const DIALS: Record<SceneId, Dial> = { nordpol: curtain, newyork: flights, tokyo: speedometer, malibu: cloud, fuji: gusts, teton: flock, shanghai: dragon, rio: kites, paris: balloons }

function instrument(id: SceneId, place: Place, level: number | undefined, name: string, lines: readonly string[], about = '', sum?: string): string {
  const { x, hem, side } = place
  const [bright, deep] = level !== undefined && level >= 89 ? RED : level !== undefined && level >= 72 ? GOLD : CALM[id][side]
  // A sum of money stands in for the level.
  const figure = sum ?? (level === undefined ? '-' : about + String(Math.round(level)))
  const top = hem + 7
  return (
    DIALS[id](place, (level ?? 0) / 100, bright, deep) +
    `<path fill="#fffaf0" d="${write(figure, x, top, 1.5)}"/>` +
    (level === undefined || sum !== undefined ? '' : `<path fill="#dde6f4" d="${write('%', x + figure.length * 9, top, PX)}"/>`) +
    [name, ...lines].map((line, i) => `<path fill="${i === 0 ? '#e4ecf8' : '#bccae0'}" d="${write(line, x, top + 13 + i * 5, PX)}"/>`).join('')
  )
}

const nameOf = (kind: Kind, lang: Lang): string => LABELS[lang][{ hours: 1, week: 4, spend: 5, cost: 6 }[kind]] ?? ''

/** Both instruments, in the margins of a window or side by side on a phone. */
export function dials(id: SceneId, given: Readings, now: number, isPhone: boolean, lang: Lang, clock: Clock): string {
  const readings = readingsAt(given, now)
  const { limit, kind } = mainLimit(readings)
  const [context, , freeWord, resetWord, weekWord] = LABELS[lang]
  const free = readings.free === undefined ? [] : [`${Math.round(readings.free / 1000)}K ${freeWord}`]
  const reset = limit?.resetsAt === undefined ? [] : [`${resetWord} ${resetText(limit.resetsAt, now, clock).replace('.', '-').replace('/', '-')}`]
  const week = readings.week === undefined || kind === 'week' ? [] : [`${weekWord} ${Math.round(readings.week.used)}%`]
  const left: Place = isPhone ? { x: 13, wide: 48, hem: 54, side: 0 } : { x: 79, wide: 62, hem: 52, side: 0 }
  const right: Place = isPhone ? { x: 74, wide: 48, hem: 54, side: 1 } : { x: 355, wide: 66, hem: 52, side: 1 }
  const sum = kind === 'cost' && readings.cost !== undefined ? costText(readings.cost) : undefined
  const level = sum !== undefined ? 0 : limit === undefined ? undefined : limit.used >= 100 ? 100 : Math.min(99, limit.used)
  return instrument(id, left, readings.context, context, free) + instrument(id, right, level, nameOf(kind, lang), [...reset, ...week], '', sum)
}

/** What the still under a shader says: levels in tens, and when the limit begins anew. It holds until one is off by ten. */
export type Rough = { context?: number; limit?: number; kind: Kind; reset?: string; cost?: string }
export function roughOf(given: Readings, now: number, clock: Clock, last?: Rough): Rough {
  const readings = readingsAt(given, now)
  const { limit, kind } = mainLimit(readings)
  const tens = (used: number | undefined, before: number | undefined): number | undefined => {
    if (used === undefined || used >= 100) {
      return used === undefined ? undefined : 100
    }
    return before !== undefined && before < 100 && Math.abs(used - before) < 10 ? before : Math.min(90, Math.round(used / 10) * 10)
  }
  const reset = limit?.resetsAt === undefined ? undefined : resetText(limit.resetsAt, now, clock).replace('.', '-').replace('/', '-')
  return { context: tens(readings.context, last?.context), limit: tens(limit?.used, kind === last?.kind ? last.limit : undefined), kind, reset, ...(kind === 'cost' && readings.cost !== undefined ? { cost: `$${Math.round(readings.cost)}` } : {}) }
}

/**
 * Both instruments one above the other at the left, for the still that stands in when the app stops a shader. That still cannot
 * know what lies over it: there they are clear of a sidebar, of a pane at the right and of the conversation.
 */
export function roughDials(id: SceneId, { context, limit, kind, reset, cost }: Rough, lang: Lang): string {
  const [first, , , resetWord] = LABELS[lang]
  const about = (level: number | undefined): string => (level === undefined || level === 0 || level === 100 ? '' : '~')
  // The left of a picture may be bright, so a little dusk lies behind the words.
  const dusk = [44, 110].map((hem, n) => `<rect x="86" y="${hem + 3}" width="46" height="${n === 0 ? 24 : 28}" rx="6" fill="#140f24" fill-opacity="0.5"/>`).join('')
  return (
    dusk +
    instrument(id, { x: 90, wide: 52, hem: 44, side: 0 }, context, first, [], about(context)) +
    instrument(id, { x: 90, wide: 52, hem: 110, side: 1 }, cost === undefined ? limit : 0, nameOf(kind, lang), reset === undefined ? [] : [`${resetWord} ${reset}`], about(limit), cost === undefined ? undefined : `~${cost}`)
  )
}
