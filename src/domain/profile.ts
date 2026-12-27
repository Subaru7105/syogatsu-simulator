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

export const withProfile = (config: GameConfig, profile: Profile): GameConfig => ({ ...config, budgetYen: profile.moneyYen })
