import type { SessionContextBreakdown, SessionContextUsage, SessionCost, SessionRateLimit } from 'claude-code'

/** One limit of the plan: how much of it is used, in percent, and when it is filled again, in milliseconds since 1970. */
export type Limit = { used: number; resetsAt?: number }

/** What the two instruments show. What is not known yet, or not part of the person's plan, is left out. */
export type Readings = {
  /** How full the context is, in percent of what fits before it is compacted. */
  context?: number
  /** Tokens left until then. */
  free?: number
  fiveHour?: Limit
  week?: Limit
  /** A spending limit, which a company sets in place of the two windows. It is an estimate of Claude Code's. */
  spend?: Limit
  /** What the session has cost so far, in US dollars: only for an account that has no limit at all. */
  cost?: number
}

/** What Claude is doing, as far as the scene shows it. `isFresh` is true for a moment after a limit was filled again. */
export type Mood = { isWorking: boolean; isAsking: boolean; isPacking: boolean; isFresh: boolean }

/** How the person's system writes a time and a date. */
export type Clock = { isTwelve: boolean }

const percent = (value: number): number => Math.min(100, Math.max(0, value))

function limitOf(rates: readonly SessionRateLimit[], kind: string): Limit | undefined {
  const rate = rates.find(one => one.kind === kind)
  if (rate === undefined) {
    return undefined
  }
  const resetsAt = rate.resetsAt === undefined ? NaN : Date.parse(rate.resetsAt)
  return { used: percent(rate.percentUsed), ...(Number.isNaN(resetsAt) ? {} : { resetsAt }) }
}

/** `limit` is where auto-compact steps in, when it is on: the context is full there, not at the model's own window. */
export function readUsage(usage: { context: SessionContextUsage; rateLimits: readonly SessionRateLimit[] }, limit?: number): Readings {
  const { tokens, window, percent: whole } = usage.context
  const room = limit !== undefined && limit > 0 ? Math.min(limit, window > 0 ? window : limit) : window
  const fiveHour = limitOf(usage.rateLimits, 'five_hour')
  const week = limitOf(usage.rateLimits, 'seven_day')
  const spend = limitOf(usage.rateLimits, 'spend_limit')
  const share = tokens !== undefined && room > 0 ? (tokens / room) * 100 : whole
  return {
    ...(share === undefined ? {} : { context: percent(share) }),
    ...(tokens === undefined ? {} : { free: Math.max(0, room - tokens) }),
    ...(fiveHour === undefined ? {} : { fiveHour }),
    ...(week === undefined ? {} : { week }),
    ...(spend === undefined ? {} : { spend }),
  }
}

/** What tells an account without limits from one whose limits are not known yet: the cost when first seen, and whether a limit ever was. */
export type Ledger = { base?: number; hasLimits: boolean }

/** Limits come with an answer, and so does its cost. So a cost that has grown while no limit came along means that there is none. */
export function tally(ledger: Ledger, usage: { rateLimits: readonly SessionRateLimit[]; cost?: SessionCost }): { ledger: Ledger; cost?: number } {
  const usd = usage.cost?.usd
  const hasLimits = ledger.hasLimits || usage.rateLimits.length > 0
  if (usd === undefined) {
    return { ledger: { ...ledger, hasLimits } }
  }
  // After /clear the cost starts over.
  const base = Math.min(ledger.base ?? usd, usd)
  return { ledger: { base, hasLimits }, ...(!hasLimits && usd > base ? { cost: usd } : {}) }
}

/** A compaction no answer has come after yet: the size the app still names, and the estimate that stands in for it. */
export type Compacted = { before?: number; tokens: number }

/** What is in the context beside the messages, by the breakdown's rows. */
const NOT_BESIDE = new Set(['messages', 'autocompact_buffer', 'compact_buffer', 'free_space'])

/** `tokensAfter` counts the messages alone: what the system prompt, the tools and the like take is added from the breakdown. */
export function compactedTo(before: number | undefined, tokensAfter: number | undefined, breakdown?: SessionContextBreakdown): Compacted | undefined {
  if (tokensAfter === undefined) {
    return undefined
  }
  const rows = breakdown?.categories ?? []
  const beside = rows.reduce((sum, row) => (row.isDeferred || row.id === undefined || NOT_BESIDE.has(row.id) ? sum : sum + row.tokens), 0)
  const tokens = tokensAfter + beside
  return before === undefined ? { tokens } : { before, tokens: Math.min(before, tokens) }
}

/** Whether an answer has come since the compaction, so that the app's own count is right again. */
export const isAnswered = (context: SessionContextUsage, { before }: Compacted): boolean => context.tokens !== undefined && context.tokens !== before

const filled = (limit: Limit | undefined, now: number): Limit | undefined =>
  limit?.resetsAt === undefined || limit.resetsAt > now ? limit : { used: 0 }

