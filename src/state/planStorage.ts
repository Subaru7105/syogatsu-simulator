import { GAME_CONFIG } from '../config/gameConfig'
import { INITIAL_PLAN, parsePlan } from '../domain/plan'
import type { Plan } from '../domain/types'

const KEY = 'syogatsu-simulation:plan:v1'
const STYLE_KEY = 'syogatsu-simulation:style:v1'

/** 計画の決め方。rough: 過ごし方を選ぶだけ、detail: 1日ずつ決める */
export type PlanStyle = 'rough' | 'detail'

/** 保存が使えない環境(プライベートモードなど)では、保存なしで動かす */
export function loadPlan(): Plan {
  try {
    return parsePlan(GAME_CONFIG, JSON.parse(localStorage.getItem(KEY) ?? 'null'))
  } catch {
    return INITIAL_PLAN
  }
}

export function savePlan(plan: Plan): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(plan))
  } catch {
    // 保存できなくても、遊ぶことはできる
  }
}

export function loadStyle(): PlanStyle {
  try {
    return localStorage.getItem(STYLE_KEY) === 'detail' ? 'detail' : 'rough'
  } catch {
    return 'rough'
  }
}

export function saveStyle(style: PlanStyle): void {
  try {
    localStorage.setItem(STYLE_KEY, style)
  } catch {
    // 保存できなくても、遊ぶことはできる
  }
}
