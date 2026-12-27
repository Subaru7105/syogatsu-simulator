// 案内役キャラクターのオリジナルドット絵(ちびキャラ)を生成する。`npm run art`
// 1文字が1ドット。左半分だけを描いて左右反転し、非対称の部分をあとから重ねる。
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../src/character/assets')

const COLORS = {
  O: '#2a2940', d: '#38385a', h: '#4a4b70', l: '#62658f', // 髪: 輪郭、影、基本、光
  b: '#a9d6ee', B: '#5b9fd0', // 髪の青いハイライト
  s: '#fff4ed', p: '#ffd3c6', q: '#ffb3a7', // 肌、影、頬
  E: '#1d4f73', e: '#2f9db8', c: '#93e6d6', M: '#c9606a', // 目の3段、口
  k: '#6b2433', W: '#a83a4b', w: '#c95a66', g: '#ecd3a2', // マフラー
  D: '#363848', C: '#53566a', K: '#f3ebdf', G: '#d9b36c', // コート、ニット、ボタン
  a: '#e8923c', m: '#b98552', n: '#8d6140', y: '#f6e7b4', // みかん、こたつの天板、月
  T: '#7e2836', t: '#4a4860', X: '#2b2a38', // スカート、タイツ、ブーツ
}

const HALF = [
  '..........',
  '......OOOO',
  '....OOllll',
  '...Ollllll',
  '..Olllllll',
  '..Olllllll',
  '.Ollllbblb',
  '.Olbhhhhhh',
  '.Ohhhhdhhh',
  '.Ohhhhdhhh',
  '.Ohdhhpdhh',
  '.Ohdhpssdh',
  '.OhdpEEspd',
  '.OhdsEEssp',
  '.Ohdseesss',
  '.Bhdsccsss',
  '.Bhdqqssss',
  '.OBdpsssss',
  '.OBhkppppp',
  '.OhBWWwWWW',
  '.OhBkWWgWW',
  '.OBdCkkkkk',
  '.OBDCCDKKK',
  '.OhDCCDKKK',
  '.OhDCGDKKK',
  '..OpDCCDKK',
  '...DCGCCDD',
  '...TTkTTkT',
  '....TTTTTT',
  '.....ttt..',
  '.....XXX..',
]
/** 短い髪とズボン。目と口の位置は同じなので、表情は共通で使える */
const HALF_MALE = [
  '..........',
  '......OOOO',
  '....OOllll',
  '...Ollllll',
  '..Olllllll',
  '..Olllllll',
  '..Olllbblb',
  '..Olbhhhhh',
  '..Ohhhhdhh',
  '..Ohhhdhhh',
  '..Ohdhpdhh',
  '..Ohdpssdh',
  '..OdpEEspd',
  '..OdsEEssp',
  '..OOseesss',
  '...psccsss',
  '...pqqssss',
  '....psssss',
  '.....ppppp',
  '....WWwWWW',
  '...kkWWgWW',
  '...DCkkkkk',
  '..DCCCDKKK',
  '..DCCCDKKK',
  '..DCCGDKKK',
  '..DDCCCDKK',
  '...pCGCCDD',
  '....tttttt',
  '....tttttt',
  '.....ttt..',
  '.....XXX..',
]
const LOOKS = { '': HALF, 'male-': HALF_MALE }
const W = 20

/** [x, y, ドット列]。空白は下の絵を残す */
const BASE = [
  // 前髪を片側へ流す
  [9, 11, ['hd', 'dp', 'ps']],
  // ぴょんと跳ねた毛
  [10, 0, [' OO', 'OlO']],
  // マフラーの垂れた端
  [11, 20, ['WgWk', 'WgWk', 'WgWk', 'gggk', 'WgWk', 'g g ']],
]
const closed = ['ss', 'ss', 'EE', 'ss']
const EXPRESSIONS = {
  neutral: [],
  // 目だけを横へ向ける
  thinking: [[5, 12, ['sEE', 'sEE', 'see', 'scc']], [13, 12, ['sEE', 'sEE', 'see', 'scc']], [10, 17, ['MM']]],
  // 目を細めて笑う
  smile: [[4, 12, ['ssss', 'sEEs', 'EssE', 'ssss']], [12, 12, ['ssss', 'sEEs', 'EssE', 'ssss']], [9, 16, ['MM']]],
  surprised: [[5, 11, ['EE']], [13, 11, ['EE']], [9, 16, ['MM', 'MM']]],
  // まぶたが半分落ちている
  tired: [[5, 12, ['ss', 'EE', 'ee', 'pp']], [13, 12, ['ss', 'EE', 'ee', 'pp']], [9, 17, ['MM']]],
  sleep: [[5, 12, closed], [13, 12, closed]],
}

