import { AXIS_LABELS, formatDays, formatMinutes, formatYen } from '../../domain/format'
import { useT } from '../../i18n/LanguageContext'
import { AXES, type GameConfig, type PlanSummary } from '../../domain/types'

/** 画面の下に常に見せる、時間・お金と、予定だけで貯まる満足度 */
export function PlanTotals({ config, summary, onRun }: { config: GameConfig; summary: PlanSummary; onRun: () => void }) {
  const tr = useT()
  const over = summary.remainingYen < 0
  return (
    <section className="summary" aria-label={tr('プランの合計')}>
      <dl className="summary-main num">
        <div>
          <dt>{tr(`${formatDays(summary.days.length)}の自由時間`)}</dt>
          <dd>{tr(formatMinutes(summary.freeMinutes))}</dd>
        </div>
        <div className={over ? 'is-over' : undefined}>
          <dt>{tr(over ? '借金' : `残り / 所持金${formatYen(config.budgetYen)}`)}</dt>
          <dd>{formatYen(Math.abs(summary.remainingYen))}</dd>
        </div>
      </dl>
      <p className="summary-caption" id="axes-caption">
        {tr('予定だけで貯まる満足度')}
      </p>
      <ul className="summary-axes" aria-labelledby="axes-caption">
        {AXES.map((axis) => (
          <li key={axis}>
            <span className="axis-fill" aria-hidden="true" style={{ width: `${summary.axisScores[axis]}%` }} />
            <span className="axis-label">{tr(AXIS_LABELS[axis])}</span>
            <span className="visually-hidden">{tr(`${Math.round(summary.axisScores[axis])}点`)}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="primary" onClick={onRun}>
        {tr('この予定で1日目をはじめる')}
      </button>
    </section>
  )
}
