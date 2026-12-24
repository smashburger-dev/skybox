import type { ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import type { SceneId } from './words.js'

type Sound = NonNullable<ThemeSetArgs['sound']>
type Layers = NonNullable<Sound['ambience']>['layers']
type Hex = `#${string}`
type Seed = {
  title: string
  // Four surfaces from the back to the front, then the three strengths of text.
  gray: readonly [Hex, Hex, Hex, Hex, Hex, Hex, Hex]
  // Accent, success, warning, danger, pro.
  roles: readonly [Hex, Hex, Hex, Hex, Hex]
  glass: { blur: number; tint: Hex; opacity: number }
  // The person's bubble: its fill and its edge.
  bubble: readonly [Hex, Hex]
  ambience: Layers
  // The scene's own voice: an instrument and five notes, low to high.
  voice: 'bell' | 'triangle' | 'sine'
  notes: readonly [string, string, string, string, string]
}

const SEEDS: Record<SceneId, Seed> = {
  nordpol: {
    title: 'Nordpol',
    gray: ['#0a1124', '#0e172d', '#131e38', '#16223e', '#eef5fb', '#c0d0e3', '#94a9c6'],
    roles: ['#74e0c4', '#9bd88a', '#f4bd62', '#f27183', '#bda2ff'],
    glass: { blur: 18, tint: '#0a1226', opacity: 0.62 },
    bubble: ['#182a47', '#35557a'],
    // Wind over the ice, the fire in the cabin, and now and then a far bell from the sleigh.
    ambience: [
      { wave: 'pink', drone: true, gain: 0.16, filter: { type: 'bandpass', hz: 340, to: 620 }, tremolo: { hz: 0.07, depth: 0.5 } },
      { wave: 'brown', drone: true, gain: 0.2, filter: { type: 'lowpass', hz: 180 } },
      { wave: 'crackle', scatter: 0.5, gain: 0.05, pan: 0.6, release: 0.08, filter: { type: 'lowpass', hz: 2400 } },
      { wave: 'bell', notes: ['D6', 'F#6', 'A6', 'B6'], scatter: 0.05, gain: 0.05, pan: -0.4, release: 2.4 },
    ],
    voice: 'bell',
    notes: ['D5', 'A5', 'B5', 'D6', 'F#6'],
  },
  newyork: {
    title: 'New York',
    gray: ['#0b0e1f', '#11152b', '#171c38', '#1b2140', '#eef0fb', '#c4c9e4', '#979dc0'],
    roles: ['#f5c463', '#5fd9c0', '#ff9d57', '#ff7b88', '#a98bff'],
    glass: { blur: 16, tint: '#0b0e20', opacity: 0.62 },
    bubble: ['#232a4c', '#4b5382'],
    // The city as a low hum, water against the piles, a far horn on the river.
    ambience: [
      { wave: 'brown', drone: true, gain: 0.24, filter: { type: 'lowpass', hz: 220 }, tremolo: { hz: 0.05, depth: 0.3 } },
      { wave: 'pink', drone: true, gain: 0.07, filter: { type: 'bandpass', hz: 700, to: 420 }, tremolo: { hz: 0.13, depth: 0.6 } },
      { wave: 'triangle', notes: ['D3', 'A3'], scatter: 0.02, gain: 0.05, pan: -0.5, attack: 0.4, release: 2.6, filter: { type: 'lowpass', hz: 500 } },
    ],
    voice: 'triangle',
    notes: ['C5', 'E5', 'G5', 'B5', 'D6'],
  },
  tokyo: {
    title: 'Tokyo',
    gray: ['#0c0a1c', '#130f29', '#1a1536', '#1e183d', '#f3effd', '#cbc2e6', '#9f95c2'],
    roles: ['#ff7fb4', '#5fe3c0', '#ffb055', '#ff6f66', '#6ad4ff'],
    glass: { blur: 16, tint: '#0a081a', opacity: 0.62 },
    bubble: ['#2b1f4e', '#5b3f8c'],
    // Traffic that comes and goes, the hum of the signs.
    ambience: [
      { wave: 'brown', drone: true, gain: 0.22, filter: { type: 'lowpass', hz: 260 }, tremolo: { hz: 0.09, depth: 0.5 } },
      { wave: 'pink', drone: true, gain: 0.08, filter: { type: 'bandpass', hz: 500, to: 900 }, tremolo: { hz: 0.11, depth: 0.7 } },
      { wave: 'sine', notes: ['E5', 'G5', 'B5'], scatter: 0.03, gain: 0.025, pan: 0.5, attack: 0.2, release: 2.2 },
    ],
    voice: 'sine',
    notes: ['E5', 'G5', 'A5', 'B5', 'E6'],
  },
  malibu: {
    title: 'Malibu',
    gray: ['#170e23', '#1f1430', '#271a3c', '#2b1d42', '#fbf0ec', '#dcc6d6', '#b39ab5'],
    roles: ['#ffab78', '#72dcc4', '#ffd27a', '#ff7d86', '#b9a0ff'],
    glass: { blur: 16, tint: '#160d22', opacity: 0.6 },
    bubble: ['#44264e', '#7d4a6e'],
    // Two sets of waves that never quite fall together, and the wind in the palms.
    ambience: [
      { wave: 'pink', drone: true, gain: 0.2, filter: { type: 'lowpass', hz: 900 }, tremolo: { hz: 0.09, depth: 0.85 } },
      { wave: 'white', drone: true, gain: 0.05, pan: 0.3, filter: { type: 'bandpass', hz: 2200, to: 1200 }, tremolo: { hz: 0.067, depth: 0.9 } },
      { wave: 'brown', drone: true, gain: 0.16, filter: { type: 'lowpass', hz: 160 } },
    ],
    voice: 'triangle',
    notes: ['G4', 'B4', 'D5', 'E5', 'G5'],
  },
  fuji: {
    title: 'Fuji',
    gray: ['#100f24', '#17162f', '#1e1c3b', '#221f41', '#f7eff5', '#d2c5de', '#a89bc0'],
    roles: ['#f29ac0', '#8edba8', '#f6c26d', '#f4707a', '#b3a4fa'],
    glass: { blur: 16, tint: '#0f0e25', opacity: 0.6 },
    bubble: ['#3b2a55', '#74527f'],
    // Air over still water, and a plucked note from far away.
    ambience: [
      { wave: 'pink', drone: true, gain: 0.1, filter: { type: 'bandpass', hz: 420, to: 760 }, tremolo: { hz: 0.06, depth: 0.6 } },
      { wave: 'brown', drone: true, gain: 0.14, filter: { type: 'lowpass', hz: 170 } },
      { wave: 'bell', notes: ['D5', 'D#5', 'G5', 'A5', 'A#5'], scatter: 0.05, gain: 0.04, pan: -0.3, release: 2.6 },
    ],
    voice: 'bell',
    notes: ['D5', 'G5', 'A5', 'A#5', 'D6'],
  },
  teton: {
    title: 'Teton',
    gray: ['#121126', '#191733', '#201d3e', '#242145', '#f8f0e8', '#d6cad6', '#ab9db6'],
    roles: ['#ffb35c', '#9bd99a', '#ffd06a', '#ff8078', '#8fc4ff'],
    glass: { blur: 16, tint: '#12101f', opacity: 0.62 },
    bubble: ['#3d2c3f', '#7a5648'],
    // Wind in the dry grass, crickets, the river behind.
    ambience: [
      { wave: 'pink', drone: true, gain: 0.14, filter: { type: 'bandpass', hz: 800, to: 1300 }, tremolo: { hz: 0.08, depth: 0.7 } },
      { wave: 'brown', drone: true, gain: 0.16, filter: { type: 'lowpass', hz: 240 } },
      { wave: 'triangle', notes: ['A3', 'E4'], scatter: 0.02, gain: 0.04, pan: 0.4, attack: 0.3, release: 2.4, filter: { type: 'lowpass', hz: 700 } },
    ],
    voice: 'triangle',
    notes: ['A4', 'C#5', 'E5', 'F#5', 'A5'],
  },
  shanghai: {
    title: 'Shanghai',
    gray: ['#07121c', '#0c1a26', '#122331', '#152838', '#ecf6f6', '#bfd3d9', '#90a9b3'],
    roles: ['#4fe3ae', '#a3dc84', '#f6c15c', '#ff7486', '#ff7ac0'],
    glass: { blur: 16, tint: '#07111b', opacity: 0.62 },
    bubble: ['#123442', '#2f6b78'],
    // The river against the quay, the city as a low hum, and now and then the deep horn of a barge.
    ambience: [
      { wave: 'pink', drone: true, gain: 0.1, filter: { type: 'bandpass', hz: 520, to: 820 }, tremolo: { hz: 0.11, depth: 0.6 } },
      { wave: 'brown', drone: true, gain: 0.2, filter: { type: 'lowpass', hz: 210 }, tremolo: { hz: 0.05, depth: 0.3 } },
      { wave: 'triangle', notes: ['G2', 'D3'], scatter: 0.02, gain: 0.05, pan: 0.5, attack: 0.5, release: 3, filter: { type: 'lowpass', hz: 420 } },
    ],
    voice: 'bell',
    notes: ['D5', 'E5', 'G5', 'A5', 'D6'],
  },
  rio: {
    title: 'Rio de Janeiro',
    gray: ['#161026', '#1e1633', '#261c3f', '#2b2047', '#fbf0ea', '#dccbd6', '#b09bb3'],
    roles: ['#9be26a', '#5fd9a8', '#ffc24d', '#ff7a6b', '#c79bff'],
    glass: { blur: 16, tint: '#140f22', opacity: 0.62 },
    bubble: ['#3c2146', '#7d3f62'],
    // Long waves on the sand, warm wind in the palms, crickets on the slope.
    ambience: [
      { wave: 'pink', drone: true, gain: 0.17, filter: { type: 'bandpass', hz: 420, to: 900 }, tremolo: { hz: 0.09, depth: 0.8 } },
      { wave: 'brown', drone: true, gain: 0.16, filter: { type: 'lowpass', hz: 230 } },
      { wave: 'sine', notes: ['B6', 'C#7'], scatter: 0.06, gain: 0.012, pan: -0.6, release: 0.3 },
    ],
    voice: 'triangle',
    notes: ['G4', 'B4', 'D5', 'E5', 'A5'],
  },
  paris: {
    title: 'Paris',
    gray: ['#0f1526', '#161d31', '#1d253c', '#212a43', '#f6f0ef', '#cfcbd8', '#a2a0b5'],
    roles: ['#f4d59a', '#8fd6a4', '#f0ab55', '#f2817c', '#a9b8ff'],
    glass: { blur: 16, tint: '#0e1423', opacity: 0.62 },
    bubble: ['#2e3048', '#77627a'],
    // The river under the bridge, the evening traffic far off, and a church bell on the other bank.
    ambience: [
      { wave: 'pink', drone: true, gain: 0.11, filter: { type: 'bandpass', hz: 480, to: 740 }, tremolo: { hz: 0.08, depth: 0.5 } },
      { wave: 'brown', drone: true, gain: 0.19, filter: { type: 'lowpass', hz: 200 }, tremolo: { hz: 0.04, depth: 0.3 } },
      { wave: 'bell', notes: ['E4', 'B4'], scatter: 0.03, gain: 0.03, pan: -0.5, release: 3, filter: { type: 'lowpass', hz: 1400 } },
    ],
    voice: 'triangle',
    notes: ['C5', 'E5', 'G5', 'A5', 'D6'],
  },
}

function soundOf({ ambience, voice, notes }: Seed): Sound {
  const [a, b, c, d, e] = notes
  return {
    ambience: { reverb: 0.5, layers: ambience },
    cues: {
      send: { reverb: 0.4, layers: [{ wave: voice, notes: [b, d], step: 0.07, gain: 0.15, release: 0.5 }] },
      tool: { layers: [{ wave: 'white', gain: 0.045, attack: 0.01, release: 0.07, filter: { type: 'bandpass', hz: 2600 } }] },
      compact: { reverb: 0.5, layers: [{ wave: 'pink', gain: 0.14, attack: 0.3, release: 1.2, filter: { type: 'lowpass', hz: 1800, to: 300 } }] },
      done: { reverb: 0.6, layers: [{ wave: voice, notes: [a, b, d, e], step: 0.13, gain: 0.18, release: 1.4 }] },
      ask: { reverb: 0.4, layers: [{ wave: voice, notes: [c, e], step: 0.16, gain: 0.18, release: 0.9 }] },
      error: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['D4', 'A3'], step: 0.18, gain: 0.18, release: 0.6 }] },
      click: { reverb: 0.6, layers: [{ wave: voice, notes: [a, b, c, d, e], gain: 0.1, release: 1.4 }] },
    },
  }
}

