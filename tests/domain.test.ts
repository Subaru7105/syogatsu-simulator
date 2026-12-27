import { describe, expect, it } from 'vitest'
import { GAME_CONFIG } from '../src/config/gameConfig'
import { explainResult, nextTimeSavingIdea } from '../src/domain/feedback'
import { formatClock, formatDate, formatDelta, formatMinutes, formatYen } from '../src/domain/format'
import { addRun, MAX_RUNS, parseRuns, toPastRun } from '../src/domain/history'
import { autoDay, autoToEnd, choicesFor, choose, isLastDay, remainingTasks, resultOf, startLife, wakeUp } from '../src/domain/life'
import { addTask, INITIAL_PLAN, isPreset, isSamePlan, modeOf, parsePlan, searchTemplates, setTaskMode, tasksOf } from '../src/domain/plan'
import { kindShares, planComment } from '../src/domain/planComment'
import { availableMinutes, summarizePlan } from '../src/domain/planSummary'
import { AVATAR_PRESETS, optionsOf, PART_IDS, type Avatar } from '../src/domain/avatar'
import { compose } from '../src/character/parts'
import { drawProfile, withProfile } from '../src/domain/profile'
import { parseSavedRun } from '../src/domain/savedRun'
import { movePeriod, nearestEnd, parsePeriod, withPeriod } from '../src/domain/period'
import type { GameConfig, LifeState, Plan } from '../src/domain/types'

/** 初めの期間(12/30〜1/3)の設定 */
const C = withPeriod(GAME_CONFIG, GAME_CONFIG.period.default)

const buyable = C.tasks.filter((t) => t.timeSaving)
const buyAll: Plan = Object.fromEntries(buyable.map((t) => [t.id, 'timeSaving']))
const skipAll: Plan = Object.fromEntries(C.tasks.map((t) => [t.id, 'skip']))
const at = (over: Partial<LifeState> = {}): LifeState => ({ ...startLife(C, 1), ...over })
const find = (s: LifeState, kind: string, plan: Plan = {}) => choicesFor(C, plan, s).find((c) => c.kind === kind)
const wholeLife = (plan: Plan, seed: number, config = C) => {
  let s = autoDay(config, plan, startLife(config, seed))
  while (!isLastDay(config, s)) s = autoDay(config, plan, wakeUp(config, s))
  return s
}

describe('ざっくり決める過ごし方', () => {
  it('どれも使える予定だけでできていて、どの日も1日に収まる', () => {
    for (const { title, plan } of C.presets) {
      expect(isSamePlan(parsePlan(C, plan), plan), title).toBe(true)
      expect(summarizePlan(C, plan).days.map((d) => d.overrunMinutes), title).toEqual([0, 0, 0, 0, 0])
    }
    expect(isSamePlan(C.presets[0]!.plan, INITIAL_PLAN)).toBe(true)
  })
  it('所持金がいちばん少ない人でも、借金せずに選べるものがある', () => {
    expect(Math.min(...C.presets.map((p) => summarizePlan(C, p.plan).costYen))).toBeLessThanOrEqual(C.profile.moneyYen[0])
  })
  it('足した順番が違っても同じプランで、1つでも変えると別のプランになる', () => {
    const { plan } = C.presets[1]!
    expect(isPreset(C, Object.fromEntries(Object.entries(plan).reverse()))).toBe(true)
    expect(isPreset(C, { ...plan, cooking: 'skip' })).toBe(false)
  })
})

describe('これまでの記録', () => {
  const who = { age: 30, gender: 'female', moneyYen: 18_000 } as const
  const state = wholeLife({}, 1)
  const run = toPastRun(C, { ...who, character: AVATAR_PRESETS[0]!.avatar }, state, 1_000)
  it('点数と、いつ何をしたかが残り、保存して読み直しても同じ', () => {
    expect(run.overallScore).toBe(resultOf(C, state).overallScore)
    expect(run.nights.map((n) => n.date)).toEqual(C.days.map((d) => d.date))
    for (const { date } of run.nights) {
      const starts = run.log.filter((l) => l.date === date).map((l) => l.start)
      expect(starts.length).toBeGreaterThan(3)
      expect(starts).toEqual([...new Set(starts)].sort((a, b) => a - b))
    }
    expect(parseRuns(JSON.parse(JSON.stringify([run])))).toEqual([run])
  })
  it('新しい順に、決めた回数まで残る', () => {
    let runs = [run]
    for (let i = 1; i <= MAX_RUNS + 5; i++) runs = addRun(runs, { ...run, endedAt: 1_000 + i })
    expect(runs).toHaveLength(MAX_RUNS)
    expect(runs[0]!.endedAt).toBe(1_000 + MAX_RUNS + 5)
  })
  it('壊れた記録は飛ばし、残りを読む', () => {
    for (const bad of [null, 'x', {}, 3]) expect(parseRuns(bad)).toEqual([])
    const broken = [null, {}, { ...run, log: [{}] }, { ...run, log: null }, { ...run, axisScores: {} }, { ...run, profile: { ...who, gender: 'x' } }, { ...run, nights: [1] }]
    expect(parseRuns([...broken, run])).toEqual([run])
  })
})

