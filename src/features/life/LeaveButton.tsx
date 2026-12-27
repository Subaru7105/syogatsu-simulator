import { useEffect, useRef, useState } from 'react'
import { useT } from '../../i18n/LanguageContext'
import { SheetDialog } from '../planner/SheetDialog'
import './leaveButton.css'

/** 途中でやめる入口。押し間違えても失わないよう、残すか終えるかをここで選ぶ */
export function LeaveButton({ onPause, onQuit }: { onPause: () => void; onQuit: () => void }) {
  const tr = useT()
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const closed = useRef(false)
  const close = () => {
    closed.current = true
    setOpen(false)
  }
  // 閉じたあとは、開いたボタンへ戻す
  useEffect(() => {
    if (open || !closed.current) return
    closed.current = false
    button.current?.focus({ preventScroll: true })
  }, [open])
  return (
    <>
      <button ref={button} type="button" className="text-button" onClick={() => setOpen(true)}>
        {tr('中断・終了')}
      </button>
      {open && (
        <SheetDialog className="leave-dialog" labelledBy="leave-title" onClose={close}>
          <h2 id="leave-title" tabIndex={-1} autoFocus>
            {tr('ここで止める？')}
          </h2>
          <button type="button" className="primary" onClick={onPause}>
            {tr('中断する')}
          </button>
          <p>{tr('タイトル画面の「続きから」で、この続きを遊べます。')}</p>
          <button type="button" className="leave-quit" onClick={onQuit}>
            {tr('終了する')}
          </button>
          <p>{tr('続きからは遊べず、記録にも残りません。')}</p>
          <button type="button" className="text-button" onClick={close}>
            {tr('遊びつづける')}
          </button>
        </SheetDialog>
      )}
    </>
  )
}
