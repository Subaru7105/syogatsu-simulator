import type { Avatar } from '../domain/avatar'

// キャラクターの部品。横16×縦20マスの同じ位置に、顔→レンズ→表情→服→髪→めがねの枠→持ち物の順に重ねる。
// 1文字が1マス。「.」は下の絵を残し、「_」は消す。小文字が基本の色、大文字がその影。光は左上から当てる。
// s,S,p=肌とほお  h,H=髪  o,O=服  k=輪郭。ほかの文字は FIXED か、持ち物ごとの色。

/** 行番号と、その行の16マス */
export type Layer = Record<number, string>
type Palette = Record<string, string>

const FIXED: Palette = { k: '#16161c', w: '#f6ead2', n: '#2a2a33', y: '#e6bb58', r: '#c23b45', d: '#4a3530', j: '#4b5570', m: '#b5463f', a: '#f39a32' }

/** 基本、影、ほお */
const SKIN: Record<Avatar['skin'], [string, string, string]> = {
  fair: ['#fde6d6', '#e6b7a2', '#f3a79c'],
  light: ['#f8d3b4', '#dda383', '#ee9a86'],
  medium: ['#edbf94', '#c98f66', '#e08a6e'],
  tan: ['#d79a68', '#ab6f45', '#cb6f52'],
  brown: ['#a96f4c', '#7f4e36', '#c4705a'],
  deep: ['#85553b', '#5f3a28', '#ab5b48'],
}
/** 基本、影 */
const HAIR: Record<Avatar['hairColor'], [string, string]> = {
  black: ['#45464f', '#2b2c35'],
  brown: ['#6b4636', '#462c26'],
  lightBrown: ['#b0713f', '#7d4a28'],
  blond: ['#e3b95a', '#b58635'],
  grey: ['#8d939f', '#646a78'],
  white: ['#eceaf0', '#b9b8c6'],
  red: ['#b8433c', '#7f2a2c'],
  blue: ['#4560a3', '#2d3f73'],
}
const WEAR_COLOR: Record<Avatar['wearColor'], [string, string]> = {
  red: ['#c23b45', '#86283a'],
  navy: ['#3d4f87', '#28355f'],
  green: ['#4f8f6b', '#33634b'],
  purple: ['#8a5a94', '#5f3b69'],
  mustard: ['#d9a13a', '#a37223'],
  grey: ['#9297a3', '#666b78'],
}

const HEAD: Layer = {
  1: '....kkkkkkkk....',
  2: '...kssssssssk...',
  3: '..kssssssssssk..',
  4: '..kssssssssssk..',
  5: '..kssssssssssk..',
  6: '..kssssssssssk..',
  7: '..kssssssssSSk..',
  8: '..kssssssssSSk..',
  9: '..ksppssssppSk..',
  10: '...ksssssssSk...',
  11: '....kksssskk....',
}

const FACE: Record<Avatar['face'], Layer> = {
  normal: {
    7: '.....k....k.....',
    8: '.....k....k.....',
    10: '.......SS.......',
  },
  smile: {
    7: '.....k....k.....',
    8: '.....k....k.....',
    9: '...pp......pp...',
    10: '......mmmm......',
  },
  sleepy: {
    8: '....kk....kk....',
    10: '.......SS.......',
  },
  sharp: {
    6: '....kk....kk....',
    8: '.....k....k.....',
    10: '......SSSS......',
  },
}

const WEAR: Record<Avatar['wear'], Layer> = {
  hanten: {
    12: '..koonwwwwnOOk..',
    13: '.kooonwwwwnOOOk.',
    14: '.koooonwwnoOOOk.',
    15: '.kooooonnooOOOk.',
    16: '.ksssoonnooSSSk.',
    17: '..kkooooooOOkk..',
    18: '...kOOkkkkOOk...',
    19: '....kddkkddk....',
  },
  kimono: {
    12: '..koowwsswwOOk..',
    13: '.koooowwwwoOOOk.',
    14: '.koyooowwoooOyk.',
    15: '.kooyyyyyyyyOOk.',
    16: '.ksssyyrryySSSk.',
    17: '..kkooooooOOkk..',
    18: '...kOOkkkkOOk...',
    19: '....kddkkddk....',
  },
  sweater: {
    11: '....kkooOOkk....',
    12: '..koooooooooOk..',
    13: '.kooooooooooOOk.',
    14: '.koowowowowoOOk.',
    15: '.kooowowowooOOk.',
    16: '.ksssooooooSSSk.',
    17: '..kkOOOOOOOOkk..',
    18: '...kjjkkkkjjk...',
    19: '....kddkkddk....',
  },
  hoodie: {
    12: '..kOOOkkkkOOOk..',
    13: '.kooOOwOOwOOOOk.',
    14: '.kooooowoowoOOk.',
    15: '.koooOOOOOOoOOk.',
    16: '.ksssOOOOOOSSSk.',
    17: '..kkOOOOOOOOkk..',
    18: '...kjjkkkkjjk...',
    19: '....kddkkddk....',
  },
}

