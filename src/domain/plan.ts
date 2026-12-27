import type { GameConfig, Plan, TaskDefinition, TaskMode } from './types'

export const INITIAL_PLAN: Plan = {}

export const modeOf = (plan: Plan, task: TaskDefinition): TaskMode =>
  Object.hasOwn(plan, task.id) ? (plan[task.id] ?? task.defaultMode) : task.defaultMode

/** タスク1つの選び方を変える。対応していない変更は無視して、同じプランを返す */
export function setTaskMode(config: GameConfig, plan: Plan, taskId: string, mode: TaskMode): Plan {
  const task = config.tasks.find((t) => t.id === taskId)
  if (!task || (mode === 'timeSaving' && !task.timeSaving)) return plan
  if (modeOf(plan, task) === mode) return plan
  const rest = Object.fromEntries(Object.entries(plan).filter(([id]) => id !== taskId))
  return mode === 'self' ? rest : { ...rest, [taskId]: mode }
}

/** 保存データなど、信用できない値から使える選択だけを取り出す */
export function parsePlan(config: GameConfig, value: unknown): Plan {
  if (typeof value !== 'object' || value === null) return INITIAL_PLAN
  let plan = INITIAL_PLAN
  for (const [id, mode] of Object.entries(value)) {
    if (mode === 'timeSaving' || mode === 'skip') plan = setTaskMode(config, plan, id, mode)
  }
  return plan
}
