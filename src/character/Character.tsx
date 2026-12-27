import { use } from 'react'
import type { Avatar } from '../domain/avatar'
import { CharacterContext } from './look'
import { avatarImage } from './parts'
import './character.css'

/** 16×20マスの絵。大きさは、置く側がCSSの --dot(1マスのピクセル数)で決める */
export function Body({ avatar, alt = '' }: { avatar?: Avatar; alt?: string }) {
  const current = use(CharacterContext)
  return <img className="body-character" src={avatarImage(avatar ?? current)} width={16} height={20} alt={alt} />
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
