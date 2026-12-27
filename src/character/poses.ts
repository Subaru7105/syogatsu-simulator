import { AVATAR_PRESETS, type Avatar } from '../domain/avatar'
import { compose, gridImage, type Layer } from './parts'

// タイトル画面で過ごす人たちの、2コマずつの仕草。文字の意味は parts.ts と同じ。

const look = (id: string, over: Partial<Avatar>): Avatar => ({ ...AVATAR_PRESETS.find((p) => p.id === id)!.avatar, item: 'none', ...over })
const frames = (avatar: Avatar, ...poses: [Layer, Layer]) => poses.map((pose) => gridImage(compose(avatar, pose)))

/** 目を右へ寄せて、右を向いて見せる */
const GAZE: Layer = { 7: '.....sk...sk....', 8: '.....sk...sk....' }

/** みかんを口へ運ぶ。足はこたつに隠れる */
export const EATING = frames(look('bob', {}), {}, {
  7: '.....s....s.....',
  8: '....kk....kk....',
  9: '.......aaa......',
  10: '......aaaass....',
  11: '.......aasso....',
  12: '.........ooO....',
})

export const WATCHING = frames(look('buns', { item: 'tea' }), GAZE, { ...GAZE, 10: '.......mm.......' })

export const RUNNING = frames(
  look('spiky', { wear: 'sweater', wearColor: 'red' }),
  { ...GAZE, 14: '.kss............', 16: '.kooo......SSSk.', 18: '...kjjkkkddk....', 19: '...kddk__kk_....' },
  { ...GAZE, 14: '............SSk.', 16: '.ksss......OOOk.', 18: '....kddkkkjjk...', 19: '...._kk__kddk...' },
)

/** 後ろ姿。顔を髪で隠し、帯の結び目を見せる。手は体の前にある */
const BACK: Layer = {
  5: '....hhhhhhhH....',
  6: '....hhhhhhhH....',
  7: '....hhhhhhhH....',
  8: '....hhhhhhhH....',
  9: '....hhhhhhhH....',
  10: '...khhhhhhHHk...',
  12: '..koooooooooOk..',
  13: '.koooooooooOOOk.',
  14: '.koooyyooyyOOOk.',
  15: '.kooyyyrryyyOOk.',
  16: '.koooyyooyyOOOk.',
}
const standing = compose(look('long', { hairStyle: 'twin', hairColor: 'black', wear: 'kimono', wearColor: 'purple' }), BACK)
/** 頭を2マス下げて、おじぎにする */
const bowing = standing.map((row, y) => (y < 2 ? row.map(() => null) : y < 14 ? row.map((c, x) => standing[y - 2]![x] ?? (y < 12 ? null : c)) : row))
export const PRAYING = [gridImage(standing), gridImage(bowing)]
