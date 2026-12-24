import { LABELS, LETTERS } from './letters.js'
import { type Clock, type Readings, at as readingsAt, mainLimit, resetText } from './readings.js'
import type { Lang, SceneId } from './words.js'

// The instruments of the still scenes, each a smaller drawing of what the shader shows. Lengths are the still's units,
// four points each; a pixel is half of one.

const PX = 0.5
type Place = { x: number; wide: number; hem: number; side: 0 | 1 }
type Pen = (color: string, points: Iterable<readonly [number, number]>, size?: number) => string

const at = (value: number): number => Math.round(value * 2) / 2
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
  let path = ''
  for (const [y, row] of rows) {
    for (const x of row) {
      if (!row.has(x - PX)) {
        let end = x
        while (row.has(end)) {
          end += PX
        }
        path += `M${x} ${y}h${end - x}v${size}h-${end - x}z`
      }
    }
  }
  return path === '' ? '' : `<path fill="${color}" d="${path}"/>`
}

function write(text: string, x: number, y: number, size: number): string {
  let path = ''
  ;[...text].forEach((letter, index) => {
    LETTERS[letter]?.split(' ').forEach((row, line) => {
      for (const run of row.matchAll(/#+/g)) {
        const wide = run[0].length * size
        path += `M${x + (index * 6 + run.index) * size} ${y + line * size}h${wide}v${size}h-${wide}z`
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
const DIALS: Record<SceneId, Dial> = { nordpol: curtain, newyork: flights, tokyo: speedometer, malibu: cloud, fuji: gusts, teton: flock }

function instrument(id: SceneId, place: Place, level: number | undefined, name: string, lines: readonly string[]): string {
  const { x, hem, side } = place
  const [bright, deep] = level !== undefined && level >= 89 ? RED : level !== undefined && level >= 72 ? GOLD : CALM[id][side]
  const figure = level === undefined ? '-' : String(Math.round(level))
  const top = hem + 7
  return (
    DIALS[id](place, (level ?? 0) / 100, bright, deep) +
    `<path fill="#fffaf0" d="${write(figure, x, top, 1.5)}"/>` +
    (level === undefined ? '' : `<path fill="#dde6f4" d="${write('%', x + figure.length * 9, top, PX)}"/>`) +
    [name, ...lines].map((line, i) => `<path fill="${i === 0 ? '#e4ecf8' : '#bccae0'}" d="${write(line, x, top + 13 + i * 5, PX)}"/>`).join('')
  )
}

/** Both instruments, in the margins of a window or side by side on a phone. */
export function dials(id: SceneId, given: Readings, now: number, isPhone: boolean, lang: Lang, clock: Clock): string {
  const readings = readingsAt(given, now)
  const { limit, isWeek } = mainLimit(readings)
  const [context, hours, freeWord, resetWord, weekWord] = LABELS[lang]
  const free = readings.free === undefined ? [] : [`${Math.round(readings.free / 1000)}K ${freeWord}`]
  const reset = limit?.resetsAt === undefined ? [] : [`${resetWord} ${resetText(limit.resetsAt, now, clock).replace('.', '-').replace('/', '-')}`]
  const week = readings.week === undefined || isWeek ? [] : [`${weekWord} ${Math.round(readings.week.used)}%`]
  const left: Place = isPhone ? { x: 13, wide: 48, hem: 54, side: 0 } : { x: 79, wide: 62, hem: 52, side: 0 }
  const right: Place = isPhone ? { x: 74, wide: 48, hem: 54, side: 1 } : { x: 355, wide: 66, hem: 52, side: 1 }
  return instrument(id, left, readings.context, context, free) + instrument(id, right, limit === undefined ? undefined : limit.used >= 100 ? 100 : Math.min(99, limit.used), isWeek ? weekWord : hours, [...reset, ...week])
}
