import { useEffect, useRef, type KeyboardEvent } from 'react'
import { formatDate } from '../../domain/format'
import { useT } from '../../i18n/LanguageContext'
import type { DayPlan } from '../../domain/types'

interface Props {
  days: DayPlan[]
  selected: number
  onSelect: (index: number) => void
}

/** 画面の上に残る日付タブ。左右キーとHome・Endでも切り替えられる */
export function DayTabs({ days, selected, onSelect }: Props) {
  const tr = useT()
  const list = useRef<HTMLDivElement>(null)

  // 日数が多くて横に続くときも、選んだ日を見える位置に出す。縦には動かさない
  useEffect(() => {
    const tabs = list.current!
    const tab = tabs.querySelectorAll<HTMLElement>('[role="tab"]')[selected]
    if (tab) tabs.scrollLeft = tab.offsetLeft - (tabs.clientWidth - tab.offsetWidth) / 2
  }, [selected, days.length])

  const onKeyDown = (event: KeyboardEvent) => {
    const last = days.length - 1
    const next = {
      ArrowRight: selected === last ? 0 : selected + 1,
      ArrowLeft: selected === 0 ? last : selected - 1,
      Home: 0,
      End: last,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    onSelect(next)
    list.current?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus({ preventScroll: true })
  }

  return (
    <div className="day-tabs" role="tablist" aria-label={tr('日付')} ref={list} onKeyDown={onKeyDown}>
      {days.map((day, index) => (
        <button
          key={day.date}
          type="button"
          role="tab"
          id={`tab-${day.date}`}
          aria-selected={index === selected}
          aria-controls="day-panel"
          tabIndex={index === selected ? 0 : -1}
          onClick={() => onSelect(index)}
        >
          {formatDate(day.date)}
          {day.overrunMinutes > 0 && <small>{tr('時間超過')}</small>}
        </button>
      ))}
    </div>
  )
}
