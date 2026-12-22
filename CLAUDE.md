# Tax Calc: notes for Claude sessions

A UK income tax and National Insurance calculator, built as a single-file PWA and served by GitHub Pages at https://stufish-git.github.io/taxcalc/. The owner is `stufish-git`.

## How the owner works
- Iterative. Discuss first when asked to "discuss", show a mock for anything visual, then build into the preview.
- **Push only when the owner says "push".** Never push from a scheduled or unattended run.
- They check every figure on a phone (Android, about 412px wide) and on a 13" laptop.
- They want to understand how things work: explain changes in plain words, with the figures.

## Files
- `index.html`: the whole app (HTML, CSS and vanilla JS in one file).
- `sw.js`: service worker. The page loads network-first (cache only when offline), icons cache-first, and the page reloads once when a new worker takes over.
- `manifest.json`: PWA manifest (`orientation: "any"`, theme and background `#00594C`).
- Icons: `icon-192/512.png`, `icon-maskable-192/512.png`, `apple-touch-icon.png`, `favicon.svg/png`.

## Every release
1. Bump `const VERSION = 'vX.Y.Z'` in index.html. It's shown in the header, which is how the owner checks a deploy.
2. Bump the cache name `taxcalc-vX.Y.Z` in sw.js to match.
3. If manifest.json changes, bump `manifest.json?v=` in index.html.
4. Update the preview artifact first (Claude artifact slug `7441dfa5-9f76-4e09-b05b-b1cb8c32ee01`, index.html only). It can't test manifest.json or sw.js.
5. On "push": commit as `stufish-git <62847474+stufish-git@users.noreply.github.com>`, run `git -c push.negotiate=true push origin main`, confirm with `git ls-remote origin main`, and only then report the commit hash. The GitHub Pages deploy can't be checked from the sandbox.

## Scope
- England and Northern Ireland only. Scottish (S) and Welsh (C) codes are recognised and refused with a message.
- Tax years in `TAX_YEARS`: 2024/25, 2025/26, 2026/27, 2027/28 (`provisional:true` until HMRC confirms). Older years were removed on purpose.
- The app opens on the current tax year (a new one starts 6 April) if it's in `TAX_YEARS`, otherwise on the newest, with an amber warning strip. Only the chosen year is saved between visits.
- **Yearly job:** a scheduled task runs each 1 March. It checks gov.uk for the coming year's confirmed rates, updates `TAX_YEARS` in the preview (removing `provisional`, adding the next year as provisional after a Budget) and reports. It never pushes. It should also check student loan thresholds (`sl`, Plan 1 and 4 after March RPI) and minimum wage rates (`nmw`, announced at the autumn Budget).

## The four tabs
**Phone:** a black header ("Tax Calc" + version tag, PDF button, year chip), then a teal input area that starts with a page heading (`.pg-h`), then white results, then a black bottom nav with a teal top stripe and a yellow pill on the current tab.

1. **Take-home:** gross ↔ take-home.
   - **Inputs:** Gross pay | Take-home switch (`.chips.dir-sw`), amount, Paid every (Hour / Week / 4 wks / Month / Year), Payroll rounding (on by default; HMRC payroll tables when on, exact yearly estimate when off), tax code.
   - **Results:** receipt rows with workings always visible, then employer NI and cost to employer, then "Total to the government".
   - **NI letter (v3.25):** chips A / M / H / C in the tax code tile (laptop: a select under Tax code). Shared engine via `withLetter(ty, nil)`: C sets employee NI to 0; M and H move the employer threshold to the upper earnings limit (no employer NI up to £50,270 a year). B, J, X, Z, V and freeport/investment-zone letters are left out on purpose (named in the ⓘ).
   - **Clear all (v3.25):** a button at the end of the inputs (laptop: under the inputs table) resets the whole tab to `DEFAULTS` (pay, tax code, NI letter, every switch), no confirmation, shows "Cleared" briefly.
   - **Optional extras (v3.24, each behind its own switch, all off by default; the one-off extra results card has a grey dashed border):**
     - **Minimum wage check** (Hour only, inside the hours block): age 21+ / 18–20 / under 18 (apprentices left out on purpose); a note under it, nothing else changes. Rates in `TAX_YEARS[y].nmw`.
     - **Student loan:** None / Plan 1 / 2 / 4 / 5 chips plus a Postgraduate loan switch. Adds receipt rows and comes off take-home (and `lowestGross` from take-home). Plan 5 is disabled before 2026/27.
     - **One-off extra** (hidden for Year): extra pay on payslip no. k. A dashed card after the receipt (and a small table under the laptop statement): Normal / With extra / Extra, what you keep on that payslip, tax back on later payslips, what you keep in the end.