describe('休みの期間', () => {
  const dates = GAME_CONFIG.days.map((d) => d.date)
  const periods = dates.flatMap((from, i) => dates.slice(i).map((to) => ({ from, to })))
  it('45通りのどの期間でも、どの過ごし方でも、1日に収まって最後まで暮らせる', () => {
    expect(periods).toHaveLength(45)
    for (const period of periods) {
      const config = withPeriod(GAME_CONFIG, period)
      const name = `${period.from}〜${period.to}`
      for (const { plan } of config.presets) expect(summarizePlan(config, plan).days.every((d) => d.tasks.length > 0 && d.overrunMinutes === 0), name).toBe(true)
      const end = wholeLife({}, 3, config)
      expect(end.records.map((r) => r.date), name).toEqual(config.days.map((d) => d.date))
    }
  })
  it('洗濯と休み明けの準備は最終日に移り、ほかの予定は決まった日のまま', () => {
    const days = (to: string) => Object.fromEntries(withPeriod(GAME_CONFIG, { from: '2026-12-31', to }).tasks.map((t) => [t.id, t.day]))
    expect(days('2027-01-05')).toMatchObject({ laundry: '2027-01-05', 'week-prep': '2027-01-05', cooking: '2026-12-31' })
    expect(days('2027-01-01')).toEqual({ cooking: '2026-12-31', countdown: '2026-12-31', 'shrine-visit': '2027-01-01', gathering: '2027-01-01', laundry: '2027-01-01', 'week-prep': '2027-01-01' })
  })
  it('点数の目標は日数に比例し、長い休みでも満点になりにくい', () => {
    expect(C.targetMinutes).toEqual(GAME_CONFIG.targetMinutes)
    const long = withPeriod(GAME_CONFIG, { from: dates[0]!, to: dates.at(-1)! })
    expect(long.targetMinutes.rest).toBe((GAME_CONFIG.targetMinutes.rest / 5) * 9)
    const score = resultOf(long, wholeLife({}, 3, long)).overallScore
    expect(score).toBeGreaterThan(60)
    expect(score).toBeLessThan(95)
  })
  it('初日と最終日の順番は逆にならず、使えない保存は初めの期間にする', () => {
    const period = C.period.default
    expect(movePeriod(period, 'from', '2026-12-28')).toEqual({ from: '2026-12-28', to: period.to })
    // もう片方の端は動かさず、同じ日で止まる
    expect(movePeriod(period, 'from', '2027-01-05')).toEqual({ from: period.to, to: period.to })
    expect(movePeriod(period, 'to', '2026-12-29')).toEqual({ from: period.from, to: period.from })
    expect(['2026-12-28', '2026-12-31', '2027-01-02', '2027-01-05'].map((d) => nearestEnd(GAME_CONFIG, period, d))).toEqual(['from', 'from', 'to', 'to'])
    for (const bad of [null, 'x', {}, { from: '2026-12-27', to: '2027-01-03' }, { from: '2027-01-03', to: '2026-12-30' }]) expect(parsePeriod(GAME_CONFIG, bad)).toEqual(period)
  })
})

describe('計画へのひとこと', () => {
  const day = (plan: Plan, date: string) => summarizePlan(C, plan).days.filter((d) => d.date === date)
  const say = (plan: Plan, date: string) => planComment(C, day(plan, date))
  it('割合の合計は1で、複数の種類を持つ予定は時間を分ける', () => {
    for (const { plan } of C.presets) {
      const shares = kindShares(summarizePlan(C, plan).days)!
      expect(Object.values(shares).reduce((a, b) => a + b, 0)).toBeCloseTo(1)
    }
    const only = { ...skipAll, 'onsen@2027-01-02': 'self' } as Plan
    expect(kindShares(day(only, '2027-01-02'))).toMatchObject({ rest: 150 / 180, health: 30 / 180, chore: 0 })
  })
  it('いちばん多い種類と、その多さで変わる', () => {
    expect(say({}, '2026-12-30')).toBe('ほとんど家事だね。誰かにお願いしてもいいかも。')
    expect(say({}, '2026-12-31')).toContain('家事が多め')
    expect(say({ cooking: 'timeSaving' }, '2026-12-31')).toContain('人と会う予定ばかり')
    expect(say({ 'onsen@2027-01-02': 'self' }, '2027-01-02')).toBe('趣味も休息も、バランスよく入ってるね。')
  })
  it('予定がない日と、手放して少なくなった日は、そのことを言う', () => {
    expect(say(skipAll, '2027-01-01')).toContain('予定なし')
    expect(say({ laundry: 'timeSaving' }, '2027-01-03')).toContain('空いた時間')
    expect(say({ laundry: 'skip' }, '2027-01-03')).toContain('やらないって決めるのも')
  })
})

