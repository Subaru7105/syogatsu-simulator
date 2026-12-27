import { useEffect, useRef, useState } from 'react'
import { Guide, type Expression } from '../../character/Character'
import { formatDate, formatMinutes } from '../../domain/format'
import { availableMinutes } from '../../domain/planSummary'
import type { DayPlan, GameConfig, Plan, PlanSummary, TaskMode } from '../../domain/types'
import { AddTaskDialog } from './AddTaskDialog'
import { PlanTotals } from './PlanTotals'
import { TaskCard } from './TaskCard'
import './planner.css'

interface Props {
  config: GameConfig
  plan: Plan
  summary: PlanSummary
  onChange: (taskId: string, mode: TaskMode) => void
  onAdd: (templateId: string, day: string) => void
  onReset: () => void
  onRun: () => void
}

function guideFor(summary: PlanSummary): [Expression, string] {
  if (summary.remainingYen < 0) return ['surprised', '予算は超えてるね。でも、このまま試してもいいよ。']
  if (summary.timeSavingTasks.length > 0) return ['smile', '空いた時間は、ぜんぶ自分のものだよ。']
  if (summary.skippedTasks.length > 0) return ['neutral', 'うん。やらないって決めるのも、いいと思う。']
  return ['thinking', 'これ、誰かにお願いしてもいいんじゃない？']
}

export function Planner({ config, plan, summary, onChange, onAdd, onReset, onRun }: Props) {
  const board = useRef<HTMLDivElement>(null)
  const [addingTo, setAddingTo] = useState<string | null>(null)
  const addingDay = summary.days.find((d) => d.date === addingTo)
  /** 足した・外した・閉じたあとに、フォーカスを移す先 */
  const focusNext = useRef<string | null>(null)

  useEffect(() => {
    if (!focusNext.current || addingTo) return
    const target = board.current?.querySelector<HTMLElement>(focusNext.current)
    focusNext.current = null
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'nearest' })
  })

  const [expression, line] = guideFor(summary)
  const changed = Object.keys(plan).length > 0
  return (
    <div className="planner">
      <header className="planner-head">
        <div>
          <h1 tabIndex={-1}>5日間のプラン</h1>
          <p>このままでも始められます。当日の気分で変えても大丈夫。</p>
          {changed && (
            <button type="button" className="text-button" onClick={onReset}>
              初期プランに戻す
            </button>
          )}
        </div>
        <Guide expression={expression}>{line}</Guide>
      </header>

      <div className="board" ref={board}>
        {summary.days.map((day) => (
          <Day
            key={day.date}
            day={day}
            config={config}
            onChange={(id, mode) => {
              if (mode === 'skip' && day.tasks.some((t) => t.task.id === id && t.task.added)) focusNext.current = `[data-add="${day.date}"]`
              onChange(id, mode)
            }}
            onAdd={() => setAddingTo(day.date)}
          />
        ))}
      </div>

      {addingDay && (
        <AddTaskDialog
          day={addingDay}
          plan={plan}
          templates={config.extraTasks}
          onAdd={(id) => {
            focusNext.current = `[data-task="${id}@${addingDay.date}"]`
            onAdd(id, addingDay.date)
            setAddingTo(null)
          }}
          onClose={() => {
            focusNext.current = `[data-add="${addingDay.date}"]`
            setAddingTo(null)
          }}
        />
      )}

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
  const routineMinutes = config.life.routines.reduce((sum, r) => sum + r.minutes, 0)
  const total = routineMinutes + Math.max(availableMinutes(config), day.taskMinutes)
  const width = (minutes: number) => ({ width: `${(minutes / total) * 100}%` })
  return (
    <section className="day" aria-labelledby={`day-${day.date}`}>
      <h2 id={`day-${day.date}`}>
        <b>{formatDate(day.date)}</b>
        <span>{day.title}</span>
      </h2>
      <div className="day-time" aria-hidden="true">
        <span className="is-routine" style={width(routineMinutes)} />
        <span className="is-task" style={width(day.taskMinutes)} />
        <span className="is-free" style={width(day.freeMinutes)} />
      </div>
      <dl className="day-stats num">
        <div>
          <dt>自由時間</dt>
          <dd>{formatMinutes(day.freeMinutes)}</dd>
        </div>
        <div>
          <dt>予定で使う体力</dt>
          <dd>{day.staminaUse}</dd>
        </div>
      </dl>
      {day.overrunMinutes > 0 && (
        <p className="day-overrun">予定が{formatMinutes(day.overrunMinutes)}、1日に収まっていません</p>
      )}
      <ul>
        {day.tasks.map((planned) => (
          <TaskCard key={planned.task.id} planned={planned} onChange={(mode) => onChange(planned.task.id, mode)} />
        ))}
      </ul>
      <button type="button" className="add-task" data-add={day.date} aria-label={`${formatDate(day.date)}に予定を追加`} onClick={onAdd}>
        ＋
      </button>
      <p className="day-routine">ほかに食事や身支度で{formatMinutes(routineMinutes)}</p>
    </section>
  )
}