const HAIR_STYLE: Record<Avatar['hairStyle'], Layer> = {
  bob: {
    0: '....kkkkkkkk....',
    1: '...khhhhhhhhk...',
    2: '..khhhhhhhhHHk..',
    3: '.khhhhhhhhhhHHk.',
    4: '.khhhhhhhhhhHHk.',
    5: '.khhh.hh.hhhHHk.',
    6: '.khh........HHk.',
    7: '.khh........HHk.',
    8: '.khh........HHk.',
    9: '.khh........HHk.',
    10: '..khh......HHk..',
    11: '...kk......kk...',
  },
  long: {
    0: '....kkkkkkkk....',
    1: '...khhhhhhhhk...',
    2: '..khhhhhhhhHHk..',
    3: '.khhhhhhhhhhHHk.',
    4: '.khhhhhhhhhhHHk.',
    5: '.khhhhhhhhhhHHk.',
    6: '.khh........HHk.',
    7: '.khh........HHk.',
    8: '.khh........HHk.',
    9: '.khh........HHk.',
    10: '.khh........HHk.',
    11: '.khhk......kHHk.',
    12: '.khh........HHk.',
    13: '.khh........HHk.',
    14: '.khh........HHk.',
    15: '.khh........HHk.',
    16: '.khh........HHk.',
    17: '..kk........kk..',
  },
  spiky: {
    0: '....k.kk.kk.k...',
    1: '...khkhhkhhkhk..',
    2: '..khhhhhhhhhHk..',
    3: '.khhhhhhhhhHHHk.',
    4: '..khhhhhhhhHHk..',
    5: '.khh.hh.hh.hHHk.',
    6: '..kh........Hk..',
  },
  side: {
    0: '.....kkkkkkk....',
    1: '...kkhhhhhhhk...',
    2: '..khhhhhhhhHHk..',
    3: '..khhhhhhhhhHk..',
    4: '..khhhhh...HHk..',
    5: '..khhh......Hk..',
    6: '..kh........Hk..',
    7: '..kh........Hk..',
    8: '..kh........Hk..',
  },
  pony: {
    0: '....kkkkkkk.kk..',
    1: '...khhhhhhhkrrk.',
    2: '..khhhhhhhhHkhHk',
    3: '..khhhhhhhHHkhHk',
    4: '..khhhhhhhHHkhHk',
    5: '..khh..hhh.HkhHk',
    6: '..kh........HkHk',
    7: '..kh........HkHk',
    8: '..kh........HkHk',
    9: '..kh........HkHk',
    10: '............kkk.',
  },
  bun: {
    0: '.....kkkkkk.....',
    1: '...._khhhHk_....',
    2: '...kkkrrrrkkk...',
    3: '..khhhhhhhhHHk..',
    4: '..khhhhhhhhHHk..',
    5: '..khhh.hh.hHHk..',
    6: '..kh........Hk..',
    7: '..kh........Hk..',
    8: '..kh........Hk..',
    9: '..kh........Hk..',
  },
  twin: {
    0: '....kkkkkkkk....',
    1: '...khhhhhhhhk...',
    2: '..khhhhhhhhHHk..',
    3: 'kkkhhhhhhhhHHkkk',
    4: 'krkhhhhhhhhHHkrk',
    5: 'khkhh.hhh..hHkHk',
    6: 'khkh........HkHk',
    7: 'khkh........HkHk',
    8: 'khkh........HkHk',
    9: 'khkh........HkHk',
    10: 'khk..........kHk',
    11: '.k............k.',
  },
  buzz: {
    1: '....kkkkkkkk....',
    2: '...khhhhhhHHk...',
    3: '..khhhhhhhhHHk..',
    4: '..khh......HHk..',
    5: '..kh........Hk..',
  },
}

/** 枠は上だけ。目を囲むと、濃い肌で仮面のように見える */
const GLASSES: Layer = {
  6: '....kkk..kkk....',
  7: '.......kk.......',
}
/** 光るレンズ。目を薄めないよう、表情より下に敷く */
const LENS: Layer = {
  7: '....LLL..LLL....',
  8: '....LLL..LLL....',
}
/** レンズ越しの肌の色 */
const throughLens = (skin: string) =>
  '#' + [1, 3, 5].map((i) => Math.round((parseInt(skin.slice(i, i + 2), 16) + parseInt('e8f4ff'.slice(i - 1, i + 1), 16)) / 2).toString(16).padStart(2, '0')).join('')

