import type { GameConfig, Period } from './types'

/** 選んだ期間だけの設定にする。元の設定に1回だけ使う(目標の時間を日数で増減するため) */
export function withPeriod(config: GameConfig, { from, to }: Period): GameConfig {
  const within = (date: string) => date >= from && date <= to
  const lengthOf = (period: Period) => config.days.filter((d) => d.date >= period.from && d.date <= period.to).length
  const days = config.days.filter((d) => within(d.date))
  const rate = days.length / lengthOf(config.period.default)
  const { rest, hobby, achievement, relationship, health } = config.targetMinutes
  return {
    ...config,
    days: days.map((d) => (d.date === to ? { ...d, title: config.period.lastDayTitle } : d)),
    tasks: config.tasks.map((t) => (t.onLastDay ? { ...t, day: to } : t)).filter((t) => within(t.day) && !(t.notOnLastDay && t.day === to)),
    targetMinutes: {
      rest: rest * rate,
      hobby: hobby * rate,
      achievement: achievement * rate,
      relationship: relationship * rate,
      health: health * rate,
    },
  }
}

/** 初日か最終日を変える。順番が逆になるときは、もう片方を合わせて1日だけの休みにする */
export function movePeriod(period: Period, change: Partial<Period>): Period {
  const next = { ...period, ...change }
  if (next.from <= next.to) return next
  return change.from ? { from: next.from, to: next.from } : { from: next.to, to: next.to }
}

/** 保存データから期間を読む。使えない値なら、初めの期間にする */
export function parsePeriod(config: GameConfig, value: unknown): Period {
  if (typeof value !== 'object' || value === null) return config.period.default
  const { from, to } = value as Record<string, unknown>
  const first = config.days.find((d) => d.date === from)
  const last = config.days.find((d) => d.date === to)
  return first && last && first.date <= last.date ? { from: first.date, to: last.date } : config.period.default
}
