import { useEffect, useMemo, useRef, useState } from 'react'
import { GAME_CONFIG } from './config/gameConfig'
import { autoDay, choose, isLastDay, resultOf, startLife, wakeUp } from './domain/life'
import { addTask, INITIAL_PLAN, setTaskMode } from './domain/plan'
import { summarizePlan } from './domain/planSummary'
import type { LifeState } from './domain/types'
import { Landing } from './features/landing/Landing'
import { Life } from './features/life/Life'
import { Planner } from './features/planner/Planner'
import { Result } from './features/result/Result'
import { loadPlan, savePlan } from './state/planStorage'

type Screen = 'landing' | 'planner' | 'life' | 'result'

export function App() {
  const [screen, setScreen] = useState<Screen>('landing')
  const [plan, setPlan] = useState(loadPlan)
  const [life, setLife] = useState<LifeState | null>(null)
  const summary = useMemo(() => summarizePlan(GAME_CONFIG, plan), [plan])
  const main = useRef<HTMLElement>(null)
  // 画面と日が変わったら先頭へ戻し、読み上げの位置も見出しへ移す
  const page = `${screen}-${life?.dayIndex}-${life?.phase}`
  const shown = useRef(page)

  useEffect(() => savePlan(plan), [plan])
  useEffect(() => {
    if (shown.current === page) return
    shown.current = page
    window.scrollTo(0, 0)
    main.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
  }, [page])

  const step = (next: (state: LifeState) => LifeState) => setLife((state) => state && next(state))
  const begin = () => {
    setLife(startLife(GAME_CONFIG, Math.floor(Math.random() * 2 ** 31)))
    setScreen('life')
  }

  return (
    <main ref={main}>
      {screen === 'landing' && <Landing days={GAME_CONFIG.days} onStart={() => setScreen('planner')} />}
      {screen === 'planner' && (
        <Planner
          config={GAME_CONFIG}
          plan={plan}
          summary={summary}
          onAdd={(id, day) => setPlan((p) => addTask(GAME_CONFIG, p, id, day))}
          onChange={(id, mode) => setPlan((p) => setTaskMode(GAME_CONFIG, p, id, mode))}
          onReset={() => setPlan(INITIAL_PLAN)}
          onRun={begin}
        />
      )}
      {screen === 'life' && life && (
        <Life
          config={GAME_CONFIG}
          plan={plan}
          state={life}
          onChoose={(id) => step((s) => choose(GAME_CONFIG, plan, s, id))}
          onAuto={() => step((s) => autoDay(GAME_CONFIG, plan, s))}
          onNext={() => (isLastDay(GAME_CONFIG, life) ? setScreen('result') : step((s) => wakeUp(GAME_CONFIG, s)))}
        />
      )}
      {screen === 'result' && life && (
        <Result
          summary={summary}
          result={resultOf(GAME_CONFIG, life)}
          onRetry={() => setScreen('planner')}
          onReset={() => {
            setPlan(INITIAL_PLAN)
            setScreen('planner')
          }}
        />
      )}
    </main>
  )
}
