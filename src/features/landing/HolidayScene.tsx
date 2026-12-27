import kotatsu from '../../character/assets/kotatsu.png'
import shrine from '../../character/assets/shrine.png'
import sun from '../../character/assets/sun.png'
import torii from '../../character/assets/torii.png'
import tv from '../../character/assets/tv.png'
import { useT } from '../../i18n/LanguageContext'
import { EATING, PRAYING, RUNNING, WATCHING } from '../../character/poses'
import './holidayScene.css'

/** 思い思いに正月を過ごす人たち。上の段は外、下の段は家の中 */
export function HolidayScene() {
  const tr = useT()
  return (
    <div className="holiday" role="img" aria-label={tr('神社でお参りする人、走る人、こたつでみかんを食べる人、テレビを見る人')}>
      <div className="holiday-stage">
        <img className="holiday-sun" src={sun} width={32} height={32} alt="" />
        <img className="holiday-shrine" src={shrine} width={36} height={30} alt="" />
        <img className="holiday-torii" src={torii} width={24} height={24} alt="" />
        <Person className="is-praying" frames={PRAYING} />
        <Person className="is-eating" frames={EATING} />
        <img className="holiday-kotatsu" src={kotatsu} width={24} height={10} alt="" />
        <Person className="is-watching" frames={WATCHING} />
        <i className="holiday-cushion" />
        <img className="holiday-tv" src={tv} width={22} height={19} alt="" />
        <i className="holiday-screen" />
      </div>
      <Person className="is-running" frames={RUNNING} />
    </div>
  )
}

/** 2コマを交互に見せる。動きを減らす設定では、1コマ目で止まる */
function Person({ className, frames }: { className: string; frames: string[] }) {
  return (
    <span className={`holiday-person ${className}`}>
      {frames.map((src) => (
        <img key={src} src={src} width={16} height={20} alt="" />
      ))}
    </span>
  )
}
