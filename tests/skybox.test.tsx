import type { TestBody } from 'claude-code/testing'
import { expect, test } from 'claude-code/testing'

import { dials, roughDials, roughOf } from '../hooks/dials.js'
import { LABELS, LETTERS } from '../hooks/letters.js'
import { lookOf } from '../hooks/looks.js'
import { type Readings, at, costText, mainLimit, compactedTo, isAnswered, nextReset, readUsage, resetText, shaderValues, tally } from '../hooks/readings.js'
import { LANGS, type SceneId, contextLine, isTwelveIn, langOf, limitLine, pressLine } from '../hooks/words.js'

// Noon where the test runs, so that every reset below falls on the same day everywhere.
const NOW = new Date(2026, 11, 24, 12, 0).getTime()
const MINUTE = 60_000
const DAY = { isTwelve: false }
const HALF_DAY = { isTwelve: true }
const LIMITS = [
  { kind: 'five_hour', percentUsed: 63, resetsAt: new Date(NOW + 133 * 60_000).toISOString() },
  { kind: 'seven_day', percentUsed: 31 },
]
const CONTEXT = { tokens: 210_000, window: 1_000_000, percent: 21 }
// The person has set auto-compact to 400k tokens.
const USAGE = { startedAt: NOW, context: { ...CONTEXT, breakdown: { isAutoCompactEnabled: true, autoCompactThreshold: 400_000 } }, rateLimits: LIMITS }
const IDS: readonly SceneId[] = ['nordpol', 'newyork', 'tokyo', 'malibu', 'fuji', 'teton', 'shanghai', 'rio', 'paris']
const CALM = { isWorking: false, isAsking: false, isPacking: false, isFresh: false }
const START = { cwd: '/', surface: 'desktop', isInteractive: true } as const
const sky = (scene: string) => ({ plugin: 'skybox', component: 'Backdrop', requestId: 'sky', props: { plugin: 'skybox', scene: `skybox-${scene}`, glass: false } }) as const

