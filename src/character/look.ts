import { createContext } from 'react'
import { AVATAR_PRESETS, type Avatar } from '../domain/avatar'

/** 主人公が決まる前の、タイトル画面のキャラクター */
export const TITLE_CHARACTER: Avatar = AVATAR_PRESETS[0]!.avatar

/** 画面に出すキャラクター。主人公に合わせる */
export const CharacterContext = createContext<Avatar>(TITLE_CHARACTER)
