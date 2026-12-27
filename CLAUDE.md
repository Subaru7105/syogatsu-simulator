# 正月休み、どう使う？ (syogatsu-simulation)
最初に年末年始5日間の予定を決め、1日ずつ「予定通り・好きなこと・予定外」を選んで暮らすスマホ向けブラウザゲーム。
最優先は、**選ぶたびに時計とゲージが動き、計画と気分のずれを楽しめること**。機能の数より、これを取る。

## 検証
- `npm run verify`: Lint・型・単体テスト・ビルドを並列で、続けてブラウザテスト。完成とする前に必ず通す
- 数値を変えたら `REPORT=1 npm test` で、自動プレイの点数一覧も見る
- 見た目の変更は `test-results/shots/`(スマホ縦・横、PC)の画像を目でも確かめる
- Vitestは `npm test` で起動する。`npx vitest` は、小文字のドライブ名(`c:`)で動かないことがある

## ルール
- 調整する数値は `src/config/gameConfig.ts` だけに書く。変えたら `docs/PRODUCT_SPEC.md` も直す
- `src/domain/` は純粋な計算だけ。画面・保存・現在時刻・乱数に依存しない。乱数の種は画面側から渡す(ESLintで検査)
- スマホ縦の1列が基準。360×640で、選択肢4つが見えるようにする
- まとまった変更は、`npm run verify` を通したら自動でコミットする。pushは頼まれたときだけ(mainにpushすると、Vercelで https://syogatsu-simulator.vercel.app/ に公開される)
- タスクの変更はワンタップ。確認ダイアログや必須の入力を足さない
- お金を使うこと、やめることに、点数の罰を付けない。所持金を超えた借金だけは、精神力を下げる
- キャラクターは16×20マス・16色までで、部品を `src/character/parts.ts` に描き、画面で重ねる。背景の小物は `npm run art` で画像にする。`参考/` と `提案/` はコミットしない
- 画面に出す日本語の文を足したり変えたりしたら、`src/i18n/en.ts` の英語も直す(漏れはテストが見つける)。選択肢の題名は、英語でも360pxで1行に収める
- 頼まれていない機能や、不要なライブラリを足さない。MVPの範囲外は PRODUCT_SPEC の11章
- 確かめていないことは「未確認」と報告する

## 参照
- 何を作るか: docs/PRODUCT_SPEC.md(0章が最新)
- 見た目: docs/ART_DIRECTION.md
- 受け入れ条件: docs/QUALITY_CHECKLIST.md
- なぜそうしたか: docs/DECISIONS.md
- 開発の学び: docs/KNOWLEDGE.md
