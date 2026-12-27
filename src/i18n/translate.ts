import { EN } from './en'

export const LANGS = ['ja', 'en'] as const
export type Lang = (typeof LANGS)[number]

/** 訳が要る文字を含むか */
const JAPANESE = /[\u3001-\u30ff\u3400-\u9fff\uff00-\uffef]/

/** キーの中の、数や題名が入る所。{0#} は数字だけに当たる(「趣味の時間」を「3時間」と取り違えない) */
const HOLE = /\{\d#?\}/

/** 数や題名の入る文。似た文があるときは、決まった部分の長いほうを先に当てる */
const PATTERNS = Object.keys(EN)
  .filter((key) => HOLE.test(key))
  .sort((a, b) => b.split(HOLE).join('').length - a.split(HOLE).join('').length)
  .map((key) => ({
    key,
    regex: new RegExp(`^${key.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\d\}/g, '(.+?)').replace(/\{\d#\}/g, '([\\d,:]+)')}$`),
  }))

const made = new Map<string, string>()

function toEnglish(text: string): string {
  const exact = EN[text]
  if (exact !== undefined) return exact
  if (!JAPANESE.test(text)) return text
  // 題名を並べたもの:「大掃除」「洗濯」
  if (/^(「[^」]+」)+$/.test(text)) return [...text.matchAll(/「([^」]+)」/g)].map(([, title]) => `“${toEnglish(title!)}”`).join(', ')
  for (const { key, regex } of PATTERNS) {
    const found = regex.exec(text)
    if (!found) continue
    return EN[key]!.replace(/\{(\d)(:l)?\}/g, (_, index: string, lower?: string) => {
      const part = toEnglish(found[Number(index) + 1]!)
      return lower ? part.toLowerCase() : part
    })
  }
  // 「、」でつないだ題名
  return text.includes('、') ? text.split('、').map(toEnglish).join(', ') : text
}

/**
 * 計算や保存はすべて日本語で行い、画面に出す直前にここで訳す。
 * 途中の回や過去の記録も、言葉を切り替えたその場で変わる。
 * contextは、同じ日本語を別の英語にしたいときの見出し。訳のない文は、日本語のまま返す
 */
export function translate(lang: Lang, text: string, context?: string): string {
  if (lang === 'ja') return text
  const special = context && EN[`${context}/${text}`]
  if (special) return special
  let english = made.get(text)
  if (english === undefined) {
    english = toEnglish(text)
    made.set(text, english)
  }
  return english
}
