# Quality Checklist / Acceptance Tests

Updated 2026-12-27 for the day-by-day life (PRODUCT_SPEC section 0).

## 1. Start and plan
- [x] The landing screen shows the scenario and one primary CTA without scrolling on a 360×640 phone.
- [x] No registration or data entry; a complete plan is ready and can be started unchanged.
- [x] `時間を買う` appears only where supported; every item can be skipped and restored in one tap, without dialogs.
- [x] Time, money and category totals update immediately; going over the money on hand is shown as debt and never blocks starting.
- [x] Age, gender and money are random per start, shown on the plan and result screens, and age and gender never change the score.
- [x] Surprise events differ by age group and gender; the same seed gives the same score for everyone.
- [x] `ざっくり` and `こまかく` can be switched at any time; hand-made plans are not lost by picking a preset.
- [x] Debt lowers spirit as shown on the choice and reduces overnight recovery; resting is always possible.
- [x] Age, gender and money can be set by hand; empty or out-of-range values are not saved. The result screen leads back to the title.
- [x] Date tabs switch the day by tap or arrow keys and stay visible; an over-full day is marked on its tab.
- [x] The holiday can be any of the 45 periods within 12/28–1/5; every preset fits each day and every run can be finished.
- [x] The character's comment follows the mix of planned kinds, for the whole holiday or the day shown, without moving the items below.
- [x] Every bar says what it represents inside the bar, without clipped text at 360px.

## 2. Living a day
- [x] Every step offers 3–4 choices, at least one of which can be chosen.
- [x] Choices are labelled 予定通り / 好きなこと / 予定外 / 夜更かし / 寝る.
- [x] A choice advances the clock by the time shown and changes stamina, spirit and money as shown.
- [x] Low stamina lengthens actions; low spirit raises stamina cost; unaffordable actions show the reason.
- [x] Sleep is offered from 21:00 and staying up from 23:00; staying up reduces recovery and delays waking.
- [x] Choices never move vertically during a day; the button to the next morning is visible without scrolling.
- [x] The browser's back action returns to the title and keeps the plan or the unfinished run.
- [x] A double tap does not trigger the next choice by accident.
- [x] The rest of a day can be played automatically; from any night but the last, so can all remaining days.
- [x] A run can be paused and resumed unchanged, also after a reload, or quit without a record; a broken save is ignored.

## 3. Scoring and result
- [x] Five axes, each 0–100; the overall score is the rounded mean.
- [x] The same seed, plan and choices always give the same result.
- [x] No direct penalty for spending, skipping, unfinished items or staying up.
- [x] The result shows the axes, time by type, money, nightly gauges, choices and deterministic feedback.
- [x] The timeline of the run and of past runs is available after finishing and after a reload; broken records are skipped.
- [x] The player can retry with one change or restore the initial plan.

## 4. Visual and accessibility
- [x] The look is drawn at random; six presets and each part can be chosen regardless of gender, with the result always in view (ART_DIRECTION section 0).
- [x] All four choices are visible without scrolling at 360×640.
- [x] Accessible names, keyboard support, contrast and reduced motion.
- [x] The whole game can be played in English with no Japanese left on screen or for screen readers; English choice titles fit on one line at 360px.
- [ ] Real iPhone and Safari. — 未確認

## 5. Engineering
- [x] Domain rules are pure and separated from UI; tunable numbers are in one typed file.
- [x] Unit tests cover plan, clock, gauges, sleep and scoring; automated players check the balance.
- [x] Lint, type check, production build and browser tests pass.
