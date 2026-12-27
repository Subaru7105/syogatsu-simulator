import sun from '../../character/assets/sun.png'
import { Body } from '../../character/Character'
import { formatClock, formatDate } from '../../domain/format'
import type { DayDefinition, LifeState } from '../../domain/types'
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
  return (
    <div className="landing">
      <p className="landing-title">
        <strong>正月休み、どう使う？</strong>
        <span lang="en">SHOGATSU SIMULATOR</span>
      </p>

      <div className="landing-art">
        <img className="landing-sun" src={sun} width={32} height={32} alt="" />
        <Body alt="赤いはんてんを着て、大きなみかんを抱えた子" />
      </div>

      <div className="landing-copy">
        <h1 tabIndex={-1}>
          <span>
            その<b>5</b>日間、
          </span>
          <span>何に使う？</span>
        </h1>
        <p className="landing-date">12.30 — 01.03</p>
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
          <p className="landing-note">登録不要・5日間を数分で体験</p>
        )}
      </div>

      <ol className="landing-road" aria-label="5日間の流れ">
        {days.map((d) => (
          <li key={d.date}>
            <b>{formatDate(d.date)}</b>
            <span>{d.title}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
