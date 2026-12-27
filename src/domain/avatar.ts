import { pick } from './life'
import type { GameConfig } from './types'

/** 見た目の項目と選択肢。並びは、設定画面に出す順。絵は src/character/parts.ts にある */
export const AVATAR_PARTS = {
  skin: { title: '肌の色', options: { fair: 'とても明るい', light: '明るい', medium: 'ふつう', tan: '小麦色', brown: '褐色', deep: '濃い' } },
  hairStyle: { title: '髪型', options: { bob: '丸いボブ', long: 'ロング', spiky: 'ツンツン', side: '横分け', pony: 'ポニーテール', bun: 'おだんご', twin: 'ツインテール', buzz: '坊主' } },
  hairColor: { title: '髪の色', options: { black: '黒', brown: '茶', lightBrown: '明るい茶', blond: '金', grey: '白髪まじり', white: '白', red: '赤', blue: '青' } },
  face: { title: '表情', options: { normal: 'ふつう', smile: '笑顔', sleepy: '眠い', sharp: 'きりっ' } },
  glasses: { title: 'めがね', options: { none: 'なし', on: 'あり' } },
  wear: { title: '服', options: { hanten: 'はんてん', kimono: '着物', sweater: 'セーター', hoodie: 'パーカー' } },
  wearColor: { title: '服の色', options: { red: '赤', navy: '紺', green: '緑', purple: '紫', mustard: 'からし', grey: 'グレー' } },
  item: { title: '持ち物', options: { none: 'なし', mandarin: 'みかん', tea: 'お茶', mochi: '鏡もち', cat: '猫', otoshidama: 'お年玉', soba: '年越しそば' } },
} as const

export type AvatarPart = keyof typeof AVATAR_PARTS
export type Avatar = { [P in AvatarPart]: keyof (typeof AVATAR_PARTS)[P]['options'] }

export const PART_IDS = Object.keys(AVATAR_PARTS) as AvatarPart[]
export const optionsOf = (part: AvatarPart) => Object.entries(AVATAR_PARTS[part].options) as [Avatar[AvatarPart], string][]

/** すぐ選べる見本。タイトル画面で過ごす人たちの元にもなる */
export const AVATAR_PRESETS: { id: string; name: string; avatar: Avatar }[] = [
  { id: 'bob', name: '丸いボブ', avatar: { skin: 'light', hairStyle: 'bob', hairColor: 'brown', face: 'normal', glasses: 'none', wear: 'hanten', wearColor: 'red', item: 'mandarin' } },
  { id: 'long', name: 'ロングヘア', avatar: { skin: 'fair', hairStyle: 'long', hairColor: 'blue', face: 'normal', glasses: 'none', wear: 'hanten', wearColor: 'navy', item: 'tea' } },
  { id: 'spiky', name: 'つんつん短髪', avatar: { skin: 'medium', hairStyle: 'spiky', hairColor: 'black', face: 'normal', glasses: 'none', wear: 'hanten', wearColor: 'green', item: 'mochi' } },
  { id: 'pony', name: 'ポニーテール', avatar: { skin: 'light', hairStyle: 'pony', hairColor: 'lightBrown', face: 'normal', glasses: 'none', wear: 'hanten', wearColor: 'navy', item: 'cat' } },
  { id: 'buns', name: 'おだんご', avatar: { skin: 'brown', hairStyle: 'bun', hairColor: 'black', face: 'normal', glasses: 'none', wear: 'sweater', wearColor: 'mustard', item: 'otoshidama' } },
  { id: 'glasses', name: '横分けとめがね', avatar: { skin: 'medium', hairStyle: 'side', hairColor: 'grey', face: 'normal', glasses: 'on', wear: 'hanten', wearColor: 'purple', item: 'soba' } },
]

export const isSameAvatar = (a: Avatar, b: Avatar) => PART_IDS.every((part) => a[part] === b[part])

/** 項目ごとに、互いに無関係に選ぶ。めがねだけは、かける人を少なめにする */
export function drawAvatar({ profile }: GameConfig, seed: number, firstStep: number): Avatar {
  const drawn = PART_IDS.map((part, i) => {
    if (part === 'glasses') return [part, pick(seed, firstStep + i, profile.glassesOneIn) === 0 ? 'on' : 'none']
    const options = optionsOf(part)
    return [part, options[pick(seed, firstStep + i, options.length)]![0]]
  })
  return Object.fromEntries(drawn) as Avatar
}

/** 保存データから見た目を読む。6人から選んでいたころの名前も、同じ見本に読みかえる */
export function parseAvatar(value: unknown): Avatar {
  if (typeof value === 'object' && value !== null) {
    const saved = value as Record<string, unknown>
    if (PART_IDS.every((part) => optionsOf(part).some(([id]) => id === saved[part])))
      return Object.fromEntries(PART_IDS.map((part) => [part, saved[part]])) as Avatar
  }
  return (AVATAR_PRESETS.find((p) => p.id === value) ?? AVATAR_PRESETS[0]!).avatar
}
