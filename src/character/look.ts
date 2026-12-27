import { createContext } from 'react'
import type { CharacterId } from '../domain/types'

/** 主人公が決まる前の、タイトル画面のキャラクター */
export const TITLE_CHARACTER: CharacterId = 'bob'

/** 画面に出すキャラクター。主人公に合わせる */
export const CharacterContext = createContext<CharacterId>(TITLE_CHARACTER)
