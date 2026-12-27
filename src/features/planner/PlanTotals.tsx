import { AXIS_LABELS, formatMinutes, formatYen } from '../../domain/format'
import { AXES, type GameConfig, type PlanSummary } from '../../domain/types'

/** 画面の下に常に見せる、時間・お金と、予定だけで貯まる満足度 */
export function PlanTotals({ config, summary, onRun }: { config: GameConfig; summary: PlanSummary; onRun: () => void }) {
  const over = summary.remainingYen < 0
  return (
    <section className="summary" aria-label="プランの合計">
      <dl className="summary-main num">
        <div>
          <dt>自由時間</dt>
          <dd>{formatMinutes(summary.freeMinutes)}</dd>
        </div>
        <div className={over ? 'is-over' : undefined}>
          <dt>{over ? '予算オーバー' : `残り / ${formatYen(config.budgetYen)}`}</dt>
          <dd>{formatYen(Math.abs(summary.remainingYen))}</dd>
        </div>
      </dl>
      <ul className="summary-axes" aria-label="予定だけで貯まる満足度">
        {AXES.map((axis) => (
          <li key={axis}>
            <span>{AXIS_LABELS[axis]}</span>
            <span className="visually-hidden">{Math.round(summary.axisScores[axis])}点</span>
            <span className="meter" aria-hidden="true">
              <span style={{ width: `${summary.axisScores[axis]}%` }} />
            </span>
          </li>
        ))}
      </ul>
      <button type="button" className="primary" onClick={onRun}>
        この予定で1日目をはじめる
      </button>
    </section>
  )
}
