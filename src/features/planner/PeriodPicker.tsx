import { GAME_CONFIG } from '../../config/gameConfig'
import { formatDate } from '../../domain/format'
import { movePeriod, nearestEnd } from '../../domain/period'
import type { DayPlan, Period } from '../../domain/types'
import './periodPicker.css'

const DAYS = GAME_CONFIG.days
const LEVELS = [5, 4, 3, 2, 1]

interface Props {
  period: Period
  /** 期間に入っている日の予定 */
  days: DayPlan[]
  /** 1日に使える時間(分)。ブロックがすべて光る量 */
  capacity: number
  onChange: (period: Period) => void
}

/** 休みの初日と最終日を、イコライザー風のバーで選ぶ。光るブロックの高さは、その日の予定の量 */
export function PeriodPicker({ period, days, capacity, onChange }: Props) {
  const slider = (end: keyof Period, label: string) => (
    <input
      type="range"
      className={`eq-${end}`}
      aria-label={label}
      aria-valuetext={formatDate(period[end])}
      min={0}
      max={DAYS.length - 1}
      value={DAYS.findIndex((d) => d.date === period[end])}
      onChange={(e) => onChange(movePeriod(period, end, DAYS[Number(e.target.value)]!.date))}
    />
  )
  return (
    <div className="period" role="group" aria-label="休みの期間">
      <p className="num">
        休みの期間
        <b>
          {formatDate(period.from)}
          {period.from !== period.to && `〜${formatDate(period.to)}`}
        </b>
      </p>
      <div className="eq">
        <div className="eq-track">
          {DAYS.map(({ date }) => {
            const day = days.find((d) => d.date === date)
            const level = day ? Math.min(5, Math.max(1, Math.ceil((day.taskMinutes / capacity) * 5))) : 0
            return (
              // つまみをキーボードでも動かせるので、ここは指やマウスの近道だけを受け持つ
              <div key={date} className={`eq-day${day ? ' is-on' : ''}`} aria-hidden="true" onClick={() => onChange(movePeriod(period, nearestEnd(GAME_CONFIG, period, date), date))}>
                {LEVELS.map((n) => (
                  <i key={n} className={n <= level ? `is-lit level-${n}` : undefined} />
                ))}
                <span className="num">{formatDate(date)}</span>
              </div>
            )
          })}
          {slider('from', '初日')}
          {slider('to', '最終日')}
        </div>
      </div>
    </div>
  )
}
