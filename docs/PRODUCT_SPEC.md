# Product Specification — 正月休み、どう使う？

- Status: MVP specification / initial values are tunable assumptions
- Project identifier: `syogatsu-simulation` (preserve the user's chosen spelling)
- Provisional display title: **正月休み、どう使う？**
- English subtitle: **SHOGATSU SIMULATOR**
- Scenario: **2026-12-30 to 2027-01-03 (5 days) by default; any period within 2026-12-28 to 2027-01-05**
- Locale/time zone: Japanese and English / `Asia/Tokyo`
- Initial audience: people in their 20s–30s who feel short on time

## 0. Day-by-day life (2026-12-27, takes precedence)

At the user's request the instant simulation became a day-by-day life the player lives through. Where this section conflicts with sections 3–8 and 12, follow this section. Exact numbers live in `src/config/gameConfig.ts`.

**Flow:** landing → decide the five-day plan → live days 1–5 → result. The plan can still be started without changing anything.

**Landing art** — a two-tier scene of small people spending the holiday their own way: praying at a shrine, jogging, eating a mandarin at the kotatsu and watching TV. Each has a two-frame motion; with reduced motion the scene is still.

**Protagonist** — age (20–39), gender (female / male) and money on hand (¥8,000–¥40,000 in ¥1,000 steps) are drawn at random, independently, each time the game is started from the landing screen. Money on hand replaces the fixed ¥18,000 budget; gender changes three other surprise events; age changes five of the ten surprise events (–25 / 26–32 / 33–). All variants share the same numbers, so age and gender never affect the score; money matters only through debt. The look (skin, hairstyle, hair color, expression, glasses, clothes, clothes color, item) is also drawn at random, independent of age and gender; one in four wears glasses. `1つ変えて再挑戦` keeps the person so plans can be compared; `別の人で遊ぶ` draws a new one and keeps the plan. On the plan screen the player can also set all three freely (age 18–99, money ¥0–¥1,000,000), pick one of six preset looks or change each part, or redraw them. `タイトルへ戻る` on the result screen returns to the landing screen; starting again draws a new person and keeps the plan.

**Planning style** — a switch in the plan header chooses `ざっくり` (first-time default: pick one of five ways to spend the holiday) or `こまかく` (day tabs, one item at a time). It can be changed at any time, both edit the same plan, and the choice is remembered. A plan edited by hand stays available as `自分で決めた予定` until the page is closed.

**Comment while planning** — the character's line depends on what the planned time is made of: chores, rest, hobby, achievement, relationship, health. `ざっくり` looks at the whole holiday, `こまかく` at the day shown. A kind with 65% or more is called `ほとんど`/`ばかり`; 35% or more with a 10-point lead is `多め`; otherwise the top two are named as balanced. If plans fill under 20% of the available time after buying time or skipping, or there are none, the line is about the free time instead. Debt always comes first. Lines never judge, and the bubble keeps its height.

**Languages** — Japanese and English. The first visit follows the browser: Japanese if it is Japanese, English otherwise. The title screen has a switch, and the choice is remembered. Switching also changes an unfinished run and past records. Amounts stay in yen. The request form and the browser's own input messages are not translated by the game.

**Looking back** — the result shows a timeline (`いつ何をしたか`) of every action by day and time. The last 20 finished runs are stored on the device only and can be opened from the result and landing screens (`これまでの記録`).

**Holiday period** — a slider under the plan title sets the first and last day with two round handles, from 1 to 9 days within 12/28–1/5. Each day has a tick and a date, and the line between the handles is filled. Dragging, arrow keys and tapping a day all work. The default is 12/30–1/3 and the choice is remembered. The handles cannot pass each other; they stop at a single day, from which dragging either way widens the holiday again.
- Dated items stay on their date and disappear when it is outside the period; edits to them are kept and return with the date. `洗濯` and `休み明けの準備` always move to the last day. 12/28, 12/29, 1/4 and 1/5 have one light item each, and so does 1/3 when it is not the last day.
- Score targets scale with the number of days, so periods stay comparable. Money on hand does not change.
- Text such as `5日間` follows the chosen length. A run keeps its own period when paused, and records show it.

**Pausing and quitting** — `中断・終了` is available at any time of day and at night. `中断する` returns to the title, where `続きから` resumes the same day, time, gauges and choices; `終了する` drops the run without a record. An unfinished run is also saved on the device after every action, so closing the browser does not lose it. Only one is kept, and starting day 1 of a new run replaces it.

**Debt** — spending beyond the money on hand is allowed but becomes debt. Each newly borrowed ¥1,000 lowers spirit by 4 on that action (shown beforehand), and sleeping in debt restores 10 less spirit. The score has no direct deduction.

**Planning screen (`こまかく`)** — date tabs for the chosen period stay at the top and show one day at a time; six or more scroll sideways. A day over its available time is marked `時間超過` on its tab. The time bar names each part and its length inside the bar (`食事・身支度` / `予定` / `自由時間`); short parts keep enough width for the text, so lengths are approximate. The bottom totals cover all five days, with axis names inside their meters.

**Adding plan items** — a wide `＋` button under each day opens a dialog with a searchable catalogue. An item can be added once per day, supports the same options as other items, and can be removed. Free-text items are still out of scope; a link to a Google Form lets players request missing ones (`src/config/links.ts`).

**One day**
- The day starts in the morning (08:00). Breakfast, lunch and dinner/bath pass automatically (240 minutes in total).
- The player repeatedly picks one of 3–4 choices. Each choice advances the clock and changes the gauges. A round clock beside the digits shows early or late at a glance; its face turns dark from 18:00.
  - `予定通り` — the next unfinished plan item the player can afford
  - `好きなこと` — rest, or fun
  - `予定外` — a surprise with a large gain that costs time, money or energy; each happens at most once per run
- From 21:00 `寝る` appears. From 23:00 the choices become the plan item, staying up late (`夜更かし`) and `寝る`. At 27:00 the character falls asleep.
- Plan items not finished before midnight are lost. This has no score penalty.
- `今日はおまかせで進める` plays the rest of the day automatically.
- `最後までおまかせ` on the night screen plays all remaining days the same way and goes to the result. It is not on the day screen, where a mistaken tap would end the whole run.

**Gauges** — stamina (体力) and spirit (精神力), 0–100, carried over between days
- Below 30 stamina, tiring actions take 25% longer. Below 30 spirit, they use 50% more stamina.
- An action the gauges cannot pay for is shown but cannot be chosen, with the reason. A restful choice is always possible.
- Sleep restores +65 stamina / +20 spirit. Each hour past midnight removes 15 / 6 of that and delays waking by 30 minutes.

**Score** — still the mean of five axes, from minutes actually spent. Targets for five days: rest 1,600 / hobby 800 / achievement 480 / relationship 660 / health 420. Only chosen rest counts as rest. Money, skipped items and staying up never deduct points directly; debt and staying up act through the gauges.

**Reproducibility** — the offered choices come from a seed. The same seed, plan and choices give the same result.

**Layout** — designed for portrait phones; wider screens show the same single column in the center.

## 1. Product vision

A short, playful simulation that helps users experience how their five-day New Year holiday changes when they decide what to do, what not to do, and when to spend money to save time or effort.

The product is not a conventional task manager. It should communicate:

- Not every task needs to be completed.
- Choosing not to do something can be a valid decision.
- Paying for a service can be a rational way to buy time and reduce effort.
- The value of saved time depends on what the user does with it.
- A satisfying holiday is not the same as a holiday with the most completed tasks.

## 2. Target user

Initial audience: people in their 20s–30s, especially busy students and working adults who feel they have too little time for rest, hobbies, relationships, health, or personal development.

This is a targeting hypothesis, not an age restriction. Do not block other age groups.

## 3. Core experience and UX principles

### 3.1 Core loop

1. The user opens the landing page.
2. The user starts immediately; no sign-up or questionnaire is required.
3. A complete five-day sample plan is already populated.
4. The user optionally changes only the tasks they care about.
5. The user runs the five-day simulation.
6. The app shows five satisfaction scores and the time, money, and energy outcomes.
7. The user changes one or two decisions and runs it again.

### 3.2 Interaction minimization

- Do not ask users to create tasks.
- Do not show a required three-way decision for every task.
- Default state for an eligible task is “do it yourself”.
- The only primary task actions are:
  - `時間を買う` — switch to the preset time-saving service option; only show when supported.
  - `今回はやめる` — skip this task.
- Provide a small `元に戻す` action after a change. Returning to the default means doing it yourself.
- Update time, cost, effort, and category effects immediately after a tap.
- A user must be able to run the initial plan without changing anything.
- Avoid modal confirmations for simple task changes.
- Goal: a first result in roughly 10–30 seconds after the user understands the opening screen. This is a design target, not a hard technical guarantee.

### 3.3 Landing-page principle

The first screen should make users curious and invite them to try the simulation. Lead with a bold headline, date range, character artwork, one-line value proposition, and one prominent start CTA. Do not lead with a long explanation or feature list.

Suggested copy:

- Headline: `その5日間、何に使う？`
- Date: `12.30 — 01.03`
- Supporting line: `全部やらなくていい。時間はお金で買える。`
- CTA: `正月休みをシミュレーション`
- Reassurance: `登録不要・すぐに結果がわかる`

## 4. Scenario and resource model

### 4.1 Date range

The default five days (section 0 describes other periods):

- 2026-12-30 — 年末の準備
- 2026-12-31 — 年越し
- 2027-01-01 — 新年
- 2027-01-02 — 自分の時間
- 2027-01-03 — 休みの締めくくり

Use `Asia/Tokyo` for all date labels and calculations. Store dates in ISO format.

### 4.2 Daily time

- Waking-time budget: 16 hours/day (08:00–24:00, 960 minutes).
- A fixed daily routine block of 240 minutes is reserved for ordinary life activities such as meals, grooming, and small transitions. This is not an editable task.
- Remaining time is used by the preset tasks and free/rest time.
- `freeMinutes = max(0, 960 - 240 - sum(selectedTaskDurationMinutes))`.
- If selected tasks exceed the remaining 720 minutes, show the daily overrun clearly. Keep the simulation available; set free time to zero and show the number of minutes by which the plan exceeds the day. Do not silently drop tasks or move them to another day in the MVP.

### 4.3 Money

- Shared five-day budget: **¥18,000**.
- Each task option has an all-in game cost. Use fictional balancing values, not claims about actual service prices.
- Track cumulative expenditure and remaining budget.
- Going over budget should show a clear warning and overage. Do not automatically make low spending equal a higher satisfaction score.

### 4.4 Energy / effort

- Starting energy: 100 each day.
- Each task option has an `effort` value from 0 to 100.
- Daily ending energy: `clamp(100 - totalEffort + recovery, 0, 100)`.
- Recovery: `min(40, floor(freeMinutes / 30) * 2)`.
- Energy resets to 100 at the beginning of each day in the MVP. No multi-day fatigue carryover.
- Display energy as a supporting resource metric, not as a sixth satisfaction category.

## 5. Five-day default plan and task catalogue

All values below are initial game-balance assumptions. Keep them in a single typed data/config module so they can be tuned without changing UI code.

A task option contains:

- `id`, `day`, `title`, `description`
- `defaultMode`: `self`
- `self`: duration minutes, cost yen, effort
- optional `timeSaving`: duration minutes, all-in cost yen, effort, short label
- optional `skip`: consequence label / carryover note
- `categoryEffects`: activity minutes credited to one or more satisfaction axes
- `isOptional`: boolean

### 5.1 Default tasks

| Date | Task | Default self option | Time-saving option | Category effect |
|---|---|---:|---:|---|
| 12/30 | 大掃除 | 240 min / ¥0 / effort 35 | 30 min / ¥3,000 / effort 5 | none |
| 12/30 | 年末の買い出し | 150 min / ¥3,500 / effort 20 | 30 min / ¥4,000 / effort 5 | none |
| 12/30 | 趣味の時間 | 90 min / ¥500 / effort 10 | none | Hobby +90 min |
| 12/31 | 食事の準備 | 240 min / ¥2,500 / effort 35 | 30 min / ¥4,500 / effort 5 | none |
| 12/31 | 年越しを楽しむ | 180 min / ¥2,000 / effort 15 | none | Relationship +180 min |
| 01/01 | 初詣・散歩 | 120 min / ¥1,500 / effort 20 | none | Health +60 min |
| 01/01 | 家族・友人との交流 | 180 min / ¥2,000 / effort 20 | none | Relationship +180 min |
| 01/02 | 趣味・外出 | 180 min / ¥2,000 / effort 20 | none | Hobby +180 min |
| 01/02 | 運動 | 60 min / ¥0 / effort 25 | none | Health +60 min |
| 01/02 | 学習・自己投資 | 90 min / ¥0 / effort 25 | none | Achievement +90 min |
| 01/03 | 洗濯 | 120 min / ¥0 / effort 20 | 20 min / ¥1,500 / effort 5 | none |
| 01/03 | 休み明けの準備 | 60 min / ¥0 / effort 15 | none | Achievement +30 min |

Notes:

- These are sample events, not recommendations for every person. The user can skip any task.
- A task without a time-saving option must not display `時間を買う`.
- Costs include the activity's game expense. Time-saving options use a higher all-in cost and shorter duration.
- Skipping chores such as cleaning, shopping, laundry, or next-week preparation may show a non-numeric carryover note (e.g. `掃除を年明けに持ち越し`). Do not assign an automatic moral penalty or a large score deduction.
- Skipping optional activities such as hobbies, exercise, or social visits is valid and has no extra skip penalty. Its category contribution is simply not earned.
- If food preparation is skipped, show a simple note that the meal plan needs an alternative; do not invent a complex meal system.

### 5.2 Rest and free time

- Every day has a 240-minute fixed routine block.
- All time remaining after fixed routines and selected tasks is shown as `自由時間`.
- For scoring, free time counts toward Rest up to 600 minutes/day. Any additional free time remains visible but does not increase Rest beyond 100 for that day.
- Time saved by switching a task to `時間を買う`, or by skipping it, automatically becomes free/rest time. Do not ask the user how to reallocate these minutes in the MVP.

## 6. Satisfaction scoring

### 6.1 Five axes

Each axis is scored from 0 to 100:

1. Rest — rest and free time
2. Hobby — hobbies and entertainment
3. Achievement — learning and personal development
4. Relationship — family, friends, and social connection
5. Health — exercise and health-supporting activity

The overall satisfaction score is the arithmetic mean of the five axes. Round to the nearest integer.

### 6.2 Initial targets and formula

For every axis:

`axisScore = min(100, earnedMinutes / targetMinutes * 100)`

Initial five-day targets:

| Axis | Target |
|---|---:|
| Rest | 3,000 min total (600 min/day, capped daily) |
| Hobby | 360 min |
| Achievement | 180 min |
| Relationship | 360 min |
| Health | 180 min |

Rest earned minutes are the sum of each day's `min(freeMinutes, 600)`.
Other axes use `categoryEffects` from selected tasks. A task's category effects count only when the task is selected for execution; skipped tasks contribute zero.

`overallScore = round((Rest + Hobby + Achievement + Relationship + Health) / 5)`.

Important:

- Outsourcing does not directly add satisfaction points. It shortens task time and lowers effort; the saved time becomes free/rest time.
- Spending money is not automatically bad. Staying under budget does not add satisfaction points.
- Completing more tasks is not automatically better.
- Skipping an optional activity is not automatically bad. It lowers only the category contribution that the activity would have provided, while the freed time becomes Rest.
- Show the five category scores separately so the user can see trade-offs.
- All scores are game-model estimates, not objective measurements of real happiness or life quality.

## 7. Simulation and result

### 7.1 Simulation

The simulation should be short and visual; do not make the user wait for five real days or 16 real hours.

Show a compressed five-day timeline with daily transitions. Use simple animation only; reduced-motion preferences must be respected.

### 7.2 Result screen

Show:

- Overall satisfaction score / 100
- Five category scores
- Total scheduled activity time
- Total free/rest time
- Total cost and remaining/over-budget amount
- Daily ending energy (or a simple five-day energy summary)
- Tasks outsourced
- Tasks skipped and any carryover notes
- A short deterministic explanation of the main trade-offs
- `1つ変えて再挑戦` action
- `初期プランに戻す` action

Do not use generative AI for scoring or explanations in the MVP. Result explanations should be generated from deterministic rules and selected plan data.

## 8. Screens

### Screen A: Landing

- Bold hero composition and character artwork
- Headline and date range
- One concise supporting line
- One primary CTA
- No sign-up, no form, no long tutorial

### Screen B: Five-day plan

- Five day cards / a simple horizontal or vertical five-day board
- Preset tasks already populated
- Time, money, and energy summary
- Each task shows its default action and only the available quick changes
- One prominent `このプランで結果を見る` button
- The user can leave every task unchanged and continue

### Screen C: Result

- Prominent overall score
- Five satisfaction axes
- Time / cost / energy metrics
- What was outsourced and skipped
- Deterministic short feedback
- Retry and reset actions

Do not add separate account, profile, settings, ranking, or analytics screens in the MVP. A small sound/motion setting is also unnecessary unless the implementation needs it for accessibility.

## 9. Visual and character direction

See `docs/ART_DIRECTION.md` and the reference images in `assets/character-reference/`.

- Prioritize the pixel-art rendering style in `01-pixel-art-style-primary.webp`.
- Use the other images only as supporting references for outfit, silhouette, mood, and color.
- Create an original character; do not copy a reference image or reproduce a recognizable existing character.
- Do not ship the reference images as production artwork unless the user explicitly confirms rights to use them.

## 10. Technical direction

- Inspect an existing repository before changing the stack.
- For a new app, React + TypeScript + Vite is the default recommendation.
- A dedicated game engine is not needed for this turn-based/time-plan simulation.
- No backend or account system is required for MVP.
- Store user plan changes locally in application state; optionally persist the latest plan with `localStorage` if it improves reload behavior.
- Keep the task catalogue and scoring parameters in typed configuration data.
- Separate pure domain functions from the UI:
  - plan selection / task mode changes
  - per-day time and free-time calculation
  - budget aggregation
  - energy calculation
  - satisfaction scoring
  - result explanation generation
- Add unit tests for all calculation functions.
- Support mobile first and desktop layouts.
- Use semantic HTML, accessible control names, keyboard support, and reduced-motion support.

## 11. Out of scope for MVP

- User-created/custom tasks
- AI task suggestions or AI scoring
- Google Calendar integration
- Login, account, cloud sync, and database
- Online rankings or social sharing
- Subscription or payment
- Multi-scenario support (weekday, summer holiday, etc.)
- Drag-and-drop calendar editing
- Long-term life analytics
- Complex character animation or a full game engine

## 12. Completion criteria

The MVP is complete when:

1. A user can open the app and start without registering or entering data.
2. A complete five-day default plan is visible.
3. The initial plan can be simulated without changing any task.
4. A supported task can be changed to its time-saving option in one tap.
5. A task can be skipped in one tap and restored to default.
6. Time, cost, effort, free time, and category contributions update immediately.
7. A five-day simulation produces deterministic results.
8. The result shows overall satisfaction and all five category scores.
9. Cost/budget and time/energy outcomes are visible separately from satisfaction.
10. A user can change a task and rerun the simulation.
11. The app works on common mobile and desktop viewport sizes.
12. Unit tests and production build pass.
