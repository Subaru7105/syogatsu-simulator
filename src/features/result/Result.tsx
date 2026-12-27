import { Guide } from '../../character/Character'
import { explainResult, nextTimeSavingIdea } from '../../domain/feedback'
import { AXIS_LABELS, formatClock, formatDate, formatDays, formatMinutes, formatProfile, formatYen } from '../../domain/format'
import { AXES, type LifeResult, type LogEntry, type PlanSummary, type Profile } from '../../domain/types'
import { useT } from '../../i18n/LanguageContext'
import { Timeline } from '../history/Timeline'
import './result.css'

interface Props {
  profile: Profile
  summary: PlanSummary
  result: LifeResult
  log: LogEntry[]
  onRetry: () => void
  onNewPerson: () => void
  onHistory: () => void
  onTitle: () => void
  onReset: () => void
}

export function Result({ profile, summary, result, log, onRetry, onNewPerson, onHistory, onTitle, onReset }: Props) {
  const tr = useT()
  const over = result.remainingYen < 0
  const idea = nextTimeSavingIdea(summary)
  return (
    <div className="result">
      <section className="result-score">
        <h1 tabIndex={-1}>
          {tr(`この${formatDays(summary.days.length)}の満足度`)}
          <span className="result-total num">
            <b>{result.overallScore}</b> / 100
          </span>
        </h1>
        <p className="num">{tr(formatProfile(profile))}</p>
        <Guide>{tr('いい時間の使い方ができたね。')}</Guide>
      </section>

      <section aria-labelledby="axes-title">
        <h2 id="axes-title">{tr('5つの満足度')}</h2>
        <ul className="result-axes">
          {AXES.map((axis) => (
            <li key={axis}>
              <span>{tr(AXIS_LABELS[axis])}</span>
              <span className="meter" aria-hidden="true">
                <span style={{ width: `${result.axisScores[axis]}%` }} />
              </span>
              <b className="num">{Math.round(result.axisScores[axis])}</b>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="review-title">
        <h2 id="review-title">{tr('ふりかえり')}</h2>
        <ul className="result-review">
          {explainResult(summary, result).map((line) => (
            <li key={line}>{tr(line)}</li>
          ))}
        </ul>
      </section>

      <section className="result-actions" aria-label={tr('もう一度試す')}>
        {idea && (
          <p>
            {tr(`たとえば「${idea.task.title}」の時間を買うと、${formatMinutes(idea.minutes)}空きます。`)}
          </p>
        )}
        <button type="button" className="primary" onClick={onRetry}>
          {tr('1つ変えて再挑戦')}
        </button>
        <button type="button" className="text-button" onClick={onNewPerson}>
          {tr('別の人で遊ぶ')}
        </button>
        <button type="button" className="text-button" onClick={onReset}>
          {tr('初期プランに戻す')}
        </button>
        <button type="button" className="text-button" onClick={onHistory}>
          {tr('これまでの記録を見る')}
        </button>
        <button type="button" className="text-button" onClick={onTitle}>
          {tr('タイトルへ戻る')}
        </button>
      </section>

      <section className="result-resource" aria-labelledby="resource-title">
        <h2 id="resource-title">{tr('使った時間とお金')}</h2>
        <dl className="result-resources num">
          <div>
            <dt>{tr('予定')}</dt>
            <dd>{tr(formatMinutes(result.minutesByKind.plan))}</dd>
          </div>
          <div>
            <dt>{tr('好きなこと')}</dt>
            <dd>{tr(formatMinutes(result.minutesByKind.rest + result.minutesByKind.favorite))}</dd>
          </div>
          <div>
            <dt>{tr('予定外')}</dt>
            <dd>{tr(formatMinutes(result.minutesByKind.unplanned))}</dd>
          </div>
          <div>
            <dt>{tr('夜更かし')}</dt>
            <dd>{tr(formatMinutes(result.minutesByKind.late))}</dd>
          </div>
          <div>
            <dt>{tr('使ったお金')}</dt>
            <dd>{formatYen(result.spentYen)}</dd>
          </div>
          <div className={over ? 'is-over' : undefined}>
            <dt>{tr(over ? '借金' : '所持金の残り')}</dt>
            <dd>{formatYen(Math.abs(result.remainingYen))}</dd>
          </div>
        </dl>
        <h3>{tr('寝る前のようす')}</h3>
        <ol className="result-days num">
          {result.records.map((d) => (
            <li key={d.date}>
              <b>{formatDate(d.date)}</b>
              <span>{tr(`${formatClock(d.sleptAt)}に就寝`)}</span>
              <span>
                {tr(`体力${d.before.stamina}`) + tr('・') + tr(`精神力${d.before.spirit}`)}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="choice-title">
        <h2 id="choice-title">{tr('あなたの選択')}</h2>
        <h3>{tr('時間を買ったこと')}</h3>
        {summary.timeSavingTasks.length === 0 ? (
          <p>{tr('なし')}</p>
        ) : (
          <ul className="result-choices">
            {summary.timeSavingTasks.map((t) => (
              <li key={t.id}>
                <b>{tr(t.title)}</b>
                <span>{t.timeSaving && tr(t.timeSaving.label)}</span>
              </li>
            ))}
          </ul>
        )}
        <h3>{tr('予定外に楽しんだこと')}</h3>
        <p>{tr(result.unplanned.length > 0 ? result.unplanned.join('、') : 'なし')}</p>
        <h3>{tr('最初からやめたこと')}</h3>
        {summary.skippedTasks.length === 0 ? (
          <p>{tr('なし')}</p>
        ) : (
          <ul className="result-choices">
            {summary.skippedTasks.map((t) => (
              <li key={t.id}>
                <b>{tr(t.title)}</b>
                {t.skip && <span className="carryover">{tr(t.skip.note)}</span>}
              </li>
            ))}
          </ul>
        )}
        {result.undone.length > 0 && (
          <>
            <h3>{tr('できなかった予定')}</h3>
            <p>{tr(result.undone.map((t) => t.title).join('、'))}</p>
          </>
        )}
      </section>

      <section aria-labelledby="timeline-title">
        <h2 id="timeline-title">{tr('いつ何をしたか')}</h2>
        <Timeline log={log} nights={result.records} />
      </section>

      <p className="result-note">{tr('点数と費用はゲーム内の目安です。実際の幸福度や料金を示すものではありません。')}</p>
    </div>
  )
}