/** The readings at a moment: a limit whose end has passed is filled again. */
export function at(readings: Readings, now: number): Readings {
  const { fiveHour, week, spend, ...rest } = readings
  const [hours, days, money] = [filled(fiveHour, now), filled(week, now), filled(spend, now)]
  return {
    ...rest,
    ...(hours === undefined ? {} : { fiveHour: hours }),
    ...(days === undefined ? {} : { week: days }),
    ...(money === undefined ? {} : { spend: money }),
  }
}

/** What the right instrument can show. The shader counts them in this order. */
export const KINDS = ['hours', 'week', 'spend', 'cost'] as const
export type Kind = (typeof KINDS)[number]

/**
 * What the right instrument shows: the five hours; the week on a plan without them, or once the week is used up; a spending limit
 * in the same way; and for an account without any limit what the session has cost.
 */
export function mainLimit(readings: Readings): { limit?: Limit; kind: Kind } {
  const { fiveHour, week, spend, cost } = readings
  const isSpent = (limit?: Limit): boolean => limit !== undefined && limit.used >= 100
  if (spend !== undefined && (isSpent(spend) || fiveHour === undefined && week === undefined)) {
    return { limit: spend, kind: 'spend' }
  }
  if (week !== undefined && (isSpent(week) || fiveHour === undefined)) {
    return { limit: week, kind: 'week' }
  }
  return fiveHour === undefined ? { kind: cost === undefined ? 'hours' : 'cost' } : { limit: fiveHour, kind: 'hours' }
}

/** Dollars as they are written: with cents as long as there is room for them. */
export const costText = (usd: number): string => (usd < 99.995 ? `$${usd.toFixed(2)}` : `$${Math.round(usd)}`)

/** When the next limit is filled again, if one that has been used is known to be. */
export function nextReset(readings: Readings, now: number): number | undefined {
  const times = [readings.fiveHour, readings.week, readings.spend].flatMap(one => (one?.resetsAt !== undefined && one.resetsAt > now ? [one.resetsAt] : []))
  return times.length === 0 ? undefined : Math.min(...times)
}

// A limit counts as used up only when all of it is gone: 99.6 is 99.
const whole = (used: number): number => (used >= 100 ? 100 : Math.min(99, Math.round(used)))

/** The parts of a reset's time that are shown: the time of day, or the date if it is more than a day away. */
export function resetParts(resetsAt: number, now: number, clock: Clock): { isDate: boolean; first: number; second: number } {
  // To the nearest minute: a window that ends at 14:29:59 ends at half past two.
  const when = new Date(Math.round(resetsAt / 60_000) * 60_000)
  if (resetsAt - now < 24 * 3_600_000) {
    return { isDate: false, first: when.getHours(), second: when.getMinutes() }
  }
  const [day, month] = [when.getDate(), when.getMonth() + 1]
  return clock.isTwelve ? { isDate: true, first: month, second: day } : { isDate: true, first: day, second: month }
}

export function resetText(resetsAt: number, now: number, clock: Clock): string {
  const { isDate, first, second } = resetParts(resetsAt, now, clock)
  const two = String(second).padStart(2, '0')
  if (isDate) {
    return clock.isTwelve ? `${first}/${two}` : `${first}.${two}`
  }
  return clock.isTwelve ? `${((first + 11) % 12) + 1}:${two} ${first < 12 ? 'AM' : 'PM'}` : `${String(first).padStart(2, '0')}:${two}`
}

/** The numbers every scene's shader takes; the kit's head says what they mean. Below zero means not known. */
export function shaderValues(readings: Readings, now: number, mood: Mood, lang: number, clock: Clock) {
  const current = at(readings, now)
  const { limit, kind } = mainLimit(current)
  const isCost = kind === 'cost' && current.cost !== undefined
  const isSpent = limit !== undefined && limit.used >= 100
  const parts = limit?.resetsAt === undefined ? undefined : resetParts(limit.resetsAt, now, clock)
  return {
    ctx: current.context === undefined ? -10 : Math.round(current.context),
    // An account without a limit has used none of one: its gauge is there, and empty.
    five: isCost ? 0 : limit === undefined ? -10 : whole(limit.used),
    week: current.week === undefined || kind === 'week' ? -10 : Math.round(current.week.used),
    free: Math.min(1023, Math.round((current.free ?? 0) / 1000)),
    // From 10000 on it is no time but a sum, in cents.
    reset: isCost ? 10_000 + Math.min(999_900, Math.round((current.cost ?? 0) * 100)) : parts === undefined ? -10 : parts.isDate ? 2000 + parts.first * 40 + parts.second : parts.first * 60 + parts.second,
    work: mood.isAsking ? -1 : mood.isWorking ? 1 : 0,
    pack: mood.isPacking ? 1 : mood.isFresh ? 3 : isSpent ? 2 : 0,
    lang: lang + (clock.isTwelve ? 7 : 0) + KINDS.indexOf(kind) * 14,
  }
}
