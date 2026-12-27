import { useState } from 'react'
import { Body } from '../../character/Character'
import { GENDER_LABELS } from '../../domain/format'
import type { GameConfig, Profile } from '../../domain/types'
import { SheetDialog } from './SheetDialog'
import './profileDialog.css'

interface Props {
  config: GameConfig
  profile: Profile
  /** ランダムに1人を選ぶ */
  drawRandom: () => Profile
  onSave: (profile: Profile) => void
  onClose: () => void
}

/** 年齢・性別・所持金を自由に決める。範囲外の値は、ブラウザ標準の入力チェックが知らせる */
export function ProfileDialog({ config, profile, drawRandom, onSave, onClose }: Props) {
  const { limits, genders, characters } = config.profile
  // 入力の途中で空にできるよう、文字のまま持つ
  const [age, setAge] = useState(String(profile.age))
  const [money, setMoney] = useState(String(profile.moneyYen))
  const [gender, setGender] = useState(profile.gender)
  const [character, setCharacter] = useState(profile.character)

  const shuffle = () => {
    const next = drawRandom()
    setAge(String(next.age))
    setMoney(String(next.moneyYen))
    setGender(next.gender)
    setCharacter(next.character)
  }

  return (
    <SheetDialog className="profile-dialog" labelledBy="profile-title" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onSave({ age: Number(age), gender, moneyYen: Number(money), character })
        }}
      >
        <header>
          <h2 id="profile-title" tabIndex={-1} autoFocus>
            主人公の設定
          </h2>
          <button type="button" className="add-close" aria-label="閉じる" onClick={onClose}>
            ×
          </button>
        </header>

        <fieldset className="characters">
          <legend className="visually-hidden">キャラクター</legend>
          {characters.map(({ id, name }) => (
            <label key={id}>
              <input type="radio" name="character" aria-label={name} checked={character === id} onChange={() => setCharacter(id)} />
              <Body id={id} />
            </label>
          ))}
        </fieldset>
        <label>
          <span>年齢</span>
          <input type="number" inputMode="numeric" required step={1} min={limits.age[0]} max={limits.age[1]} value={age} onChange={(e) => setAge(e.target.value)} />
          <span>歳</span>
        </label>
        <fieldset>
          <legend>性別</legend>
          {genders.map((g) => (
            <label key={g}>
              <input type="radio" name="gender" checked={gender === g} onChange={() => setGender(g)} />
              <span>{GENDER_LABELS[g]}</span>
            </label>
          ))}
        </fieldset>
        <label>
          <span>所持金</span>
          <input type="number" inputMode="numeric" required step={1} min={limits.moneyYen[0]} max={limits.moneyYen[1]} value={money} onChange={(e) => setMoney(e.target.value)} />
          <span>円</span>
        </label>
        <p>
          年齢は{limits.age[0]}〜{limits.age[1]}歳、所持金は{limits.moneyYen[1].toLocaleString('ja-JP')}円まで
        </p>

        <button type="submit" className="primary">
          この設定にする
        </button>
        <button type="button" className="text-button" onClick={shuffle}>
          ランダムで決め直す
        </button>
      </form>
    </SheetDialog>
  )
}
