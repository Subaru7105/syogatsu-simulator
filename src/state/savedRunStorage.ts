import { GAME_CONFIG } from '../config/gameConfig'
import { parseSavedRun } from '../domain/savedRun'
import type { SavedRun } from '../domain/types'

const KEY = 'syogatsu-simulation:run:v1'

export function loadSavedRun(): SavedRun | null {
  try {
    return parseSavedRun(GAME_CONFIG, JSON.parse(localStorage.getItem(KEY) ?? 'null'))
  } catch {
    return null
  }
}

export function storeSavedRun(run: SavedRun | null): void {
  try {
    if (run) localStorage.setItem(KEY, JSON.stringify(run))
    else localStorage.removeItem(KEY)
  } catch {
    // 保存できなくても、開いているあいだは続きから遊べる
  }
}
