import { formatDate, formatDays, formatMinutes, formatYen } from '../../domain/format'
import { isSamePlan } from '../../domain/plan'
import { summarizePlan } from '../../domain/planSummary'
import { useT } from '../../i18n/LanguageContext'
import type { GameConfig, Plan, PlanSummary } from '../../domain/types'

interface Props {
  config: GameConfig
  plan: Plan
  ownPlan: Plan | null
  summary: PlanSummary
  onReplace: (plan: Plan) => void
}

/** 「ざっくり」。休みの過ごし方を1つ選ぶだけで、予定がひととおり決まる */
export function RoughPlan({ config, plan, ownPlan, summary, onReplace }: Props) {
  const tr = useT()
  const own = ownPlan && { id: 'own', title: '自分で決めた予定', description: '「こまかく」で決めた内容', plan: ownPlan }
  const options = own ? [own, ...config.presets] : config.presets
  return (
    <>
      <ul className="presets" aria-label={tr(`${formatDays(summary.days.length)}の過ごし方`)}>
        {options.map((option) => {
          const { freeMinutes, costYen, remainingYen } = summarizePlan(config, option.plan)
          return (
            <li key={option.id}>
              <button type="button" aria-pressed={isSamePlan(option.plan, plan)} onClick={() => onReplace(option.plan)}>
                <b>{tr(option.title)}</b>
                <span>{tr(option.description)}</span>
                <span className="num">
                  {tr(`自由時間${formatMinutes(freeMinutes)}・${formatYen(costYen)}`)}
                  {remainingYen < 0 && <strong>{tr(`（借金${formatYen(-remainingYen)}）`)}</strong>}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <section aria-labelledby="outline-title">
        <h2 id="outline-title">{tr(`この${formatDays(summary.days.length)}の予定`)}</h2>
        <dl className="outline">
          {summary.days.map((day) => (
            <div key={day.date}>
              <dt>{formatDate(day.date)}</dt>
              <dd>
                {tr(
                  day.tasks
                    .filter((t) => t.mode !== 'skip')
                    .map(({ task, mode }) => (mode === 'timeSaving' && task.timeSaving ? task.timeSaving.label : task.title))
                    .join('、') || '予定なし',
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  )
}
