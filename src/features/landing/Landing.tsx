import { formatClock, formatDate, formatDays } from '../../domain/format'
import type { DayDefinition, LifeState } from '../../domain/types'
import { HolidayScene } from './HolidayScene'
import './landing.css'

interface Props {
  days: DayDefinition[]
  /** 中断している途中の状態 */
  paused: LifeState | null
  onResume: () => void
  onStart: () => void
  onHistory: (() => void) | null
}

export function Landing({ days, paused, onResume, onStart, onHistory }: Props) {
  const [first, last] = [days[0]!.date, days.at(-1)!.date].map((date) => date.slice(5).replace('-', '.'))
  const unit = formatDays(days.length).replace(/^\d+/, '')
  return (
    <div className="landing">
      <p className="landing-title">
        <strong>正月休み、どう使う？</strong>
        <span lang="en">SHOGATSU SIMULATOR</span>
      </p>

      <div className="landing-art">
        <HolidayScene />
      </div>

      <div className="landing-copy">
        <h1 tabIndex={-1}>
          <span>
            その<b>{days.length}</b>
            {unit}、
          </span>
          <span>何に使う？</span>
        </h1>
        <p className="landing-date">{first === last ? first : `${first} — ${last}`}</p>
        <p className="landing-lead">
          <span>全部やらなくていい。</span>
          <span>時間はお金で買える。</span>
        </p>
        {paused ? (
          <button type="button" className="primary landing-cta" onClick={onResume}>
            続きから（{paused.dayIndex + 1}日目 {paused.phase === 'asleep' ? '夜' : formatClock(paused.clock)}）
          </button>
        ) : (
          <button type="button" className="primary landing-cta" onClick={onStart}>
            正月休みをシミュレーション
          </button>
        )}
        {paused || onHistory ? (
          <div className="landing-links">
            {paused && (
              <button type="button" className="text-button" onClick={onStart}>
                新しくはじめる
              </button>
            )}
            {onHistory && (
              <button type="button" className="text-button" onClick={onHistory}>
                これまでの記録を見る
              </button>
            )}
          </div>
        ) : (
          <p className="landing-note">登録不要・{formatDays(days.length)}を数分で体験</p>
        )}
      </div>

      <ol className="landing-road" aria-label={`${formatDays(days.length)}の流れ`}>
        {days.map((d) => (
          <li key={d.date} className={d.date.endsWith('01-01') ? 'is-new-year' : undefined}>
            {/* 6日以上は幅が足りないので、日だけを見せる */}
            <b>
              {days.length > 5 && <span className="visually-hidden">{formatDate(d.date).split('/')[0]}/</span>}
              {days.length > 5 ? formatDate(d.date).split('/')[1] : formatDate(d.date)}
            </b>
            <span>{d.title}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
