import { formatClock, formatDate, KIND_LABELS } from '../../domain/format'
import type { PastRun } from '../../domain/types'
import './history.css'

/** いつ何をしたか。日付ごとに、始めた時刻と行動を並べる */
export function Timeline({ log, nights }: Pick<PastRun, 'log' | 'nights'>) {
  return (
    <div className="timeline">
      {nights.map((night) => (
        <div key={night.date}>
          <p className="timeline-date">{formatDate(night.date)}</p>
          <ol className="num" aria-label={`${formatDate(night.date)}にしたこと`}>
            {log
              .filter((l) => l.date === night.date)
              .map((l) => (
                <li key={l.start} className={`is-${l.kind}`}>
                  <span>{formatClock(l.start)}</span>
                  <b>{l.title}</b>
                  {l.kind !== 'routine' && <small>{KIND_LABELS[l.kind]}</small>}
                </li>
              ))}
            <li className="is-routine">
              <span>{formatClock(night.sleptAt)}</span>
              <b>就寝</b>
            </li>
          </ol>
        </div>
      ))}
    </div>
  )
}
