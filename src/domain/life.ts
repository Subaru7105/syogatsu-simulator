import { formatDays } from './format'
import { tasksOf } from './plan'
import { planTask } from './planSummary'
import {
  AXES,
  type ActionCost,
  type Activity,
  type ActivityKind,
  type Axis,
  type AxisMinutes,
  type Choice,
  type ChoiceKind,
  type GameConfig,
  type Gauges,
  type LifeResult,
  type LifeState,
  type Plan,
  type TaskDefinition,
} from './types'

const clamp = (value: number) => Math.min(100, Math.max(0, value))
const zeroAxes = (): AxisMinutes => ({ rest: 0, hobby: 0, achievement: 0, relationship: 0, health: 0 })

/** 種と番号から、0以上n未満の整数を決める */
export function pick(seed: number, step: number, n: number): number {
  let h = Math.imul(seed ^ (step + 1) * 0x9e3779b1, 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((h ^ (h >>> 16)) >>> 0) % n
}

const today = (config: GameConfig, state: LifeState) => config.days[state.dayIndex]!

/** 時刻を過ぎた食事・身支度を済ませる */
function runRoutines(config: GameConfig, state: LifeState): LifeState {
  let next = state
  const { date } = today(config, state)
  for (const r of config.life.routines) {
    if (next.clock < r.at || next.log.some((l) => l.date === date && l.id === r.title)) continue
    next = {
      ...next,
      clock: next.clock + r.minutes,
      stamina: clamp(next.stamina + r.stamina),
      spirit: clamp(next.spirit + r.spirit),
      log: [...next.log, { date, start: next.clock, end: next.clock + r.minutes, kind: 'routine', id: r.title, title: r.title }],
    }
  }
  return next
}

export function startLife(config: GameConfig, seed: number): LifeState {
  return runRoutines(config, {
    seed,
    dayIndex: 0,
    clock: config.life.wakeAt,
    phase: 'awake',
    ...config.life.start,
    spentYen: 0,
    earned: zeroAxes(),
    log: [],
    records: [],
    message: `おはよう。${formatDays(config.days.length)}のはじまり。`,
  })
}

/** 今日の予定のうち、やめておらず、まだ終わっていないもの */
export function remainingTasks(config: GameConfig, plan: Plan, state: LifeState): TaskDefinition[] {
  const { date } = today(config, state)
  return tasksOf(config, plan).filter(
    (t) => t.day === date && planTask(plan, t).mode !== 'skip' && !state.log.some((l) => l.kind === 'plan' && l.id === t.id),
  )
}

export const isTired = (config: GameConfig, g: Gauges) => g.stamina < config.life.tired.below
export const isGloomy = (config: GameConfig, g: Gauges) => g.spirit < config.life.gloomy.below

export const debtOf = (config: GameConfig, spentYen: number) => Math.max(0, spentYen - config.budgetYen)

/** いまの体調と借金を、行動の重さに反映する。お金のかからない休む行動は変わらない */
function withCondition(config: GameConfig, state: LifeState, base: Omit<Choice, 'blocked' | 'debtYen'>): Choice {
  let { minutes, stamina } = base
  const debtYen = Math.max(0, debtOf(config, state.spentYen + base.costYen) - debtOf(config, state.spentYen))
  const spirit = base.spirit - Math.round((debtYen / 1000) * config.life.debt.spiritPer1000Yen)
  if (stamina < 0) {
    if (isTired(config, state)) minutes = Math.ceil((minutes * config.life.tired.minutesRate) / 5) * 5
    if (isGloomy(config, state)) stamina = Math.round(stamina * config.life.gloomy.staminaRate)
  }
  const blocked =
    state.stamina + stamina < 0 ? '体力が足りない' : state.spirit + spirit < 0 ? '精神力が足りない' : null
  return { ...base, minutes, stamina, spirit, debtYen, blocked }
}

const costOf = ({ minutes, costYen, stamina, spirit }: ActionCost): ActionCost => ({ minutes, costYen, stamina, spirit })

/** いま選べる3〜4個の行動 */
export function choicesFor(config: GameConfig, plan: Plan, state: LifeState): Choice[] {
  if (state.phase === 'asleep') return []
  const { clock, seed } = state
  const { date } = today(config, state)
  const { life } = config
  const step = state.log.length

  const toChoice = (a: Activity) =>
    withCondition(config, state, { id: a.id, kind: a.kind, title: a.title, line: a.line, effects: a.effects, ...costOf(a) })
  /** 種類ごとに、いま出せるものからcount個。直前と同じものは避け、予定外は1度だけ */
  const offer = (kind: ActivityKind, count: number): Choice[] => {
    const last = [...state.log].reverse().find((l) => l.kind !== 'routine')
    const pool = config.activities.filter(
      (a) =>
        a.kind === kind &&
        clock >= (a.from ?? 0) &&
        clock < (a.until ?? Infinity) &&
        (!a.days || a.days.includes(date)) &&
        a.id !== last?.id &&
        !(kind === 'unplanned' && state.log.some((l) => l.id === a.id)),
    )
    if (pool.length === 0) return []
    const first = pick(seed, step, pool.length)
    return Array.from({ length: Math.min(count, pool.length) }, (_, i) => toChoice(pool[(first + i) % pool.length]!))
  }

  // 日付が変わったら、その日の予定はもうできない
  const tasks = clock < life.bedtime ? remainingTasks(config, plan, state).filter((t) => clock >= (t.from ?? 0)) : []
  const planned = tasks.map((t) => {
    const { mode, used } = planTask(plan, t)
    const label = mode === 'timeSaving' && t.timeSaving ? t.timeSaving.label : t.title
    return withCondition(config, state, {
      id: t.id,
      kind: 'plan',
      title: label,
      line: mode === 'timeSaving' ? `${t.title}は、おまかせ。空いた時間は自分のもの。` : `${t.title}、おわり！`,
      effects: t.categoryEffects,
      ...costOf(used),
    })
  })
  // 体力の足りる予定を先に見せる。どれも足りなければ、理由つきで見せる
  const next = planned.find((c) => !c.blocked) ?? planned[0]
  const planned1 = next ? [next] : []

  const sleep: Choice = {
    id: 'sleep', kind: 'sleep', title: '今日はもう寝る', line: 'おやすみなさい。',
    minutes: 0, costYen: 0, stamina: 0, spirit: 0, effects: {}, debtYen: 0, blocked: null,
  }
  if (clock >= life.lateFrom) return [...planned1, ...offer('late', 2), sleep]
  const free = [...offer('rest', 1), ...offer('favorite', planned1.length > 0 ? 1 : 2)]
  if (clock >= life.sleepFrom) return [...planned1, ...free, sleep]
  const event = offer('unplanned', 1)
  // 予定外が尽きたら、好きなことを1つ足す
  const extra = offer('favorite', 3).filter((c) => !free.some((f) => f.id === c.id)).slice(0, 1)
  return [...planned1, ...free, ...(event.length > 0 ? event : extra)]
}

function fallAsleep(config: GameConfig, plan: Plan, state: LifeState, message: string): LifeState {
  const { life } = config
  const lateHours = Math.max(0, state.clock - life.bedtime) / 60
  const worry = { stamina: 0, spirit: debtOf(config, state.spentYen) > 0 ? life.debt.spiritPerNight : 0 }
  const recover = (gauge: keyof Gauges) =>
    clamp(Math.round(state[gauge] + Math.max(0, life.sleep[gauge] - life.perLateHour[gauge] * lateHours - worry[gauge])))
  return {
    ...state,
    phase: 'asleep',
    message,
    records: [
      ...state.records,
      {
        date: today(config, state).date,
        sleptAt: state.clock,
        before: { stamina: state.stamina, spirit: state.spirit },
        after: { stamina: recover('stamina'), spirit: recover('spirit') },
        wakeAt: Math.round((life.wakeAt + life.perLateHour.wakeDelayMinutes * lateHours) / 5) * 5,
        undone: remainingTasks(config, plan, state),
      },
    ],
  }
}

/** 行動を1つ選ぶ。いま選べないものなら、何も変えない */
export function choose(config: GameConfig, plan: Plan, state: LifeState, choiceId: string): LifeState {
  const choice = choicesFor(config, plan, state).find((c) => c.id === choiceId)
  if (!choice || choice.blocked) return state
  if (choice.kind === 'sleep') return fallAsleep(config, plan, state, choice.line)

  const end = state.clock + choice.minutes
  const earned = { ...state.earned }
  for (const axis of AXES) earned[axis] += choice.effects[axis] ?? 0
  const acted = runRoutines(config, {
    ...state,
    clock: end,
    stamina: clamp(state.stamina + choice.stamina),
    spirit: clamp(state.spirit + choice.spirit),
    spentYen: state.spentYen + choice.costYen,
    earned,
    log: [
      ...state.log,
      { date: today(config, state).date, start: state.clock, end, kind: choice.kind, id: choice.id, title: choice.title },
    ],
    message: choice.line,
  })
  return acted.clock >= config.life.fallAsleepAt ? fallAsleep(config, plan, acted, 'そのまま寝落ちしてしまった……。') : acted
}

export const isLastDay = (config: GameConfig, state: LifeState) => state.dayIndex >= config.days.length - 1

export function wakeUp(config: GameConfig, state: LifeState): LifeState {
  const night = state.records.at(-1)
  if (state.phase !== 'asleep' || !night || isLastDay(config, state)) return state
  const { stamina, spirit } = night.after
  return runRoutines(config, {
    ...state,
    dayIndex: state.dayIndex + 1,
    clock: night.wakeAt,
    phase: 'awake',
    stamina,
    spirit,
    message: night.sleptAt > config.life.bedtime ? 'うーん、まだ眠い……。夜更かしが効いてる。' : debtOf(config, state.spentYen) > 0 ? '借金のことが、頭をよぎる朝。' : 'よく寝た。いい朝だ。',
  })
}

/** 「おまかせ」の選び方。予定を先に済ませ、疲れたら休み、あとは足りない軸を埋めて、早めに寝る */
export function autoChoice(config: GameConfig, plan: Plan, state: LifeState): Choice {
  const open = choicesFor(config, plan, state).filter((c) => !c.blocked && c.kind !== 'unplanned')
  const of = (kind: ChoiceKind) => open.find((c) => c.kind === kind)
  if (of('plan')) return of('plan')!
  const waiting = remainingTasks(config, plan, state).length > 0
  if (of('sleep') && (state.clock >= config.life.lateFrom || (!waiting && isTired(config, state)))) return of('sleep')!
  if (of('rest') && isTired(config, state)) return of('rest')!
  if (isGloomy(config, state)) {
    const lift = open.filter((c) => c.kind !== 'sleep' && c.spirit > 0)
    if (lift.length > 0) return lift.reduce((best, c) => (c.spirit > best.spirit ? c : best))
  }
  const gain = (c: Choice) =>
    AXES.reduce((total, axis) => {
      const room = Math.max(0, config.targetMinutes[axis] - state.earned[axis])
      return total + Math.min(room, c.effects[axis] ?? 0) / config.targetMinutes[axis]
    }, 0) / Math.max(1, c.minutes)
  return open.filter((c) => c.kind !== 'sleep').reduce((best, c) => (gain(c) > gain(best) ? c : best))
}

export function autoDay(config: GameConfig, plan: Plan, state: LifeState): LifeState {
  let next = state
  while (next.phase === 'awake') next = choose(config, plan, next, autoChoice(config, plan, next).id)
  return next
}

/** 残りの日を、最終日の夜まで「おまかせ」で進める */
export function autoToEnd(config: GameConfig, plan: Plan, state: LifeState): LifeState {
  let next = autoDay(config, plan, state)
  while (!isLastDay(config, next)) next = autoDay(config, plan, wakeUp(config, next))
  return next
}

export function resultOf(config: GameConfig, state: LifeState): LifeResult {
  const axisScores = Object.fromEntries(
    AXES.map((axis) => [axis, Math.min(100, (state.earned[axis] / config.targetMinutes[axis]) * 100)]),
  ) as Record<Axis, number>
  const minutesByKind = { plan: 0, rest: 0, favorite: 0, unplanned: 0, late: 0, sleep: 0 }
  for (const l of state.log) if (l.kind !== 'routine') minutesByKind[l.kind] += l.end - l.start
  return {
    axisScores,
    overallScore: Math.round(AXES.reduce((total, axis) => total + axisScores[axis], 0) / AXES.length),
    spentYen: state.spentYen,
    remainingYen: config.budgetYen - state.spentYen,
    minutesByKind,
    records: state.records,
    doneCount: state.log.filter((l) => l.kind === 'plan').length,
    undone: state.records.flatMap((r) => r.undone),
    unplanned: state.log.filter((l) => l.kind === 'unplanned').map((l) => l.title),
    lateNights: state.records.filter((r) => r.sleptAt > config.life.bedtime).length,
  }
}
