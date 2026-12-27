import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const start = async (page: Page, style: 'ざっくり' | 'こまかく' = 'こまかく') => {
  await page.goto('/')
  await page.getByRole('button', { name: '正月休みをシミュレーション' }).click()
  await expect(page.getByRole('heading', { name: '5日間のプラン' })).toBeFocused()
  await page.getByRole('button', { name: style, exact: true }).click()
}
const begin = (page: Page) => page.getByRole('button', { name: 'この予定で1日目をはじめる' }).click()
const openDay = (page: Page, date: string) => page.getByRole('tab', { name: date }).click()
const DATES = ['12/30', '12/31', '1/1', '1/2', '1/3']
const totals = (page: Page) => page.getByRole('region', { name: 'プランの合計' })
const profile = (page: Page) => page.locator('.planner-profile span')
/** ランダムに決まった所持金から費用を引いた、合計欄の表示 */
const moneyAfter = async (page: Page, cost: number) => {
  const left = Number((await profile(page).textContent())!.split('¥')[1]!.replaceAll(',', '')) - cost
  return `${left < 0 ? '借金' : ''}¥${Math.abs(left).toLocaleString('ja-JP')}`
}
const choices = (page: Page) => page.getByRole('list', { name: '何をする？' }).getByRole('button')
const clock = (page: Page) => page.getByRole('timer')
const autoDay = (page: Page) => page.getByRole('button', { name: '今日はおまかせで進める' }).click()

const autoLife = async (page: Page) => {
  for (let day = 1; day <= 5; day++) {
    await expect(page.getByRole('heading', { level: 1 })).toContainText(`${day}日目`)
    await autoDay(page)
    await page.getByRole('button', { name: day < 5 ? `${day + 1}日目の朝へ` : '5日間の結果を見る' }).click()
  }
}

// 画面サイズをプロジェクトに分けると、ワーカーが毎回起動し直して遅くなる。1つのプロジェクトの中で回す
const SCREENS = {
  mobile: { viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true },
  tall: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  landscape: { viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true },
  desktop: { viewport: { width: 1280, height: 800 } },
}

