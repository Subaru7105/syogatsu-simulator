import { useRef, type CSSProperties } from 'react'
import { GAME_CONFIG } from '../../config/gameConfig'
import { formatDate } from '../../domain/format'
import { movePeriod, nearestEnd } from '../../domain/period'
import { useT } from '../../i18n/LanguageContext'
import type { Period } from '../../domain/types'
import './periodPicker.css'

const DAYS = GAME_CONFIG.days
const indexOf = (date: string) => DAYS.findIndex((d) => d.date === date)

/** 休みの初日と最終日を、つまみが2つの目盛り付きスライダーで選ぶ */
export function PeriodPicker({ period, onChange }: { period: Period; onChange: (period: Period) => void }) {
  const tr = useT()
  /** いま動かしている端。指で押した直後は、まだ決まっていない */
  const moving = useRef<keyof Period | null>(null)

  const slider = (end: keyof Period, label: string) => (
    <input
      type="range"
      aria-label={label}
      aria-valuetext={formatDate(period[end])}
      min={0}
      max={DAYS.length - 1}
      value={indexOf(period[end])}
      onPointerDown={() => (moving.current = null)}
      onKeyDown={() => (moving.current = end)}
      onChange={(e) => {
        const { date } = DAYS[Number(e.target.value)]!
        // 1日だけの休みでは、つまみが重なる。どちらをつかんでも、引っぱった向きの端を動かす
        moving.current ??= period.from === period.to ? (date < period.from ? 'from' : 'to') : end
        onChange(movePeriod(period, moving.current, date))
      }}
    />
  )
  return (
    <div className="period" role="group" aria-label={tr('休みの期間')}>
      <p className="num">
        {tr('休みの期間')}
        <b>
          {formatDate(period.from)}
          {period.from !== period.to && tr(`〜${formatDate(period.to)}`)}
        </b>
      </p>
      <div className="slider" style={{ '--from': indexOf(period.from), '--to': indexOf(period.to) } as CSSProperties}>
        {DAYS.map(({ date }) => (
          // つまみをキーボードでも動かせるので、ここは指やマウスの近道だけを受け持つ
          <span
            key={date}
            className={`slider-day num${date >= period.from && date <= period.to ? ' is-on' : ''}`}
            aria-hidden="true"
            onClick={() => onChange(movePeriod(period, nearestEnd(GAME_CONFIG, period, date), date))}
          >
            {formatDate(date)}
          </span>
        ))}
        {slider('from', tr('初日'))}
        {slider('to', tr('最終日'))}
      </div>
    </div>
  )
}
