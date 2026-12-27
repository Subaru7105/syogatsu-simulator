import { defineConfig } from '@playwright/test'

const PORT = 4179

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 6,
  timeout: 30_000,
  // ときどき落ちるテストを隠さないよう、再実行はしない
  retries: 0,
  // 言葉を指定しないと、ブラウザの初期値で英語になる
  use: { locale: 'ja-JP', baseURL: `http://localhost:${PORT}` },
  // ビルド済みのファイルを確かめる。先に `npm run build` が必要
  webServer: { command: `node node_modules/vite/bin/vite.js preview --port ${PORT} --strictPort`, port: PORT },
})
