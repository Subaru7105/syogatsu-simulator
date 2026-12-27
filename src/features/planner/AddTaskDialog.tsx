import { useState } from 'react'
import { REQUEST_FORM_URL } from '../../config/links'
import { AXIS_LABELS, formatDate, formatDelta, formatMinutes, formatYen } from '../../domain/format'
import { isAdded, searchTemplates } from '../../domain/plan'
import { EN_KEYWORDS } from '../../i18n/en'
import { useT } from '../../i18n/LanguageContext'
import { AXES, type DayPlan, type Plan, type TaskTemplate } from '../../domain/types'
import { SheetDialog } from './SheetDialog'
import './addTaskDialog.css'

interface Props {
  day: DayPlan
  plan: Plan
  templates: TaskTemplate[]
  onAdd: (templateId: string) => void
  onClose: () => void
}

/** 予定を探して足す */
export function AddTaskDialog({ day, plan, templates, onAdd, onClose }: Props) {
  const tr = useT()
  const [query, setQuery] = useState('')
  // 日本語でも、いまの言葉でも探せるようにする
  const words = templates.map((t) => ({ ...t, keywords: `${t.keywords} ${tr(t.title)} ${tr(t.description)} ${EN_KEYWORDS[t.id]}` }))
  const found = searchTemplates(words, query)

  return (
    <SheetDialog className="add-dialog" labelledBy="add-title" onClose={onClose}>
      <div className="add-body">
        <header>
          {/* 検索欄に自動で合わせると、スマホではキーボードが一覧を隠すため、見出しに合わせる */}
          <h2 id="add-title" tabIndex={-1} autoFocus>
            {tr(`${formatDate(day.date)}に予定を追加`)}
          </h2>
          <button type="button" className="add-close" aria-label={tr('閉じる')} onClick={onClose}>
            ×
          </button>
          <p className="num">{tr(`いまの自由時間 ${formatMinutes(day.freeMinutes)}`)}</p>
          <input
            type="search"
            aria-label={tr('予定を検索')}
            placeholder={tr('検索（例：映画、温泉、勉強）')}
            enterKeyHint="search"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </header>

        <p className="visually-hidden" role="status">
          {tr(`${found.length}件`)}
        </p>
        <ul className="add-list" aria-label={tr('追加できる予定')} tabIndex={0}>
          {found.map((t) => {
            const added = isAdded(plan, t, day.date)
            return (
              <li key={t.id}>
                <button type="button" disabled={added} onClick={() => onAdd(t.id)}>
                  <b>{tr(t.title)}</b>
                  <span className="add-mark">{added ? tr('追加済み') : '＋'}</span>
                  <span className="add-note">{tr(t.description)}</span>
                  <span className="add-meta num">
                    {[formatMinutes(t.self.minutes), formatYen(t.self.costYen), `体力${formatDelta(t.self.stamina)}`, `精神力${formatDelta(t.self.spirit)}`]
                      .map((s) => tr(s))
                      .join(tr('・'))}{' '}
                    {AXES.filter((axis) => t.categoryEffects[axis]).map((axis) => (
                      <strong key={axis}>{tr(AXIS_LABELS[axis])}↑ </strong>
                    ))}
                  </span>
                </button>
              </li>
            )
          })}
          {found.length === 0 && <li className="add-empty">{tr('「{0}」は、まだ一覧にありません。').replace('{0}', () => query.trim())}</li>}
        </ul>

        <footer>
          {REQUEST_FORM_URL ? (
            <a href={REQUEST_FORM_URL} target="_blank" rel="noopener noreferrer">
              {tr('一覧にない予定を開発者にリクエスト')}
              <span className="visually-hidden">{tr('（Googleフォームを新しいタブで開く）')}</span>
            </a>
          ) : (
            <p>{tr('一覧にない予定のリクエスト受付は、準備中です。')}</p>
          )}
        </footer>
      </div>
    </SheetDialog>
  )
}