const ITEM: Record<Avatar['item'], { rows: Layer; colors: Palette }> = {
  none: { rows: {}, colors: {} },
  mandarin: { rows: {
    14: '.....kkggkk.....',
    15: '....kmmgmmmk....',
    16: '....kmwmmmMk....',
    17: '.....kmmMMk.....',
  }, colors: { m: '#f39a32', M: '#cc6d22', g: '#4f8a4c' } },
  tea: { rows: {
    13: '......kkkk......',
    14: '.....kggggk.....',
    15: '.....kcccCk.....',
    16: '.....kcccCk.....',
    17: '......kkkk......',
  }, colors: { c: '#c9785a', C: '#96503c', g: '#8fae4e' } },
  mochi: { rows: {
    12: '.......kk.......',
    13: '......kmmk......',
    14: '.....kwwwwk.....',
    15: '....kwwwwWWk....',
    16: '....krrrrrrk....',
    17: '.....kkkkkk.....',
  }, colors: { w: '#fbf6ea', W: '#d9cfba', m: '#f39a32' } },
  cat: { rows: {
    12: '.....k....k.....',
    13: '....kckkkkck....',
    14: '....kccccccCk...',
    15: '....kckcckcCk...',
    16: '....kcccpccCk...',
    17: '.....kccccCk....',
  }, colors: { c: '#a5a6b0', C: '#777885', p: '#f0998a' } },
  otoshidama: { rows: {
    13: '.....kkkkkk.....',
    14: '.....kwwwwk.....',
    15: '.....kryyrk.....',
    16: '.....kwwwwk.....',
    17: '.....kwwwwk.....',
    18: '.....kkkkkk.....',
  }, colors: { w: '#fbf6ea' } },
  soba: { rows: {
    13: '......w..w......',
    14: '....kkkkkkkk....',
    15: '....kwnwnwgk....',
    16: '....krrrrrRk....',
    17: '.....krrrRk.....',
  }, colors: { n: '#b08a63', R: '#86283a', g: '#5f9a4c', w: '#f6ead2' } },
}

/** 設定画面の色見本。色を選ぶ項目だけにある */
export const SWATCHES: { [part: string]: Record<string, readonly string[]> | undefined } = { skin: SKIN, hairColor: HAIR, wearColor: WEAR_COLOR }

export type Grid = (string | null)[][]

/** 20行×16列の色。nullは透明。poseは、いちばん上に重ねる仕草 */
export function compose(avatar: Avatar, pose: Layer = {}): Grid {
  const [s, S, p] = SKIN[avatar.skin]
  const [h, H] = HAIR[avatar.hairColor]
  const [o, O] = WEAR_COLOR[avatar.wearColor]
  const base: Palette = { ...FIXED, s, S, p, h, H, o, O }
  const grid = Array.from({ length: 20 }, () => Array<string | null>(16).fill(null))
  const lay = (rows: Layer, extra: Palette = {}) => {
    const palette = { ...base, ...extra }
    for (const [y, row] of Object.entries(rows)) {
      if (row.length !== 16) throw new Error(`16マスではない行: ${row}`)
      for (const [x, code] of [...row].entries()) {
        if (code === '.') continue
        const color = code === '_' ? null : palette[code]
        if (color === undefined) throw new Error(`色が決まっていない文字: ${code}`)
        grid[Number(y)]![x] = color
      }
    }
  }
  lay(HEAD)
  if (avatar.glasses === 'on') lay(LENS, { L: throughLens(s) })
  lay(FACE[avatar.face])
  lay(WEAR[avatar.wear])
  lay(HAIR_STYLE[avatar.hairStyle])
  if (avatar.glasses === 'on') lay(GLASSES)
  lay(ITEM[avatar.item].rows, ITEM[avatar.item].colors)
  lay(pose)
  return grid
}

const cache = new Map<string, string>()

/** imgに渡せる画像にする。同じ見た目は、一度だけ作る */
export function avatarImage(avatar: Avatar): string {
  const key = JSON.stringify(avatar)
  const made = cache.get(key)
  if (made) return made
  const image = gridImage(compose(avatar))
  cache.set(key, image)
  return image
}

export function gridImage(grid: Grid): string {
  const paths = new Map<string, string>()
  grid.forEach((row, y) =>
    row.forEach((color, x) => {
      if (color) paths.set(color, `${paths.get(color) ?? ''}M${x} ${y}h1v1h-1z`)
    }),
  )
  const body = [...paths].map(([color, d]) => `<path fill="${color}" d="${d}"/>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="20" viewBox="0 0 16 20" shape-rendering="crispEdges">${body}</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
