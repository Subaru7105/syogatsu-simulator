import { useEffect, useMemo, useRef, useState } from 'react'
import { CharacterContext, TITLE_CHARACTER } from './character/look'
import { GAME_CONFIG } from './config/gameConfig'
import { autoDay, choose, isLastDay, resultOf, startLife, wakeUp } from './domain/life'
import { addTask, INITIAL_PLAN, isPreset, setTaskMode } from './domain/plan'
import { addRun, toPastRun } from './domain/history'
import { summarizePlan } from './domain/planSummary'
import { drawProfile, withProfile } from './domain/profile'
import type { LifeState, Plan } from './domain/types'
import { History } from './features/history/History'
import { Landing } from './features/landing/Landing'
import { Life } from './features/life/Life'
import { Planner } from './features/planner/Planner'
import { Result } from './features/result/Result'
import { loadRuns, saveRuns } from './state/historyStorage'
import { loadPlan, loadStyle, savePlan, saveStyle } from './state/planStorage'

type Screen = 'landing' | 'planner' | 'life' | 'result' | 'history'

const newSeed = () => Math.floor(Math.random() * 2 ** 31)

export function App() {
  const [screen, setScreen] = useState<Screen>('landing')
  const [plan, setPlan] = useState(loadPlan)
  /** 過ごし方を選ぶ前に、こまかく決めてあった予定。いつでも戻せるように取っておく */
  const [ownPlan, setOwnPlan] = useState<Plan | null>(null)
  const [style, setStyle] = useState(loadStyle)
  const [runs, setRuns] = useState(loadRuns)
  /** 記録の画面を閉じたときに、戻る先 */
  const [historyFrom, setHistoryFrom] = useState<'landing' | 'result'>('landing')
  const [life, setLife] = useState<LifeState | null>(null)
  const [profile, setProfile] = useState(() => drawProfile(GAME_CONFIG, newSeed()))
  const config = useMemo(() => withProfile(GAME_CONFIG, profile), [profile])
  const summary = useMemo(() => summarizePlan(config, plan), [config, plan])
  const main = useRef<HTMLElement>(null)
  // 画面と日が変わったら先頭へ戻し、読み上げの位置も見出しへ移す
  const page = `${screen}-${life?.dayIndex}-${life?.phase}`
  const shown = useRef(page)

  useEffect(() => savePlan(plan), [plan])
  useEffect(() => saveStyle(style), [style])
  useEffect(() => saveRuns(runs), [runs])
  useEffect(() => {
    if (shown.current === page) return
    shown.current = page
    window.scrollTo(0, 0)
    main.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
  }, [page])

  const step = (next: (state: LifeState) => LifeState) => setLife((state) => state && next(state))
  const begin = () => {
    setLife(startLife(config, newSeed()))
    setScreen('life')
  }
  const replacePlan = (next: Plan) => {
    if (!isPreset(config, plan)) setOwnPlan(plan)
    setPlan(next)
  }
  const finish = (state: LifeState) => {
    const run = toPastRun(config, profile, state, Date.now())
    setRuns((all) => addRun(all, run))
    setScreen('result')
  }
  const openHistory = (from: 'landing' | 'result') => {
    setHistoryFrom(from)
    setScreen('history')
  }
  const drawRandom = () => drawProfile(GAME_CONFIG, newSeed())
  const meetSomeone = () => {
    setProfile(drawRandom())
    setScreen('planner')
  }

  return (
    <main ref={main}>
      <CharacterContext value={screen === 'landing' ? TITLE_CHARACTER : profile.character}>
        {screen === 'landing' && <Landing days={config.days} onStart={meetSomeone} onHistory={runs.length > 0 ? () => openHistory('landing') : null} />}
        {screen === 'history' && (
          <History
            runs={runs}
            backLabel={historyFrom === 'result' ? '結果へ戻る' : 'タイトルへ戻る'}
            onBack={() => setScreen(historyFrom)}
          />
        )}
        {screen === 'planner' && (
          <Planner
            config={config}
            profile={profile}
            plan={plan}
            ownPlan={isPreset(config, plan) ? ownPlan : plan}
            style={style}
            summary={summary}
            drawRandom={drawRandom}
            onProfile={setProfile}
            onStyle={setStyle}
            onReplace={replacePlan}
            onAdd={(id, day) => setPlan((p) => addTask(config, p, id, day))}
            onChange={(id, mode) => setPlan((p) => setTaskMode(config, p, id, mode))}
            onRun={begin}
          />
        )}
        {screen === 'life' && life && (
          <Life
            config={config}
            plan={plan}
            state={life}
            onChoose={(id) => step((s) => choose(config, plan, s, id))}
            onAuto={() => step((s) => autoDay(config, plan, s))}
            onNext={() => (isLastDay(config, life) ? finish(life) : step((s) => wakeUp(config, s)))}
          />
        )}
        {screen === 'result' && life && (
          <Result
            profile={profile}
            summary={summary}
            result={resultOf(config, life)}
            log={life.log}
            onRetry={() => {
              // 「1つ変える」には、予定が1つずつ見えている必要がある
              setStyle('detail')
              setScreen('planner')
            }}
            onNewPerson={meetSomeone}
            onHistory={() => openHistory('result')}
            onTitle={() => setScreen('landing')}
            onReset={() => {
              replacePlan(INITIAL_PLAN)
              setScreen('planner')
            }}
          />
        )}
      </CharacterContext>
    </main>
  )
}
