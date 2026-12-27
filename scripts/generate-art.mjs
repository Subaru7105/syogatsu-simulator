// キャラクターと背景の小物(こたつ、月、初日の出)のドット絵を生成する。`npm run art`
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'
import { CHARACTERS, OUTLINE } from './characters.mjs'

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

mkdirSync(OUT, { recursive: true })
for (const [id, { colors, rows }] of Object.entries(CHARACTERS)) {
  const palette = { ...colors, k: OUTLINE }
  const used = new Set(rows.join('').replaceAll('.', ''))
  if (rows.length !== 20 || rows.some((r) => r.length !== 16)) throw new Error(`${id}: 16×20マスではありません`)
  if (used.size > 12 || [...used].some((c) => !palette[c])) throw new Error(`${id}: 色が12色を超えているか、色の一覧にありません`)
  writeFileSync(join(OUT, `character-${id}.png`), png(rows.map((row) => [...row].map((c) => palette[c] ?? null))))
}
for (const [name, rows] of Object.entries(PROPS)) {
  writeFileSync(join(OUT, `${name}.png`), png(rows.map((row) => [...row].map((ch) => COLORS[ch] ?? null))))
}
writeFileSync(join(OUT, 'sun.png'), png(sun(32)))
writeFileSync(join(OUT, 'sun-small.png'), png(sun(10)))
