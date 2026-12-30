# SeoulSim economy: jobs, households, real shops, prices and rents

The economy layer turns the SeoulSim population into an economy: every working citizen has an industry and a wage,
every household an income, taxes and a 12 category spending basket, and that spending reaches the 386,000 real
storefronts of the game map. A weekly district by industry loop then moves prices, wages, unemployment, rents and
shop openings and closures, and answers policy questions (minimum wage, base rate, taxes, rent caps, subsidies).

Code: [`research/seoulsim/economy.mjs`](../../research/seoulsim/economy.mjs) (Node, micro calibration and bake),
[`public/economy/econ-core.js`](../../public/economy/econ-core.js) (weekly loop shared by Node and the game),
[`public/economy/economy.js`](../../public/economy/economy.js) (in game, out of the Vite bundle).
Data: [`research/seoulsim/data/economy-kr.json`](../../research/seoulsim/data/economy-kr.json), every number tagged
measured (with source) or assumption.

```bash
npm run sim:economy     # 200k agents, validation and scenarios in out/economy, bakes public/data/economy/*
npm run test:economy    # calibration, stability, policy response signs, bake checks (about 2 s)
```

## Measured inputs

| What | Source | Used for |
|---|---|---|
| Seoul jobs by industry, 16 sectors, 5.80 million | Census on Establishments 2023, KOSIS DT_1K52D01 | industry of every worker (fitted), jobs level |
| Seoul sales, payroll, rent, operating profit by industry | Service Industry Survey 2024, KOSIS DT_3KB9001 | wages, storefront sales targets, shop cost structure |
| Household income, taxes, spending in 12 categories by household size | Household Income and Expenditure Survey 2026 Q3, KOSIS DT_1L9U105 (national) | budgets, propensity to consume, baskets |
| Annual pay of regular workers in finance, utilities | KEF analysis of the 2025 Establishment Labor Force Survey | wages where the service survey has no row |
| Minimum wage 10,320 won, base rate 3.25%, CPI 2.7% (Nov 2026), VAT 10% | Minimum Wage Commission, Bank of Korea, Statistics Korea | policy defaults, starting inflation |
| One room rent 640,000 won and district ratios | Dabang report on MOLIT transactions, June 2026 | district rent |
| Shop rent 1.58 million won (Seoul), ground floor vacancy 4.6% | 2025 Commercial Lease Survey, Korea Real Estate Board 2026 Q1 | shop rent, vacancy |
| Storefront names and categories | game chunks `public/chunks/s_*.json` | which shop earns what |

Everything else (wage dispersion, age profile, pensions, how spending categories map to industries, matching and
closure rates, elasticities) is an assumption listed in `economy-kr.json` under `assumptions`.

## Model

1. **Industries.** Self employed agents first take over a real storefront in their work block (15,739 of 16,325 at
   200k agents). Everyone else gets a sector from their work block's storefront mix and office capacity, with sector
   factors fitted by iterative proportional fitting so that Seoul's job mix matches the 2023 census (largest gap
   0.5 points).
2. **Incomes.** Pay is the survey payroll per employee of the sector times an age profile and lognormal spread,
   floored near the minimum wage. Shop owners earn their own shop's operating profit. Seniors, children and
   homemakers receive transfers.
3. **Budgets.** Taxes and other non consumption spending are progressive and fitted to the survey share (21.4% of
   income). Consumption uses the survey propensity by household size, lower for richer households, and splits into
   the survey's 12 categories by size.
4. **Spending to shops.** Each category maps to industries; spending is spent near home (gravity over blocks within
   1.5 km weighted by the number of shops of that kind) and, for lunch, near each worker's job. Demand from
   commuters living outside Seoul, visitors and businesses tops each industry up to its storefront sales.
5. **Shop accounts.** A shop's revenue is its block's demand times its pull (lognormal by name, chains and large
   buildings draw more). Costs follow the survey structure; rent and half of labour are fixed, so weak shops lose
   money.
6. **Weekly loop** (25 districts x 16 industries): demand follows real household income, prices, the base rate and
   shocks; labour demand follows demand and real wages; vacancies and unemployed job seekers match (efficiency set
   so hires equal separations in the bake week); wages follow expected inflation and sector tightness; prices follow
   expected inflation, utilisation and wage costs; rents follow income, shop revenue and rates; shops close or open
   when margins fall or rise against the survey margin. CPI uses the Seoul household basket.

## Validation (200k agents, seed 1)

