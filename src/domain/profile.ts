import { pick } from './life'
import type { GameConfig, Profile } from './types'

/** 種から主人公を決める。3つは互いに無関係で、どれも点数には影響しない */
export function drawProfile({ profile }: GameConfig, seed: number): Profile {
  const between = (step: number, [min, max]: [number, number], unit = 1) =>
    min + pick(seed, step, Math.floor((max - min) / unit) + 1) * unit
  return {
    age: between(0, profile.age),
    gender: profile.genders[pick(seed, 1, profile.genders.length)]!,
    moneyYen: between(2, profile.moneyYen, profile.moneyStepYen),
  }
}

/** 所持金と、年齢に合った出来事を反映した設定 */
export const withProfile = (config: GameConfig, { age, moneyYen }: Profile): GameConfig => ({
  ...config,
  budgetYen: moneyYen,
  activities: config.activities.map((a) => {
    const own = a.byAge?.find(({ ages: [min, max] }) => age >= min && age <= max)
    return own ? { ...a, title: own.title, line: own.line } : a
  }),
})
