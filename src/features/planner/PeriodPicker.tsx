import { GAME_CONFIG } from '../../config/gameConfig'
import { formatDate } from '../../domain/format'
import { movePeriod } from '../../domain/period'
import type { Period } from '../../domain/types'

/** 休みの初日と最終日を選ぶ。どちらを動かしても、使えない組み合わせにはならない */
export function PeriodPicker({ period, onChange }: { period: Period; onChange: (period: Period) => void }) {
  const select = (key: keyof Period, label: string) => (
    <select className="num" aria-label={label} value={period[key]} onChange={(e) => onChange(movePeriod(period, { [key]: e.target.value }))}>
      {GAME_CONFIG.days.map((d) => (
        <option key={d.date} value={d.date}>
          {formatDate(d.date)}
        </option>
      ))}
    </select>
  )
  return (
    <div className="period" role="group" aria-label="休みの期間">
      <span>休みの期間</span>
      {select('from', '初日')}
      <span>〜</span>
      {select('to', '最終日')}
    </div>
  )
}