/** The name a scene's backdrop goes by. It says whose it is: another mod may know a scene called malibu too. */
export const backdropOf = (id: SceneId): string => `skybox-${id}`

export const titleOf = (id: SceneId): string => SEEDS[id].title

/** A scene's look, plain and whole: an app that knows no sound or style refuses the whole one. */
export function lookOf(id: SceneId): { full: ThemeSetArgs; plain: ThemeSetArgs; unpainted?: string } {
  const seed = SEEDS[id]
  const [s0, s1, s2, s3, t1, t2, t3] = seed.gray
  const [accent, success, warning, danger, pro] = seed.roles
  const { theme, problems } = makeColors({
    label: `Skybox ${seed.title}`,
    only: 'dark',
    roles: { accent, success, warning, danger, pro },
    dark: { gray: { anchors: { 'surface-0': s0, 'surface-1': s1, 'surface-2': s2, 'surface-3': s3, 'text-primary': t1, 'text-secondary': t2, 'text-muted': t3 } } },
  })
  const plain: ThemeSetArgs = { colors: theme, backdrop: { scene: backdropOf(id), glass: seed.glass } }
  const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
  return {
    plain,
    full: {
      ...plain,
      style: { UserMessage: { color: t1, backgroundColor: seed.bubble[0], borderColor: seed.bubble[1], borderWidth: 1, radius: [14, 14, 4, 14], shadow: { y: 2, blur: 10, color: '#03050f66' } } },
      sound: soundOf(seed),
    },
    ...(unpainted === undefined ? {} : { unpainted }),
  }
}
