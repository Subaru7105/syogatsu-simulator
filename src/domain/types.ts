import type { Avatar } from './avatar'

export const AXES = ['rest', 'hobby', 'achievement', 'relationship', 'health'] as const
export type Axis = (typeof AXES)[number]
export type AxisMinutes = Record<Axis, number>

export interface Gauges {
  stamina: number
  spirit: number
}

/** 行動1つの重さ。体力・精神力は、マイナスが消費、プラスが回復 */
export interface ActionCost extends Gauges {
  minutes: number
  /** ゲーム内の架空の値。マイナスはもらえるお金 */
  costYen: number
}

// ---- 最初に決めるプラン ----

export type TaskMode = 'self' | 'timeSaving' | 'skip'

export interface TimeSavingOption extends ActionCost {
  label: string
}

export interface TaskDefinition {
  id: string
  /** 'YYYY-MM-DD' (Asia/Tokyo) */
  day: string
  /** 休みの長さを変えても、いつも最終日に置く */
  onLastDay?: boolean
  /** その日が最終日なら出さない。最終日には、洗濯などが入るため */
  notOnLastDay?: boolean
  title: string
  description: string
  defaultMode: 'self'
  /** この時刻から始められる。0:00からの分 */
  from?: number
  self: ActionCost
  timeSaving?: TimeSavingOption
  /** やめたときに残ること。点数には影響しない */
  skip?: { note: string }
  categoryEffects: Partial<AxisMinutes>
  isOptional: boolean
  /** 一覧から自分で足した予定 */
  added?: boolean
}

/** 一覧から足せる予定。日付は、足すときに決まる */
export interface TaskTemplate {
  id: string
  title: string
  description: string
  /** 検索用の読みや言いかえ。空白区切り */
  keywords: string
  self: ActionCost
  timeSaving?: TimeSavingOption
  categoryEffects: Partial<AxisMinutes>
}

/** 休みの初日と最終日。どちらも含む 'YYYY-MM-DD' */
export interface Period {
  from: string
  to: string
}

export interface DayDefinition {
  date: string
  title: string
}

/**
 * 初期プランとの違いだけを持つ。空なら初期プラン。
 * 足した予定は「一覧のID@日付」をキーにして、選び方と一緒に持つ
 */
export type Plan = Readonly<Record<string, TaskMode>>

export interface PlannedTask {
  task: TaskDefinition
  mode: TaskMode
  /** やめたタスクは、すべて0になる */
  used: ActionCost
}

export interface DayPlan extends DayDefinition {
  tasks: PlannedTask[]
  taskMinutes: number
  freeMinutes: number
  overrunMinutes: number
  /** 予定で減る体力の合計(正の数) */
  staminaUse: number
}

export interface PlanSummary {
  days: DayPlan[]
  freeMinutes: number
  costYen: number
  /** マイナスなら予算超過 */
  remainingYen: number
  /** 予定だけで貯まる満足度 0..100 */
  axisScores: Record<Axis, number>
  timeSavingTasks: TaskDefinition[]
  skippedTasks: TaskDefinition[]
}

// ---- 1日ずつの生活 ----

export type ActivityKind = 'rest' | 'favorite' | 'unplanned' | 'late'

export interface Activity extends ActionCost {
  id: string
  kind: ActivityKind
  title: string
  /** 選んだあとのひとこと */
  line: string
  effects: Partial<AxisMinutes>
  from?: number
  until?: number
  /** 省略すると、どの日にも出る */
  days?: string[]
  /** 年齢(両端を含む)で、題名とひとことを差し替える。数値は共通なので、年齢で有利不利は出ない */
  byAge?: { ages: [number, number]; title: string; line: string }[]
  /** 性別で、題名とひとことを差し替える。数値は共通 */
  byGender?: Record<Gender, { title: string; line: string }>
}

export type ChoiceKind = 'plan' | ActivityKind | 'sleep'

/** 画面に並ぶ選択肢。数値は、いまの体調を反映したあとの値 */
export interface Choice extends ActionCost {
  id: string
  kind: ChoiceKind
  title: string
  line: string
  effects: Partial<AxisMinutes>
  /** この行動で新しく増える借金 */
  debtYen: number
  /** 選べない理由。選べるならnull */
  blocked: string | null
}

export interface LogEntry {
  date: string
  start: number
  end: number
  kind: ChoiceKind | 'routine'
  id: string
  title: string
}

