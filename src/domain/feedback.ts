import { AXIS_LABELS, formatMinutes, formatYen } from './format'
import { AXES, type LifeResult, type PlanSummary, type TaskDefinition } from './types'

const titles = (tasks: TaskDefinition[]) => tasks.map((t) => `「${t.title}」`).join('')

/** 結果の講評。プランと生活の記録だけから決まる */
export function explainResult(plan: PlanSummary, result: LifeResult): string[] {
  const lines: string[] = []
  const bought = plan.timeSavingTasks.filter((t) => !result.undone.some((u) => u.id === t.id))
  if (bought.length > 0) {
    const saved = bought.reduce((s, t) => s + t.self.minutes - (t.timeSaving?.minutes ?? 0), 0)
    const paid = bought.reduce((s, t) => s + (t.timeSaving?.costYen ?? 0) - t.self.costYen, 0)
    lines.push(`${titles(bought)}に${formatYen(paid)}を足して、${formatMinutes(saved)}を買いました。`)
  }

  const ranked = [...AXES].sort((a, b) => result.axisScores[b] - result.axisScores[a])
  const top = ranked[0]!
  const bottom = ranked.at(-1)!
  if (result.axisScores[top] > result.axisScores[bottom]) {
    lines.push(`いちばん満ちたのは${AXIS_LABELS[top]}、控えめだったのは${AXIS_LABELS[bottom]}です。`)
  }
  if (result.unplanned.length > 0) lines.push(`予定外のできごとを${result.unplanned.length}回、楽しみました。`)
  if (result.undone.length > 0) lines.push(`予定のうち${result.undone.length}個は、できませんでした。それも正月です。`)
  if (result.lateNights > 0) lines.push(`夜更かしは${result.lateNights}日。そのぶん、翌朝の回復が減りました。`)
  if (result.remainingYen < 0) {
    lines.push(`所持金を${formatYen(-result.remainingYen)}オーバーしました。点数は下がりません。払う価値があったかは、自分しだいです。`)
  }
  return lines
}

/** 次に試すと、いちばん時間が空く「時間を買う」。残っていなければnull */
export function nextTimeSavingIdea(plan: PlanSummary): { task: TaskDefinition; minutes: number } | null {
  let best: { task: TaskDefinition; minutes: number } | null = null
  for (const { task, mode } of plan.days.flatMap((d) => d.tasks)) {
    if (mode !== 'self' || !task.timeSaving) continue
    const minutes = task.self.minutes - task.timeSaving.minutes
    if (!best || minutes > best.minutes) best = { task, minutes }
  }
  return best
}
