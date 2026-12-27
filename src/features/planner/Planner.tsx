import { useEffect, useRef, useState } from 'react'
import { Guide } from '../../character/Character'
import { formatDate, formatDays, formatMinutes, formatProfile, formatYen } from '../../domain/format'
import type { DayPlan, GameConfig, Period, Plan, PlanSummary, Profile, TaskMode } from '../../domain/types'
import { INITIAL_PLAN } from '../../domain/plan'
import { planComment } from '../../domain/planComment'
import { useT } from '../../i18n/LanguageContext'
import type { PlanStyle } from '../../state/planStorage'
import { AddTaskDialog } from './AddTaskDialog'
import { DayTabs } from './DayTabs'
import { PeriodPicker } from './PeriodPicker'
import { PlanTotals } from './PlanTotals'
import { ProfileDialog } from './ProfileDialog'
import { RoughPlan } from './RoughPlan'
import { TaskCard } from './TaskCard'
import './planner.css'

interface Props {
  config: GameConfig
  profile: Profile
  period: Period
  plan: Plan
  /** こまかく決めた予定。なければnull */
  ownPlan: Plan | null
  style: PlanStyle
  summary: PlanSummary
  onChange: (taskId: string, mode: TaskMode) => void
  onAdd: (templateId: string, day: string) => void
  drawRandom: () => Profile
  onProfile: (profile: Profile) => void
  onPeriod: (period: Period) => void
  onStyle: (style: PlanStyle) => void
  onReplace: (plan: Plan) => void
  onRun: () => void
  onTitle: () => void
}

/** 「ざっくり」では休み全体、「こまかく」では見ている日の予定について話す */
function guideFor(config: GameConfig, summary: PlanSummary, days: DayPlan[]): string {
  if (summary.remainingYen < 0) return `${formatYen(-summary.remainingYen)}の借金になるね。精神力が下がるよ。`
  return planComment(config, days)
}

export function Planner({ config, profile, period, plan, ownPlan, style, summary, drawRandom, onProfile, onPeriod, onStyle, onReplace, onChange, onAdd, onRun, onTitle }: Props) {
  const tr = useT()
  const root = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [date, setDate] = useState(period.from)
  // 期間を変えて見ていた日がなくなったら、初日を見せる
  const selected = Math.max(0, summary.days.findIndex((d) => d.date === date))
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(false)
  const day = summary.days[selected]!
  /** 足した・外した・閉じたあとに、フォーカスを移す先 */
  const focusNext = useRef<string | null>(null)

  useEffect(() => {
    if (!focusNext.current || adding || editing) return
    const target = root.current?.querySelector<HTMLElement>(focusNext.current)
    focusNext.current = null
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'nearest' })
  })

  // 下のほうまで見ていたら、次の日は先頭から見せる
  const shownDay = useRef(selected)
  useEffect(() => {
    if (shownDay.current === selected) return
    shownDay.current = selected
    if (panel.current && panel.current.getBoundingClientRect().top < 0) panel.current.scrollIntoView({ block: 'start' })
  }, [selected])

  const line = tr(guideFor(config, summary, style === 'rough' ? summary.days : [day]))
  const changed = Object.keys(plan).length > 0
  return (
    <div className="planner" ref={root}>
      <header className="planner-head">
        <div>
          <h1 tabIndex={-1}>{tr(`${formatDays(summary.days.length)}のプラン`)}</h1>
          <button type="button" className="planner-profile num" onClick={() => setEditing(true)}>
            <span>{tr(formatProfile(profile))}</span> <u>{tr('変更')}</u>
          </button>
        </div>
        <div className="style-switch" role="group" aria-label={tr('計画の決め方')}>
          <button type="button" aria-pressed={style === 'rough'} onClick={() => onStyle('rough')}>
            {tr('ざっくり')}
          </button>
          <button type="button" aria-pressed={style === 'detail'} onClick={() => onStyle('detail')}>
            {tr('こまかく')}
          </button>
        </div>
      </header>
      <PeriodPicker period={period} onChange={onPeriod} />

      {style === 'rough' ? (
        <div className="rough">
          <Guide>{line}</Guide>
          <RoughPlan config={config} plan={plan} ownPlan={ownPlan} summary={summary} onReplace={onReplace} />
        </div>
      ) : (
        <>
          <DayTabs days={summary.days} selected={selected} onSelect={(index) => setDate(summary.days[index]!.date)} />

          <div className="day-panel" id="day-panel" role="tabpanel" aria-labelledby={`tab-${day.date}`} ref={panel}>
            <Guide>{line}</Guide>
            <Day
              key={day.date}
              day={day}
              config={config}
              onChange={(id, mode) => {
                if (mode === 'skip' && day.tasks.some((t) => t.task.id === id && t.task.added)) focusNext.current = '[data-add]'
                onChange(id, mode)
              }}
              onAdd={() => setAdding(true)}
            />
            {changed && (
              <button type="button" className="text-button" onClick={() => onReplace(INITIAL_PLAN)}>
                {tr('初期プランに戻す')}
              </button>
            )}
          </div>
        </>
      )}

      {editing && (
        <ProfileDialog
          config={config}
          profile={profile}
          drawRandom={drawRandom}
          onSave={(next) => {
            focusNext.current = '.planner-profile'
            onProfile(next)
            setEditing(false)
          }}
          onClose={() => {
            focusNext.current = '.planner-profile'
            setEditing(false)
          }}
        />
      )}

      {adding && (
        <AddTaskDialog
          day={day}
          plan={plan}
          templates={config.extraTasks}
          onAdd={(id) => {
            focusNext.current = `[data-task="${id}@${day.date}"]`
            onAdd(id, day.date)
            setAdding(false)
          }}
          onClose={() => {
            focusNext.current = '[data-add]'
            setAdding(false)
          }}
        />
      )}

      <button type="button" className="text-button planner-title" onClick={onTitle}>
        {tr('タイトルへ戻る')}
      </button>
      <PlanTotals config={config} summary={summary} onRun={onRun} />
    </div>
  )
}

