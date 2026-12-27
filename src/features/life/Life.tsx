import kotatsu from '../../character/assets/kotatsu.png'
import moon from '../../character/assets/moon.png'
import sun from '../../character/assets/sun-small.png'
import { Body } from '../../character/Character'
import { AXIS_LABELS, formatClock, formatDate, formatDays, formatDelta, formatMinutes, formatYen, KIND_LABELS } from '../../domain/format'
import { choicesFor, isGloomy, isLastDay, isTired, remainingTasks } from '../../domain/life'
import { AXES, type Choice, type GameConfig, type LifeState, type Plan } from '../../domain/types'
import { LeaveButton } from './LeaveButton'
import { useTickingClock } from './useTickingClock'
import './life.css'

interface Props {
  config: GameConfig
  plan: Plan
  state: LifeState
  onChoose: (choiceId: string) => void
  onAuto: () => void
  /** 残りの日をすべておまかせにして、結果へ進む */
  onAutoToEnd: () => void
  onNext: () => void
  /** 続きを残して、タイトルへ戻る */
  onPause: () => void
  /** 続きも記録も残さずに、タイトルへ戻る */
  onQuit: () => void
}

export function Life(props: Props) {
  // 日ごとに作り直して、前の日の時計や演出を持ち越さない
  return props.state.phase === 'asleep' ? <Night {...props} /> : <Day key={props.state.dayIndex} {...props} />
}

function Day({ config, plan, state, onChoose, onAuto, onPause, onQuit }: Props) {
  const { clock, ticking } = useTickingClock(state.clock)
  const day = config.days[state.dayIndex]!
  const tired = isTired(config, state)
  const gloomy = isGloomy(config, state)
  const left = remainingTasks(config, plan, state)
  const budget = config.budgetYen - state.spentYen

  return (
    <div className="life">
      <header className="life-status">
        <h1 tabIndex={-1}>
          <span>{state.dayIndex + 1}日目</span> {formatDate(day.date)}
        </h1>
        <p className="life-clock num" role="timer" aria-label={`いまは${formatClock(state.clock)}`}>
          <ClockFace clock={clock} />
          {formatClock(clock)}
        </p>
        <GaugeBar label="体力" value={state.stamina} low={tired} />
        <GaugeBar label="精神力" value={state.spirit} low={gloomy} />
        <p className={`life-money num${budget < 0 ? ' is-over' : ''}`}>
          {budget < 0 ? '借金' : '残り'} <b>{formatYen(Math.abs(budget))}</b>
        </p>
      </header>

      {/* 注意は場面に重ねる。間に挟むと、出るたびに選択肢が下へずれて押し間違える */}
      <div className="life-view">
        <Scene config={config} clock={clock} />
        <div className="life-warnings" aria-live="polite">
          {tired && <p>へとへと：時間がかかる</p>}
          {gloomy && <p>気が重い：体力を余分に使う</p>}
          {budget < 0 && <p>借金中：精神力が戻りにくい</p>}
        </div>
      </div>

      <p className="life-message" aria-live="polite">
        {state.message}
      </p>

      <ul className="choices" aria-label="何をする？">
        {choicesFor(config, plan, state).map((c, i) => (
          <li key={i}>
            <ChoiceButton
              choice={c}
              start={state.clock}
              disabled={ticking || c.blocked !== null}
              onClick={() => onChoose(c.id)}
            />
          </li>
        ))}
      </ul>

      <footer className="life-footer">
        <p>{left.length > 0 ? `今日の予定 あと${left.length}つ：${left.map((t) => t.title).join('、')}` : '今日の予定は、もうありません'}</p>
        <div>
          <LeaveButton onPause={onPause} onQuit={onQuit} />
          <button type="button" className="text-button" onClick={onAuto}>
            今日はおまかせで進める
          </button>
        </div>
      </footer>
    </div>
  )
}

/** 早いか遅いかを、ひと目で伝える丸時計。針だけでは午前と午後が分からないので、18時から文字盤を暗くする */
function ClockFace({ clock }: { clock: number }) {
  return (
    <svg className={`clock-face${clock >= 18 * 60 ? ' is-night' : ''}`} viewBox="-20 -20 40 40" aria-hidden="true">
      <circle r="18" />
      <path className="clock-ticks" d="M0-15v3M15 0h-3M0 15v-3M-15 0h3" />
      <path className="clock-hour" d="M0 0v-8" transform={`rotate(${clock * 0.5})`} />
      <path className="clock-minute" d="M0 0v-13" transform={`rotate(${clock * 6})`} />
    </svg>
  )
}

function GaugeBar({ label, value, low }: { label: string; value: number; low: boolean }) {
  return (
    <div className={`gauge${low ? ' is-low' : ''}`}>
      <span>{label}</span>
      <span className="meter" aria-hidden="true">
        <span style={{ width: `${value}%` }} />
      </span>
      <b className="num">{value}</b>
    </div>
  )
}

