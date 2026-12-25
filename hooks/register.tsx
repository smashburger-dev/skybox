import type { EngineInterface, Register } from 'claude-code'

import { type Rough, dials, roughDials, roughOf } from './dials.js'
import { backdropOf, lookOf, titleOf } from './looks.js'
import { type Compacted, type Clock, type Mood, type Readings, at, mainLimit, nextReset, readUsage, shaderValues, compactedTo, isAnswered } from './readings.js'
import { ALTS, LANGS, type Lang, type SceneId, contextLine, isTwelveIn, langOf, limitLine, pressLine, wordsOf } from './words.js'

type Still = { WIDE: string; TALL: string }
const stills = new Map<SceneId, Promise<Still>>()
function loadStill(id: SceneId): Promise<Still> {
  let pending = stills.get(id)
  if (pending === undefined) {
    switch (id) {
      case 'nordpol':
        pending = import('./stills/nordpol.js')
        break
      case 'newyork':
        pending = import('./stills/newyork.js')
        break
      case 'tokyo':
        pending = import('./stills/tokyo.js')
        break
      case 'malibu':
        pending = import('./stills/malibu.js')
        break
      case 'fuji':
        pending = import('./stills/fuji.js')
        break
      case 'teton':
        pending = import('./stills/teton.js')
        break
      case 'shanghai':
        pending = import('./stills/shanghai.js')
        break
      case 'rio':
        pending = import('./stills/rio.js')
        break
      case 'paris':
        pending = import('./stills/paris.js')
        break
    }
    stills.set(id, pending)
  }
  return pending
}
const SCENES = ['nordpol', 'newyork', 'tokyo', 'malibu', 'fuji', 'teton', 'shanghai', 'rio', 'paris'] as const satisfies readonly SceneId[]
// Other names a person may type for a scene.
const NAMES: Record<string, SceneId> = {
  'north pole': 'nordpol', northpole: 'nordpol', polarlicht: 'nordpol', aurora: 'nordpol',
  'new york': 'newyork', nyc: 'newyork', ny: 'newyork', tokio: 'tokyo', tetons: 'teton', sakura: 'fuji',
  schanghai: 'shanghai', sjanghai: 'shanghai', xangai: 'shanghai', pudong: 'shanghai', 'rio de janeiro': 'rio', sugarloaf: 'rio', zuckerhut: 'rio',
  parigi: 'paris', parijs: 'paris', eiffel: 'paris', 'eiffel tower': 'paris', eiffelturm: 'paris',
}
const MODES = { on: 'on', an: 'on', off: 'off', aus: 'off', still: 'still', standbild: 'still' } as const
type Mode = 'on' | 'off' | 'still'

const isScene = (value: unknown): value is SceneId => SCENES.some(id => id === value)
const drawnIn = (backdrop: string): SceneId | undefined => SCENES.find(id => backdropOf(id) === backdrop)
const sceneOf = (word: string): SceneId | undefined => (isScene(word) ? word : Object.hasOwn(NAMES, word) ? NAMES[word] : undefined)
const modeOf = (word: string): Mode | undefined => (Object.hasOwn(MODES, word) ? MODES[word as keyof typeof MODES] : undefined)

