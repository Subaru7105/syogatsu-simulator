import { useEffect, useRef, type ReactNode } from 'react'

interface Props {
  className: string
  /** 見出しのid */
  labelledBy: string
  onClose: () => void
  children: ReactNode
}

/** 開いたまま描く、モーダルの枠。Escや戻るジェスチャー、フォーカスの閉じ込めは、標準のdialogに任せる */
export function SheetDialog({ className, labelledBy, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)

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
      className={className}
      aria-labelledby={labelledBy}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === dialog.current && onClose()}
    >
      {children}
    </dialog>
  )
}
