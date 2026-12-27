import { describe, expect, it } from 'vitest'
import { GAME_CONFIG } from '../src/config/gameConfig'
import { AVATAR_PARTS, AVATAR_PRESETS } from '../src/domain/avatar'
import { explainResult } from '../src/domain/feedback'
import { AXIS_LABELS, formatDays, formatMinutes, formatProfile, GENDER_LABELS, KIND_LABELS } from '../src/domain/format'
import { autoToEnd, choicesFor, choose, resultOf, startLife, wakeUp, isLastDay } from '../src/domain/life'
import { withPeriod } from '../src/domain/period'
import { planComment } from '../src/domain/planComment'
import { summarizePlan } from '../src/domain/planSummary'
import { drawProfile, withProfile } from '../src/domain/profile'
import type { Plan } from '../src/domain/types'
import { EN, EN_KEYWORDS } from '../src/i18n/en'
import { translate } from '../src/i18n/translate'

const en = (text: string, context?: string) => translate('en', text, context)
const JAPANESE = /[\u3001-\u30ff\u3400-\u9fff\uff00-\uffef]/
const untranslated = (texts: Iterable<string>) => [...new Set(texts)].filter((text) => JAPANESE.test(en(text)))

describe('英語', () => {
  it('設定にある文は、すべて訳がある', () => {
    const texts: string[] = []
    const collect = (value: unknown, key = '') => {
      if (typeof value === 'string' && key !== 'keywords') texts.push(value)
      else if (typeof value === 'object' && value) for (const [k, v] of Object.entries(value)) collect(v, k)
    }
    collect(GAME_CONFIG)
    collect([AXIS_LABELS, GENDER_LABELS, KIND_LABELS, AVATAR_PARTS, AVATAR_PRESETS.map((p) => p.name)])
    expect(texts.length).toBeGreaterThan(300)
    expect(untranslated(texts)).toEqual([])
    expect(GAME_CONFIG.extraTasks.filter((t) => !EN_KEYWORDS[t.id])).toEqual([])
  })

  it('遊んでいる間に作られる文も、すべて訳せる', () => {
    const texts = new Set<string>()
    const full = { from: '2026-12-28', to: '2027-01-05' }
    const all = withPeriod(GAME_CONFIG, full)
    const buyAll: Plan = Object.fromEntries(all.tasks.filter((t) => t.timeSaving).map((t) => [t.id, 'timeSaving']))
    const skipAll: Plan = Object.fromEntries(all.tasks.map((t) => [t.id, 'skip']))
    const added: Plan = Object.fromEntries(all.extraTasks.map((t, i) => [`${t.id}@${all.days[i % 9]!.date}`, 'self']))
    const plans = [...all.presets.map((p) => p.plan), buyAll, skipAll, added]
    for (const period of [full, GAME_CONFIG.period.default, { from: '2026-12-31', to: '2026-12-31' }])
      for (const [n, plan] of plans.entries())
        for (const moneyYen of [0, 1_000_000]) {
          const profile = { ...drawProfile(GAME_CONFIG, n), moneyYen }
          const config = withProfile(withPeriod(GAME_CONFIG, period), profile)
          const summary = summarizePlan(config, plan)
          for (const days of [summary.days, ...summary.days.map((d) => [d])]) texts.add(planComment(config, days))
          texts.add(formatProfile(profile))
          texts.add(formatDays(config.days.length))
          let s = startLife(config, n)
          // いろいろな行動を順に選び、夜更かしや寝落ちまで通す
          for (let i = 0; i < 400; i++) {
            texts.add(s.message)
            if (s.phase === 'asleep') {
              if (isLastDay(config, s)) break
              s = wakeUp(config, s)
              continue
            }
            const options = choicesFor(config, plan, s)
            for (const c of options) for (const text of [c.title, c.line, c.blocked ?? '', formatMinutes(c.minutes)]) texts.add(text)
            const open = options.filter((c) => !c.blocked)
            s = choose(config, plan, s, open[(i + n) % open.length]!.id)
          }
          for (const end of [s, autoToEnd(config, plan, startLife(config, n))]) {
            for (const line of explainResult(summary, resultOf(config, end))) texts.add(line)
            for (const l of end.log) texts.add(l.title)
          }
        }
    expect(texts.size).toBeGreaterThan(150)
    expect(untranslated(texts)).toEqual([])
  })

  it('数や題名を入れ、並べた題名は1つずつ訳す', () => {
    expect(en('大掃除、おわり！')).toBe('Done: Year-end deep clean!')
    expect(en('家事も休息も、バランスよく入ってるね。')).toBe('A nice balance of chores and rest.')
    expect(en('「大掃除」「洗濯」に¥4,500を足して、5時間10分を買いました。')).toBe('You added ¥4,500 to “Year-end deep clean”, “Laundry” and bought 5h 10m.')
    expect(en('できなかった予定：大掃除、洗濯')).toBe('Not done: Year-end deep clean, Laundry')
    expect(en('大掃除、趣味の時間')).toBe('Year-end deep clean, Hobby time')
    expect([en('1日'), en('9日間'), en('5日間のプラン'), en('45分')]).toEqual(['1 day', '9 days', '5-day plan', '45 min'])
    expect([en('ふつう', '肌の色'), en('ふつう', '表情')]).toEqual(['Medium', 'Neutral'])
  })

  it('訳のない文はそのまま返し、日本語では何も変えない', () => {
    expect(en('知らない予定')).toBe('知らない予定')
    expect(translate('ja', '大掃除')).toBe('大掃除')
    for (const [key, text] of Object.entries(EN)) {
      expect(JAPANESE.test(text), key).toBe(false)
      // 訳にある番号は、元の文にもある
      for (const [hole] of text.matchAll(/\{\d/g)) expect(key, text).toMatch(new RegExp(`\\${hole}#?\\}`))
    }
  })
})
