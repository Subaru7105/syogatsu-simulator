import { resultOf } from './life'
import { AXES, type GameConfig, type LifeState, type LogEntry, type PastRun, type Profile } from './types'

/** 保存する回数。古いものから消える */
export const MAX_RUNS = 20

export function toPastRun(config: GameConfig, profile: Profile, state: LifeState, endedAt: number): PastRun {
  const { overallScore, axisScores, spentYen } = resultOf(config, state)
  const { age, gender, moneyYen } = profile
  const nights = state.records.map(({ date, sleptAt }) => ({ date, sleptAt }))
  return { endedAt, profile: { age, gender, moneyYen }, overallScore, axisScores, spentYen, log: state.log, nights }
}

/** 新しい順に並べて足す */
export const addRun = (runs: PastRun[], run: PastRun): PastRun[] => [run, ...runs].slice(0, MAX_RUNS)

export const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
export const isNumber = (v: unknown) => typeof v === 'number' && Number.isFinite(v)
const KINDS: LogEntry['kind'][] = ['plan', 'rest', 'favorite', 'unplanned', 'late', 'sleep', 'routine']
const isDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)

export const isEntry = (v: unknown) =>
  isObject(v) && isDate(v.date) && isNumber(v.start) && isNumber(v.end) && typeof v.title === 'string' && KINDS.includes(v.kind as LogEntry['kind'])

function isRun(v: unknown): v is PastRun {
  if (!isObject(v) || !isObject(v.profile) || !isObject(v.axisScores)) return false
  const { profile, axisScores } = v
  return (
    [v.endedAt, v.overallScore, v.spentYen, profile.age, profile.moneyYen, ...AXES.map((a) => axisScores[a])].every(isNumber) &&
    (profile.gender === 'female' || profile.gender === 'male') &&
    Array.isArray(v.log) &&
    v.log.every(isEntry) &&
    Array.isArray(v.nights) &&
    v.nights.length > 0 &&
    v.nights.every((n) => isObject(n) && isDate(n.date) && isNumber(n.sleptAt))
  )
}

/** 保存データから、壊れていない記録だけを読む */
export const parseRuns = (value: unknown): PastRun[] => (Array.isArray(value) ? value.filter(isRun).slice(0, MAX_RUNS) : [])
