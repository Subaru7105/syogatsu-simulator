import { useState } from 'react'
import { Body } from '../../character/Character'
import { SWATCHES } from '../../character/parts'
import { AVATAR_PARTS, AVATAR_PRESETS, isSameAvatar, optionsOf, PART_IDS } from '../../domain/avatar'
import { GENDER_LABELS } from '../../domain/format'
import { useT } from '../../i18n/LanguageContext'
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

/** 見た目・年齢・性別・所持金を自由に決める。範囲外の値は、ブラウザ標準の入力チェックが知らせる */
export function ProfileDialog({ config, profile, drawRandom, onSave, onClose }: Props) {
  const tr = useT()
  const { limits, genders } = config.profile
  // 入力の途中で空にできるよう、文字のまま持つ
  const [age, setAge] = useState(String(profile.age))
  const [money, setMoney] = useState(String(profile.moneyYen))
  const [gender, setGender] = useState(profile.gender)
  const [character, setCharacter] = useState(profile.character)
  const [detailed, setDetailed] = useState(false)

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
            {tr('主人公の設定')}
          </h2>
          <button type="button" className="add-close" aria-label={tr('閉じる')} onClick={onClose}>
            ×
          </button>
        </header>

        <div className="avatar-editor">
          <div className="avatar-now">
            <span className="avatar-preview">
              <Body avatar={character} />
            </span>
            <fieldset className="characters">
              <legend className="visually-hidden">{tr('キャラクターの見本')}</legend>
              {AVATAR_PRESETS.map(({ id, name, avatar }) => (
                <label key={id}>
                  <input type="radio" name="character" aria-label={tr(name)} checked={isSameAvatar(character, avatar)} onChange={() => setCharacter(avatar)} />
                  <Body avatar={avatar} />
                </label>
              ))}
            </fieldset>
          </div>
          <div className="avatar-actions">
            <button type="button" className="text-button" aria-expanded={detailed} onClick={() => setDetailed(!detailed)}>
              {tr(detailed ? '項目をたたむ' : '細かく変える')}
            </button>
            <button type="button" className="text-button" onClick={() => setCharacter(drawRandom().character)}>
              {tr('見た目をおまかせ')}
            </button>
          </div>
          {detailed &&
            PART_IDS.map((part) => (
              <fieldset key={part} className="chips">
                <legend>{tr(AVATAR_PARTS[part].title)}</legend>
                {optionsOf(part).map(([id, name]) => (
                  <label key={id}>
                    <input type="radio" name={part} checked={character[part] === id} onChange={() => setCharacter({ ...character, [part]: id })} />
                    {SWATCHES[part] && <i style={{ background: SWATCHES[part][id]![0] }} />}
                    <span>{tr(name, AVATAR_PARTS[part].title)}</span>
                  </label>
                ))}
              </fieldset>
            ))}
        </div>
        <label>
          <span>{tr('年齢')}</span>
          <input type="number" inputMode="numeric" required step={1} min={limits.age[0]} max={limits.age[1]} value={age} onChange={(e) => setAge(e.target.value)} />
          <span>{tr('歳')}</span>
        </label>
        <fieldset>
          <legend>{tr('性別')}</legend>
          {genders.map((g) => (
            <label key={g}>
              <input type="radio" name="gender" checked={gender === g} onChange={() => setGender(g)} />
              <span>{tr(GENDER_LABELS[g])}</span>
            </label>
          ))}
        </fieldset>
        <label>
          <span>{tr('所持金')}</span>
          <input type="number" inputMode="numeric" required step={1} min={limits.moneyYen[0]} max={limits.moneyYen[1]} value={money} onChange={(e) => setMoney(e.target.value)} />
          <span>{tr('円')}</span>
        </label>
        <p>
          {tr(`年齢は${limits.age[0]}〜${limits.age[1]}歳、所持金は${limits.moneyYen[1].toLocaleString('ja-JP')}円まで`)}
        </p>

        <button type="submit" className="primary">
          {tr('この設定にする')}
        </button>
        <button type="button" className="text-button" onClick={shuffle}>
          {tr('ランダムで決め直す')}
        </button>
      </form>
    </SheetDialog>
  )
}