// Behind the conversation the still is held down a little, as the shader does it, so that light words stay easy to read.
const calm = (columns: number): string => {
  const stops = columns < 200 ? [[0, 0.24]] : [[0.27, 0], [0.4, 0.24], [0.76, 0.24], [0.89, 0]]
  const marks = stops.map(([at, dark]) => `<stop offset="${at}" stop-color="#0a0818" stop-opacity="${dark}"/>`).join('')
  return `<defs><linearGradient id="calm">${marks}</linearGradient></defs><rect y="${columns < 200 ? 0 : 50}" width="${columns}" height="270" fill="url(#calm)"/>`
}
const frame = (columns: number, drawing: string, over = ''): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${columns} 270" preserveAspectRatio="xMidYMid slice"><g shape-rendering="crispEdges">${drawing}</g>${calm(columns)}<g shape-rendering="crispEdges">${over}</g></svg>`
// The still under a shader. The app shows it alone when it stops the shader, and tells nobody: so it carries readings too. But a new
// string starts a playing shader over. So they are in tens, and a new still waits until a great change has played out, and else a while.
const SETTLE_MS = 12_000
const REST_MS = 600_000
let still: { id: SceneId; lang: Lang; rough: Rough; since: number; due?: number; svg: string } | undefined
async function stillOf(id: SceneId, now: number): Promise<string> {
  if (still === undefined || still.id !== id || still.lang !== lang) {
    return draw(id, await loadStill(id), roughOf(readings, now, clock), now)
  }
  const { rough, since } = still
  const next = roughOf(readings, now, clock, rough)
  if (JSON.stringify(next) === JSON.stringify(rough)) {
    still.due = undefined
    return still.svg
  }
  if (rough.context === undefined || rough.limit === undefined && next.limit !== undefined) {
    return draw(id, await loadStill(id), next, now)
  }
  still.due ??= now
  const isQuiet = preview === undefined && !mood.isPacking && !mood.isFresh && now - still.due >= SETTLE_MS
  // Used up, filled again or compacted: then the old reading would be plainly wrong.
  const isGreat = (next.limit === 100) !== (rough.limit === 100) || (next.limit ?? 0) < (rough.limit ?? 0) || (next.context ?? 0) < rough.context
  return isQuiet && (isGreat || now - since >= REST_MS) ? draw(id, await loadStill(id), next, now) : still.svg
}
function draw(id: SceneId, art: Still, rough: Rough, since: number): string {
  still = { id, lang, rough, since, svg: frame(432, art.WIDE, roughDials(id, rough, lang)) }
  return still.svg
}

let scene: SceneId = 'nordpol'
let mode: Mode = 'off'
// The choice belongs to its session: a session in which nobody chose a scene keeps the app's own look. It is kept with the
// conversation, so that it outlives a reload and a resume. The store, which all sessions share, only knows the last scene for /skybox on.
const choice = { plugin: 'skybox', key: 'choice' } as const
let isChosen = false
let lang: Lang = 'en'
let readings: Readings = {}
// Where auto-compact steps in, in tokens.
let limit: number | undefined
let mood: Mood = { isWorking: false, isAsking: false, isPacking: false, isFresh: false }
let clock: Clock = { isTwelve: false }
// How long the scene celebrates a limit that is filled again. The shader's own sequence is a little shorter.
const FRESH_MS = 12_000
// How often a session offers its picture again, unasked.
const KEEP_MS = 15_000
// How often the readings are looked at while Claude is at work.
const GLANCE_MS = 5_000
// The timer for the next reset, and the moment it waits for.
let alarm: { cancel: () => void } | undefined
let alarmAt: number | undefined
// While a preview runs, it stands in for what was measured.
let preview: { readings: Readings; mood: Mood } | undefined
let previews = 0
const seen = (): Readings => preview?.readings ?? readings
const felt = (): Mood => preview?.mood ?? mood
let shown = ''

async function stored($: EngineInterface, key: string): Promise<string> {
  const value = await $.store.get(key).catch(() => undefined)
  return typeof value === 'string' ? value : ''
}

async function keep($: EngineInterface): Promise<void> {
  isChosen = true
  await $.state.set(choice, { scene, mode }, { lasts: 'transcript' }).catch(error => $.ui.log(String(error)))
}

async function show($: EngineInterface): Promise<void> {
  const { full, plain, unpainted } = lookOf(scene)
  if (unpainted !== undefined) {
    $.ui.toast(unpainted)
  }
  const set = await $.theme.set(full).catch(error => {
    $.ui.log(String(error))
    return $.theme.set(plain)
  })
  // Not drawn yet only means that no window is open. It draws once one is, so the status line stays empty.
  $.ui.status(undefined)
  if (!set.isDrawn) {
    $.ui.log(set.reason)
  }
}