| Check | Simulated | Target |
|---|---|---|
| Industry shares, largest gap | 0.5 points | census 2023 |
| Mean household income a month | 6.06 million won | 6.02 million (Seoul, derived) |
| Mean consumption a month | 3.65 million won | 3.63 million (Seoul, derived) |
| 1 person households income / consumption | 3.32 / 2.13 million | 3.23 / 1.82 million (national survey) |
| 4 person households income / consumption | 9.40 / 6.04 million | 8.56 / 5.10 million (national survey) |
| Restaurants: household share of storefront sales | 36.6 of 53.1 trillion won | the rest is commuters, visitors, business |
| Restaurant revenue a year, median (p25, p75) | 293 (186, 463) million won | survey mean 405 million |
| Shops with an operating loss | 38.3% | plausible for Seoul small business, not fitted |

Seoul household targets are derived, not surveyed: the national household survey mean times the Seoul to national
ratio of per capita personal income (regional accounts 2022p, KOSIS DT_1C86: 26.1 vs 23.4 million won) times the ratio
of persons per household (resident registration 2026-11). Consumption uses the per capita private consumption ratio
(24.5 vs 20.1 million won). Pay levels that are national averages (KEF survey, fallbacks) are raised by the income
ratio, then one scalar (`wageFit`, 1.11) is fitted so the mean household income meets the derived target. The Seoul
propensity to consume is the survey propensity times the consumption ratio over the income ratio.

## Policy scenarios (52 weeks after the bake week)

| Scenario | CPI y/y | Unemployment | Mean pay a month | Rent index | Shop vacancy |
|---|---|---|---|---|---|
| Baseline | 2.34% | 3.85% | 4.90 million | 102.4 | 4.76% |
| Minimum wage +10% | 2.71% | 3.95% | 4.93 million | 102.6 | 4.83% |
| Base rate -1.0 point | 2.46% | 3.73% | 4.90 million | 102.9 | 4.73% |
| Base rate +1.0 point | 2.22% | 3.97% | 4.89 million | 101.8 | 4.79% |
| Rent cap 2% a year | 2.31% | 3.86% | 4.90 million | 102.0 | 4.76% |
| Shop subsidy 300,000 won a month | 2.34% | 3.85% | 4.90 million | 102.4 | 4.16% |

(Table rerun 2026-12-19: 200,000 agents, seed 1, 52 weeks.)

Signs are tested (`tests/economy.mjs`); magnitudes depend on the assumed elasticities and are not fitted to Korean
episodes. One magnitude was checked in the 2026-12-11 audit ([AUDIT-2026-12.md](AUDIT-2026-12.md)): the Bank of Korea
estimates that a 0.25 point cut raises GDP by about 0.05% and consumer prices by about 0.03% in the same year
(Bank of Korea estimate reported 2015-09-17), so 1 point moves prices by about 0.12 points. The loop gave 0.74 points
before the audit, 0.22 points after it (rate sensitivity of demand 0.015 lowered to 0.005) and 0.12 points since
2026-12-19 (sensitivity 0.0025, fitted to this one figure; about a quarter of the response runs through rents, see
[frontiers/findings/2026-12-19-rate-passthrough.md](frontiers/findings/2026-12-19-rate-passthrough.md)). Shop closure and entry rates now follow the Statistics Korea 2024 Business Demography death
rates (food and lodging 14.7%, retail 13.0%, arts 13.5%, other 10.5% a year) and the wage slope is 0.4 (inside the
Gali and Gambetti 2019 range). Rents now move toward a target level instead of growing faster forever after a rate change.

## National economy (17 provinces)

`research/seoulsim/economy-national.mjs` builds a province by industry base (17 x 16) and runs it on the same weekly
loop (`econ-core.js`, seed `korea`). Baked to `public/data/economy/national.json` (26 KB, 10 KB gzip) by
`npm run sim:economy`.

| Input | Source | Status |
|---|---|---|
| Jobs by province and industry (19 census industries folded into 16 sectors) | Census on Establishments 2023, KOSIS DT_1K52D01, all 17 provinces | measured |
| Per capita GRDP, GNI, personal income, private consumption | Regional accounts 2022p, KOSIS DT_1C86 | measured |
| Population and households | Resident registration 2026-11, KOSIS DT_1B040A3, DT_1B040B3 | measured except the Gwangju and Jeonnam household split |
| Commuting Gyeonggi, Incheon, Seoul (six flows) | 2020 Census (commuters only), via KIRI weekly trend 2021-12-06 | measured |
| Other commuting flows | gravity P_g J_h / d^2 fitted on the six measured flows | estimate |
| Trade shares of tradable sectors (energy and primary, manufacturing, ICT, finance, professional) | own region 55%, rest by destination GRDP / d^1.2 | estimate |
| Sales per worker, shop counts, rents outside Seoul | Seoul values scaled by GRDP per job (damped) and income ratio | estimate |
| Gwangju and Jeonnam population | MOIS resident registration 2026-11, five wards and 22 cities or counties respectively | measured |
| National basic pension coverage | The model applies its 70% coverage assumption to 11,381,447 registered residents aged 65 or older | estimate |

