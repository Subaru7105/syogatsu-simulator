import avatarNeutral from './assets/avatar-neutral.png'
import avatarSmile from './assets/avatar-smile.png'
import avatarSurprised from './assets/avatar-surprised.png'
import avatarThinking from './assets/avatar-thinking.png'
import bodyNeutral from './assets/body-neutral.png'
import bodySleep from './assets/body-sleep.png'
import bodySmile from './assets/body-smile.png'
import bodySurprised from './assets/body-surprised.png'
import bodyThinking from './assets/body-thinking.png'
import bodyTired from './assets/body-tired.png'
import './character.css'

/**
 * 絵は `npm run art` で作る。別の絵にするときは、この表の画像を差し替える。
 * 全身は20×31、顔は22×22の画像を、CSSで整数倍に拡大している。
 */
const AVATARS = {
  neutral: avatarNeutral,
  thinking: avatarThinking,
  smile: avatarSmile,
  surprised: avatarSurprised,
}
const BODIES = {
  neutral: bodyNeutral,
  thinking: bodyThinking,
  smile: bodySmile,
  surprised: bodySurprised,
  tired: bodyTired,
  sleep: bodySleep,
}
export type Expression = keyof typeof AVATARS
export type BodyExpression = keyof typeof BODIES

/** 大きさは、置く側がCSSの --dot(1ドットのピクセル数)で決める */
export const Body = ({ expression, alt = '' }: { expression: BodyExpression; alt?: string }) => (
  <img className="body-character" src={BODIES[expression]} width={20} height={31} alt={alt} />
)

export function Guide({ expression, children }: { expression: Expression; children: string }) {
  return (
    <div className="guide">
      <img className="avatar" src={AVATARS[expression]} width={22} height={22} alt="" />
      <p className="guide-line" aria-live="polite">
        {children}
      </p>
    </div>
  )
}
