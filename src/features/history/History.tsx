import { use } from 'react'
import { AXIS_LABELS, formatDate, formatDays, formatProfile, formatYen } from '../../domain/format'
import { MAX_RUNS } from '../../domain/history'
import { AXES, type PastRun } from '../../domain/types'
import { LanguageContext, useT } from '../../i18n/LanguageContext'
import { Timeline } from './Timeline'
import './history.css'

/** これまでに遊んだ結果の一覧。開くと、いつ何をしたかを見られる */
export function History({ runs, onBack, backLabel }: { runs: PastRun[]; onBack: () => void; backLabel: string }) {
  const tr = useT()
  const { lang } = use(LanguageContext)
  const playedAt = new Intl.DateTimeFormat(lang === 'ja' ? 'ja-JP' : 'en-US', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })
  return (
    <div className="history">
      <header>
        <h1 tabIndex={-1}>{tr('これまでの記録')}</h1>
        <p>{tr(`新しい順に${MAX_RUNS}回分まで、この端末に残ります。`)}</p>
      </header>
      {runs.length === 0 && <p>{tr('まだ記録がありません。')}</p>}
      <ul>
        {runs.map((run, index) => (
          <li key={run.endedAt}>
            <details open={index === 0}>
              <summary>
                <b className="num">{tr(`${run.overallScore}点`)}</b>
                <span className="num">
                  {tr(formatProfile(run.profile))}
                  <small>
                    {tr(`${formatDate(run.nights[0]!.date)}から${formatDays(run.nights.length)}・${playedAt.format(run.endedAt)}に終了`)}
                  </small>
                </span>
              </summary>
              <p className="num">
                {AXES.map((axis) => `${tr(AXIS_LABELS[axis])}${lang === 'ja' ? '' : ' '}${Math.round(run.axisScores[axis])}`).join(tr('・'))}
                <br />
                {tr(`使ったお金${formatYen(run.spentYen)}`)}
                {run.spentYen > run.profile.moneyYen && tr(`（借金${formatYen(run.spentYen - run.profile.moneyYen)}）`)}
              </p>
              <Timeline log={run.log} nights={run.nights} />
            </details>
          </li>
        ))}
      </ul>
      <button type="button" className="primary" onClick={onBack}>
        {tr(backLabel)}
      </button>
    </div>
  )
}
