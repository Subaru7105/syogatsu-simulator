import { modeOf, tasksOf } from './plan'
import type { Axis, DayDefinition, DayPlan, GameConfig, Plan, PlannedTask, PlanSummary, TaskDefinition } from './types'

const NOTHING = { minutes: 0, costYen: 0, stamina: 0, spirit: 0 }
const sum = (values: number[]) => values.reduce((total, v) => total + v, 0)

export function planTask(plan: Plan, task: TaskDefinition): PlannedTask {
  const mode = modeOf(plan, task)
  if (mode === 'skip') return { task, mode, used: NOTHING }
  if (mode === 'timeSaving' && task.timeSaving) return { task, mode, used: task.timeSaving }
  return { task, mode: 'self', used: task.self }
}

/** 起きてから24時までのうち、食事と身支度を除いた時間 */
export const availableMinutes = (config: GameConfig) =>
  config.life.bedtime - config.life.wakeAt - sum(config.life.routines.map((r) => r.minutes))

function planDay(config: GameConfig, plan: Plan, day: DayDefinition): DayPlan {
  const tasks = tasksOf(config, plan).filter((t) => t.day === day.date).map((t) => planTask(plan, t))
  const taskMinutes = sum(tasks.map((t) => t.used.minutes))
  const left = availableMinutes(config) - taskMinutes
  return {
    ...day,
    tasks,
    taskMinutes,
    freeMinutes: Math.max(0, left),
    overrunMinutes: Math.max(0, -left),
    staminaUse: -sum(tasks.map((t) => t.used.stamina)),
  }
}

/** 生活を始める前の見積もり。実際に何をするかは、当日の選択で決まる */
export function summarizePlan(config: GameConfig, plan: Plan): PlanSummary {
  const days = config.days.map((d) => planDay(config, plan, d))
  const planned = days.flatMap((d) => d.tasks)
  const costYen = sum(planned.map((t) => t.used.costYen))
  const score = (axis: Axis) => {
    const minutes = sum(planned.filter((t) => t.mode !== 'skip').map((t) => t.task.categoryEffects[axis] ?? 0))
    return Math.min(100, (minutes / config.targetMinutes[axis]) * 100)
  }
  return {
    days,
    freeMinutes: sum(days.map((d) => d.freeMinutes)),
    costYen,
    remainingYen: config.budgetYen - costYen,
    axisScores: {
      rest: score('rest'),
      hobby: score('hobby'),
      achievement: score('achievement'),
      relationship: score('relationship'),
      health: score('health'),
    },
    timeSavingTasks: planned.filter((t) => t.mode === 'timeSaving').map((t) => t.task),
    skippedTasks: planned.filter((t) => t.mode === 'skip').map((t) => t.task),
  }
}