2. **Payslip:** checks one payslip's tax and NI. Inputs run top to bottom:
   1. Paid every.
   2. Work out tax on: This payslip alone | To-date totals. "To-date figures from: Last payslip | This payslip" sits in the same card.
   3. The to-date boxes (Week No, Gross Taxable to date, PAYE Tax to date).
   4. This payslip's figures. A Gross pay | Take-home switch appears only for To-date from Last payslip.
   - Student loan (optional switch, same chips as Take-home) with optional "on your payslip" figures to check; hidden when starting from take-home.
   - NI letter (as printed on the payslip), its own tile under the tax code; C means the NI check expects £0.00. Clear all at the end of the inputs.
   - **Find my tax code (v3.32, `slip.find`, off by default):** a switch tile under the gross/code row (laptop: checkbox under Tax code). The code box is disabled ("See below"); tax becomes "(needed)"; starting from take-home is off. `slipFind()` runs every code (0T–2500L, K1–K1500, BR, D0, D1) through the same engine as the check: one payslip → `brk` tax = the payslip's tax; to-date from this payslip → `cumCalc` tax to date = PAYE tax to date; to-date from last payslip → both last payslip's to-date and this payslip's tax must match. Shows **all codes that fit as ranges** (owner: no "most likely"), "X or higher" when no tax was taken, or "No tax code fits". Working lines for each range end; NI and loan checks still shown. The found code is not copied into the code box (owner's choice). Cached in `FIND_MEMO` until the figures change.
   - Checks pass within 5p (`TOL`).
3. **Compare:** the same pay through Code A and Code B. A what-if, not a forecast.
   - **Keep the same:** Pay (default) / Tax / Take-home. Payroll rounding is on by default.