/** Stands in for the engine beneath the mod, and keeps what the mod asked of it. */
function engine(on: Parameters<TestBody>[1], store: Record<string, unknown> = {}, system: { language?: string; mac?: string; isTaken?: boolean; isUndrawn?: boolean; choice?: { scene: string; mode: string } | null } = {}) {
  const seen = { commands: [] as string[], scenes: [] as string[], clears: 0, toasts: [] as string[], store, now: NOW, timers: [] as { ms: number; run: () => void }[], beats: [] as { ms: number; run: () => void }[], statuses: [] as unknown[], usage: USAGE as unknown, choice: (system.choice === undefined ? { scene: 'nordpol', mode: 'on' } : system.choice ?? undefined) as unknown, lasts: [] as unknown[] }
  on('command.register', (_, e) => {
    if (e.aliases !== undefined && system.isTaken === true) {
      throw new Error('szene is taken')
    }
    seen.commands.push([e.name, ...(e.aliases ?? [])].join(' '))
    return { value: { command: 'skybox' } }
  })
  on('theme.set', (_, e) => {
    seen.scenes.push(String((e as { backdrop?: { scene?: string } }).backdrop?.scene))
    return { value: system.isUndrawn === true ? { isDrawn: false, reason: 'no attached client' } : { isDrawn: true, requestId: 'sky' } } as never
  })
  on('theme.clear', () => {
    seen.clears++
    return { value: { isDrawn: false, reason: 'cleared' } }
  })
  // What the session itself keeps. The store below it is every session's.
  on('state.get', () => ({ value: { value: seen.choice, version: seen.choice === undefined ? 0 : 1 } }) as never)
  on('state.set', (_, e) => {
    seen.choice = e.value
    seen.lasts.push((e as { lasts?: string }).lasts)
    return { value: { isSet: true, version: 2 } } as never
  })
  on('store.get', (_, e) => ({ value: store[e.key] }))
  on('store.set', (_, e) => {
    store[e.key] = e.value
    return { value: undefined }
  })
  on('settings.read', () => ({ value: system.language === undefined ? {} : { language: system.language } }) as never)
  on('env.get', () => ({ value: undefined }))
  on('process.run', () => ({ value: { exitCode: 0, stdout: system.mac ?? '', stderr: '' } }) as never)
  on('session.usage', () => ({ value: seen.usage }) as never)
  on('ui.status', (_, e) => {
    seen.statuses.push(e.text)
    return { value: undefined }
  })
  on('ui.log', () => ({ value: undefined }))
  on('clock.now', () => ({ value: seen.now }))
  // A timer waits until the test calls it.
  on('clock.after', (_, e) => new Promise(done => seen.timers.push({ ms: e.ms, run: () => done({ value: undefined }) })))
  on('clock.sleep', () => new Promise(() => {}))
  on('clock.every', (_, e) => new Promise(done => seen.beats.push({ ms: e.ms, run: () => done({ value: undefined }) })))
  on('ui.toast', (_, e) => {
    seen.toasts.push(String(e.text))
    return { value: undefined }
  })
  on('session.measure', () => ({ changed: [] }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  return seen
}
declare function setTimeout(run: () => void, ms: number): unknown
const settle = () => new Promise<void>(done => setTimeout(done, 20))

test('the context is full where auto-compact steps in, not at the end of the window', async ($, on) => {
  engine(on)
  await $.session.start(START)
  await settle()
  const ui = await $.ui.mount({ ...sky('nordpol'), surface: 'desktop' })
  const shader = await ui.find({ type: 'Shader' })
  expect(shader?.props.values).toEqual({ ctx: 53, five: 63, week: 31, free: 190, reset: 14 * 60 + 13, work: 0, pack: 0, lang: 0 })
  await ui.unmount()
})

test('a timer waits for the reset, and the scene shows it for a while', async ($, on) => {
  const seen = engine(on)
  await $.session.start(START)
  await settle()
  const values = async () => {
    const ui = await $.ui.mount({ ...sky('fuji'), surface: 'desktop' })
    const shader = await ui.find({ type: 'Shader' })
    await ui.unmount()
    return shader?.props.values as Record<string, number>
  }
  expect(seen.timers.map(timer => timer.ms)).toEqual([133 * MINUTE + 500])
  seen.now = NOW + 133 * MINUTE + 500
  seen.timers[0]?.run()
  await settle()
  const fresh = await values()
  expect([fresh['five'], fresh['pack'], fresh['reset']]).toEqual([0, 3, -10])
  seen.timers[1]?.run()
  await settle()
  expect((await values())['pack']).toBe(0)
})

test('the preview shows made-up readings, and says so', async ($, on) => {
  engine(on)
  await $.session.start(START)
  await settle()
  const answer = await $.command.run({ command: 'skybox', args: 'demo limit' } as never)
  await settle()
  expect(String((answer as { text?: string }).text)).toMatch(/made-up/)
  const ui = await $.ui.mount({ ...sky('tokyo'), surface: 'desktop' })
  const shader = await ui.find({ type: 'Shader' })
  expect((shader?.props.values as Record<string, number>)['pack']).toBe(2)
  await ui.unmount()
})

test('with auto-compact off, the whole window counts', () => {
  expect(readUsage({ context: CONTEXT, rateLimits: [] })).toEqual({ context: 21, free: 790_000 })
})

test('every scene plays a shader file of its own over its own still', async ($, on) => {
  engine(on)
  await $.session.start(START)
  for (const id of IDS) {
    const ui = await $.ui.mount({ ...sky(id), surface: 'desktop' })
    const shader = await ui.find({ type: 'Shader' })
    expect(String(shader?.props.module)).toMatch(new RegExp(`${id}\\.ts$`))
    await ui.unmount()
  }
})

test('stills with instruments stay under the size the engine takes, in every language', () => {
  for (const id of IDS) {
    for (const lang of LANGS) {
      for (const isPhone of [true, false]) {
        const drawing = dials(id, { context: 100, free: 1000, fiveHour: { used: 100, resetsAt: NOW + MINUTE }, week: { used: 99 } }, NOW, isPhone, lang, HALF_DAY)
        expect(drawing.length < 22_000).toBe(true)
        expect(drawing.includes('NaN')).toBe(false)
      }
    }
  }
})

test('the still under a shader carries readings in tens, and stays the same string while a level is off by less than ten', () => {
  const reading = (context: number, used: number): Readings => ({ context, free: 1000, fiveHour: { used, resetsAt: NOW + 95 * MINUTE }, week: { used: 31 } })
  let rough = roughOf(reading(0, 0), NOW, DAY)
  let changes = 0
  for (let used = 0; used <= 1000; used++) {
    const next = roughOf(reading(used / 10, used / 20), NOW, DAY, rough)
    expect(Math.abs((next.context ?? -99) - used / 10) <= 10).toBe(true)
    changes += JSON.stringify(next) === JSON.stringify(rough) ? 0 : 1
    rough = next
  }
  // A thousand and one readings, sixteen new stills at the most.
  expect(changes <= 16).toBe(true)
  expect([rough.context, rough.limit, rough.reset]).toEqual([100, 50, '13:35'])
  for (const id of IDS) {
    for (const lang of LANGS) {
      const drawing = roughDials(id, { context: 100, limit: 90, kind: 'hours', reset: '12:59 PM' }, lang)
      expect(drawing.length < 22_000).toBe(true)
      expect(drawing.includes('NaN')).toBe(false)
    }
  }
})

test('a playing shader is not started over by its still, save after a great change or a long while', async ($, on) => {
  const seen = engine(on)
  await $.session.start(START)
  await settle()
  const source = async () => {
    const ui = await $.ui.mount({ ...sky('fuji'), surface: 'desktop' })
    const svg = await ui.find({ type: 'Svg' })
    await ui.unmount()
    return String(svg?.props.source)
  }
  const measure = (tokens: number, used: number) => $.session.measure({ context: { tokens, window: 1_000_000, percent: tokens / 10_000 }, rateLimits: [{ kind: 'five_hour', percentUsed: used, resetsAt: new Date(NOW + 133 * MINUTE).toISOString() }] } as never)
  const first = await source()
  expect(first.length < 131_072).toBe(true)
  await measure(220_000, 66)
  expect(await source() === first).toBe(true)
  // Fourteen points more: that waits until ten minutes have passed.
  await measure(268_000, 66)
  expect(await source() === first).toBe(true)
  seen.now = NOW + MINUTE
  expect(await source() === first).toBe(true)
  seen.now = NOW + 11 * MINUTE
  const second = await source()
  expect(second === first).toBe(false)
  // The conversation was compacted: only the scene's own ending is waited for.
  seen.now = NOW + 12 * MINUTE
  await measure(30_000, 66)
  expect(await source() === second).toBe(true)
  seen.now += 13_000
  expect(await source() === second).toBe(false)
})

test('a phone gets the still with the readings in words', async ($, on) => {
  engine(on, {}, { mac: '(\n    "de-DE"\n)' })
  await $.session.start(START)
  await settle()
  const ui = await $.ui.mount({ ...sky('fuji'), surface: 'mobile' })
  expect(await ui.find({ type: 'Shader' })).toBeUndefined()
  const svg = await ui.find({ type: 'Svg' })
  expect(String(svg?.props.alt)).toMatch(/Kontext: 53 % belegt, 190k Tokens frei.*63 %, Reset 14:13, Woche 31 %/)
  expect(String(svg?.props.source).length < 131_072).toBe(true)
  await ui.unmount()
})

test("Claude's own language setting comes before the system's", async ($, on) => {
  const seen = engine(on, {}, { language: 'french', mac: '("de-DE")' })
  await $.session.start(START)
  await settle()
  expect(seen.store['lang']).toBe('fr')
})

test('a language is known by any of its names, and an unknown one is English', () => {
  expect(['de-DE', 'German', 'pt_BR.UTF-8', 'nl', 'ja-JP', 'C.UTF-8', undefined].map(langOf)).toEqual(['de', 'de', 'pt', 'nl', 'en', undefined, undefined])
})

test('the command changes the scene, stops it, and gives the app its own look back', async ($, on) => {
  const seen = engine(on, {}, { choice: { scene: 'tokyo', mode: 'on' } })
  await $.session.start(START)
  expect(seen.scenes).toEqual(['skybox-tokyo'])
  await $.command.run({ command: 'skybox', args: 'nyc' } as never)
  await $.command.run({ command: 'skybox', args: '' } as never)
  expect(seen.scenes).toEqual(['skybox-tokyo', 'skybox-newyork', 'skybox-tokyo'])
  await $.command.run({ command: 'skybox', args: 'constructor' } as never)
  expect(seen.scenes.length).toBe(3)
  await $.command.run({ command: 'skybox', args: 'aus' } as never)
  expect([seen.clears, seen.choice]).toEqual([1, { scene: 'tokyo', mode: 'off' }])
  expect(seen.lasts.every(one => one === 'transcript')).toBe(true)
})

test('it answers to /szene too, and gives way where another command holds that name', async ($, on) => {
  const seen = engine(on)
  await $.session.start(START)
  expect(seen.commands).toEqual(['skybox', 'skybox szene'])
})

test('a taken /szene costs neither the scene nor /skybox', async ($, on) => {
  const seen = engine(on, {}, { isTaken: true, choice: { scene: 'malibu', mode: 'on' } })
  await $.session.start(START)
  expect([seen.commands, seen.scenes]).toEqual([['skybox'], ['skybox-malibu']])
})

test('switched off, it leaves the app its own look', async ($, on) => {
  const seen = engine(on, {}, { choice: { scene: 'nordpol', mode: 'off' } })
  await $.session.start(START)
  expect(seen.scenes).toEqual([])
})

test('waiting for an answer shows before work, and packing before a limit', () => {
  const spent: Readings = { fiveHour: { used: 100, resetsAt: NOW + 95 * MINUTE } }
  const busy = { isWorking: true, isAsking: true, isPacking: true, isFresh: true }
  expect(shaderValues({}, NOW, busy, 1, DAY)).toEqual({ ctx: -10, five: -10, week: -10, free: 0, reset: -10, work: -1, pack: 1, lang: 1 })
  expect(shaderValues(spent, NOW, { ...busy, isPacking: false }, 0, DAY).pack).toBe(3)
  expect(shaderValues(spent, NOW, CALM, 0, DAY).pack).toBe(2)
  expect(shaderValues(spent, NOW, CALM, 0, DAY).reset).toBe(13 * 60 + 35)
})

test('99.6 percent is not used up', () => {
  const values = shaderValues({ fiveHour: { used: 99.6 } }, NOW, CALM, 0, DAY)
  expect([values.five, values.pack]).toEqual([99, 0])
})

test('a plan without a five-hour window shows its week, with a date while it is far away', () => {
  const resetsAt = new Date(2026, 11, 28, 9, 0).getTime()
  const readings: Readings = { week: { used: 41, resetsAt } }
  expect(shaderValues(readings, NOW, CALM, 1, DAY)).toEqual({ ctx: -10, five: 41, week: -10, free: 0, reset: 2000 + 28 * 40 + 12, work: 0, pack: 0, lang: 15 })
  expect(limitLine(readings, NOW, 'de', DAY)).toBe('Woche: 41 %, Reset 28.12')
  expect(limitLine(readings, NOW, 'en', HALF_DAY)).toBe('Week: 41 %, resets at 12/28')
})

test('a week that is used up comes before five hours that are not', () => {
  const full: Readings = { fiveHour: { used: 12, resetsAt: NOW + MINUTE }, week: { used: 100, resetsAt: NOW + 5 * MINUTE } }
  expect(mainLimit(full)).toEqual({ limit: { used: 100, resetsAt: NOW + 5 * MINUTE }, kind: 'week' })
  expect(nextReset(full, NOW)).toBe(NOW + MINUTE)
})

test('a spending limit stands in where a company has set one in place of the windows', () => {
  const resetsAt = new Date(2027, 0, 1, 0, 0).getTime()
  const readings = readUsage({ context: CONTEXT, rateLimits: [{ kind: 'spend_limit', percentUsed: 37.5, resetsAt: new Date(resetsAt).toISOString() }] })
  expect(mainLimit(readings)).toEqual({ limit: { used: 37.5, resetsAt }, kind: 'spend' })
  expect(shaderValues(readings, NOW, CALM, 1, DAY)).toEqual({ ctx: 21, five: 38, week: -10, free: 790, reset: 2000 + 1 * 40 + 1, work: 0, pack: 0, lang: 29 })
  expect(limitLine(readings, NOW, 'de', DAY)).toBe('Ausgabenlimit: 38 %, Reset 1.01')
  // It may be overdrawn. Used up, it comes before a window that is not.
  const over = readUsage({ context: CONTEXT, rateLimits: [...LIMITS, { kind: 'spend_limit', percentUsed: 112 }] })
  expect(mainLimit(over)).toEqual({ limit: { used: 100 }, kind: 'spend' })
  expect(mainLimit(readUsage({ context: CONTEXT, rateLimits: [...LIMITS, { kind: 'spend_limit', percentUsed: 12 }] })).kind).toBe('hours')
  expect(nextReset(readings, NOW)).toBe(resetsAt)
  expect(at(readings, resetsAt).spend).toEqual({ used: 0 })
})

test('an account without any limit shows what the session costs, in every size of sum', () => {
  const sum = (cost: number) => shaderValues({ context: 21, cost }, NOW, CALM, 0, HALF_DAY)
  expect(sum(3.42)).toEqual({ ctx: 21, five: 0, week: -10, free: 0, reset: 10_342, work: 0, pack: 0, lang: 49 })
  expect([sum(0.004).reset, sum(1234.56).reset, sum(20_000).reset]).toEqual([10_000, 133_456, 1_009_900])
  expect([0.004, 3.4, 99.99, 99.996, 1234.56].map(costText)).toEqual(['$0.00', '$3.40', '$99.99', '$100', '$1235'])
  expect(limitLine({ cost: 3.42 }, NOW, 'de', DAY)).toBe('Diese Sitzung: $3.42')
  // The stills leave out a letter they do not have, and $3.42 must not read as $342.
  expect([...new Set([...'~$0123456789.', ...Object.values(LABELS).flat().join('')])].filter(letter => letter !== ' ' && LETTERS[letter] === undefined)).toEqual([])
  for (const lang of LANGS) {
    for (const id of IDS) {
      expect(roughDials(id, roughOf({ context: 20, cost: 3.42 }, NOW, DAY), lang)).not.toMatch(/undefined|NaN/)
      expect(dials(id, { context: 20, cost: 3.42 }, NOW, true, lang, DAY)).not.toMatch(/undefined|NaN/)
    }
  }
})

test('the cost is shown only once an answer has come without a limit', () => {
  const of = (usd: number, rateLimits: typeof LIMITS = []) => ({ rateLimits, cost: { usd } })
  // A resumed session has a cost before its first answer, and its limits are not known yet.
  const resumed = tally({ hasLimits: false }, of(12.3))
  expect(resumed.cost).toBeUndefined()
  expect(tally(resumed.ledger, of(12.5)).cost).toBe(12.5)
  // With a limit once seen, a reading without one does not turn the gauge into a sum.
  const known = tally(resumed.ledger, of(12.5, LIMITS))
  expect([known.cost, tally(known.ledger, of(13)).cost]).toEqual([undefined, undefined])
  // After /clear the cost starts over.
  const cleared = tally(resumed.ledger, of(0))
  expect([cleared.cost, tally(cleared.ledger, of(0.02)).cost]).toEqual([undefined, 0.02])
  expect(tally({ hasLimits: false }, { rateLimits: [] })).toEqual({ ledger: { hasLimits: false } })
})

test('a session of an account without limits goes from unknown to its cost', async ($, on) => {
  const seen = engine(on)
  seen.usage = { ...USAGE, rateLimits: [], cost: { usd: 0 } } as never
  await $.session.start(START)
  await settle()
  const values = async () => {
    const ui = await $.ui.mount({ ...sky('paris'), surface: 'desktop' })
    const shader = await ui.find({ type: 'Shader' })
    await ui.unmount()
    return shader?.props.values as Record<string, number>
  }
  expect([(await values())['five'], (await values())['reset']]).toEqual([-10, -10])
  await $.session.measure({ context: CONTEXT, rateLimits: [], cost: { usd: 0.37 }, changed: ['cost'] } as never)
  await settle()
  expect([(await values())['five'], (await values())['reset'], (await values())['lang']]).toEqual([0, 10_037, 42])
})

test('a time reads as the system writes it', () => {
  const evening = new Date(2026, 11, 24, 19, 5).getTime()
  const midnight = new Date(2026, 11, 25, 0, 30).getTime()
  expect([resetText(evening, NOW, DAY), resetText(evening, NOW, HALF_DAY), resetText(midnight, NOW, DAY), resetText(midnight, NOW, HALF_DAY)]).toEqual(['19:05', '7:05 PM', '00:30', '12:30 AM'])
  // A window that ends a second before the minute.
  expect(resetText(evening - 1000, NOW, DAY)).toBe('19:05')
})

test('the region says how many hours a clock has', () => {
  expect(['de_DE', 'en_US', 'en-GB', 'en_US.UTF-8', 'en', 'C', undefined].map(isTwelveIn)).toEqual([false, true, false, true, undefined, undefined, undefined])
})

test('a window that has run out is empty again', () => {
  expect(at({ fiveHour: { used: 97, resetsAt: NOW - 1 }, week: { used: 5 } }, NOW)).toEqual({ fiveHour: { used: 0 }, week: { used: 5 } })
})

test('a press on the upper sky tells the exact reading, one lower down nothing', () => {
  const readings: Readings = readUsage({ context: CONTEXT, rateLimits: LIMITS } as never, 400_000)
  expect(pressLine(readings, { x: 0.1, y: 0.2 }, NOW, 'de', DAY)).toBe(contextLine(readings, 'de'))
  expect(pressLine(readings, { x: 0.9, y: 0.2 }, NOW, 'en', DAY)).toBe(limitLine(readings, NOW, 'en', DAY))
  expect(pressLine(readings, { x: 0.9, y: 0.8 }, NOW, 'en', DAY)).toBeUndefined()
})

test('the app paints every look', () => {
  for (const id of IDS) {
    expect(lookOf(id).unpainted).toBeUndefined()
    // A swell slower than this, and the app refuses the whole look.
    for (const [, hz] of JSON.stringify(lookOf(id).full).matchAll(/"tremolo":\{"hz":([\d.]+)/g)) {
      expect(Number(hz) >= 0.05).toBe(true)
    }
  }
})

test('after a compaction an estimate stands in, until an answer brings the count', () => {
  const rows = [
    { id: 'system_prompt', tokens: 20_000, isDeferred: false }, { id: 'mcp_tools_deferred', tokens: 90_000, isDeferred: true },
    { id: 'skills', tokens: 30_000, isDeferred: false }, { id: 'messages', tokens: 48_000, isDeferred: false }, { id: 'free_space', tokens: 300_000, isDeferred: false },
  ]
  const packed = compactedTo(368_000, 50_000, { categories: rows } as never)
  expect(packed).toEqual({ before: 368_000, tokens: 100_000 })
  expect(isAnswered({ tokens: 368_000, window: 1_000_000 }, packed!)).toBe(false)
  expect(isAnswered({ window: 1_000_000 }, packed!)).toBe(false)
  expect(isAnswered({ tokens: 138_000, window: 1_000_000 }, packed!)).toBe(true)
  // Never more than there was, and nothing where the app names no size.
  expect(compactedTo(40_000, 50_000)).toEqual({ before: 40_000, tokens: 40_000 })
  expect(compactedTo(368_000, undefined)).toBe(undefined)
})

test('the scene shows the compacted size at once, and the counted one while the turn still runs', async ($, on) => {
  const seen = engine(on)
  on('session.compact', () => ({ messages: [{ role: 'user', text: 'summary', toolUses: [], toolResults: [] }], tokensBefore: 368_000, tokensAfter: 40_000 }) as never)
  on('turn.start', () => ({}) as never)
  seen.usage = { ...USAGE, context: { ...USAGE.context, tokens: 368_000 } }
  await $.session.start(START)
  await settle()
  const context = async () => {
    const ui = await $.ui.mount({ ...sky('newyork'), surface: 'desktop' })
    const shader = await ui.find({ type: 'Shader' })
    await ui.unmount()
    return (shader?.props.values as { ctx: number; pack: number })
  }
  expect((await context()).ctx).toBe(92)
  await $.session.compact({ trigger: 'manual', messages: [{ role: 'user', text: 'long', toolUses: [], toolResults: [] }] } as never)
  await settle()
  expect((await context()).ctx).toBe(10)
  expect((await context()).pack).toBe(0)
  seen.usage = { ...USAGE, context: { ...USAGE.context, tokens: 140_000 } }
  seen.beats.find(beat => beat.ms === 5000)!.run()
  await settle()
  expect((await context()).ctx).toBe(35)
})

test('a session without a window says nothing in the status line', async ($, on) => {
  const seen = engine(on, {}, { isUndrawn: true })
  await $.session.start(START)
  await settle()
  expect(seen.statuses.every(text => text === undefined)).toBe(true)
})

test('a scene chosen in one session stays out of the others, on a start and on a reload', async ($, on) => {
  // Another session chose Shanghai: that is all the shared store knows.
  const seen = engine(on, { scene: 'shanghai', mode: 'on' }, { choice: null })
  await $.session.start(START)
  await $.session.start(START)
  await settle()
  expect([seen.scenes, seen.clears]).toEqual([[], 0])
  // Asked for without a name, the last one used comes.
  await $.command.run({ command: 'skybox', args: '' } as never)
  expect([seen.scenes, seen.choice]).toEqual([['skybox-shanghai'], { scene: 'shanghai', mode: 'on' }])
  await settle()
})

test('a session keeps its own scene through a reload, whatever the others choose meanwhile', async ($, on) => {
  const seen = engine(on, {}, { choice: null })
  await $.session.start(START)
  await $.command.run({ command: 'skybox', args: 'paris' } as never)
  seen.store['scene'] = 'shanghai'
  await $.session.start(START)
  await settle()
  expect(seen.scenes).toEqual(['skybox-paris', 'skybox-paris'])
})

test('after /clear the choice is kept again with the next turn', async ($, on) => {
  const seen = engine(on, {}, { choice: { scene: 'fuji', mode: 'still' } })
  on('turn.start', () => ({ turnId: 't' }) as never)
  await $.session.start(START)
  seen.choice = undefined
  await $.turn.start({ turnId: 't', text: 'hi' } as never)
  await settle()
  expect(seen.choice).toEqual({ scene: 'fuji', mode: 'still' })
})