// Draw again only when something in the picture changes.
async function refresh($: EngineInterface): Promise<void> {
  const next = JSON.stringify([scene, mode, lang, shaderValues(seen(), await $.clock.now(), felt(), LANGS.indexOf(lang), clock)])
  if (next !== shown) {
    shown = next
    $.ui.invalidate('ui.render')
  }
}

async function feel($: EngineInterface, change: Partial<Mood>): Promise<void> {
  mood = { ...mood, ...change }
  await refresh($)
}

// After a compaction the app goes on naming the size its last answer was given over, until there is a new one. An estimate stands in.
let compacted: Compacted | undefined
async function takeUsage($: EngineInterface, usage: Parameters<typeof readUsage>[0]): Promise<void> {
  if (compacted !== undefined && isAnswered(usage.context, compacted)) {
    compacted = undefined
  }
  const context = compacted === undefined ? usage.context : { window: usage.context.window, tokens: compacted.tokens }
  await take($, readUsage({ context, rateLimits: usage.rateLimits }, limit))
}

// Without the breakdown the call is free. The app tells of new readings only at the end of a turn, and a turn may last an hour.
async function glance($: EngineInterface): Promise<void> {
  const usage = await $.session.usage().catch(() => undefined)
  if (usage !== undefined && !mood.isPacking) {
    await takeUsage($, usage)
  }
}

// The summary is worked out on this computer; it costs no request.
async function measure($: EngineInterface): Promise<void> {
  const usage = await $.session.usage({ breakdown: 'summary' }).catch(() => $.session.usage().catch(() => undefined))
  if (usage === undefined) {
    return
  }
  const { breakdown } = usage.context
  if (breakdown !== undefined) {
    limit = breakdown.isAutoCompactEnabled ? breakdown.autoCompactThreshold : undefined
  }
  await takeUsage($, usage)
}

// New readings. A limit that was in use and is empty now has been filled again, and the scene shows it.
async function take($: EngineInterface, next: Readings): Promise<void> {
  const now = await $.clock.now()
  const before = mainLimit(at(readings, now))
  // Should the five hours be missing from one reading, the last ones hold until they end.
  const isHeld = next.fiveHour === undefined && (readings.fiveHour?.resetsAt ?? 0) > now
  readings = isHeld ? { ...next, fiveHour: readings.fiveHour } : next
  const after = mainLimit(at(readings, now))
  const isSame = before.isWeek === after.isWeek || (before.limit?.used ?? 0) >= 100
  if (isSame && before.limit !== undefined && after.limit !== undefined && before.limit.used >= 10 && after.limit.used < before.limit.used - 9) {
    void celebrate($)
  }
  await setAlarm($, now)
  await refresh($)
}

async function celebrate($: EngineInterface): Promise<void> {
  if (mood.isFresh) {
    return
  }
  await feel($, { isFresh: true })
  $.clock.after(FRESH_MS, () => feel($, { isFresh: false }))
}

// The reset itself is no event, so a timer waits for it.
async function setAlarm($: EngineInterface, now: number): Promise<void> {
  const next = nextReset(readings, now)
  if (next === alarmAt) {
    return
  }
  alarm?.cancel()
  alarmAt = next
  alarm = next === undefined ? undefined : $.clock.after(next - now + 500, () => ring($, next))
}

async function ring($: EngineInterface, moment: number): Promise<void> {
  if (alarmAt !== moment) {
    return
  }
  const now = await $.clock.now()
  const was = mainLimit(at(readings, moment - 1)).limit
  // The passed end is forgotten, so that the limit's next reading does not count as another reset.
  readings = at(readings, Math.max(now, moment))
  const is = mainLimit(readings).limit
  alarmAt = undefined
  if (was !== undefined && was.used >= 10 && (is?.used ?? 0) < was.used) {
    if (was.used >= 100) {
      $.ui.toast(wordsOf(lang).isFilled)
    }
    void celebrate($)
  }
  await setAlarm($, now)
  await refresh($)
}