4. **Employer (v3.26):** what one member of staff costs. **Shares `S.home` with Take-home**: pay, Start from, Paid every, hours, wages paid every, Payroll rounding, tax code, NI letter, student loan, minimum wage. Clear all on either tab clears both.
   - **Inputs:** Start from Gross pay | Take-home | Total cost (`home.dir` = 'cost'), amount, Paid every, hours block with the minimum wage box, Payroll rounding, tax code + NI letter, Holiday pay accrual switch (`home.hol`, 12.07%), Employment Allowance switch (`home.ea`, `TAX_YEARS[y].ea`: £5,000 in 2024/25, £10,500 after).
   - **Results:** yellow box (v3.29) with the same three lines every time, in this order: Gross pay, Their take-home, Total cost to you (`ysum`); the one typed in is tagged "you entered" and set smaller; a line under it gives the cost while the Employment Allowance lasts (if on) and the period. Laptop: the same three figures in a strip above the statement. Then the view bar, "What they cost you" (gross, holiday pay, employer NI on gross + holiday pay, total cost, then Employment Allowance and "Cost while the allowance lasts" if on, cost per hour when hourly), "Their pay" (tax, NI, loans, take-home) with a link to Take-home. Laptop: the same as a statement with every period.
   - **Where your money goes (v3.30, `home.wmg`, Employer only, off by default):** replaces the v3.27/v3.28 "Employer pays their tax and NI" what-if (removed at the owner's request: gross pay must stay as normal). Nothing is recalculated: gross, take-home and total cost are the same with it on or off. The cost card becomes a breakdown by who ends up with each pound: their take-home, holiday pay, their Income Tax (with the **Split tax by code** switch (`home.wsp`, v3.30.1, shown only when Where your money goes is on, off by default): split into "as on 1257L" and "extra from <code>" when their code takes more, via `stdBrk`), their NI, student loans, employer NI; the lines add up to the total cost exactly, with a coloured bar, % of cost and "£X goes to HMRC as tax and NI". Laptop: the same rows in every period.
   - **Total cost** (`homeSolve`): the highest penny of gross whose shown cost fits. Leaving Employer on Total cost turns Take-home to Gross pay with that gross (`leaveCost`); coming back restores the budget if the pay wasn't changed (`backToCost`, `costMemo`).

**Laptop and landscape (≥800px):** spreadsheet layout.
- **Inputs:** a cell table (`.dk-in`), with a "Start from" row directly above the amount.
- **Results:** a statement table (`.dk-out`). Take-home has Hour (when hourly) / Week / 4 weeks / Month / Year plus "How it's worked out". Payslip has Should be / Your payslip / Difference / Check. Compare has Code A / Code B / Difference (B − A).
- **800–1199px:** a tighter block so a landscape phone fits with no sideways scroll.
- **PDF:** the PDF button prints these tables on A4 (`@media (min-width:800px), print`).

## Calculation engine
- **Single payslip, payroll rounding on** (`periodCalc` → `specTax`): the HMRC PAYE spec, Week 1 / Month 1 (4-weekly = Week 4).
  - Table A tax-free pay.
  - Taxable pay rounded down to whole pounds.
  - Band thresholds c = C×n÷B and band tax k to 4dp, with the band test on unrounded pay against v = c rounded up.
  - Tax rounded down to the penny, and the 50% overriding limit rounded down.
- **To-date** (`cumCalc`): the same spec, cumulative. Refunds are unlimited, and Weeks 53/56 are non-cumulative.
- **Rounding off:** the exact yearly estimate, with the personal allowance taper over £100k. K codes add to taxable pay.
- **NI:**
  - Period thresholds: weekly ÷52 and monthly ÷12 to the nearest pound; 4-weekly = yearly × 4 ÷ 52, rounded up.
  - `rNI` follows HMRC's software guidance: keep 3dp, round up only if the 3rd decimal is 6 or more.
- **Display layer** (`brk`, `taxWork`, `niWork`, `erWork`): every figure is penny-rounded and every line is a true sum of what it shows. With payroll rounding on, other columns and views are the payslip scaled ("£206.40 on each 4-weekly payslip × 13 = £2,683.20").
- **Student and postgraduate loans** (`slDed`, `loanRows`): HMRC payroll technical spec. Each payslip alone, on NI-able pay (gross here). Threshold = yearly ÷ 52, 13 or 12, rounded down to the penny (4-weekly Plan 5 2026/27 = £1,923.07); deduction = 9% (6% postgraduate) of the excess, rounded down to the pound. Other views scale the payslip figure. Rounding off: yearly threshold shared out evenly, nothing rounded to the pound. Thresholds in `TAX_YEARS[y].sl`; 2027/28 Plan 1 and Plan 4 aren't set until March 2027 RPI, so the 2026/27 figures stand in (`slProv` note).
- **One-off extra** (`xtraCalc`, `xtraView`): every payslip is G except no. k (G + X). Tax follows both paths through the year with `cumCalc` (4-weekly payslip p = Week 4p); "tax back" = Σ later payslips' (normal − with-extra) tax. W1/M1 codes: nothing comes back. NI and loans from single payslips. Always worked with HMRC tables, even when Payroll rounding is off (a note says so).
- **Employer cost** (`empOf`): holiday pay = 12.07% of gross, to the penny; employer NI on (gross + holiday pay) with the period secondary threshold (letter M/H: upper earnings limit); other views scale the payslip figures.
- **Working back:** `lowestGross` finds the lowest penny of gross whose shown take-home reaches the target (start £3 below, walk up). `grossForTax` finds the highest penny whose shown tax doesn't exceed Code A's.
- **Last full audit (Dec 2026):** an independent HMRC Decimal reference over ~350k single payslips and ~40k to-date steps, plus every screen's sums, found zero mismatches.

**Reference checks (these must still hold):**
- 2026/27, 1257L, every 4 weeks, rounding on: £2,000.00 gross → tax £206.40, NI £82.64, take-home £1,710.96. Year column: tax £206.40 × 13 = £2,683.20.
- Same settings from take-home: £1,700.00 → gross £1,984.61 (the lowest penny; £1,984.60 gives £1,699.99).
- 1257L Table A tax-free pay: £241.92 a week, £967.68 every 4 weeks, £1,048.26 a month.
- 2026/27, monthly, 1257L, £14,229.09 → tax £4,781.25.
- 2026/27, 4-weekly, 1257L, £2,000, Plan 5: student loan £6.00 (£76.93 × 9% = £6.92, rounded down), take-home £1,704.96. From £1,700 take-home with Plan 5 → gross £1,993.09.
- Same, one-off extra £3,000 on payslip 1 (Week 4): tax £1,032.80 (+£826.40), NI £254.66 (+£172.02), loan £276 (+£270), keep £1,731.58; £226.40 back on payslip 2 (tax −£20.00); keep in the end £1,957.98.
- NI letters, 2026/27, 4-weekly £2,000: A take-home £1,710.96, employer NI £242.25; M or H employer NI £0.00 (none up to £3,867.00); C take-home £1,793.60 (no NI), employer NI £242.25. H at £5,000: employer NI 15% on £1,133.00 = £169.95. From £1,700 take-home with C → gross £1,883.00.
- Employer, 2026/27, 4-weekly £2,000, A: total cost £2,242.25; M or H £2,000.00; holiday pay on: £241.40 + employer NI £278.46 (15% on £1,856.40) = £2,519.86; with Employment Allowance, £2,241.40 while it lasts. Hourly £12.50 × 40 with holiday pay: £15.75 an hour (£14.01 while the allowance lasts). From £1,710.96 take-home → £2,000.00; from £2,242.25 total cost → £2,000.00.
- Where your money goes (v3.30), 2026/27, 4-weekly, 1257L, A, £1,350 take-home: gross £1,498.52; £1,350.00 + £106.00 tax + £42.52 NI + £167.03 employer NI = £1,665.55 total cost; £315.55 to HMRC. £2,000 on 1152L: tax £222.60 = £206.40 as on 1257L + £16.20 extra. v3.30 audit: the switch changed no figure in 400 random settings; ~1,930 sum lines all add up.
- Employer hourly budget (v3.26.1 fix): £13.65 an hour total cost, 48 hours, 4-weekly, 1257L, A, holiday pay on → £10.82 gross an hour (+ £1.31 holiday pay + £1.52 employer NI). Before the fix the search capped the payslip gross at the hourly figure and gave £0.28.
- v3.26 audit: 600 Total-cost inversions including hourly budgets (v3.26.1), 3,000 employer cost figures and 400 Total-cost inversions against the Decimal reference, ~1,150 Employer screen sums, plus the v3.24/v3.25 checks rerun after the shared-solver refactor: zero mismatches.
- v3.25 audit: 30,000 payslips (all four letters, three periods) for employee and employer NI and 800 one-off-extra cases with letters against the Decimal reference, plus ~1,700 on-screen sums: zero mismatches.
- Find my tax code (v3.32), 2026/27: £2,000 4-weekly £206.40 → 1257L only; £500 weekly £51.60 → 1253L–1257L; £2,500 monthly £290.20 → 1257L; £300 weekly £0 → 1554L or higher; £2,000 4-weekly £400 → 0T, BR; £415.40 → K100; to date week 40 £20,000 / £2,064.60 → 1257L; last payslip week 36 £18,000 / £1,858.00 then £2,000 / £206.60 → 1257L. Round trip: 150 random payslips (L, K, BR, D0 codes, three periods) all found their own code.
- v3.24 audit: 2,500 random one-off-extra cases and 20,000 loan deductions against an independent Decimal reference, plus ~1,500 on-screen sums: zero mismatches.

## UI rules
- Show payslip terms as printed (1152L, X, W1/M1, BR, K) with plain words underneath.
- Show differences as plain arithmetic in real pounds.
- Controls sit directly above what they change; inputs flow top to bottom.
- Per-period figures first.
- Avoid wording that can read the wrong way (e.g. links that name the other option).
- One screen, one job; no duplicate cards.
- Depth goes in ⓘ pop-ups; workings are always visible.
- Keep the name "Payroll rounding".
- Before adding a CSS class, check the name isn't already in use. A clash once hid a whole tab.
- `.w` is the app's flex column; don't use it on table cells (workings cells use `.dw`).

## Decisions (don't reopen unless the owner does)
- **Tronc was removed.** It's paid on its own BR payslip, so it doesn't affect the wages calculation.
- **Workplace pension is parked.** Don't raise it.
- **Part-year blend dropped:** Payslip → To-date totals answers "what happens after a code change".
- **Compare** keeps its own pay input.

## Open
- Untested on real devices: the iOS/Android print sheet for PDF export, and landscape rotation on an installed app (it may need removing and re-adding).
- Next project: a separate self-employed calculator (suggested repo `selfemployedcalc`). Not started.
