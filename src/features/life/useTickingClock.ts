import { useEffect, useState } from 'react'

const DURATION_MS = 600

/**
 * 時計の針を、前の時刻から今の時刻まで進めて見せる。
 * 進行そのものは決めない。動いている間は、次の選択肢の押し間違いを防ぐ。
 */
export function useTickingClock(target: number) {
  const [clock, setClock] = useState(target)
  const [shown, setShown] = useState(target)
  useEffect(() => {
    if (clock === target) return
    // タイマーが遅れても必ず終わるよう、経過時間から計算する
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const from = clock
    const started = performance.now()
    const timer = setInterval(() => {
      const t = Math.min(1, (performance.now() - started) / DURATION_MS)
      if (t === 1) setClock(target)
      else if (!still) setShown(from + (target - from) * t)
    }, 30)
    return () => clearInterval(timer)
    // clockは動き始めの位置として1度だけ使う
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target])
  const ticking = clock !== target
  return { clock: ticking ? shown : target, ticking }
}
