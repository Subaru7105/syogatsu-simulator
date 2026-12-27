import { useEffect, useRef, useState } from 'react'
import { REQUEST_FORM_URL } from '../../config/links'
import { AXIS_LABELS, formatDate, formatDelta, formatMinutes, formatYen } from '../../domain/format'
import { isAdded, searchTemplates } from '../../domain/plan'
import { AXES, type DayPlan, type Plan, type TaskTemplate } from '../../domain/types'
import './addTaskDialog.css'

interface Props {
  day: DayPlan
  plan: Plan
  templates: TaskTemplate[]
  onAdd: (templateId: string) => void
  onClose: () => void
}

/** 予定を探して足す。閉じる操作(Escや戻るジェスチャー)とフォーカスの閉じ込めは、標準のdialogに任せる */
export function AddTaskDialog({ day, plan, templates, onAdd, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const found = searchTemplates(templates, query)

  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    // 後ろのプラン画面が、一緒にスクロールしないようにする
    document.documentElement.classList.add('is-locked')
    return () => {
      document.documentElement.classList.remove('is-locked')
      element.close()
    }
  }, [])

  return (
    <dialog
      ref={dialog}
      className="add-dialog"
      aria-labelledby="add-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === dialog.current && onClose()}
    >
      <div className="add-body">
        <header>
          {/* 検索欄に自動で合わせると、スマホではキーボードが一覧を隠すため、見出しに合わせる */}
          <h2 id="add-title" tabIndex={-1} autoFocus>
            {formatDate(day.date)}に予定を追加
          </h2>
          <button type="button" className="add-close" aria-label="閉じる" onClick={onClose}>
            ×
          </button>
          <p className="num">いまの自由時間 {formatMinutes(day.freeMinutes)}</p>
          <input
            type="search"
            aria-label="予定を検索"
            placeholder="検索（例：映画、温泉、勉強）"
            enterKeyHint="search"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </header>

        <p className="visually-hidden" role="status">
          {found.length}件
        </p>
        <ul className="add-list" aria-label="追加できる予定" tabIndex={0}>
          {found.map((t) => {
            const added = isAdded(plan, t, day.date)
            return (
              <li key={t.id}>
                <button type="button" disabled={added} onClick={() => onAdd(t.id)}>
                  <b>{t.title}</b>
                  <span className="add-mark">{added ? '追加済み' : '＋'}</span>
                  <span className="add-note">{t.description}</span>
                  <span className="add-meta num">
                    {formatMinutes(t.self.minutes)}・{formatYen(t.self.costYen)}・体力{formatDelta(t.self.stamina)}・精神力
                    {formatDelta(t.self.spirit)}{' '}
                    {AXES.filter((axis) => t.categoryEffects[axis]).map((axis) => (
                      <strong key={axis}>{AXIS_LABELS[axis]}↑ </strong>
                    ))}
                  </span>
                </button>
              </li>
            )
          })}
          {found.length === 0 && <li className="add-empty">「{query.trim()}」は、まだ一覧にありません。</li>}
        </ul>

        <footer>
          {REQUEST_FORM_URL ? (
            <a href={REQUEST_FORM_URL} target="_blank" rel="noopener noreferrer">
              一覧にない予定を開発者にリクエスト
              <span className="visually-hidden">（Googleフォームを新しいタブで開く）</span>
            </a>
          ) : (
            <p>一覧にない予定のリクエスト受付は、準備中です。</p>
          )}
        </footer>
      </div>
    </dialog>
  )
}
