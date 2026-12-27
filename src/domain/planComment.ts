import { AXES, type Axis, type DayPlan, type GameConfig } from './types'

/** 予定の種類。家のための用事は、満足度の5つとは別に数える */
type TaskKind = Axis | 'chore'
const KINDS: TaskKind[] = ['chore', ...AXES]

const LABELS: Record<TaskKind, string> = { chore: '家事', rest: '休息', hobby: '趣味', achievement: '学びや挑戦', relationship: '人と会う予定', health: '運動' }

/** その種類が、ほとんどを占めるとき */
const MOSTLY: Record<TaskKind, string> = {
  chore: 'ほとんど家事だね。終わったら、ゆっくりしよう。',
  rest: 'ほとんど休息。ぜいたくな過ごし方だね。',
  hobby: '好きなことばかり。わくわくするね。',
  achievement: 'やる気いっぱいだね。合間に、お茶でもどう？',
  relationship: '人と会う予定ばかり。にぎやかになるね。',
  health: '体を動かす予定ばかり。ご飯がおいしそう。',
}
/** ほかの種類もあるが、いちばん多いとき */
const MAINLY: Record<TaskKind, string> = {
  chore: '家事が多めだね。ひとつ手放してもいいかも。',
  rest: '休息が多めだね。よく眠れそう。',
  hobby: '趣味が多めだね。楽しい休みになりそう。',
  achievement: '学びや挑戦が多めだね。いい刺激になりそう。',
  relationship: '人と会う予定が多めだね。話が弾みそう。',
  health: '体を動かす予定が多めだね。気持ちよさそう。',
}
const ASK_SOMEONE = 'ほとんど家事だね。誰かにお願いしてもいいかも。'

/** 予定に使う時間の、種類ごとの割合(合計1)。1つの予定が複数の種類を持つなら、時間を分ける。予定がなければnull */
export function kindShares(days: DayPlan[]): Record<TaskKind, number> | null {
  const minutes: Record<TaskKind, number> = { chore: 0, rest: 0, hobby: 0, achievement: 0, relationship: 0, health: 0 }
  let total = 0
  for (const { task, used } of days.flatMap((d) => d.tasks)) {
    total += used.minutes
    const effects = AXES.map((axis) => [axis, task.categoryEffects[axis] ?? 0] as const)
    const whole = effects.reduce((sum, [, value]) => sum + value, 0)
    if (!task.isOptional || whole === 0) minutes.chore += used.minutes
    else for (const [axis, value] of effects) minutes[axis] += (used.minutes * value) / whole
  }
  if (total === 0) return null
  for (const kind of KINDS) minutes[kind] /= total
  return minutes
}

/** 計画を見た案内役のひとこと。予定の種類の割合で変わる。良し悪しは言わない */
export function planComment({ planComment: rule }: GameConfig, days: DayPlan[]): string {
  const shares = kindShares(days)
  if (!shares) return '予定なし。ぜんぶ、気の向くままだね。'

  const tasks = days.flatMap((d) => d.tasks)
  const planned = days.reduce((sum, d) => sum + d.taskMinutes, 0)
  const free = days.reduce((sum, d) => sum + d.freeMinutes, 0)
  if (planned / (planned + free) < rule.lightBelow) {
    if (tasks.some((t) => t.mode === 'timeSaving')) return '空いた時間は、ぜんぶ自分のものだよ。'
    if (tasks.some((t) => t.mode === 'skip')) return '予定は少なめ。やらないって決めるのも、いいね。'
  }

  const [first, second] = [...KINDS].sort((a, b) => shares[b] - shares[a]) as [TaskKind, TaskKind]
  if (shares[first] >= rule.mostlyFrom) {
    const canAsk = first === 'chore' && tasks.some((t) => t.mode === 'self' && t.task.timeSaving)
    return canAsk ? ASK_SOMEONE : MOSTLY[first]
  }
  if (shares[first] >= rule.mainlyFrom && shares[first] - shares[second] >= rule.leadBy) return MAINLY[first]
  return `${LABELS[first]}も${LABELS[second]}も、バランスよく入ってるね。`
}