describe('最後までおまかせ', () => {
  it('昼からでも夜からでも、1日ずつおまかせにしたときと同じ結果で終わる', () => {
    const noon = startLife(C, 7)
    const night = autoDay(C, buyAll, noon)
    const end = wholeLife(buyAll, 7)
    expect(end.records).toHaveLength(C.days.length)
    expect(autoToEnd(C, buyAll, noon)).toEqual(end)
    expect(autoToEnd(C, buyAll, night)).toEqual(end)
    expect(autoToEnd(C, buyAll, end)).toEqual(end)
  })
})

describe('途中の保存', () => {
  const profile = drawProfile(C, 5)
  const morning = wakeUp(C, autoDay(C, buyAll, startLife(C, 7)))
  const period = C.period.default
  const saved = (life: LifeState) => ({ profile, period, plan: buyAll, life })
  const reload = (value: unknown) => parseSavedRun(GAME_CONFIG, JSON.parse(JSON.stringify(value)))
  it('昼も夜も、読み直すとまったく同じ続きになる', () => {
    for (const life of [startLife(C, 7), morning, autoDay(C, buyAll, morning)]) {
      const back = reload(saved(life))!
      expect(back.life).toEqual(life)
      expect(back.profile).toEqual(profile)
      expect(isSamePlan(back.plan, buyAll)).toBe(true)
    }
    expect(autoDay(C, buyAll, reload(saved(morning))!.life)).toEqual(autoDay(C, buyAll, morning))
  })
  it('期間も残る。期間のない古い保存は、初めの期間で続ける', () => {
    const long = { from: '2026-12-28', to: '2027-01-05' }
    const config = withPeriod(GAME_CONFIG, long)
    let life = startLife(config, 7)
    for (let i = 0; i < 7; i++) life = wakeUp(config, autoDay(config, {}, life))
    expect(reload({ profile, period: long, plan: {}, life })).toEqual({ profile, period: long, plan: {}, life })
    // 8日目の保存なのに期間が5日間なら、読まない
    expect(reload({ profile, plan: {}, life })).toBeNull()
    const { profile: who, plan, life: at2 } = saved(morning)
    const old = { profile: who, plan, life: at2 }
    expect(reload(old)!.period).toEqual(period)
  })
  it('壊れた保存は読まない。なくなったキャラクターは、別の1体で続ける', () => {
    const broken = [{ dayIndex: 5 }, { dayIndex: 0 }, { clock: null }, { log: [{}] }, { records: [] }, { earned: {} }, { phase: 'x' }]
    for (const over of broken) expect(reload({ ...saved(morning), life: { ...morning, ...over } }), JSON.stringify(over)).toBeNull()
    for (const bad of [null, 'x', {}, { ...saved(morning), profile: null }]) expect(reload(bad)).toBeNull()
    const look = (character: unknown) => reload({ ...saved(morning), profile: { ...profile, character } })!.profile.character
    for (const bad of ['gone', null, {}, { ...profile.character, item: 'x' }]) expect(look(bad)).toEqual(AVATAR_PRESETS[0]!.avatar)
    // 6人から選んでいたころの保存も、同じ見た目で続ける
    expect(look('glasses')).toEqual(AVATAR_PRESETS[5]!.avatar)
  })
})

describe('借金', () => {
  const poor = withProfile(C, { age: 30, gender: 'female', moneyYen: 1_500, character: AVATAR_PRESETS[0]!.avatar })
  const shopping = (config: GameConfig, s: LifeState) => choicesFor(config, { cleaning: 'skip' }, s).find((c) => c.kind === 'plan')!
  it('新しく借りた分だけ、精神力が余計に下がる', () => {
    expect(shopping(C, at())).toMatchObject({ id: 'shopping', debtYen: 0, spirit: -10 })
    // ¥3,500のうち¥2,000が借金
    expect(shopping(poor, at())).toMatchObject({ debtYen: 2_000, spirit: -18 })
    expect(choose(poor, { cleaning: 'skip' }, at(), 'shopping').spirit).toBe(70 - 18)
    // すでに借金があれば、全額が新しい借金
    expect(shopping(poor, at({ spentYen: 5_000 }))).toMatchObject({ debtYen: 3_500, spirit: -24 })
  })
  it('お金を使わない行動は変わらず、休むことはいつでもできる', () => {
    const rest = choicesFor(poor, {}, at({ spentYen: 90_000, spirit: 0 })).find((c) => c.kind === 'rest')!
    expect(rest).toMatchObject({ debtYen: 0, blocked: null })
    expect(rest.spirit).toBeGreaterThan(0)
  })
  it('借金を抱えて寝ると、精神力の回復が減る。体力は変わらない', () => {
    const night = (spentYen: number) => choose(C, {}, at({ clock: 22 * 60, stamina: 20, spirit: 40, spentYen }), 'sleep').records[0]!.after
    expect(night(C.budgetYen)).toEqual({ stamina: 85, spirit: 60 })
    expect(night(C.budgetYen + 1)).toEqual({ stamina: 85, spirit: 50 })
  })
  it('所持金¥0で、いちばんお金のかかる過ごし方でも、5日間を最後まで暮らせる', () => {
    const least = withProfile(C, { age: 30, gender: 'female', moneyYen: C.profile.limits.moneyYen[0], character: AVATAR_PRESETS[0]!.avatar })
    for (let seed = 0; seed < 20; seed++) expect(wholeLife(buyAll, seed, least).records).toHaveLength(5)
  })
})

