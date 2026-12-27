// 背景の小物(こたつ、テレビ、神社、月、初日の出など)のドット絵を生成する。`npm run art`
// キャラクターは画像にせず、src/character/parts.ts の部品を画面で重ねる。
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../src/character/assets')

const COLORS = {
  k: '#6b2433', W: '#a83a4b', g: '#ecd3a2', // こたつ布団
  a: '#e8923c', m: '#b98552', n: '#8d6140', y: '#f6e7b4', // みかん、天板、月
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

/** 背景の初日の出。粗いドットの、ベタ塗りの縞 */
function sun(n) {
  const bands = ['#9c3544', '#b5484f', '#cb5f56', '#dd7f5c', '#e8a267']
  return Array.from({ length: n }, (_, y) =>
    Array.from({ length: n }, (_, x) =>
      Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) < n / 2 ? bands[Math.floor((y / n) * bands.length)] : null,
    ),
  )
}

/** 四角を順に塗って作る、形の単純な小物。[色, 左, 上, 幅, 高さ] */
const blocks = (w, h, list) => {
  const grid = Array.from({ length: h }, () => Array(w).fill(null))
  for (const [color, x, y, bw, bh] of list) for (let r = y; r < y + bh; r++) for (let c = x; c < x + bw; c++) grid[r][c] = color
  return grid
}
const RED = '#c24a3c'
const DARK_RED = '#8f2f2b'
const ROOF = '#3d4256'
const SHRINE = blocks(36, 30, [
  // 屋根は、下の段ほど広い
  ...[0, 1, 2, 3, 4, 5].map((i) => [i === 0 ? ROOF : '#5b6280', 9 - i * 1.5 - (i % 2) / 2, 1 + i, 18 + i * 3 + (i % 2), 1]),
  [ROOF, 7, 0, 2, 2], [ROOF, 27, 0, 2, 2], [ROOF, 0, 7, 36, 2],
  [RED, 3, 9, 30, 2], ['#f3e6cc', 4, 11, 28, 15], ['#4a3035', 11, 11, 14, 15],
  [RED, 4, 11, 2, 15], [RED, 30, 11, 2, 15], [DARK_RED, 10, 11, 2, 15], [DARK_RED, 24, 11, 2, 15],
  // しめ縄と紙垂、鈴
  ['#e6bb58', 12, 11, 12, 1], ['#ffffff', 13, 12, 1, 2], ['#ffffff', 22, 12, 1, 2], ['#e6bb58', 17, 12, 2, 2],
  [COLORS.m, 2, 26, 32, 2], [COLORS.n, 0, 28, 36, 2],
])
const TORII = blocks(24, 24, [
  [ROOF, 0, 0, 24, 2], [RED, 1, 2, 22, 2], [RED, 3, 8, 18, 2], [DARK_RED, 11, 4, 2, 4],
  [RED, 5, 4, 3, 20], [RED, 16, 4, 3, 20], [DARK_RED, 7, 4, 1, 20], [DARK_RED, 18, 4, 1, 20], [ROOF, 4, 22, 5, 2], [ROOF, 15, 22, 5, 2],
])
const TV = blocks(22, 19, [
  ['#2b2c35', 0, 0, 22, 14], ['#8fc1d9', 2, 2, 18, 10], ['#2b2c35', 9, 14, 4, 1], [COLORS.m, 0, 15, 22, 2], [COLORS.n, 1, 17, 20, 2],
])

mkdirSync(OUT, { recursive: true })
for (const [name, grid] of Object.entries({ shrine: SHRINE, torii: TORII, tv: TV })) writeFileSync(join(OUT, `${name}.png`), png(grid))
for (const [name, rows] of Object.entries(PROPS)) {
  writeFileSync(join(OUT, `${name}.png`), png(rows.map((row) => [...row].map((ch) => COLORS[ch] ?? null))))
}
writeFileSync(join(OUT, 'sun.png'), png(sun(32)))
writeFileSync(join(OUT, 'sun-small.png'), png(sun(10)))