// Plays the three great changes one after the other, or one of them, with made-up readings.
const ACTS = { compact: ['compact'], limit: ['limit'], reset: ['limit', 'reset'], demo: ['compact', 'limit', 'reset'] } as const
type Act = keyof typeof ACTS
const actOf = (word: string): Act | undefined => {
  const plain = word.replace(/^(demo|preview|vorschau)\s*/, '')
  const found = { '': 'demo', compact: 'compact', kompaktion: 'compact', limit: 'limit', reset: 'reset' }[plain]
  return plain === word ? undefined : (found as Act | undefined)
}
async function play($: EngineInterface, act: Act): Promise<void> {
  const mine = ++previews
  const now = await $.clock.now()
  const week = { used: 46, resetsAt: now + 3 * 86_400_000 }
  const calm: Mood = { isWorking: false, isAsking: false, isPacking: false, isFresh: false }
  const spent: Readings = { context: 38, free: 248_000, fiveHour: { used: 100, resetsAt: now + 95 * 60_000 }, week }
  const steps: { ms: number; readings: Readings; mood: Mood }[] = []
  for (const part of ACTS[act]) {
    if (part === 'compact') {
      const full: Readings = { ...spent, context: 97, free: 12_000, fiveHour: { used: 64, resetsAt: now + 95 * 60_000 } }
      steps.push({ ms: 9000, readings: full, mood: { ...calm, isPacking: true } }, { ms: 5000, readings: { ...full, context: 9, free: 364_000 }, mood: calm })
    } else if (part === 'limit') {
      steps.push({ ms: 11_000, readings: spent, mood: calm })
    } else {
      steps.push({ ms: FRESH_MS, readings: { ...spent, fiveHour: { used: 0 } }, mood: { ...calm, isFresh: true } })
    }
  }
  for (const step of steps) {
    if (mine !== previews) {
      return
    }
    preview = step
    await refresh($)
    await $.clock.sleep(step.ms)
  }
  if (mine === previews) {
    preview = undefined
    await refresh($)
  }
}

// Claude's own language setting counts first, then the shell's, then the system's.
async function systemLang($: EngineInterface): Promise<Lang | undefined> {
  const settings = await $.settings.read().catch(() => undefined)
  const own = langOf(typeof settings?.language === 'string' ? settings.language : undefined)
  const shell = own ?? langOf(await $.env.get('LC_ALL').catch(() => undefined)) ?? langOf(await $.env.get('LANG').catch(() => undefined))
  if (shell !== undefined) {
    return shell
  }
  const mac = await $.process.run(['defaults', 'read', '-g', 'AppleLanguages']).catch(() => undefined)
  const first = /[a-z]{2}(?:-[A-Za-z]+)*/.exec(mac?.stdout ?? '')
  if (first !== null) {
    return langOf(first[0])
  }
  const windows = await $.process.run(['reg', 'query', 'HKCU\\Control Panel\\International', '/v', 'LocaleName']).catch(() => undefined)
  return langOf(/REG_SZ\s+(\S+)/.exec(windows?.stdout ?? '')?.[1])
}

// Twelve hours or twenty-four: the system's own switch first, then what its region is used to.
async function systemClock($: EngineInterface): Promise<Clock | undefined> {
  const ask = async (...words: string[]): Promise<string> => {
    const answer = await $.process.run(words).catch(() => undefined)
    return answer?.exitCode === 0 ? answer.stdout.trim() : ''
  }
  const [on24, on12, region] = await Promise.all([
    ask('defaults', 'read', '-g', 'AppleICUForce24HourTime'),
    ask('defaults', 'read', '-g', 'AppleICUForce12HourTime'),
    ask('defaults', 'read', '-g', 'AppleLocale'),
  ])
  if (on24 === '1' || on12 === '1') {
    return { isTwelve: on12 === '1' }
  }
  const windows = region === '' ? /REG_SZ\s+(.+)/.exec(await ask('reg', 'query', 'HKCU\\Control Panel\\International', '/v', 'sShortTime'))?.[1] : undefined
  if (windows !== undefined) {
    return { isTwelve: windows.includes('h') }
  }
  for (const name of [region, await $.env.get('LC_ALL').catch(() => undefined), await $.env.get('LC_TIME').catch(() => undefined), await $.env.get('LANG').catch(() => undefined)]) {
    const isTwelve = isTwelveIn(name === '' ? undefined : name)
    if (isTwelve !== undefined) {
      return { isTwelve }
    }
  }
  return undefined
}

