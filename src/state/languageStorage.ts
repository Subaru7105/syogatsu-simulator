import { LANGS, type Lang } from '../i18n/translate'

const KEY = 'syogatsu-simulation:lang:v1'

/** 選んだ言葉。まだ選んでいなければ、ブラウザの言葉が日本語なら日本語、ほかは英語 */
export function loadLang(): Lang {
  try {
    const saved = LANGS.find((lang) => lang === localStorage.getItem(KEY))
    if (saved) return saved
  } catch {
    // 保存が読めなければ、ブラウザの言葉で決める
  }
  return navigator.language.toLowerCase().startsWith('ja') ? 'ja' : 'en'
}

export function saveLang(lang: Lang): void {
  try {
    localStorage.setItem(KEY, lang)
  } catch {
    // 保存できなくても、開いているあいだは切り替わる
  }
}
