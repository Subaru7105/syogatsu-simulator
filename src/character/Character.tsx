import { use } from 'react'
import type { CharacterId } from '../domain/types'
import bob from './assets/character-bob.png'
import buns from './assets/character-buns.png'
import glasses from './assets/character-glasses.png'
import long from './assets/character-long.png'
import pony from './assets/character-pony.png'
import spiky from './assets/character-spiky.png'
import { CharacterContext } from './look'
import './character.css'

/** 絵は scripts/characters.mjs にあり、`npm run art` で画像にする */
const IMAGES: Record<CharacterId, string> = { bob, long, spiky, pony, buns, glasses }

/** 16×20マスの絵。大きさは、置く側がCSSの --dot(1マスのピクセル数)で決める */
export function Body({ id, alt = '' }: { id?: CharacterId; alt?: string }) {
  const current = use(CharacterContext)
  return <img className="body-character" src={IMAGES[id ?? current]} width={16} height={20} alt={alt} />
}

export function Guide({ children }: { children: string }) {
  return (
    <div className="guide">
      <span className="avatar">
        <Body />
      </span>
      <p className="guide-line" aria-live="polite">
        {children}
      </p>
    </div>
  )
}