The November 2026 register in `data/social/korea-sigungu-age-2026-11.json` lists 16 province totals.
The jobs and income series use the earlier 17 regions. The offline bake checks both age and population
totals for 전남광주통합특별시 before using 1,379,524 residents for Gwangju and 1,772,010 for Jeonnam.
The national pension policy response uses an estimated 7,967,013 participants. This is a model assumption,
and the register excludes foreign residents. Run `node --test tests/economy-population.mjs` to check the
crosswalk and the published national base.

Changes from the baseline monthly pension affect aggregate household demand nationwide.
The model uses the same income adjustment across regions. It does not estimate local eligibility.

2026년 11월 주민등록 자료는 외국인을 제외한 16개 시도 인구를 집계한다.
2023년 일자리 자료와 2022년 잠정 지역소득 자료는 통합 전 17개 시도 기준이다.
두 기준을 맞추기 위해 전남광주통합특별시의 5개 구를 광주(1,379,524명), 22개 시군을 전남(1,772,010명)으로 합산한다.
두 지역의 세대수 배분은 추정치다.

모형은 65세 이상 주민등록 인구 11,381,447명의 70%인 7,967,013명이 기초연금을 받는다고 가정한다.
기준액 대비 월 지급액의 변화만 전국 가계 수요에 반영하며, 모든 지역에 같은 소득 조정률을 적용한다.
이 수치로 지역별 실제 수급자 수나 자격을 판단할 수 없다.

In the loop, the demand for a tradable sector in province g is the trade weighted demand of all provinces, and each
province has its own demand shock, so a slump in one province spills into its suppliers. Shop open and close events
are switched off for the national base because province shop counts are estimated.

After 52 weeks, baseline CPI growth is 2.65% and unemployment is 3.31%. The corresponding results
are 3.01% and 3.37% with a 10% minimum wage increase, 2.79% and 3.22% with a one point rate cut,
and 2.51% and 3.40% with a one point rate increase.

## In the game

- Phone app **경제** (📊): Seoul indicators with half year sparklines and economic news; **우리 동네** with household
  income, spending mix, one room rent, shop rent and the district's top industries by jobs and pay; **주변 가게** with the
  estimated monthly revenue, operating profit and current crowd of the nearest real shops; **알바** with part time
  offers at nearby shops (the number of offers follows open posts in that district and industry, pay at least the
  minimum wage, a 4 hour shift takes a minute next to the shop and pays into the wallet).
- Crossing into another district shows a one line economy card (at most once per district per 10 minutes).
- The E key window of a shop adds its current crowd and estimated monthly revenue; restaurant meal prices follow the
  simulated food price index.
- The economy follows the real calendar week from 2026-11-30, so all players see the same numbers.
- Tab **전국**: national CPI, unemployment, jobs and rates, a map of the 17 provinces (size = output, colour = job
  change), a province card (per capita income, top industries by location quotient, jobs and pay by industry, commuting
  in and out with the main partners, main trade partners) and a ranking of per capita income. Tap a province to open it.
- Outside Seoul, **우리 동네** shows the province card, and crossing into a province shows a one line card with per
  capita income, specialised industries and commuting to Seoul.

## Interfaces for other modules

```js
const e = await __game.economy();   // also __game.econ once loaded
e.now()                // indicators: cpiYoY, rate, minWage, unemployment, meanWageMonth, rentIdx, vacancy, shops, policy, hist
e.gu('11440')          // district view by code, e.guAt(x, z) by position
e.shop({ name, cat, x, z })   // simulated accounts of one real storefront
e.px('FOOD')           // price index of an industry relative to the bake week
e.setPolicy({ minWage: 11000, baseRate: 3.0, vat, incomeTaxScale, basicPension, rentCapPct, commRentCapPct, smallBizSubsidy, autoRate, wfh })
e.project({ minWage: 11000 }, 52)   // what if paths, baseline vs patch
e.on('event', fn); e.events()       // { id, week, t, type, gu, guName, sector, value, text }
const k = await e.korea()          // national: k.now(), k.region('경기'), k.regionAt(x, z), k.B (province base)
```

The government module's local tax and remote work settings flow in automatically (`incomeTaxScale`, `wfh`).
Node: `buildEconomy`, `assignIndustries(W, P, K, shops)` (works on any engine population, including projected years),
`householdBudgets`, `spendingFlows`, `bakeBase`, `runScenarios`.

## Next

Census commuting OD for all provinces (KOSIS 통근통학 tables) to replace the gravity estimate, interregional input
output tables for trade, Seoul household survey by region, commuting OD by industry, fitting
elasticities to past minimum wage and rate episodes, firm level wage posting, housing market with jeonse.

## References

Literature and official sources for this layer: [REFERENCES.md](REFERENCES.md). Audit of 2026-12-11: [AUDIT-2026-12.md](AUDIT-2026-12.md).
