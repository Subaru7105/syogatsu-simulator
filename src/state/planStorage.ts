import { GAME_CONFIG } from '../config/gameConfig'
import { INITIAL_PLAN, parsePlan } from '../domain/plan'
import type { Plan } from '../domain/types'

const KEY = 'syogatsu-simulation:plan:v1'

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
