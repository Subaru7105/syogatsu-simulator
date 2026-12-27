import { createContext } from 'react'
import type { Gender } from '../domain/types'

/** 画面に出すキャラクターの見た目。主人公の性別に合わせる */
export const LookContext = createContext<Gender>('female')
