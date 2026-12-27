import { useEffect, useState } from 'react'

const DURATION_MS = 600

/**
 * 時計の針を、前の時刻から今の時刻まで進めて見せる。
 * 進行そのものは決めない。動いている間は、次の選択肢の押し間違いを防ぐ。
 */
export function useTickingClock(target: number) {
  // 表示中の時刻は、この1つだけで持つ。別に持つと、動き始めの1コマに古い時刻が出る
  const [shown, setShown] = useState(target)
  useEffect(() => {
    if (shown === target) return
    // 動きを減らす設定では、途中を見せずに切り替える
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const from = shown
    const started = performance.now()
    // タイマーが遅れても必ず終わるよう、経過時間から計算する
    const timer = setInterval(() => {
      const t = Math.min(1, (performance.now() - started) / DURATION_MS)
      if (t === 1) {
        clearInterval(timer)
        setShown(target)
      } else if (!still) setShown(from + (target - from) * t)
    }, 30)
    return () => clearInterval(timer)
    // shownは動き始めの位置として、targetが変わったときにだけ読む
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target])
  return { clock: shown, ticking: shown !== target }
}
