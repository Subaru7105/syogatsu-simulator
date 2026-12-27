import { drawAvatar } from './avatar'
import { pick } from './life'
import type { GameConfig, Profile } from './types'

/** 種から主人公を決める。互いに無関係で、点数の計算には使わない。所持金を超えたときの借金だけが、精神力に響く */
export function drawProfile(config: GameConfig, seed: number): Profile {
  const { profile } = config
  const between = (step: number, [min, max]: [number, number], unit = 1) =>
    min + pick(seed, step, Math.floor((max - min) / unit) + 1) * unit
  return {
    age: between(0, profile.age),
    gender: profile.genders[pick(seed, 1, profile.genders.length)]!,
    moneyYen: between(2, profile.moneyYen, profile.moneyStepYen),
    character: drawAvatar(config, seed, 3),
  }
}

/** 所持金と、年齢・性別に合った出来事を反映した設定 */
export const withProfile = (config: GameConfig, { age, gender, moneyYen }: Profile): GameConfig => ({
  ...config,
  budgetYen: moneyYen,
  activities: config.activities.map((a) => {
    const own = a.byAge?.find(({ ages: [min, max] }) => age >= min && age <= max) ?? a.byGender?.[gender]
    return own ? { ...a, title: own.title, line: own.line } : a
  }),
})