interface DayProps {
  day: DayPlan
  config: GameConfig
  onChange: Props['onChange']
  onAdd: () => void
}

function Day({ day, config, onChange, onAdd }: DayProps) {
  const tr = useT()
  const routineMinutes = config.life.routines.reduce((sum, r) => sum + r.minutes, 0)
  const spans = [
    { kind: 'routine', label: '食事・身支度', minutes: routineMinutes },
    { kind: 'task', label: '予定', minutes: day.taskMinutes },
    { kind: 'free', label: '自由時間', minutes: day.freeMinutes },
  ].filter((s) => s.minutes > 0)
  return (
    <section className="day" aria-labelledby={`day-${day.date}`}>
      <div className="day-head">
        <h2 id={`day-${day.date}`}>{tr(day.title)}</h2>
        <p className="num">
          {tr('予定で使う体力')} <b>{day.staminaUse}</b>
        </p>
      </div>
      {/* 長さはおよその割合。短い時間でも、文字が入る幅は残す */}
      <dl className="day-time num" aria-label={tr('1日の時間の使い方')}>
        {spans.map((s) => (
          <div key={s.kind} className={`is-${s.kind}`} style={{ flexGrow: s.minutes }}>
            <dt>{tr(s.label)}</dt>
            <dd>{tr(formatMinutes(s.minutes))}</dd>
          </div>
        ))}
      </dl>
      {day.overrunMinutes > 0 && (
        <p className="day-overrun">{tr(`予定が${formatMinutes(day.overrunMinutes)}、1日に収まっていません`)}</p>
      )}
      <ul>
        {day.tasks.map((planned) => (
          <TaskCard key={planned.task.id} planned={planned} onChange={(mode) => onChange(planned.task.id, mode)} />
        ))}
      </ul>
      <button type="button" className="add-task" data-add aria-label={tr(`${formatDate(day.date)}に予定を追加`)} onClick={onAdd}>
        ＋
      </button>
    </section>
  )
}
