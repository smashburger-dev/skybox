// The dial of the northern lights: the bright hem of a curtain, lit as far as it is full, then a row of faint marks, one for
// every five percent, and a star with four points at the tip.
const dial = (at: vec2, g: vec4, side: number, level: number, near: number, t: number, hue: vec3): vec4 => {
  const known = level > -1 ? 1 : 0
  const full = clamp(level * 0.01, 0, 1)
  const wide = max(g.y - g.x, 1)
  const u = (at.x - g.x) / wide
  const ink = vec3(mix(hue, vec3(1), 0.72))
  const y = at.y - g.z - hem(u, side, t)
  const thread = exp(-y * y / 3) * smoothstep(-0.002, 0.004, u) * (u < full ? 1 : 0) * known
  const mark = floor(u * 20 + 0.5) / 20
  const off = length(vec2((u - mark) * wide, y))
  const isQuarter = abs(fract(mark * 4 + 0.5) - 0.5) < 0.01 ? 1 : 0
  const dot20 = (off < (isQuarter > 0.5 ? 2.3 : 1.2) ? 1 : 0) * (u > -0.02 && u < 1.02 ? 1 : 0)
  const tip = vec2(at - snap(vec2(g.x + full * wide, g.z + hem(full, side, t))))
  const cross = (abs(tip.x) < 1 ? exp(-abs(tip.y) * 0.11) : 0) + (abs(tip.y) < 1 ? exp(-abs(tip.x) * 0.14) : 0)
  const flare = known * (0.92 + 0.08 * sin(time * 1.3 + side)) * smoothstep(-0.05, -0.035, u) * smoothstep(1.075, 1.06, u)
  // While it compacts, light runs back along the hem, toward its start.
  const run = side < 0.5 && packing() > 0.01 ? packing() * exp(-abs(y) / 2.5) * exp(-9 * fract(u + time * 0.55)) * (u > 0 && u < 1 ? 1 : 0) : 0
  const calls = asking() * exp(-y * y / 5) * (u > 0 && u < 1 ? 0.7 : 0)
  return vec4(ink * thread * 0.85 + vec3(0.6, 0.72, 0.9) * dot20 * (u > full ? 1 : 0.25) * (0.42 + 0.38 * isQuarter + 0.4 * near)
    + flare * (mix(hue, vec3(1), 0.55) * cross * 0.8 + vec3(1) * (abs(tip.x) + abs(tip.y) < 5 ? 1 : 0) + hue * 0.28 * exp(-length(tip) / 9))
    + mix(hue, vec3(1), 0.6) * run + hue * calls, 0)
}