describe('主人公', () => {
  const people = Array.from({ length: 4000 }, (_, i) => drawProfile(C, i * 7919 + 1))
  it('同じ種なら同じ人で、範囲の端まで出る', () => {
    expect(drawProfile(C, 42)).toEqual(drawProfile(C, 42))
    const ages = people.map((p) => p.age)
    const money = people.map((p) => p.moneyYen)
    expect([Math.min(...ages), Math.max(...ages)]).toEqual(C.profile.age)
    expect([Math.min(...money), Math.max(...money)]).toEqual(C.profile.moneyYen)
    expect(money.every((m) => m % C.profile.moneyStepYen === 0)).toBe(true)
  })
  it('性別はほぼ半々で、性別ごとの年齢と所持金に差がない', () => {
    const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
    const [f, m] = (['female', 'male'] as const).map((g) => people.filter((p) => p.gender === g))
    expect(f!.length / people.length).toBeCloseTo(0.5, 1)
    expect(Math.abs(mean(f!.map((p) => p.age)) - mean(m!.map((p) => p.age)))).toBeLessThan(1)
    expect(Math.abs(mean(f!.map((p) => p.moneyYen)) - mean(m!.map((p) => p.moneyYen)))).toBeLessThan(1500)
  })
  it('見た目の項目が、性別に関係なくほぼ同じ割合で出る。めがねは4人に1人', () => {
    for (const gender of C.profile.genders) {
      const group = people.filter((p) => p.gender === gender)
      for (const part of PART_IDS)
        for (const [id] of optionsOf(part)) {
          const expected = part === 'glasses' ? (id === 'on' ? 0.25 : 0.75) : 1 / optionsOf(part).length
          expect(Math.abs(group.filter((p) => p.character[part] === id).length / group.length - expected), `${gender} ${part} ${id}`).toBeLessThan(0.05)
        }
    }
  })
  it('どの組み合わせでも絵を描け、16色以内に収まる', () => {
    let looks: Avatar[] = [AVATAR_PRESETS[0]!.avatar]
    // 色だけの項目は1色ずつ、形の変わる項目は全部の組み合わせを確かめる
    for (const part of ['hairStyle', 'face', 'glasses', 'wear', 'item'] as const)
      looks = looks.flatMap((a) => optionsOf(part).map(([id]) => ({ ...a, [part]: id }) as Avatar))
    for (const part of ['skin', 'hairColor', 'wearColor'] as const) looks.push(...optionsOf(part).map(([id]) => ({ ...looks[0]!, [part]: id }) as Avatar))
    for (const look of looks) {
      const colors = new Set(compose(look).flat())
      colors.delete(null)
      if (colors.size > 16) expect.fail(`${colors.size}色: ${JSON.stringify(look)}`)
    }
    expect(looks.length).toBeGreaterThan(1_700)
  })
  it('年齢で予定外の出来事が変わり、点数は変わらない', () => {
    const lives = [18, 25, 26, 32, 33, 99].map((age) => {
      const config = withProfile(C, { age, gender: 'female', moneyYen: C.budgetYen, character: AVATAR_PRESETS[0]!.avatar })
      const events = config.activities.filter((a) => a.kind === 'unplanned').map((a) => a.title)
      const scores = Array.from({ length: 20 }, (_, seed) => resultOf(config, wholeLife({}, seed, config)).overallScore)
      return { events, scores }
    })
    const [a, a2, b, b2, c, c2] = lives.map((l) => l.events)
    expect([a, b, c]).toEqual([a2, b2, c2])
    for (const [x, y] of [[a, b], [b, c], [a, c]]) expect(x!.filter((t) => !y!.includes(t))).toHaveLength(5)
    for (const l of lives) expect(l.scores).toEqual(lives[0]!.scores)
  })
  it('性別で予定外の出来事が変わり、点数は変わらない', () => {
    const [f, m] = (['female', 'male'] as const).map((gender) => withProfile(C, { age: 30, gender, moneyYen: C.budgetYen, character: AVATAR_PRESETS[0]!.avatar }))
    const events = (c: GameConfig) => c.activities.filter((a) => a.kind === 'unplanned').map((a) => a.title)
    expect(events(f!).filter((t) => !events(m!).includes(t))).toHaveLength(3)
    for (let seed = 0; seed < 20; seed++) {
      expect(resultOf(f!, wholeLife({}, seed, f)).axisScores).toEqual(resultOf(m!, wholeLife({}, seed, m)).axisScores)
    }
    // 両方を付けると、年齢によって性別の内容が隠れてしまう
    expect(C.activities.filter((a) => a.byAge && a.byGender)).toEqual([])
  })
  it('借金をしない範囲なら、所持金が違っても点数は同じ', () => {
    const rich = withProfile(C, { age: 20, gender: 'male', moneyYen: 40_000, character: AVATAR_PRESETS[0]!.avatar })
    expect(summarizePlan(rich, {}).remainingYen).toBe(26_000)
    expect(resultOf(rich, wholeLife({}, 1, rich)).overallScore).toBe(resultOf(C, wholeLife({}, 1)).overallScore)
  })
})

