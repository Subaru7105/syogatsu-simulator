import { createContext, use } from 'react'
import { translate, type Lang } from './translate'

export const LanguageContext = createContext<{ lang: Lang; setLang: (lang: Lang) => void }>({ lang: 'ja', setLang: () => {} })

/** 日本語の文を、いまの言葉で返す関数 */
export function useT() {
  const { lang } = use(LanguageContext)
  return (text: string, context?: string) => translate(lang, text, context)
}
