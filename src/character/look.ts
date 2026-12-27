import { createContext } from 'react'
import { AVATAR_PRESETS, type Avatar } from '../domain/avatar'

/** 画面に出すキャラクター。主人公に合わせる */
export const CharacterContext = createContext<Avatar>(AVATAR_PRESETS[0]!.avatar)
