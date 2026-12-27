import { parseRuns } from '../domain/history'
import type { PastRun } from '../domain/types'

const KEY = 'syogatsu-simulation:history:v1'

export function loadRuns(): PastRun[] {
  try {
    return parseRuns(JSON.parse(localStorage.getItem(KEY) ?? '[]'))
  } catch {
    return []
  }
}

export function saveRuns(runs: PastRun[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(runs))
  } catch {
    // 保存できなくても、開いているあいだは振り返れる
  }
}