/** 生活画面の小物 */
const PROPS = {
  kotatsu: [
    '..........aa............',
    '.........aaaa...........',
    'mmmmmmmmmmmmmmmmmmmmmmmm',
    'nnnnnnnnnnnnnnnnnnnnnnnn',
    '.WWWgWWWWgWWWWgWWWWgWWW.',
    '.WWWgWWWWgWWWWgWWWWgWWW.',
    '.ggggggggggggggggggggggg.',
    'WWWWgWWWWgWWWWgWWWWgWWWW',
    'WWWWgWWWWgWWWWgWWWWgWWWW',
    'kkkkkkkkkkkkkkkkkkkkkkkk',
  ].map((row) => row.slice(0, 24)),
  moon: ['...yyyy...', '.yyyyyyy..', '.yyyyy....', 'yyyyy.....', 'yyyy......', 'yyyy......', 'yyyyy.....', '.yyyyy...y', '.yyyyyyyy.', '...yyyy...'],
}

const crc = (buf) => {
  let c = ~0
  for (const b of buf) {
    c ^= b
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1
  }
  return ~c >>> 0
}
/** rowsは「色コードかnull」の2次元配列 */
function png(rows) {
  const w = rows[0].length
  const raw = Buffer.concat(
    rows.map((row) => Buffer.from([0, ...row.flatMap((c) => (c ? [...Buffer.from(c.slice(1), 'hex'), 255] : [0, 0, 0, 0]))])),
  )
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data])
    const out = Buffer.alloc(body.length + 8)
    out.writeUInt32BE(data.length)
    body.copy(out, 4)
    out.writeUInt32BE(crc(body), body.length + 4)
    return out
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(w)
  head.writeUInt32BE(rows.length, 4)
  head.set([8, 6, 0, 0, 0], 8)
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  return Buffer.concat([signature, chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

function draw(half, expression) {
  const grid = half.map((row, y) => {
    if (row.length !== W / 2) throw new Error(`${y}行目が${row.length}文字です`)
    return [...row, ...[...row].reverse()]
  })
  for (const [x, y, rows] of [...BASE, ...EXPRESSIONS[expression]])
    rows.forEach((row, j) => [...row].forEach((ch, i) => ch !== ' ' && (grid[y + j][x + i] = ch)))
  return grid.map((row) => row.map((ch) => COLORS[ch] ?? null))
}

/** 顔とマフラーの正方形。まわりに1ドットの余白を付ける */
const avatar = (grid) =>
  Array.from({ length: W + 2 }, (_, y) => Array.from({ length: W + 2 }, (_, x) => grid[y - 1]?.[x - 1] ?? null))

/** 背景の初日の出。キャラクターと同じ粗さの、ベタ塗りの縞 */
function sun(n) {
  const bands = ['#9c3544', '#b5484f', '#cb5f56', '#dd7f5c', '#e8a267']
  return Array.from({ length: n }, (_, y) =>
    Array.from({ length: n }, (_, x) =>
      Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) < n / 2 ? bands[Math.floor((y / n) * bands.length)] : null,
    ),
  )
}

mkdirSync(OUT, { recursive: true })
for (const file of readdirSync(OUT)) if (/^(hero|avatar|body)-.+\.png$/.test(file)) rmSync(join(OUT, file))
for (const [look, half] of Object.entries(LOOKS)) {
  for (const expression of Object.keys(EXPRESSIONS)) {
    writeFileSync(join(OUT, `body-${look}${expression}.png`), png(draw(half, expression)))
  }
  for (const expression of ['neutral', 'thinking', 'smile', 'surprised']) {
    writeFileSync(join(OUT, `avatar-${look}${expression}.png`), png(avatar(draw(half, expression))))
  }
}
for (const [name, rows] of Object.entries(PROPS)) {
  writeFileSync(join(OUT, `${name}.png`), png(rows.map((row) => [...row].map((ch) => COLORS[ch] ?? null))))
}
writeFileSync(join(OUT, 'sun.png'), png(sun(32)))
writeFileSync(join(OUT, 'sun-small.png'), png(sun(10)))