export interface DayRecord {
  date: string
  sleptAt: number
  /** 寝る直前のゲージ */
  before: Gauges
  /** 翌朝のゲージと起きる時刻 */
  after: Gauges
  wakeAt: number
  undone: TaskDefinition[]
}

export interface LifeState extends Gauges {
  /** 選択肢の並びを決める種。同じ種と同じ選び方なら、同じ結果になる */
  seed: number
  dayIndex: number
  /** 0:00からの分。24時を過ぎると1440を超える */
  clock: number
  phase: 'awake' | 'asleep'
  spentYen: number
  earned: AxisMinutes
  log: LogEntry[]
  records: DayRecord[]
  message: string
}

export interface LifeResult {
  axisScores: Record<Axis, number>
  overallScore: number
  spentYen: number
  remainingYen: number
  /** 種類ごとの合計時間(分) */
  minutesByKind: Record<ChoiceKind, number>
  records: DayRecord[]
  doneCount: number
  undone: TaskDefinition[]
  unplanned: string[]
  /** 24時を過ぎて寝た日数 */
  lateNights: number
}

/** 「ざっくり」で選ぶ、休みの過ごし方。中身は、ふつうのプラン */
export interface PlanPreset {
  id: string
  title: string
  description: string
  plan: Plan
}

export type Gender = 'female' | 'male'

/** 開始のたびにランダムで決まる、主人公の条件 */
export interface Profile {
  age: number
  gender: Gender
  moneyYen: number
  /** 見た目だけに使う。年齢や性別とは結びつけない */
  character: Avatar
}

/** 途中まで遊んだ1回分。続きから同じように遊べるだけの内容を持つ */
export interface SavedRun {
  profile: Profile
  period: Period
  plan: Plan
  life: LifeState
}

/** 遊び終えた1回分。あとから振り返るために、題名も当時のまま残す */
export interface PastRun {
  /** 遊び終えた日時(ミリ秒)。1回ごとの目印も兼ねる */
  endedAt: number
  profile: Omit<Profile, 'character'>
  overallScore: number
  axisScores: Record<Axis, number>
  spentYen: number
  log: LogEntry[]
  nights: { date: string; sleptAt: number }[]
}

export interface GameConfig {
  /** 選べる日のすべて。遊ぶときは withPeriod で、選んだ期間だけにする */
  days: DayDefinition[]
  period: { default: Period; lastDayTitle: string }
  tasks: TaskDefinition[]
  extraTasks: TaskTemplate[]
  presets: PlanPreset[]
  activities: Activity[]
  /** 休みの間に使えるお金。遊ぶときは、ランダムに決まった所持金で置き換える */
  budgetYen: number
  profile: {
    genders: Gender[]
    /** 何人に1人が、めがねをかけるか */
    glassesOneIn: number
    /** 最小と最大。どちらも含む */
    age: [number, number]
    moneyYen: [number, number]
    moneyStepYen: number
    /** 自分で決めるときに入れられる範囲 */
    limits: { age: [number, number]; moneyYen: [number, number] }
  }
  /** 計画を見た案内役のひとことの、分かれ目。どれも0〜1の割合 */
  planComment: {
    /** 予定がこれより少なければ、空いた時間のことを話す */
    lightBelow: number
    /** 1種類がこれ以上なら「ほとんど」 */
    mostlyFrom: number
    /** 1種類がこれ以上で、2番目との差もあれば「多め」 */
    mainlyFrom: number
    leadBy: number
  }
  /** 初めの期間での目標。日数に比例して増減する */
  targetMinutes: AxisMinutes
  life: {
    start: Gauges
    wakeAt: number
    routines: (Gauges & { title: string; at: number; minutes: number })[]
    /** ここから「寝る」を選べる */
    sleepFrom: number
    /** ここから先の行動は「夜更かし」になる */
    lateFrom: number
    /** これより遅く寝ると、回復が減る */
    bedtime: number
    /** ここまで起きていると、寝落ちする */
    fallAsleepAt: number
    sleep: Gauges
    perLateHour: Gauges & { wakeDelayMinutes: number }
    /** 体力が低いと、行動に時間がかかる */
    tired: { below: number; minutesRate: number }
    /** 精神力が低いと、体力を余分に使う */
    gloomy: { below: number; staminaRate: number }
    /** 借金は精神力を下げる。新しく借りた¥1,000ごとの減りと、借金を抱えて寝た夜の回復の減り */
    debt: { spiritPer1000Yen: number; spiritPerNight: number }
  }
}