describe('設定データ', () => {
  it('日付とIDに矛盾がない', () => {
    const dates = C.days.map((d) => d.date)
    expect(dates).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'])
    const all = GAME_CONFIG.days.map((d) => d.date)
    expect([all[0], all.at(-1), all.length]).toEqual(['2026-12-28', '2027-01-05', 9])
    for (const t of GAME_CONFIG.tasks) expect(all).toContain(t.day)
    for (const a of GAME_CONFIG.activities) for (const d of a.days ?? []) expect(all).toContain(d)
    const ids = [...GAME_CONFIG.tasks, ...C.extraTasks, ...C.activities].map((x) => x.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('時間を買う選択は、短く、高く、楽になる', () => {
    expect(buyable).toHaveLength(4)
    for (const { self, timeSaving } of buyable) {
      expect(timeSaving!.minutes).toBeLessThan(self.minutes)
      expect(timeSaving!.costYen).toBeGreaterThan(self.costYen)
      expect(timeSaving!.stamina).toBeGreaterThan(self.stamina)
    }
  })
  it('休む行動は、体力も精神力も減らさない', () => {
    for (const a of C.activities.filter((x) => x.kind === 'rest')) {
      expect(a.stamina).toBeGreaterThanOrEqual(0)
      expect(a.spirit).toBeGreaterThanOrEqual(0)
    }
  })
})

describe('プラン', () => {
  it('変更でき、元に戻すと初期プランと同じになる', () => {
    for (const t of C.tasks) expect(modeOf(INITIAL_PLAN, t)).toBe('self')
    const bought = setTaskMode(C, INITIAL_PLAN, 'cleaning', 'timeSaving')
    expect(setTaskMode(C, bought, 'cleaning', 'skip')).toEqual({ cleaning: 'skip' })
    expect(setTaskMode(C, bought, 'cleaning', 'self')).toEqual({})
    expect(setTaskMode(C, INITIAL_PLAN, 'exercise', 'timeSaving')).toBe(INITIAL_PLAN)
  })
  it('壊れた保存データからは、使える選択だけを読む', () => {
    for (const bad of [null, undefined, 'x', 3, []]) expect(parsePlan(C, bad)).toEqual({})
    expect(parsePlan(C, { cleaning: 'skip', exercise: 'timeSaving', unknown: 'skip', toString: 'skip' })).toEqual({ cleaning: 'skip' })
  })
  it('見積もり: 時間、お金、体力', () => {
    expect(availableMinutes(C)).toBe(720)
    const s = summarizePlan(C, {})
    expect(s.days.map((d) => d.freeMinutes)).toEqual([240, 300, 420, 390, 540])
    expect(s.days[0]!.staminaUse).toBe(65)
    expect([s.costYen, s.remainingYen]).toEqual([14_000, 4_000])
    expect(summarizePlan(C, buyAll).remainingYen).toBe(-3_000)
    expect(summarizePlan(C, skipAll)).toMatchObject({ costYen: 0, freeMinutes: 3600 })
  })
  it('1日に収まらない予定は、超えた分を出す', () => {
    const long: GameConfig = { ...C, tasks: [{ ...C.tasks[0]!, self: { minutes: 721, costYen: 0, stamina: 0, spirit: 0 } }] }
    expect(summarizePlan(long, {}).days[0]).toMatchObject({ freeMinutes: 0, overrunMinutes: 1 })
  })
})

describe('予定の追加', () => {
  const day = '2026-12-30'
  const id = `declutter@${day}`
  it('選んだ日にだけ足され、時間・お金・満足度に反映される', () => {
    const plan = addTask(C, {}, 'movie', day)
    const s = summarizePlan(C, plan)
    expect(s.days.map((d) => d.tasks.length)).toEqual([4, 2, 2, 3, 2])
    expect(s.days[0]).toMatchObject({ freeMinutes: 60 })
    expect(s.costYen).toBe(16_000)
    expect(s.axisScores.hobby).toBeGreaterThan(summarizePlan(C, {}).axisScores.hobby)
  })
  it('同じ日に2つは足せず、別の日には足せる。知らない予定や日付は無視する', () => {
    const plan = addTask(C, {}, 'movie', day)
    expect(addTask(C, plan, 'movie', day)).toBe(plan)
    expect(Object.keys(addTask(C, plan, 'movie', '2027-01-02'))).toHaveLength(2)
    expect(addTask(C, plan, 'unknown', day)).toBe(plan)
    expect(addTask(C, plan, 'movie', '2027-01-04')).toBe(plan)
  })
  it('時間を買っても順番は変わらず、元に戻せる。外すと消える', () => {
    let plan = addTask(C, addTask(C, {}, 'declutter', day), 'movie', day)
    const order = Object.keys(plan)
    plan = setTaskMode(C, plan, id, 'timeSaving')
    expect(Object.keys(plan)).toEqual(order)
    expect(summarizePlan(C, plan).timeSavingTasks.map((t) => t.title)).toEqual(['断捨離する'])
    plan = setTaskMode(C, plan, id, 'self')
    expect(plan[id]).toBe('self')
    expect(Object.keys(setTaskMode(C, plan, id, 'skip'))).toEqual([`movie@${day}`])
  })
  it('当日の「予定通り」に出て、終えると消える', () => {
    const plan = { ...addTask(C, {}, 'nothing', day), cleaning: 'skip', shopping: 'skip', 'hobby-time': 'skip' } as Plan
    expect(find(at(), 'plan', plan)).toMatchObject({ title: '何もしない時間', minutes: 120 })
    const after = choose(C, plan, at(), `nothing@${day}`)
    expect(after.earned.rest).toBe(120)
    expect(remainingTasks(C, plan, after)).toEqual([])
  })
  it('保存して読み直しても同じ。壊れた値は捨てる', () => {
    const plan = setTaskMode(C, addTask(C, {}, 'declutter', day), id, 'timeSaving')
    expect(parsePlan(C, JSON.parse(JSON.stringify(plan)))).toEqual(plan)
    expect(parsePlan(C, { 'movie@2027-01-04': 'self', 'movie@': 'self', [`movie@${day}@x`]: 'self', [`none@${day}`]: 'self', cleaning: 'self' })).toEqual({})
    expect(tasksOf(C, {})).toHaveLength(12)
  })
  it('ひらがな・カタカナ・全角・言いかえで探せる', () => {
    const ids = (q: string) => searchTemplates(C.extraTasks, q).map((t) => t.id)
    expect(ids('  ')).toHaveLength(C.extraTasks.length)
    expect(ids('えいが')).toContain('movie')
    expect(ids('エイガ')).toContain('movie')
    expect(ids('ＤＩＹ')).toEqual(['craft'])
    expect(ids('筋トレ')).toEqual(['gym'])
    expect(ids('温泉　露天')).toEqual(['onsen'])
    expect(ids('宇宙旅行')).toEqual([])
  })
})

describe('1日の進み方', () => {
  it('8時に起き、朝の支度をして9時に始まる', () => {
    expect(at()).toMatchObject({ clock: 540, dayIndex: 0, stamina: 100, spirit: 70, phase: 'awake' })
  })
  it('昼間は、予定通り・好きなこと・予定外がそろう', () => {
    expect(choicesFor(C, {}, at()).map((c) => c.kind)).toEqual(['plan', 'rest', 'favorite', 'unplanned'])
  })
  it('選ぶと、表示された分だけ時計・ゲージ・お金が動く', () => {
    const before = at()
    const c = find(before, 'plan')!
    expect(c).toMatchObject({ id: 'cleaning', minutes: 240, stamina: -35, spirit: -20 })
    const after = choose(C, {}, before, 'cleaning')
    // 13時になったので、お昼ごはんの1時間と体力+10が自動で入る
    expect(after).toMatchObject({ clock: 540 + 240 + 60, stamina: 75, spirit: 50, spentYen: 0 })
    expect(after.log.map((l) => l.title)).toEqual(['朝ごはんと身支度', '大掃除', 'お昼ごはん'])
    expect(before.clock).toBe(540)
  })
  it('食事は、時刻ちょうどで入り、1日に1度だけ', () => {
    const plan: Plan = { cleaning: 'skip' }
    const s = choose(C, plan, at({ clock: 720 - 150 }), 'shopping')
    expect(s.clock).toBe(780)
    expect(s.log.filter((l) => l.title === 'お昼ごはん')).toHaveLength(1)
    const again = choose(C, plan, s, 'hobby-time')
    expect(again.clock).toBe(870)
    expect(again.log.filter((l) => l.title === 'お昼ごはん')).toHaveLength(1)
  })
  it('時間を買った予定は短く済み、やめた予定は出てこない', () => {
    expect(find(at(), 'plan', { cleaning: 'timeSaving' })).toMatchObject({ minutes: 30, costYen: 3000, title: '掃除代行に頼む' })
    expect(remainingTasks(C, { cleaning: 'skip' }, at()).map((t) => t.id)).toEqual(['shopping', 'hobby-time'])
  })
  it('年越しは21時から選べる', () => {
    const eve = at({ dayIndex: 1, clock: 1259 })
    const plan: Plan = { cooking: 'skip' }
    expect(find(eve, 'plan', plan)).toBeUndefined()
    expect(find({ ...eve, clock: 1260 }, 'plan', plan)?.id).toBe('countdown')
    expect(find({ ...eve, clock: 1440 }, 'plan', plan)).toBeUndefined()
  })
  it('寝るは21時から、夜更かしは23時から', () => {
    const kinds = (clock: number) => choicesFor(C, skipAll, at({ clock })).map((c) => c.kind)
    expect(kinds(1259)).not.toContain('sleep')
    expect(kinds(1260)).toContain('sleep')
    expect(kinds(1379)).not.toContain('late')
    expect(kinds(1380)).toEqual(['late', 'late', 'sleep'])
  })
  it('一度楽しんだ予定外は、もう出ない', () => {
    let s = at()
    const event = find(s, 'unplanned')!
    s = choose(C, {}, s, event.id)
    for (let step = 0; step < 40; step++) {
      const log = [...s.log, ...Array.from({ length: step }, () => s.log[0]!)]
      expect(choicesFor(C, {}, { ...s, log }).some((c) => c.id === event.id)).toBe(false)
    }
  })
  it('並んでいない行動や、知らない行動は無視する', () => {
    const s = at()
    expect(choose(C, {}, s, 'late-ramen')).toBe(s)
    expect(choose(C, {}, s, 'unknown')).toBe(s)
  })
})

describe('体力と精神力', () => {
  it('体力が30を切ると時間がかかり、30ちょうどではかからない', () => {
    expect(find(at({ stamina: 30, log: [] }), 'favorite')!.minutes % 15).toBe(0)
    const normal = find(at({ stamina: 30 }), 'favorite')!
    const tired = find(at({ stamina: 29 }), 'favorite')!
    expect(tired.id).toBe(normal.id)
    expect(tired.minutes).toBe(Math.ceil((normal.minutes * 1.25) / 5) * 5)
  })
  it('精神力が30を切ると、体力を1.5倍使う', () => {
    expect(find(at({ spirit: 30 }), 'plan')!.stamina).toBe(-35)
    expect(find(at({ spirit: 29 }), 'plan')!.stamina).toBe(Math.round(-35 * 1.5))
  })
  it('休む行動は、疲れていても変わらない', () => {
    expect(find(at({ stamina: 1, spirit: 1 }), 'rest')).toMatchObject({ minutes: find(at(), 'rest')!.minutes, blocked: null })
  })
  it('足りない行動は、理由を見せて選べなくする', () => {
    const weak = at({ stamina: 0, spirit: 100 })
    expect(find(weak, 'plan')!.blocked).toBe('体力が足りない')
    expect(choose(C, {}, weak, find(weak, 'plan')!.id)).toBe(weak)
    expect(find(at({ stamina: 100, spirit: 0 }), 'plan', { shopping: 'skip', 'hobby-time': 'skip' })!.blocked).toBe('精神力が足りない')
  })
  it('予定は、体力の足りるものを先に見せる', () => {
    expect(find(at({ stamina: 12 }), 'plan')!.id).toBe('hobby-time')
  })
})

describe('睡眠', () => {
  const night = (clock: number) => choose(C, skipAll, at({ clock, stamina: 20, spirit: 20 }), 'sleep')
  it('24時までに寝れば、しっかり回復して8時に起きる', () => {
    for (const clock of [1260, 1440])
      expect(night(clock).records[0]).toMatchObject({ after: { stamina: 85, spirit: 40 }, wakeAt: 480 })
  })
  it('夜更かしすると、回復が減り、朝が遅くなる', () => {
    expect(night(1560).records[0]).toMatchObject({ after: { stamina: 55, spirit: 28 }, wakeAt: 540 })
    const morning = wakeUp(C, night(1560))
    expect(morning).toMatchObject({ dayIndex: 1, stamina: 55, spirit: 28, clock: 600, phase: 'awake' })
  })
  it('27時を過ぎると寝落ちする', () => {
    const s = at({ clock: 1590 })
    const after = choose(C, skipAll, s, find(s, 'late', skipAll)!.id)
    expect(after.phase).toBe('asleep')
    expect(after.records[0]!.sleptAt).toBeGreaterThanOrEqual(1620)
  })
  it('終わらなかった予定を記録し、翌日には持ち越さない', () => {
    const slept = choose(C, {}, at({ clock: 1300 }), 'sleep')
    expect(slept.records[0]!.undone.map((t) => t.id)).toEqual(['cleaning', 'shopping', 'hobby-time'])
    expect(remainingTasks(C, {}, wakeUp(C, slept)).map((t) => t.id)).toEqual(['cooking', 'countdown'])
  })
  it('寝ている間は選べず、起きている間は朝を迎えられない', () => {
    expect(choicesFor(C, {}, night(1300))).toEqual([])
    expect(wakeUp(C, at())).toEqual(at())
  })
})

describe('5日間を通して', () => {
  it('どの種でも、いつも3〜4個出て、必ず1つは選べる', () => {
    for (let seed = 0; seed < 200; seed++) {
      let s = startLife(C, seed)
      for (let i = 0; i < 300; i++) {
        if (s.phase === 'asleep') {
          if (isLastDay(C, s)) break
          s = wakeUp(C, s)
        }
        const all = choicesFor(C, {}, s)
        expect(all.length).toBeGreaterThanOrEqual(3)
        expect(all.length).toBeLessThanOrEqual(4)
        expect(new Set(all.map((c) => c.id)).size).toBe(all.length)
        const open = all.filter((c) => !c.blocked)
        expect(open.length).toBeGreaterThan(0)
        s = choose(C, {}, s, open[(seed * 31 + i * 17) % open.length]!.id)
        for (const g of [s.stamina, s.spirit]) expect(g >= 0 && g <= 100).toBe(true)
      }
      expect(s.records).toHaveLength(5)
    }
    // 200回分を確かめるので、パソコンが混んでいると標準の5秒を超えることがある
  }, 30_000)
  it('同じ種と同じ選び方なら、同じ結果になる', () => {
    expect(wholeLife({}, 7)).toEqual(wholeLife({}, 7))
    expect(wholeLife({}, 7).log).not.toEqual(wholeLife({}, 8).log)
  })
  it('満足度は、実際に使った時間の割合。100で止まり、総合点は平均', () => {
    const earned = { rest: 800, hobby: 9999, achievement: 0, relationship: 330, health: 0 }
    const r = resultOf(C, at({ earned }))
    expect(r.axisScores).toEqual({ rest: 50, hobby: 100, achievement: 0, relationship: 50, health: 0 })
    expect(r.overallScore).toBe(40)
  })
  it('お金の使いすぎは、点数に影響しない', () => {
    const s = wholeLife(buyAll, 3)
    expect(resultOf(C, s).overallScore).toBe(resultOf(C, { ...s, spentYen: 999_999 }).overallScore)
  })
})

describe('講評', () => {
  const say = (plan: Plan, s: LifeState) => explainResult(summarizePlan(C, plan), resultOf(C, s)).join('\n')
  it('買った時間、予算超過を説明する', () => {
    expect(say({ cleaning: 'timeSaving' }, wholeLife({ cleaning: 'timeSaving' }, 1))).toContain('「大掃除」に¥3,000を足して、3時間30分を買いました。')
    expect(say({}, { ...wholeLife({}, 1), spentYen: 20_000 })).toContain('¥2,000の借金')
  })
  it('できなかった予定を、買ったことにしない', () => {
    const plan: Plan = { cleaning: 'timeSaving' }
    const text = say(plan, choose(C, plan, at({ clock: 1300 }), 'sleep'))
    expect(text).not.toContain('買いました')
    expect(text).toContain('予定のうち3個は、できませんでした')
  })
  it('次の案は、いちばん時間が空くもの。残りがなければ出さない', () => {
    expect(nextTimeSavingIdea(summarizePlan(C, {}))).toMatchObject({ task: { id: 'cleaning' }, minutes: 210 })
    expect(nextTimeSavingIdea(summarizePlan(C, buyAll))).toBeNull()
  })
})

describe('表記', () => {
  it('時間・時刻・増減・金額・日付', () => {
    expect([0, 30, 60, 210].map(formatMinutes)).toEqual(['0分', '30分', '1時間', '3時間30分'])
    expect([480, 1439, 1440, 1530].map(formatClock)).toEqual(['8:00', '23:59', '0:00', '1:30'])
    expect([5, 0, -5].map(formatDelta)).toEqual(['+5', '±0', '−5'])
    expect(formatYen(21000)).toBe('¥21,000')
    expect(formatDate('2027-01-03')).toBe('1/3')
  })
})
