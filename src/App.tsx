import { useEffect, useMemo, useRef, useState } from 'react'
import { CharacterContext } from './character/look'
import { GAME_CONFIG } from './config/gameConfig'
import { autoDay, autoToEnd, choose, isLastDay, resultOf, startLife, wakeUp } from './domain/life'
import { addTask, INITIAL_PLAN, isPreset, isSamePlan, setTaskMode } from './domain/plan'
import { addRun, toPastRun } from './domain/history'
import { summarizePlan } from './domain/planSummary'
import { withPeriod } from './domain/period'
import { drawProfile, withProfile } from './domain/profile'
import type { LifeState, Plan, SavedRun } from './domain/types'
import { LanguageContext } from './i18n/LanguageContext'
import { translate, type Lang } from './i18n/translate'
import { History } from './features/history/History'
import { Landing } from './features/landing/Landing'
import { Life } from './features/life/Life'
import { Planner } from './features/planner/Planner'
import { Result } from './features/result/Result'
import { loadRuns, saveRuns } from './state/historyStorage'
import { loadLang, saveLang } from './state/languageStorage'
import { loadPeriod, loadPlan, loadStyle, savePeriod, savePlan, saveStyle } from './state/planStorage'
import { loadSavedRun, storeSavedRun } from './state/savedRunStorage'

type Screen = 'landing' | 'planner' | 'life' | 'result' | 'history'

const newSeed = () => Math.floor(Math.random() * 2 ** 31)

export function App() {
  const [lang, setLang] = useState(loadLang)
  const [screen, setScreen] = useState<Screen>('landing')
  const [plan, setPlan] = useState(loadPlan)
  /** 過ごし方を選ぶ前に、こまかく決めてあった予定。いつでも戻せるように取っておく */
  const [ownPlan, setOwnPlan] = useState<Plan | null>(null)
  const [period, setPeriod] = useState(loadPeriod)
  const [style, setStyle] = useState(loadStyle)
  const [runs, setRuns] = useState(loadRuns)
  /** 記録の画面を閉じたときに、戻る先 */
  const [historyFrom, setHistoryFrom] = useState<'landing' | 'result'>('landing')
  const [life, setLife] = useState<LifeState | null>(null)
  /** 中断している1回分。暮らしている間は空にする */
  const [paused, setPaused] = useState<SavedRun | null>(loadSavedRun)
  /** 計画の途中でタイトルへ戻ったか。次も、同じ人の計画から続ける */
  const [planning, setPlanning] = useState(false)
  const [profile, setProfile] = useState(() => drawProfile(GAME_CONFIG, newSeed()))
  const config = useMemo(() => withProfile(withPeriod(GAME_CONFIG, period), profile), [period, profile])
  const summary = useMemo(() => summarizePlan(config, plan), [config, plan])
  const main = useRef<HTMLElement>(null)
  // 画面と日が変わったら先頭へ戻し、読み上げの位置も見出しへ移す
  const page = `${screen}-${life?.dayIndex}-${life?.phase}`
  const shown = useRef(page)

  useEffect(() => {
    document.documentElement.lang = lang
    document.title = translate(lang, '正月休み、どう使う？')
  }, [lang])
  useEffect(() => savePlan(plan), [plan])
  useEffect(() => savePeriod(period), [period])
  useEffect(() => saveStyle(style), [style])
  useEffect(() => saveRuns(runs), [runs])
  // 暮らしている間も毎回残し、ブラウザを閉じても続きから遊べるようにする
  useEffect(() => storeSavedRun(screen === 'life' && life ? { profile, period, plan, life } : paused), [screen, profile, period, plan, life, paused])
  useEffect(() => {
    if (shown.current === page) return
    shown.current = page
    window.scrollTo(0, 0)
    main.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
  }, [page])

  const step = (next: (state: LifeState) => LifeState) => setLife((state) => state && next(state))
  const begin = () => {
    setPaused(null)
    setPlanning(false)
    setLife(startLife(config, newSeed()))
    setScreen('life')
  }
  const leave = (keep: boolean) => {
    setPaused(keep && life ? { profile, period, plan, life } : null)
    setScreen('landing')
  }
  const resume = (run: SavedRun) => {
    setPaused(null)
    setProfile(run.profile)
    setPeriod(run.period)
    if (!isSamePlan(run.plan, plan)) replacePlan(run.plan)
    setLife(run.life)
    setScreen('life')
  }
  const replacePlan = (next: Plan) => {
    if (!isPreset(config, plan)) setOwnPlan(plan)
    setPlan(next)
  }
  const finish = (state: LifeState) => {
    setLife(state)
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
  const backToTitle = () => {
    setPlanning(screen === 'planner')
    setScreen('landing')
  }

  // スマホの「戻る」で、ゲームの外へ出てしまわないようにする。タイトル以外では履歴を1つ足しておく
  useEffect(() => {
    if (screen !== 'landing' && !history.state?.playing) history.pushState({ playing: true }, '')
    else if (screen === 'landing' && history.state?.playing) history.replaceState(null, '')
  }, [screen])
  useEffect(() => {
    const onBack = () => {
      if (history.state?.playing || screen === 'landing') return
      if (screen === 'life') leave(true)
      else if (screen === 'history' && historyFrom === 'result') {
        // 記録を閉じて、結果に戻るだけなので、次の「戻る」の分を足し直す
        history.pushState({ playing: true }, '')
        setScreen('result')
      } else backToTitle()
    }
    addEventListener('popstate', onBack)
    return () => removeEventListener('popstate', onBack)
  })

  const language = useMemo(
    () => ({
      lang,
      setLang: (next: Lang) => {
        saveLang(next)
        setLang(next)
      },
    }),
    [lang],
  )

  return (
    <main ref={main}>
      <LanguageContext value={language}>
        <CharacterContext value={profile.character}>
          {screen === 'landing' && (
            <Landing
              days={config.days}
              paused={paused?.life ?? null}
              onResume={() => paused && resume(paused)}
              onStart={planning ? () => setScreen('planner') : meetSomeone}
              onHistory={runs.length > 0 ? () => openHistory('landing') : null}
            />
          )}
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
              period={period}
              plan={plan}
              ownPlan={isPreset(config, plan) ? ownPlan : plan}
              style={style}
              summary={summary}
              drawRandom={drawRandom}
              onProfile={setProfile}
              onPeriod={setPeriod}
              onStyle={setStyle}
              onReplace={replacePlan}
              onAdd={(id, day) => setPlan((p) => addTask(config, p, id, day))}
              onChange={(id, mode) => setPlan((p) => setTaskMode(config, p, id, mode))}
              onRun={begin}
              onTitle={backToTitle}
            />
          )}
          {screen === 'life' && life && (
            <Life
              config={config}
              plan={plan}
              state={life}
              onChoose={(id) => step((s) => choose(config, plan, s, id))}
              onAuto={() => step((s) => autoDay(config, plan, s))}
              onAutoToEnd={() => finish(autoToEnd(config, plan, life))}
              onPause={() => leave(true)}
              onQuit={() => leave(false)}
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
              onTitle={backToTitle}
              onReset={() => {
                replacePlan(INITIAL_PLAN)
                setScreen('planner')
              }}
            />
          )}
        </CharacterContext>
      </LanguageContext>
    </main>
  )
}
