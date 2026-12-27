import { formatClock, formatDate, KIND_LABELS } from '../../domain/format'
import { useT } from '../../i18n/LanguageContext'
import type { PastRun } from '../../domain/types'
import './history.css'

/** いつ何をしたか。日付ごとに、始めた時刻と行動を並べる */
export function Timeline({ log, nights }: Pick<PastRun, 'log' | 'nights'>) {
  const tr = useT()
  return (
    <div className="timeline">
      {nights.map((night) => (
        <div key={night.date}>
          <p className="timeline-date">{formatDate(night.date)}</p>
          <ol className="num" aria-label={tr(`${formatDate(night.date)}にしたこと`)}>
            {log
              .filter((l) => l.date === night.date)
              .map((l) => (
                <li key={l.start} className={`is-${l.kind}`}>
                  <span>{formatClock(l.start)}</span>
                  <b>{tr(l.title)}</b>
                  {l.kind !== 'routine' && <small>{tr(KIND_LABELS[l.kind])}</small>}
                </li>
              ))}
            <li className="is-routine">
              <span>{formatClock(night.sleptAt)}</span>
              <b>{tr('就寝')}</b>
            </li>
          </ol>
        </div>
      ))}
    </div>
  )
}
