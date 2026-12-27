import type { Axis, ChoiceKind, Gender, Profile } from './types'

export const AXIS_LABELS: Record<Axis, string> = {
  rest: '休息',
  hobby: '趣味',
  achievement: '達成感',
  relationship: 'つながり',
  health: '健康',
}

export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest}分`
  return rest === 0 ? `${hours}時間` : `${hours}時間${rest}分`
}

export const formatYen = (yen: number) => `¥${yen.toLocaleString('ja-JP')}`

export const GENDER_LABELS: Record<Gender, string> = { female: '女性', male: '男性' }

export const formatProfile = (p: Omit<Profile, 'character'>) => `${p.age}歳・${GENDER_LABELS[p.gender]}・所持金${formatYen(p.moneyYen)}`

/** 増減。0は「±0」 */
export const formatDelta = (value: number) => (value === 0 ? '±0' : value > 0 ? `+${value}` : `−${-value}`)

/** 0:00からの分を時刻にする。24時を過ぎたら、翌日の時刻で見せる */
export const formatClock = (minutes: number) =>
  `${Math.floor(minutes / 60) % 24}:${String(Math.floor(minutes) % 60).padStart(2, '0')}`

/** '2027-01-03' → '1/3'。日付はAsia/Tokyoの暦日として扱い、時差の変換はしない */
export const formatDate = (isoDate: string) => {
  const [, month, day] = isoDate.split('-')
  return `${Number(month)}/${Number(day)}`
}

/** 休みの長さ。1日だけなら「間」を付けない */
export const formatDays = (count: number) => (count === 1 ? '1日' : `${count}日間`)

export const KIND_LABELS: Record<ChoiceKind, string> = {
  plan: '予定通り',
  rest: '好きなこと',
  favorite: '好きなこと',
  unplanned: '予定外',
  late: '夜更かし',
  sleep: '寝る',
}