async function learnClock($: EngineInterface): Promise<void> {
  const found = await systemClock($)
  if (found !== undefined && found.isTwelve !== clock.isTwelve) {
    clock = found
    await $.store.set('clock', clock.isTwelve ? '12' : '24')
    await refresh($)
  }
}

async function learnLang($: EngineInterface): Promise<void> {
  const found = await systemLang($)
  if (found !== undefined && found !== lang) {
    lang = found
    await $.store.set('lang', lang)
    await refresh($)
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const [last, oldLang, oldClock, { value: own }] = await Promise.all([
      stored($, 'scene'),
      stored($, 'lang'),
      stored($, 'clock'),
      $.state.get(choice).catch(() => ({ value: undefined })),
    ])
    isChosen = own !== undefined
    scene = sceneOf(own?.scene ?? last) ?? 'nordpol'
    mode = own === undefined ? 'off' : (modeOf(own.mode) ?? 'on')
    lang = langOf(oldLang) ?? 'en'
    clock = { isTwelve: oldClock === '12' }
    if (mode !== 'off') {
      void loadStill(scene)
      await show($)
    }
    const command = { name: 'skybox', description: wordsOf(lang).help, argumentHint: `[${SCENES.join('|')}|on|off|still|demo]` }
    await $.command.register(command)
    // In German also /szene, unless another command holds that name: then the whole call is refused, and the one above stands.
    await $.command.register({ ...command, aliases: ['szene'] }).catch(() => undefined)
    // Nothing below holds up the start: the scene is there already, and the numbers rise in it.
    void measure($)
    void learnLang($)
    void learnClock($)
    // Should the timer for a reset be lost, as when the computer sleeps, the next minute notices.
    $.clock.every(60_000, async () => {
      if (alarmAt !== undefined && alarmAt <= (await $.clock.now())) {
        await ring($, alarmAt)
      }
      await refresh($)
    })
    $.clock.every(GLANCE_MS, async () => {
      if (mood.isWorking || compacted !== undefined) {
        await glance($)
      }
    })
    // A window that was loaded anew has lost the picture, and a session at rest has no change that would bring it back.
    $.clock.every(KEEP_MS, () => {
      if (mode !== 'off') {
        $.ui.invalidate('ui.render')
      }
    })
    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    await takeUsage($, e)
    return next(e)
  })

  on('config.set', async ($, e, next) => {
    const done = await next(e)
    void measure($)
    return done
  })

  on('session.compact', async ($, e, next) => {
    if (e.agentId !== undefined || e.trigger === 'precompute') {
      return next(e)
    }
    const before = await $.session.usage().catch(() => undefined)
    await feel($, { isPacking: true })
    try {
      const done = await next(e)
      if (done.skip === undefined) {
        const after = await $.session.usage({ breakdown: 'summary' }).catch(() => undefined)
        compacted = compactedTo(before?.context.tokens, done.tokensAfter, after?.context.breakdown)
      }
      return done
    } finally {
      mood = { ...mood, isPacking: false }
      await measure($)
      await refresh($)
    }
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      await feel($, { isWorking: true, isAsking: false })
      // After /clear the conversation has forgotten the choice, and the next reload would too.
      if (isChosen && (await $.state.get(choice).catch(() => undefined))?.value === undefined) {
        void keep($)
      }
      // The limit may have been changed since: in a file, or with another model.
      void measure($)
    }
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      await feel($, { isWorking: false, isAsking: false })
    }
    return next(e)
  })

  // Claude waits for an answer: a permission, a question, a plan.
  on('classic.PermissionRequest', async ($, e, next) => {
    await feel($, { isAsking: true })
    return next(e)
  })

  on('tool.run', async ($, e, next) => {
    if (e.tool === 'AskUserQuestion') {
      await feel($, { isAsking: true })
      try {
        return await next(e)
      } finally {
        await feel($, { isAsking: false })
      }
    }
    if (mood.isAsking) {
      await feel($, { isAsking: false })
    }
    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    const id = drawnIn(e.props.scene)
    if (e.props.plugin !== 'skybox' || id === undefined || (e.surface !== 'desktop' && e.surface !== 'mobile')) {
      return next(e)
    }
    const now = await $.clock.now()
    const values = shaderValues(seen(), now, felt(), LANGS.indexOf(lang), clock)
    const alt = ALTS[id][lang]
    const { Shader, Svg } = $.ui.resolve(e)
    if (e.surface === 'mobile' || mode === 'still') {
      const isPhone = e.surface === 'mobile'
      const art = await loadStill(id)
      const over = dials(id, seen(), now, isPhone, lang, clock)
      const source = isPhone ? frame(135, art.TALL, over) : frame(432, art.WIDE, over)
      return <Svg source={source} alt={`${alt}. ${contextLine(seen(), lang)}. ${limitLine(seen(), now, lang, clock)}`} />
    }
    // Each file is named in its own element: the engine reads the names off the source.
    const under = <Svg source={await stillOf(id, now)} alt={alt} />
    switch (id) {
      case 'nordpol':
        return <Shader module="./scenes/nordpol.ts" values={values}>{under}</Shader>
      case 'newyork':
        return <Shader module="./scenes/newyork.ts" values={values}>{under}</Shader>
      case 'tokyo':
        return <Shader module="./scenes/tokyo.ts" values={values}>{under}</Shader>
      case 'malibu':
        return <Shader module="./scenes/malibu.ts" values={values}>{under}</Shader>
      case 'fuji':
        return <Shader module="./scenes/fuji.ts" values={values}>{under}</Shader>
      case 'teton':
        return <Shader module="./scenes/teton.ts" values={values}>{under}</Shader>
      case 'shanghai':
        return <Shader module="./scenes/shanghai.ts" values={values}>{under}</Shader>
      case 'rio':
        return <Shader module="./scenes/rio.ts" values={values}>{under}</Shader>
      case 'paris':
        return <Shader module="./scenes/paris.ts" values={values}>{under}</Shader>
    }
  })

  // A press on an instrument's part of the sky says it in exact words.
  on('ui.pointer', async ($, e, next) => {
    const line = drawnIn(e.scene) !== undefined ? pressLine(seen(), e, await $.clock.now(), lang, clock) : undefined
    if (line !== undefined) {
      $.ui.toast(line)
    }
    return next(e)
  })

  on('command.run', { command: 'skybox' }, async ($, e) => {
    const words = wordsOf(lang)
    const wanted = e.args.trim().toLowerCase()
    const act = actOf(wanted)
    if (act !== undefined) {
      if (mode !== 'on') {
        mode = 'on'
        await keep($)
        await show($)
      }
      void play($, act)
      return { text: words.isDemo }
    }
    const toMode = modeOf(wanted)
    // Nothing typed: the next scene in the row, or the last one used anywhere if this session has none yet.
    const toScene = wanted === '' && !isChosen ? scene : wanted === '' ? SCENES[(SCENES.indexOf(scene) + 1) % SCENES.length] : sceneOf(wanted)
    if (toMode === undefined && toScene === undefined) {
      return { text: `${words.noSuch}: ${SCENES.join(', ')}.` }
    }
    mode = toMode ?? (mode === 'off' ? 'on' : mode)
    scene = toScene ?? scene
    await Promise.all([keep($), $.store.set('scene', scene)])
    if (mode === 'off') {
      await $.theme.clear()
      return { text: words.isOff }
    }
    await show($)
    await refresh($)
    const lines = `${contextLine(readings, lang)}\n${limitLine(readings, await $.clock.now(), lang, clock)}`
    return { text: `${toMode === 'still' ? words.isStill : titleOf(scene)}\n${lines}` }
  })
}
