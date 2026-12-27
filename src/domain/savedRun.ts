import { isEntry, isNumber, isObject } from './history'
import { parsePlan } from './plan'
import { AXES, type GameConfig, type LifeState, type Profile, type SavedRun } from './types'

const isGauges = (v: unknown) => isObject(v) && isNumber(v.stamina) && isNumber(v.spirit)

const isRecord = (v: unknown) =>
  isObject(v) &&
  typeof v.date === 'string' &&
  isNumber(v.sleptAt) &&
  isNumber(v.wakeAt) &&
  isGauges(v.before) &&
  isGauges(v.after) &&
  Array.isArray(v.undone) &&
  v.undone.every((t) => isObject(t) && typeof t.id === 'string' && typeof t.title === 'string')

function isLife(config: GameConfig, v: unknown): v is LifeState {
  if (!isObject(v) || !isGauges(v) || !isObject(v.earned)) return false
  const { earned, dayIndex, phase } = v
  return (
    [v.seed, v.clock, v.spentYen, ...AXES.map((a) => earned[a])].every(isNumber) &&
    config.days.some((_, i) => i === dayIndex) &&
    (phase === 'awake' || phase === 'asleep') &&
    typeof v.message === 'string' &&
    Array.isArray(v.log) &&
    v.log.every(isEntry) &&
    Array.isArray(v.records) &&
    v.records.every(isRecord) &&
    // 寝た日の分だけ記録がある。合わないと、夜の画面を描けない
    v.records.length === (dayIndex as number) + (phase === 'asleep' ? 1 : 0)
  )
}

function parseProfile({ profile }: GameConfig, v: unknown): Profile | null {
  if (!isObject(v) || !isNumber(v.age) || !isNumber(v.moneyYen)) return null
  const gender = profile.genders.find((g) => g === v.gender)
  // 見た目は進み方に関係しないので、なくなったキャラクターなら別の1体で続ける
  const character = (profile.characters.find((c) => c.id === v.character) ?? profile.characters[0]!).id
  return gender ? { age: v.age as number, gender, moneyYen: v.moneyYen as number, character } : null
}

/** 保存データから、途中の1回分を読む。壊れていれば、なかったことにする */
export function parseSavedRun(config: GameConfig, value: unknown): SavedRun | null {
  if (!isObject(value) || !isLife(config, value.life)) return null
  const profile = parseProfile(config, value.profile)
  return profile && { profile, plan: parsePlan(config, value.plan), life: value.life }
}