/** 空の色と、太陽・月の位置で時間を見せる */
function Scene({ config, clock }: { config: GameConfig; clock: number }) {
  const hour = clock / 60
  const sky = hour < 10 ? 'morning' : hour < 16 ? 'day' : hour < 18 ? 'evening' : 'night'
  const [from, to] = sky === 'night' ? [18 * 60, config.life.fallAsleepAt] : [config.life.wakeAt, 18 * 60]
  const progress = Math.min(1, Math.max(0, (clock - from) / (to - from)))
  const rise = Math.sin(progress * Math.PI)
  return (
    <div className={`scene is-${sky}`} aria-hidden="true">
      <img className="scene-orb" src={sky === 'night' ? moon : sun} alt="" style={{ left: `${6 + progress * 78}%`, top: `${46 - rise * 38}%` }} />
      <Body />
      <img className="scene-kotatsu" src={kotatsu} width={24} height={10} alt="" />
    </div>
  )
}

function ChoiceButton({ choice, start, disabled, onClick }: { choice: Choice; start: number; disabled: boolean; onClick: () => void }) {
  const { kind, title, minutes, costYen, stamina, spirit, effects, debtYen, blocked } = choice
  const gains = AXES.filter((axis) => effects[axis])
  return (
    <button
      type="button"
      className={`choice is-${kind}`}
      // disabledにするとフォーカスが外れるため、見た目と動きだけを止める
      aria-disabled={disabled}
      onClick={() => !disabled && onClick()}
    >
      <span className="choice-kind">{KIND_LABELS[kind]}</span>
      <span className="choice-title">{title}</span>
      {kind === 'sleep' ? (
        <span className="choice-meta">体力と精神力を回復して、朝へ</span>
      ) : (
        <>
          <span className="choice-time num">
            {formatMinutes(minutes)} <small>→ {formatClock(start + minutes)}</small>
          </span>
          <span className="choice-meta num">
            <span>体力{formatDelta(stamina)}</span>
            <span>精神力{formatDelta(spirit)}</span>
            {costYen !== 0 && <span>{costYen > 0 ? formatYen(costYen) : `${formatYen(-costYen)}もらう`}</span>}
            {debtYen > 0 && <strong>借金になる</strong>}
            {gains.map((axis) => (
              <b key={axis}>{AXIS_LABELS[axis]}↑</b>
            ))}
          </span>
        </>
      )}
      {blocked && <span className="choice-blocked">{blocked}</span>}
    </button>
  )
}

function Night({ config, state, onNext, onAutoToEnd, onPause, onQuit }: Props) {
  const day = config.days[state.dayIndex]!
  const night = state.records.at(-1)!
  const last = isLastDay(config, state)
  const today = state.log.filter((l) => l.date === day.date)
  return (
    <div className="night">
      <Body />
      <h1 tabIndex={-1}>{state.dayIndex + 1}日目、おしまい</h1>
      <p>{state.message}</p>
      <ol className="night-log num">
        {today.map((l) => (
          <li key={l.start} className={`is-${l.kind}`}>
            <span>{formatClock(l.start)}</span> {l.title}
          </li>
        ))}
        <li className="is-sleep">
          <span>{formatClock(night.sleptAt)}</span> 就寝
        </li>
      </ol>
      {night.undone.length > 0 && <p>できなかった予定：{night.undone.map((t) => t.title).join('、')}</p>}
      {!last && (
        <dl className="night-recover num">
          <div>
            <dt>体力</dt>
            <dd>
              {night.before.stamina} → {night.after.stamina}
            </dd>
          </div>
          <div>
            <dt>精神力</dt>
            <dd>
              {night.before.spirit} → {night.after.spirit}
            </dd>
          </div>
          <div>
            <dt>起きる時刻</dt>
            <dd>{formatClock(night.wakeAt)}</dd>
          </div>
        </dl>
      )}
      {!last && night.sleptAt > config.life.bedtime && <p className="night-late">夜更かしで、回復が減って朝が遅くなった</p>}
      {!last && state.spentYen > config.budgetYen && <p className="night-late">借金が気になって、精神力があまり回復しなかった</p>}
      <button type="button" className="primary" onClick={onNext}>
        {last ? `${formatDays(config.days.length)}の結果を見る` : `${state.dayIndex + 2}日目の朝へ`}
      </button>
      {/* 昼の画面には置かない。「今日はおまかせ」と押し間違えると、残りの日が一度に終わってしまう */}
      <div className="night-more">
        <LeaveButton onPause={onPause} onQuit={onQuit} />
        {!last && (
          <button type="button" className="text-button" onClick={onAutoToEnd}>
            最後までおまかせ
          </button>
        )}
      </div>
    </div>
  )
}
