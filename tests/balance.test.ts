import { describe, expect, it } from 'vitest'
import { GAME_CONFIG } from '../src/config/gameConfig'
import { autoChoice, choicesFor, choose, isLastDay, resultOf, startLife, wakeUp } from '../src/domain/life'
import { withPeriod } from '../src/domain/period'
import type { Choice, LifeState, Plan } from '../src/domain/types'

/** 初めの期間(12/30〜1/3)の設定 */
const C = withPeriod(GAME_CONFIG, GAME_CONFIG.period.default)

type Player = (open: Choice[], s: LifeState, plan: Plan) => Choice
const by = (open: Choice[], ...kinds: string[]) => kinds.map((k) => open.find((c) => c.kind === k)).find(Boolean)

/** 遊び方の違うプレイヤー。それぞれ60回遊ばせて中央値を見る */
const PLAYERS: Record<string, Player> = {
  おまかせ: (_, s, plan) => autoChoice(C, plan, s),
  予定外が好き: (open, s, plan) => (s.stamina < 30 ? by(open, 'rest') : by(open, 'unplanned', 'plan')) ?? autoChoice(C, plan, s),
  休むだけ: (open) => by(open, 'sleep', 'rest')!,
  // 毎晩、寝落ちするまで起きている
  夜更かし: (open, s, plan) => by(open, 'late') ?? (by(open, 'sleep') ? by(open, 'favorite', 'rest', 'sleep')! : autoChoice(C, plan, s)),
}

function play(player: Player, plan: Plan, seed: number) {
  let s = startLife(C, seed)
  let taps = 0
  for (;;) {
    while (s.phase === 'awake') {
      const open = choicesFor(C, plan, s).filter((c) => !c.blocked)
      s = choose(C, plan, s, player(open, s, plan).id)
      if (++taps > 200) throw new Error('終わらない')
    }
    if (isLastDay(C, s)) return { ...resultOf(C, s), taps }
    s = wakeUp(C, s)
  }
}
const median = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)]!
const runs = (name: string, plan: Plan) => Array.from({ length: 60 }, (_, i) => play(PLAYERS[name]!, plan, i * 7919 + 1))
const score = (name: string, plan: Plan) => median(runs(name, plan).map((r) => r.overallScore))

const PLANS: Record<string, Plan> = {
  初期: {},
  大掃除だけ買う: { cleaning: 'timeSaving' },
  全部買う: { cleaning: 'timeSaving', shopping: 'timeSaving', cooking: 'timeSaving', laundry: 'timeSaving' },
}

describe('自動プレイで見るバランス', () => {
  // 数値を変えたら `REPORT=1 npm test` で一覧を見る
  it.runIf(process.env.REPORT)('一覧', () => {
    for (const n of Object.keys(PLAYERS))
      for (const [p, plan] of Object.entries(PLANS)) {
        const r = runs(n, plan)
        const m = (f: (x: (typeof r)[number]) => number) => median(r.map(f))
        process.stderr.write([n, p, '点', m((x) => x.overallScore), 'min', Math.min(...r.map((x) => x.overallScore)), 'max', Math.max(...r.map((x) => x.overallScore)),
          'タップ', m((x) => x.taps), '未達', m((x) => x.undone.length), '残金', m((x) => x.remainingYen),
          '軸', Object.values(r[0]!.axisScores).map(Math.round).join('/'), '寝る前', r[0]!.records.map((d) => `${d.before.stamina}:${d.before.spirit}`).join(' ')].join(' ') + '\n')
      }
  })
  it('時間を買うと、浮いた時間を使えるので点が上がる', () => {
    expect(score('おまかせ', PLANS['全部買う']!)).toBeGreaterThan(score('おまかせ', {}))
    expect(score('予定外が好き', PLANS['全部買う']!)).toBeGreaterThan(score('予定外が好き', {}))
  })
  it('休むだけより、いろいろやるほうが高く、満点には簡単に届かない', () => {
    expect(score('休むだけ', {})).toBeLessThan(40)
    expect(score('おまかせ', {})).toBeGreaterThan(60)
    expect(score('おまかせ', PLANS['全部買う']!)).toBeLessThan(98)
  })
  it('毎晩の夜更かしは、早く寝るより得にならない', () => {
    expect(score('夜更かし', {})).toBeLessThanOrEqual(score('おまかせ', {}))
  })
  it('どの遊び方でも、選択は1日8回ほどまでに収まる', () => {
    for (const name of Object.keys(PLAYERS)) expect(median(runs(name, {}).map((r) => r.taps))).toBeLessThanOrEqual(50)
  })
})
