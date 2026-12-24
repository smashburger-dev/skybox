// ---- on the wind --------------------------------------------------------------------------------------------------

// Where a thing on the wind is, t seconds into its flight: it drifts across, rises and sinks, and now and then turns a loop.
const flight = (i: number): number => (size.x + 700) / (84 + 46 * hash(vec2(i, 61)))
const drift = (i: number, t: number): vec2 => {
  const own = hash(vec2(i, 67))
  const long = flight(i)
  const turn = 2 * PI * smoothstep(0, 1.5, t - long * (0.3 + 0.4 * own)) + 2 * PI * smoothstep(0, 1.3, t - long * (0.62 + 0.2 * own))
  const r = 26 + 20 * own
  return vec2(-260 + (size.x + 700) * t / long + r * sin(turn), size.y * (0.47 + 0.19 * hash(vec2(i, 71))) + 34 * sin(t * 0.62 + own * 9) + 13 * sin(t * 1.7 + own * 5) + r * (1 - cos(turn)))
}
const airborne = (i: number): number => mod(time + clocks().y * 0.6 + 97 * hash(vec2(i, 73)), flight(i))
// The trail a flier leaves in the air: one fine bright thread, gone after a moment.
const trails = shapes({ count: 88, instances: 6, draw: 'strip', into: PIX, cover: 0.05 }, (v: number, i: number) => {
  const k = floor(v / 2)
  const t = airborne(i) - k * 0.042
  const at = drift(i, t)
  const to = vec2(drift(i, t + 0.02) - at)
  const n = vec2(vec2(-1 * to.y, to.x) / max(length(to), 0.001))
  const wide = 1.5 * smoothstep(43, 10, k)
  return { at: onto(vec2(at + n * (mod(v, 2) > 0.5 ? wide : -1 * wide))), a: vec4(k / 43, 0, 0, 0) }
}, (p: Spot): vec4 => vec4(TRAIL * sq(1 - p.a.x) * smoothstep(0, 0.06, p.a.x) * 0.5, 0))
