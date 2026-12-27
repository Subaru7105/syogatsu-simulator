import type { GameConfig, Plan, TaskDefinition, TaskMode, TaskTemplate } from './types'

export const INITIAL_PLAN: Plan = {}

const addedId = (template: TaskTemplate, day: string) => `${template.id}@${day}`

/** 足した予定のIDから、予定を組み立てる。一覧や日付にないIDならundefined */
function addedTask(config: GameConfig, id: string): TaskDefinition | undefined {
  const [templateId, day, ...rest] = id.split('@')
  const template = config.extraTasks.find((t) => t.id === templateId)
  if (!template || rest.length > 0 || !config.days.some((d) => d.date === day)) return undefined
  const { title, description, self, timeSaving, categoryEffects } = template
  return { id, day: day!, title, description, defaultMode: 'self', self, timeSaving, categoryEffects, isOptional: true, added: true }
}

/** 初めからある予定と、足した予定のすべて */
export const tasksOf = (config: GameConfig, plan: Plan): TaskDefinition[] => [
  ...config.tasks,
  ...Object.keys(plan).flatMap((id) => addedTask(config, id) ?? []),
]

export const modeOf = (plan: Plan, task: TaskDefinition): TaskMode =>
  Object.hasOwn(plan, task.id) ? (plan[task.id] ?? task.defaultMode) : task.defaultMode

/** 同じ予定は、1日に1つまで。足せないときは、同じプランを返す */
export function addTask(config: GameConfig, plan: Plan, templateId: string, day: string): Plan {
  const template = config.extraTasks.find((t) => t.id === templateId)
  if (!template) return plan
  const id = addedId(template, day)
  return Object.hasOwn(plan, id) || !addedTask(config, id) ? plan : { ...plan, [id]: 'self' }
}

export const isAdded = (plan: Plan, template: TaskTemplate, day: string) => Object.hasOwn(plan, addedId(template, day))

/** タスク1つの選び方を変える。足した予定をやめると、一覧から消える。対応していない変更は無視する */
export function setTaskMode(config: GameConfig, plan: Plan, taskId: string, mode: TaskMode): Plan {
  const task = tasksOf(config, plan).find((t) => t.id === taskId)
  if (!task || (mode === 'timeSaving' && !task.timeSaving)) return plan
  if (modeOf(plan, task) === mode) return plan
  if (mode === (task.added ? 'skip' : 'self')) return Object.fromEntries(Object.entries(plan).filter(([id]) => id !== taskId))
  return { ...plan, [taskId]: mode }
}

/** 足した順番が違っても、中身が同じなら同じプラン */
export const isSamePlan = (a: Plan, b: Plan) =>
  Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([id, mode]) => Object.hasOwn(b, id) && b[id] === mode)

export const isPreset = (config: GameConfig, plan: Plan) => config.presets.some((p) => isSamePlan(p.plan, plan))

/** 保存データなど、信用できない値から使える選択だけを取り出す */
export function parsePlan(config: GameConfig, value: unknown): Plan {
  if (typeof value !== 'object' || value === null) return INITIAL_PLAN
  let plan = INITIAL_PLAN
  for (const [id, mode] of Object.entries(value)) {
    if (mode !== 'self' && mode !== 'timeSaving' && mode !== 'skip') continue
    const [templateId, day, ...rest] = id.split('@')
    if (mode !== 'skip' && templateId && day && rest.length === 0) plan = addTask(config, plan, templateId, day)
    plan = setTaskMode(config, plan, id, mode)
  }
  return plan
}

/** 全角・半角、大文字・小文字、カタカナ・ひらがなの違いをなくす */
const normalize = (text: string) =>
  text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))

/** 空白で区切った言葉を、すべて含む予定を探す。空なら全部 */
export function searchTemplates(templates: TaskTemplate[], query: string): TaskTemplate[] {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  return templates.filter((t) => {
    const text = normalize(`${t.title} ${t.description} ${t.keywords}`)
    return words.every((w) => text.includes(w))
  })
}
