import { useEffect, useRef } from 'react'
import { AXIS_LABELS, formatClock, formatDelta, formatMinutes, formatYen } from '../../domain/format'
import { useT } from '../../i18n/LanguageContext'
import type { ActionCost, Axis, PlannedTask, TaskMode } from '../../domain/types'

export function TaskCard({ planned, onChange }: { planned: PlannedTask; onChange: (mode: TaskMode) => void }) {
  const tr = useT()
  const describe = (o: ActionCost) => [formatMinutes(o.minutes), formatYen(o.costYen), `体力${formatDelta(o.stamina)}`].map((s) => tr(s)).join(tr('・'))
  const { task, mode, used } = planned
  const title = tr(task.title)
  const card = useRef<HTMLLIElement>(null)
  const lastMode = useRef(mode)
  const tapped = useRef(false)

  // 押したボタンは消えるので、フォーカスをこのカードの中に残す
  useEffect(() => {
    if (lastMode.current === mode) return
    lastMode.current = mode
    if (!tapped.current) return
    tapped.current = false
    card.current?.querySelector<HTMLElement>(mode === 'self' ? 'button' : '.undo')?.focus({ preventScroll: true })
  }, [mode])

  const change = (next: TaskMode) => {
    tapped.current = true
    onChange(next)
  }

  return (
    <li ref={card} className={`task is-${mode}`} data-task={task.id} tabIndex={-1}>
      <h3>{title}</h3>
      {mode === 'self' && <p className="task-note">{tr(task.description)}</p>}
      {mode === 'timeSaving' && <p className="task-state">{task.timeSaving && tr(task.timeSaving.label)}</p>}
      {mode === 'skip' && <p className="task-state">{tr('今回はやらない')}{task.skip && tr(`（${task.skip.note}）`)}</p>}

      {mode !== 'self' && (
        <p className="task-cost num">
          <span className="visually-hidden">{tr('変更前')}</span>
          <s>{describe(task.self)}</s>
        </p>
      )}
      {mode !== 'skip' && (
        <p className="task-cost num">
          {describe(used)}
          {task.from !== undefined && tr('・') + tr(`${formatClock(task.from)}から`)}
          {(Object.keys(task.categoryEffects) as Axis[]).map((axis) => (
            <span key={axis} className="task-effect">
              {tr(`${AXIS_LABELS[axis]} +${task.categoryEffects[axis]}分`)}
            </span>
          ))}
        </p>
      )}

      <div className="task-actions">
        {task.timeSaving && mode !== 'timeSaving' && (
          <button
            type="button"
            className="buy"
            aria-label={tr(`${task.title}の時間を買う。${task.timeSaving.label}、${describe(task.timeSaving)}`)}
            onClick={() => change('timeSaving')}
          >
            {tr('時間を買う')}
            <small className="num">
              {tr(formatMinutes(task.timeSaving.minutes)) + tr('・') + formatYen(task.timeSaving.costYen)}
            </small>
          </button>
        )}
        {task.added && (
          <button type="button" className="skip" aria-label={tr(`${task.title}を予定から外す`)} onClick={() => onChange('skip')}>
            {tr('外す')}
          </button>
        )}
        {!task.added && mode !== 'skip' && (
          <button type="button" className="skip" aria-label={tr(`${task.title}を今回はやめる`)} onClick={() => change('skip')}>
            {tr('今回はやめる')}
          </button>
        )}
        {mode !== 'self' && (
          <button type="button" className="undo" aria-label={tr(`${task.title}を元に戻す`)} onClick={() => change('self')}>
            {tr('元に戻す')}
          </button>
        )}
      </div>
    </li>
  )
}
