import { AXIS_LABELS, formatDate, formatDays, formatProfile, formatYen } from '../../domain/format'
import { MAX_RUNS } from '../../domain/history'
import { AXES, type PastRun } from '../../domain/types'
import { Timeline } from './Timeline'
import './history.css'

const playedAt = new Intl.DateTimeFormat('ja-JP', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })

/** これまでに遊んだ結果の一覧。開くと、いつ何をしたかを見られる */
export function History({ runs, onBack, backLabel }: { runs: PastRun[]; onBack: () => void; backLabel: string }) {
  return (
    <div className="history">
      <header>
        <h1 tabIndex={-1}>これまでの記録</h1>
        <p>新しい順に{MAX_RUNS}回分まで、この端末に残ります。</p>
      </header>
      {runs.length === 0 && <p>まだ記録がありません。</p>}
      <ul>
        {runs.map((run, index) => (
          <li key={run.endedAt}>
            <details open={index === 0}>
              <summary>
                <b className="num">{run.overallScore}点</b>
                <span className="num">
                  {formatProfile(run.profile)}
                  <small>
                    {formatDate(run.nights[0]!.date)}から{formatDays(run.nights.length)}・{playedAt.format(run.endedAt)}に終了
                  </small>
                </span>
              </summary>
              <p className="num">
                {AXES.map((axis) => `${AXIS_LABELS[axis]}${Math.round(run.axisScores[axis])}`).join('・')}
                <br />
                使ったお金{formatYen(run.spentYen)}
                {run.spentYen > run.profile.moneyYen && `（借金${formatYen(run.spentYen - run.profile.moneyYen)}）`}
              </p>
              <Timeline log={run.log} nights={run.nights} />
            </details>
          </li>
        ))}
      </ul>
      <button type="button" className="primary" onClick={onBack}>
        {backLabel}
      </button>
    </div>
  )
}