for (const [screen, use] of Object.entries(SCREENS)) {
  test.describe(screen, () => {
    test.use(use)
    // 選択肢の並びを毎回同じにする
    test.beforeEach(({ page }) => page.addInitScript(() => (Math.random = () => 0.42)))

    test('5日間を暮らして結果を見て、1つ変えて2周目を始め、初期プランにも戻せる', async ({ page }) => {
      await start(page)
      await begin(page)
      await autoLife(page)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(/満足度\d+ \/ 100/)
      await page.getByRole('button', { name: '1つ変えて再挑戦' }).click()
      await page.getByRole('button', { name: /^大掃除の時間を買う/ }).click()
      await begin(page)
      // 2周目は、前の周の時計やゲージを引き継がない
      await expect(clock(page)).toHaveText('9:00')
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('1日目 12/30')
      await expect(choices(page).first()).toContainText('掃除代行に頼む')
      await autoLife(page)
      await expect(page.getByRole('list', { name: '12/30にしたこと' })).toContainText('掃除代行に頼む')
      await page.getByRole('button', { name: '初期プランに戻す' }).click()
      await expect(totals(page)).toContainText(await moneyAfter(page, 14_000))
    })

    test('年齢・性別・所持金はランダムに決まり、再挑戦では同じ人、別の人も選べる', async ({ page }) => {
      const person = /^[23]\d歳・(女性|男性)・所持金¥[\d,]+$/
      // 選ばれる人を固定する。0.42は女性、0.85は男性
      const meet = (n: number) => page.evaluate((v) => void (Math.random = () => v), n)
      await start(page)
      await expect(profile(page)).toHaveText(person)
      const first = (await profile(page).textContent())!
      await begin(page)
      const look = page.locator('.scene .body-character')
      const firstLook = (await look.getAttribute('src'))!
      await autoLife(page)
      await expect(page.getByText(first)).toBeVisible()
      await page.getByRole('button', { name: '1つ変えて再挑戦' }).click()
      await expect(profile(page)).toHaveText(first)
      await begin(page)
      await autoLife(page)
      await meet(0.85)
      await page.getByRole('button', { name: '別の人で遊ぶ' }).click()
      await expect(profile(page)).toHaveText(person)
      await expect(profile(page)).not.toHaveText(first)
      expect([first, await profile(page).textContent()].map((t) => t!.split('・')[1])).toEqual(['女性', '男性'])
      await expect(totals(page)).toContainText(await moneyAfter(page, 14_000))
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: `test-results/shots/${screen}-male-planner.png` })
      await begin(page)
      await expect(look).toBeVisible()
      expect(await look.getAttribute('src')).not.toBe(firstLook)
      // 21歳なので、「実家の片づけを手伝う」の代わりに若い人の出来事が出る
      await expect(choices(page).filter({ hasText: '予定外' })).toContainText('祖父母の家の大そうじを手伝う')
      await page.screenshot({ path: `test-results/shots/${screen}-male-life.png` })
    })

    test('年齢・性別・所持金を自由に決められ、終わったらタイトルへ戻れる', async ({ page }) => {
      await start(page)
      const open = page.getByRole('button', { name: /所持金.*変更/ })
      const dialog = page.getByRole('dialog', { name: '主人公の設定' })
      const before = (await profile(page).textContent())!
      await open.click()
      await page.keyboard.press('Escape')
      await expect(dialog).toHaveCount(0)
      await expect(open).toBeFocused()

      await open.click()
      const age = dialog.getByLabel('年齢')
      const money = dialog.getByLabel('所持金')
      const save = dialog.getByRole('button', { name: 'この設定にする' })
      await age.fill('17')
      await save.click()
      // 範囲の外と空欄は、保存せずに知らせる
      await expect(dialog).toBeVisible()
      await expect(age).toBeFocused()
      await age.fill('58')
      await dialog.getByRole('radio', { name: '男性' }).check()
      // 見た目は性別に関係なく、見本から選んで、1項目ずつ変えられる
      const presets = dialog.getByRole('group', { name: 'キャラクターの見本' })
      const preview = dialog.locator('.avatar-preview img')
      const part = (title: string) => dialog.getByRole('group', { name: title, exact: true })
      await expect(presets.getByRole('radio')).toHaveCount(6)
      await page.evaluate(() => document.fonts.ready)
      await dialog.getByRole('radio', { name: 'ロングヘア' }).check()
      await page.screenshot({ path: `test-results/shots/${screen}-avatar.png` })
      expect(await preview.getAttribute('src')).toBe(await presets.locator('label:has(:checked) img').getAttribute('src'))
      await dialog.getByRole('button', { name: '細かく変える' }).click()
      await expect(part('髪型').getByRole('radio', { name: 'ロング' })).toBeChecked()
      for (const [title, name] of [['髪型', 'ツインテール'], ['めがね', 'あり'], ['持ち物', '猫']] as const) {
        const old = await preview.getAttribute('src')
        await part(title).getByRole('radio', { name }).check()
        await expect(preview).not.toHaveAttribute('src', old!)
        // 項目を選んでいる間も、変わった見た目が見えている
        await expect(preview).toBeInViewport({ ratio: 1 })
      }
      await expect(presets.getByRole('radio', { checked: true })).toHaveCount(0)
      // 項目を開いていても、すぐ保存できる(背の低い横向きを除く)
      if (screen !== 'landscape') await expect(save).toBeInViewport({ ratio: 1 })
      await page.screenshot({ path: `test-results/shots/${screen}-avatar-detail.png` })
      const custom = await preview.getAttribute('src')
      await page.evaluate(() => void (Math.random = () => 0.85))
      await dialog.getByRole('button', { name: '見た目をおまかせ' }).click()
      await expect(preview).not.toHaveAttribute('src', custom!)
      await expect(age).toHaveValue('58')
      const chosen = await preview.getAttribute('src')
      await page.evaluate(() => void (Math.random = () => 0.42))
      await money.fill('')
      await save.click()
      await expect(money).toBeFocused()
      await money.fill('3000')
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: `test-results/shots/${screen}-profile.png` })
      expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.html}`)).toEqual([])
      await save.click()
      await expect(profile(page)).toHaveText('58歳・男性・所持金¥3,000')
      await expect(open).toBeFocused()
      await expect(totals(page)).toContainText('借金¥11,000')
      await expect(page.locator('.avatar img')).toHaveAttribute('src', chosen!)

      await open.click()
      await dialog.getByRole('button', { name: 'ランダムで決め直す' }).click()
      await dialog.getByRole('button', { name: '閉じる' }).click()
      await expect(profile(page)).toHaveText('58歳・男性・所持金¥3,000')
      await open.click()
      await dialog.getByRole('button', { name: 'ランダムで決め直す' }).click()
      await save.click()
      await expect(profile(page)).toHaveText(before)

      await begin(page)
      await autoLife(page)
      await page.getByRole('button', { name: 'タイトルへ戻る' }).click()
      await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
      await page.getByRole('button', { name: '正月休みをシミュレーション' }).click()
      await expect(page.getByRole('heading', { name: '5日間のプラン' })).toBeVisible()
    })

    test('終わったあと、いつ何をしたかと過去の結果を、読み直しても振り返れる', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByRole('button', { name: 'これまでの記録を見る' })).toHaveCount(0)
      await start(page)
      const first = (await profile(page).textContent())!
      await begin(page)
      await autoLife(page)
      const dayOne = page.getByRole('list', { name: '12/30にしたこと' })
      await expect(dayOne.getByRole('listitem').nth(1)).toHaveText('9:00大掃除予定通り')
      await expect(dayOne.getByRole('listitem').last()).toContainText('就寝')

      // 2回目は大掃除をやめる。記録は新しい順で、1回目の内容は変わらない
      await page.getByRole('button', { name: '1つ変えて再挑戦' }).click()
      await page.getByRole('button', { name: '大掃除を今回はやめる' }).click()
      await begin(page)
      await autoLife(page)
      await page.getByRole('button', { name: 'これまでの記録を見る' }).click()
      await expect(page.getByRole('heading', { name: 'これまでの記録' })).toBeFocused()
      const runs = page.locator('.history details')
      await expect(runs).toHaveCount(2)
      await expect(runs.first()).toContainText(first)
      await expect(runs.first()).not.toContainText('大掃除')
      await page.getByRole('button', { name: '結果へ戻る' }).click()
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(/満足度/)

      await page.goto('/')
      await page.getByRole('button', { name: 'これまでの記録を見る' }).click()
      await expect(runs).toHaveCount(2)
      await runs.last().locator('summary').click()
      await expect(runs.last()).toContainText('大掃除')
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: `test-results/shots/${screen}-history.png`, fullPage: true })
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
      expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.html}`)).toEqual([])
      await page.getByRole('button', { name: 'タイトルへ戻る' }).click()
      await expect(page.getByRole('button', { name: 'これまでの記録を見る' })).toBeInViewport({ ratio: 1 })
      await page.screenshot({ path: `test-results/shots/${screen}-landing-history.png` })
    })

    test('最初はざっくり選ぶだけで始められ、こまかく決めた予定にも戻せる', async ({ page }) => {
      await page.goto('/')
      await page.getByRole('button', { name: '正月休みをシミュレーション' }).click()
      const preset = (name: string) => page.getByRole('list', { name: '5日間の過ごし方' }).getByRole('button', { name })
      await expect(preset('いつもどおり')).toHaveAttribute('aria-pressed', 'true')
      await expect(page.getByRole('tab')).toHaveCount(0)
      await preset('お金で時間を買う').click()
      await expect(preset('お金で時間を買う')).toHaveAttribute('aria-pressed', 'true')
      await expect(page.locator('.outline')).toContainText('掃除代行に頼む')
      await expect(totals(page)).toContainText(await moneyAfter(page, 21_000))

      // こまかくに切り替えると、選んだ過ごし方の続きから直せる
      await page.getByRole('button', { name: 'こまかく', exact: true }).click()
      await page.getByRole('button', { name: '趣味の時間を今回はやめる' }).click()
      await page.getByRole('button', { name: 'ざっくり', exact: true }).click()
      await expect(preset('自分で決めた予定')).toHaveAttribute('aria-pressed', 'true')
      await preset('のんびり休む').click()
      await expect(page.locator('.outline')).toContainText('日帰り温泉')
      await preset('自分で決めた予定').click()
      await expect(totals(page)).toContainText(await moneyAfter(page, 20_500))

      // 決め方は、読み直しても残る
      await page.getByRole('button', { name: 'こまかく', exact: true }).click()
      await page.goto('/')
      await page.getByRole('button', { name: '正月休みをシミュレーション' }).click()
      await expect(page.getByRole('tab')).toHaveCount(5)
    })

    test('タイトル画面に過ごす人たちが映り、動きを減らす設定では止まる', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto('/')
      const scene = page.getByRole('img', { name: /お参りする人、走る人、こたつでみかんを食べる人、テレビを見る人/ })
      await expect(scene).toBeInViewport({ ratio: 1 })
      expect(await scene.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0)
      // 止まっているときも、全員が1コマ目で見えている
      const people = page.locator('.holiday-person')
      await expect(people).toHaveCount(4)
      for (const person of await people.all()) {
        await expect(person).toBeInViewport({ ratio: 0.9 })
        expect(await person.locator('img').evaluateAll((all) => all.map((img) => getComputedStyle(img).opacity))).toEqual(['1', '0'])
      }
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      expect(await scene.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBeGreaterThan(4)
    })

    test('休みの期間を12/28〜1/5で変えられ、9日間でも1日だけでも遊べる', async ({ page }) => {
      const from = page.getByRole('slider', { name: '初日' })
      const to = page.getByRole('slider', { name: '最終日' })
      const tabs = page.getByRole('tab')
      await start(page)
      const slider = page.locator('.slider')
      /** つまみを、日の番号(0〜8)から別の日まで引っぱる */
      const drag = async (day: number, target: number) => {
        await slider.scrollIntoViewIfNeeded()
        const box = (await slider.boundingBox())!
        const x = (n: number) => box.x + (box.width / 9) * (n + 0.5)
        await page.mouse.move(x(day), box.y + 20)
        await page.mouse.down()
        await page.mouse.move(x(target), box.y + 20, { steps: 6 })
        await page.mouse.up()
      }
      await expect(from).toHaveAttribute('aria-valuetext', '12/30')
      await expect(to).toHaveAttribute('aria-valuetext', '1/3')
      await expect(page.locator('.slider-day.is-on')).toHaveCount(5)
      await page.screenshot({ path: `test-results/shots/${screen}-period-default.png` })
      // 引っぱっても、キーボードでも、日付を押しても動く
      await drag(2, 0)
      await expect(from).toHaveAttribute('aria-valuetext', '12/28')
      await to.focus()
      await page.keyboard.press('ArrowRight')
      await expect(to).toHaveAttribute('aria-valuetext', '1/4')
      await page.locator('.slider-day', { hasText: '1/5' }).click()
      await expect(to).toHaveAttribute('aria-valuetext', '1/5')
      await expect(page.getByRole('heading', { name: '9日間のプラン' })).toBeVisible()
      await expect(tabs).toHaveText(['12/28', '12/29', ...DATES, '1/4', '1/5'])
      // 見ていた日のまま。横に送って、選んだ日が見える
      await expect(page.getByRole('tab', { selected: true })).toHaveText('12/30')
      await openDay(page, '1/5')
      await expect(page.getByRole('tab', { name: '1/5' })).toBeInViewport({ ratio: 1 })
      await expect(page.locator('[data-task="laundry"]')).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: `test-results/shots/${screen}-period.png` })
      expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.html}`)).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

      // 期間は読み直しても残り、途中の続きも9日間のまま
      await begin(page)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('1日目 12/28')
      await page.goto('/')
      await page.screenshot({ path: `test-results/shots/${screen}-landing-9days.png` })
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(/その\s*9\s*日間、\s*何に使う？/)
      await expect(page.locator('.landing-road li')).toHaveCount(9)
      await page.getByRole('button', { name: /^続きから/ }).click()
      for (let day = 1; day <= 9; day++) {
        await autoDay(page)
        await page.getByRole('button', { name: day < 9 ? `${day + 1}日目の朝へ` : '9日間の結果を見る' }).click()
      }
      await expect(page.getByRole('heading', { level: 1 })).toContainText('この9日間の満足度')
      await expect(page.getByRole('list', { name: '1/5にしたこと' })).toBeVisible()

      // もう片方のつまみは追い越さず、1日だけの休みで止まる。重なっても、引っぱった向きに広げられる
      await page.getByRole('button', { name: '1つ変えて再挑戦' }).click()
      await drag(0, 3)
      await drag(8, 1)
      await expect(from).toHaveAttribute('aria-valuetext', '12/31')
      await expect(to).toHaveAttribute('aria-valuetext', '12/31')
      await page.screenshot({ path: `test-results/shots/${screen}-period-1day.png` })
      await drag(3, 5)
      await expect(tabs).toHaveText(['12/31', '1/1', '1/2'])
      await drag(5, 3)
      await drag(3, 1)
      await expect(tabs).toHaveText(['12/29', '12/30', '12/31'])
      await drag(1, 3)
      await expect(page.getByRole('heading', { name: '1日のプラン' })).toBeVisible()
      await expect(tabs).toHaveText(['12/31'])
      await begin(page)
      await autoDay(page)
      await page.getByRole('button', { name: '1日の結果を見る' }).click()
      await page.getByRole('button', { name: 'これまでの記録を見る' }).click()
      await expect(page.locator('.history summary').first()).toContainText('12/31から1日・')
      await expect(page.locator('.history summary').nth(1)).toContainText('12/28から9日間・')
    })

    test('スマホの「戻る」ではゲームの外へ出ず、計画も途中の回も失わない', async ({ page }) => {
      await page.goto('about:blank')
      await start(page)
      const who = (await profile(page).textContent())!
      await page.evaluate(() => void (Math.random = () => 0.85))
      await page.goBack()
      // 計画の途中なら、同じ人の計画に戻れる
      await page.getByRole('button', { name: '正月休みをシミュレーション' }).click()
      await expect(profile(page)).toHaveText(who)
      await page.getByRole('button', { name: 'タイトルへ戻る' }).click()
      await page.getByRole('button', { name: '正月休みをシミュレーション' }).click()
      await expect(profile(page)).toHaveText(who)
      await begin(page)
      await choices(page).first().click()
      await expect(clock(page)).toHaveText('14:00')
      await page.goBack()
      await page.getByRole('button', { name: '続きから（1日目 14:00）' }).click()
      await autoLife(page)
      // 結果から開いた記録では、結果に戻る。もう一度でタイトル
      await page.getByRole('button', { name: 'これまでの記録を見る' }).click()
      await expect(page.getByRole('heading', { name: 'これまでの記録' })).toBeVisible()
      await page.goBack()
      await expect(page.getByRole('heading', { level: 1 })).toContainText('満足度')
      await page.goBack()
      await expect(page.getByRole('button', { name: '正月休みをシミュレーション' })).toBeVisible()
    })

    test('選んでも選択肢の位置が動かず、次へ進むボタンはスクロールせずに押せる', async ({ page }) => {
      // 所持金¥9,000の人。疲れと借金の注意が出る
      await page.addInitScript(() => (Math.random = () => 0.1))
      await start(page)
      await begin(page)
      const top = () => choices(page).first().evaluate((el) => Math.round(el.getBoundingClientRect().top + scrollY))
      const first = await top()
      let warned = 0
      for (let day = 1; day <= 3; day++) {
        expect(await top()).toBe(first)
        // 3日目の途中で借金になり、注意が出る
        if (day < 3) await autoDay(page)
        for (let i = 0; i < 20 && (await choices(page).count()) > 0; i++) {
          const before = await clock(page).getAttribute('aria-label')
          await page.locator('.choice[aria-disabled="false"]').first().click()
          await expect.poll(async () => (await choices(page).count()) === 0 || (await clock(page).getAttribute('aria-label')) !== before).toBe(true)
          if ((await choices(page).count()) === 0) break
          expect(await top()).toBe(first)
          warned += await page.locator('.life-warnings p').count()
        }
        const next = page.getByRole('button', { name: `${day + 1}日目の朝へ` })
        await expect(next).toBeInViewport({ ratio: 1 })
        await next.click()
      }
      expect(warned).toBeGreaterThan(0)
    })

    test('案内のひとことが予定の種類の割合で変わり、変わっても下の予定がずれない', async ({ page }) => {
      const line = page.locator('.guide-line')
      const preset = (name: string) => page.getByRole('button', { name: new RegExp(`^${name}`) })
      await start(page, 'ざっくり')
      await page.evaluate(() => document.fonts.ready)
      const heights = new Set<number>()
      const measure = async () => heights.add(await line.evaluate((el) => Math.round(el.getBoundingClientRect().height)))
      await expect(line).toHaveText('家事が多めだね。ひとつ手放してもいいかも。')
      for (const [name, text] of [['のんびり休む', '家事も休息も、'], ['思いきり楽しむ', '家事も趣味も、'], ['お金で時間を買う', '人と会う予定も趣味も、']] as const) {
        await preset(name).click()
        await expect(line).toContainText(text)
        await measure()
      }
      expect(heights.size).toBe(1)
      await page.screenshot({ path: `test-results/shots/${screen}-comment-rough.png` })

      // こまかく決めるときは、見ている日について話す
      await preset('いつもどおり').click()
      await page.getByRole('button', { name: 'こまかく', exact: true }).click()
      heights.clear()
      for (const [date, text] of [['12/31', '家事が多め'], ['1/1', '人と会う予定が多め'], ['1/2', '趣味が多め'], ['12/30', 'ほとんど家事']] as const) {
        await openDay(page, date)
        await expect(line).toContainText(text)
        await measure()
      }
      await page.getByRole('button', { name: /^大掃除の時間を買う/ }).click()
      await page.getByRole('button', { name: '年末の買い出しを今回はやめる' }).click()
      await expect(line).toHaveText('空いた時間は、ぜんぶ自分のものだよ。')
      await measure()
      expect(heights.size).toBe(1)
      await page.screenshot({ path: `test-results/shots/${screen}-comment-detail.png` })
    })

    test.describe('英語', () => {
      test.use({ locale: 'en-US' })
      test('日本語以外のブラウザでは英語になり、訳し漏れがなく、途中でも日本語に切り替えられる', async ({ page }) => {
        test.slow()
        await page.emulateMedia({ reducedMotion: 'reduce' })
        const button = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
        /** 見える文字と、読み上げだけの文字に、日本語が残っていないか */
        const check = async (name: string) => {
          await page.evaluate(() => document.fonts.ready)
          await page.screenshot({ path: `test-results/shots/${screen}-en-${name}.png`, fullPage: name === 'result' })
          const left = await page.evaluate(() => {
            const japanese = /[\u3001-\u30fb\u30fd-\u30ff\u3400-\u9fff\uff01-\uff0a\uff0c-\uffef]/
            const own = [...document.querySelectorAll('body *')].filter((el) => !el.closest('[lang="ja"]'))
            const texts = own.flatMap((el) => [
              ...[...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent!),
              ...['aria-label', 'aria-valuetext', 'placeholder', 'alt', 'title'].map((a) => el.getAttribute(a) ?? ''),
            ])
            return [document.title, ...texts].filter((text) => japanese.test(text))
          })
          expect(left, name).toEqual([])
          expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), name).toBeLessThanOrEqual(0)
          expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${name}: ${v.id} ${v.nodes[0]?.html}`)).toEqual([])
        }
        await page.goto('/')
        await expect(page.locator('html')).toHaveAttribute('lang', 'en')
        await expect(button('Simulate your New Year break')).toBeInViewport({ ratio: 1 })
        await check('landing')
        await button('Simulate your New Year break').click()
        await expect(page.getByRole('heading', { name: '5-day plan' })).toBeFocused()
        await check('rough')
        await button(/Edit$/).click()
        await button('Customize').click()
        await check('profile')
        await button('Close').click()
        await button('Detailed').click()
        for (const date of DATES) {
          await openDay(page, date)
          await check(`plan-${date.replace('/', '-')}`)
        }
        await openDay(page, '12/30')
        await button(/^Buy time for Year-end deep clean/).click()
        await button('Skip Year-end shopping').click()
        // 英語でも、日本語でも探せる
        await button('Add a plan on 12/30').click()
        await check('add')
        const search = page.getByRole('searchbox')
        await search.fill('温泉')
        await expect(page.locator('.add-list li')).toHaveCount(1)
        await search.fill('sauna')
        await button(/^Hot spring day trip/).click()
        await check('plan-changed')

        await button('Start day 1 with this plan').click()
        await expect(page.locator('.choice').last()).toHaveAttribute('aria-disabled', 'false')
        if (screen !== 'landscape') for (const choice of await page.locator('.choice').all()) await expect(choice).toBeInViewport({ ratio: 1 })
        await check('life')
        await page.locator('.choice.is-unplanned').click()
        await expect(page.locator('.choice').last()).toHaveAttribute('aria-disabled', 'false')
        await check('life-2')
        await button('Pause / quit').click()
        await check('leave')
        await button('Keep playing').click()
        await button('Autoplay today').click()
        await check('night')
        await button('On to day 2').click()

        // 中断して日本語にすると、途中の回もその場で日本語になり、読み直しても残る
        await button('Pause / quit').click()
        await button('Pause').click()
        await check('landing-paused')
        await page.getByRole('button', { name: '日本語' }).click()
        await expect(page.locator('html')).toHaveAttribute('lang', 'ja')
        await page.reload()
        await page.getByRole('button', { name: /^続きから/ }).click()
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('2日目 12/31')
        await page.goBack()
        await page.getByRole('button', { name: 'English' }).click()
        await button(/^Continue/).click()
        await button('Autoplay today').click()
        await button('Autoplay to the end').click()
        await check('result')
        await button('Play as someone else').click()
        await button('Start day 1 with this plan').click()
        // 題名は1行に収まる。2行になると、選ぶたびに次の選択肢の位置がずれる
        const titles = page.locator('.choice-title')
        for (let i = 0; i < 12 && (await titles.count()) > 0; i++) {
          expect(await titles.evaluateAll((all) => all.filter((el) => el.getBoundingClientRect().height > 30).map((el) => el.textContent))).toEqual([])
          await page.locator('.choice[aria-disabled=false]').first().click()
          await expect(page.locator('.choice[aria-disabled=false]').or(page.getByRole('heading', { name: 'Day 1 is over' })).first()).toBeVisible()
        }
        await page.goBack()
        await button('See past runs').click()
        await check('history')
      })
    })

    test('夜に「最後までおまかせ」を押すと、残りの日が進んで結果と記録に残る', async ({ page }) => {
      const rest = page.getByRole('button', { name: '最後までおまかせ' })
      await start(page)
      await begin(page)
      await expect(rest).toHaveCount(0)
      await autoDay(page)
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: `test-results/shots/${screen}-night-first.png` })
      if (screen !== 'landscape') await expect(rest).toBeInViewport({ ratio: 1 })
      await rest.click()
      await expect(page.getByRole('heading', { level: 1 })).toContainText('この5日間の満足度')
      for (const date of DATES) await expect(page.getByRole('list', { name: `${date}にしたこと` })).toBeVisible()
      // 終わった回なので、「続きから」は出ず、記録に1件だけ残る
      await page.goto('/')
      await expect(page.getByRole('button', { name: /^続きから/ })).toHaveCount(0)
      await page.getByRole('button', { name: 'これまでの記録を見る' }).click()
      await expect(page.locator('.history summary')).toHaveCount(1)
    })

    test('途中で中断すると続きから遊べ、終了すると残らない', async ({ page }) => {
      const resume = page.getByRole('button', { name: /^続きから/ })
      const leave = page.getByRole('button', { name: '中断・終了' })
      const dialog = page.getByRole('dialog', { name: 'ここで止める？' })
      const looks = async () => [await page.locator('.life-status').innerText(), await choices(page).allInnerTexts(), await page.locator('.scene .body-character').getAttribute('src')]
      await start(page)
      await page.getByRole('button', { name: /^大掃除の時間を買う/ }).click()
      await begin(page)
      await autoDay(page)
      await page.getByRole('button', { name: '2日目の朝へ' }).click()
      await choices(page).first().click()
      await expect(choices(page).last()).toHaveAttribute('aria-disabled', 'false')
      const before = await looks()

      // Escで閉じると、そのまま遊びつづけられる
      await leave.click()
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: `test-results/shots/${screen}-leave.png` })
      expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.html}`)).toEqual([])
      await page.keyboard.press('Escape')
      await expect(dialog).toHaveCount(0)
      await expect(leave).toBeFocused()

      await leave.click()
      await dialog.getByRole('button', { name: '中断する' }).click()
      await expect(resume).toContainText('2日目')
      await page.screenshot({ path: `test-results/shots/${screen}-landing-paused.png` })
      expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.html}`)).toEqual([])
      // 別の人のプランを見ても、始めるまでは続きが残る
      await page.evaluate(() => void (Math.random = () => 0.85))
      await page.getByRole('button', { name: '新しくはじめる' }).click()
      await expect(page.getByRole('heading', { name: '5日間のプラン' })).toBeFocused()
      await page.goto('/')
      await resume.click()
      expect(await looks()).toEqual(before)

      // 何も押さずに閉じても、夜の画面から続けられる
      await autoDay(page)
      await expect(page.getByRole('heading', { name: '2日目、おしまい' })).toBeVisible()
      await page.goto('/')
      await expect(resume).toContainText('2日目 夜')
      await resume.click()
      await expect(page.getByRole('heading', { name: '2日目、おしまい' })).toBeFocused()

      await leave.click()
      await dialog.getByRole('button', { name: '終了する' }).click()
      await expect(page.getByRole('button', { name: '正月休みをシミュレーション' })).toBeVisible()
      await page.reload()
      await expect(page.getByRole('button', { name: '正月休みをシミュレーション' })).toBeVisible()
      await expect(resume).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'これまでの記録を見る' })).toHaveCount(0)
    })

    test('所持金を超えると借金になり、精神力が下がることを示す', async ({ page }) => {
      // 所持金¥9,000の人
      await page.addInitScript(() => (Math.random = () => 0.1))
      await start(page, 'ざっくり')
      await expect(totals(page)).toContainText('借金¥5,000')
      await expect(page.getByText('¥5,000の借金になるね。')).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: `test-results/shots/${screen}-debt-rough.png` })
      await begin(page)
      for (let day = 1; day <= 2; day++) {
        await autoDay(page)
        await page.getByRole('button', { name: `${day + 1}日目の朝へ` }).click()
      }
      // ここまでで¥8,500。初詣の¥1,500で足りなくなる
      await expect(choices(page).first()).toContainText('借金になる')
      await choices(page).first().click()
      await expect(page.getByText('借金中：精神力が戻りにくい')).toBeVisible()
      await expect(page.locator('.life-money')).toHaveText('借金 ¥1,000')
      await expect(choices(page).last()).toHaveAttribute('aria-disabled', 'false')
      await page.screenshot({ path: `test-results/shots/${screen}-debt-life.png` })
      expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.html}`)).toEqual([])
      await autoDay(page)
      await expect(page.getByText('借金が気になって、精神力があまり回復しなかった')).toBeVisible()
    })

    test('選ぶと時計が進み、夜は寝るか夜更かしを選べる', async ({ page }) => {
      await start(page)
      await begin(page)
      await expect(choices(page)).toHaveCount(4)
      for (const label of ['予定通り', '好きなこと', '予定外']) await expect(choices(page).filter({ hasText: label }).first()).toBeVisible()
      // 続けて2回押しても、1つしか進まない
      await choices(page).first().dblclick()
      await expect(clock(page)).toHaveText('14:00')
      // 丸時計は2時ちょうど（短針60度、長針0度）で、まだ昼の色
      const angle = async (hand: string) => Number((await clock(page).locator(hand).getAttribute('transform'))!.match(/[\d.]+/)![0]) % 360
      expect([await angle('.clock-hour'), await angle('.clock-minute')]).toEqual([60, 0])
      await expect(clock(page).locator('.is-night')).toHaveCount(0)
      for (let i = 0; i < 12 && (await choices(page).filter({ hasText: '夜更かし' }).count()) === 0; i++) {
        const before = await clock(page).getAttribute('aria-label')
        await choices(page).filter({ hasText: '好きなこと' }).first().click()
        await expect(clock(page)).not.toHaveAttribute('aria-label', before!)
      }
      await expect(choices(page).last()).toContainText('今日はもう寝る')
      for (let i = 0; i < 6 && (await page.getByText('おしまい').count()) === 0; i++) {
        await choices(page).filter({ hasText: '夜更かし' }).first().click()
        await page.waitForTimeout(700)
      }
      await expect(page.getByText('そのまま寝落ちしてしまった……。')).toBeVisible()
      await page.getByRole('button', { name: '2日目の朝へ' }).click()
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('2日目 12/31')
      await expect(page.getByText('まだ眠い')).toBeVisible()
    })

    test('「+」から予定を探して足し、当日の選択に出て、外すこともできる', async ({ page }) => {
      await start(page)
      const plus = page.getByRole('button', { name: '12/30に予定を追加' })
      const dialog = page.getByRole('dialog', { name: '12/30に予定を追加' })
      await expect(page.getByRole('button', { name: /に予定を追加$/ })).toHaveCount(1)
      await plus.click()
      await expect(dialog).toBeInViewport({ ratio: 0.9 })
      // キーボードが一覧を隠さないよう、検索欄には自動で合わせない
      await expect(dialog.getByRole('searchbox')).not.toBeFocused()
      await dialog.getByRole('searchbox').fill('宇宙旅行')
      await expect(dialog.getByText('「宇宙旅行」は、まだ一覧にありません。')).toBeVisible()
      const request = dialog.getByRole('link', { name: /開発者にリクエスト/ })
      await expect(request).toBeInViewport()
      await expect(request).toHaveAttribute('href', /^https:\/\/docs\.google\.com\/forms\/.+\/viewform$/)
      // ブラウザ標準の動きで、1回目のEscは検索の文字を消し、2回目で閉じる
      await page.keyboard.press('Escape')
      await expect(dialog.getByRole('searchbox')).toHaveValue('')
      await page.keyboard.press('Escape')
      await expect(dialog).toHaveCount(0)
      await expect(plus).toBeFocused()

      await plus.click()
      await dialog.getByRole('searchbox').fill('だんしゃり')
      await page.screenshot({ path: `test-results/shots/${screen}-search.png` })
      await dialog.getByRole('button', { name: /断捨離する/ }).click()
      await expect(dialog).toHaveCount(0)
      await expect(page.locator('[data-task^="declutter@"]')).toBeFocused()
      await expect(page.locator('[data-task^="declutter@"]')).toBeInViewport()
      await expect(totals(page)).toContainText('29時間')
      await page.getByRole('button', { name: /^断捨離するの時間を買う/ }).click()
      await expect(totals(page)).toContainText('31時間')

      await plus.click()
      await expect(dialog.getByRole('button', { name: /断捨離する/ })).toBeDisabled()
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: `test-results/shots/${screen}-add.png` })
      expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.html}`)).toEqual([])
      await dialog.getByRole('button', { name: '閉じる' }).click()

      // 読み直しても残り、当日の選択肢に出る
      await start(page)
      for (const name of ['大掃除', '年末の買い出し', '趣味の時間']) await page.getByRole('button', { name: `${name}を今回はやめる` }).click()
      await begin(page)
      await expect(choices(page).first()).toContainText('不用品回収に来てもらう')

      await page.getByRole('button', { name: '中断・終了' }).click()
      await page.getByRole('button', { name: '終了する' }).click()
      await start(page)
      await page.getByRole('button', { name: '断捨離するを予定から外す' }).click()
      await expect(page.locator('[data-task^="declutter@"]')).toHaveCount(0)
      await expect(plus).toBeFocused()
    })

    for (const reducedMotion of ['no-preference', 'reduce'] as const) {
      test(`選んだあと、時計が一瞬でも戻らない（動き: ${reducedMotion}）`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion })
        await start(page)
        await begin(page)
        // 1コマだけの表示も逃さないよう、時計の書き換えをすべて記録する
        await clock(page).evaluate((el) => {
          const seen = [el.textContent!]
          Object.assign(window, { seenClocks: seen })
          new MutationObserver(() => seen.push(el.textContent!)).observe(el, { childList: true, characterData: true, subtree: true })
        })
        for (let i = 0; i < 3; i++) {
          await choices(page).filter({ hasText: '好きなこと' }).first().click()
          await expect(choices(page).last()).toHaveAttribute('aria-disabled', 'false')
        }
        const seen = await page.evaluate(() => (window as unknown as { seenClocks: string[] }).seenClocks)
        const minutes = seen.map((text) => Number(text.split(':')[0]) * 60 + Number(text.split(':')[1]))
        expect(minutes.length).toBeGreaterThan(3)
        expect(minutes).toEqual([...minutes].sort((a, b) => a - b))
      })
    }

    test('予定はワンタップで変えて戻せ、読み直しても残り、壊れた保存でも始められる', async ({ page }) => {
      await start(page)
      const skips = page.getByRole('button', { name: /を今回はやめる$/ })
      const buys = page.getByRole('button', { name: /の時間を買う/ })
      const undos = page.getByRole('button', { name: /を元に戻す$/ })
      await expect(skips).toHaveCount(3)
      await page.getByRole('button', { name: /^大掃除の時間を買う/ }).click()
      await expect(totals(page)).toContainText('35時間')
      await expect(page.getByRole('button', { name: '大掃除を元に戻す' })).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(totals(page)).toContainText('31時間30分')
      for (const [date, count] of [['12/30', 2], ['12/31', 1], ['1/3', 1]] as const) {
        await openDay(page, date)
        await expect(buys).toHaveCount(count)
        for (let left = count; left > 0; left--) await buys.first().click()
        await expect(undos).toHaveCount(count)
      }
      await expect(totals(page)).toContainText(await moneyAfter(page, 21_000))
      await start(page)
      await expect(undos).toHaveCount(2)
      await page.evaluate(() => localStorage.setItem('syogatsu-simulation:plan:v1', '{broken'))
      await start(page)
      await expect(undos).toHaveCount(0)
      await expect(totals(page)).toContainText('31時間30分')
    })

    test('日付タブで1日ずつ見られ、時間のバーは何の時間かを文字で示す', async ({ page }) => {
      await start(page)
      const tabs = page.getByRole('tab')
      const bar = page.locator('.day-time')
      await expect(tabs).toHaveText(DATES)
      await expect(bar).toHaveText('食事・身支度4時間予定8時間自由時間4時間')
      // 下まで見ていても、タブは上に残り、次の日は先頭から見える
      await page.getByRole('button', { name: '12/30に予定を追加' }).scrollIntoViewIfNeeded()
      await expect(tabs.last()).toBeInViewport({ ratio: 1 })
      await openDay(page, '1/3')
      await expect(page.getByRole('heading', { name: '休みの締めくくり' })).toBeInViewport({ ratio: 1 })
      await page.keyboard.press('ArrowRight')
      await expect(tabs.first()).toBeFocused()
      await expect(page.getByRole('heading', { name: '年末の準備' })).toBeVisible()

      // 詰め込んで自由時間が短くなっても文字は切れず、超過は別の日を見ていてもタブで分かる
      const add = async (name: RegExp) => {
        await page.getByRole('button', { name: '12/30に予定を追加' }).click()
        await page.getByRole('dialog').getByRole('button', { name }).click()
      }
      const clipped = () => bar.evaluate((el) => el.scrollWidth > el.clientWidth || [...el.children].some((c) => c.scrollWidth > c.clientWidth))
      await add(/映画を観に行く/)
      await expect(bar).toContainText('自由時間1時間')
      expect(await clipped()).toBe(false)
      await add(/日帰り温泉/)
      await expect(bar).not.toContainText('自由時間')
      expect(await clipped()).toBe(false)
      await openDay(page, '12/31')
      await expect(tabs.first()).toHaveText('12/30時間超過')
      await page.evaluate(() => scrollTo(0, 0))
      await page.screenshot({ path: `test-results/shots/${screen}-tabs.png` })
      expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.html}`)).toEqual([])
    })

    test('どの画面もはみ出さず、アクセシビリティ検査を通り、大事なボタンが最初から見える', async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const check = async (name: string) => {
        await page.evaluate(() => document.fonts.ready)
        await page.screenshot({ path: `test-results/shots/${screen}-${name}.png`, fullPage: name === 'result' })
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), name).toBeLessThanOrEqual(0)
        const { violations } = await new AxeBuilder({ page }).analyze()
        expect(violations.map((v) => `${name}: ${v.id} ${v.nodes[0]?.html}`)).toEqual([])
      }
      await page.goto('/')
      await expect(page.getByRole('button', { name: '正月休みをシミュレーション' })).toBeInViewport({ ratio: 1 })
      await check('landing')
      await start(page)
      await check('planner')
      await page.getByRole('button', { name: 'ざっくり', exact: true }).click()
      await check('rough')
      await begin(page)
      await expect(choices(page).last()).toHaveAttribute('aria-disabled', 'false')
      if (screen !== 'landscape') await expect(choices(page).last()).toBeInViewport({ ratio: 1 })
      await check('life')
      await choices(page).filter({ hasText: '予定外' }).click()
      await expect(choices(page).last()).toHaveAttribute('aria-disabled', 'false')
      await autoDay(page)
      await check('night')
      await page.getByRole('button', { name: '2日目の朝へ' }).click()
      for (let i = 0; i < 12 && (await choices(page).filter({ hasText: '夜更かし' }).count()) === 0; i++) {
        await choices(page).and(page.locator('[aria-disabled=false]')).first().click()
        await page.waitForTimeout(700)
      }
      await check('late')
      for (let day = 2; day <= 5; day++) {
        await autoDay(page)
        await page.getByRole('button', { name: day < 5 ? `${day + 1}日目の朝へ` : '5日間の結果を見る' }).click()
      }
      await check('result')
      expect(errors).toEqual([])
    })
  })
}
