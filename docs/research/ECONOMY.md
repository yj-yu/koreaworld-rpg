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
| Mean household income a month | 5.40 million won | 5.48 million (national, 2026 Q3) |
| Mean consumption a month | 2.98 million won | 3.03 million (national) |
| 1 person households income / consumption | 2.96 / 1.75 million | 3.23 / 1.82 million (national) |
| 4 person households income / consumption | 8.40 / 4.94 million | 8.56 / 5.10 million (national) |
| Restaurants: household share of storefront sales | 29.5 of 53.1 trillion won | the rest is commuters, visitors, business |
| Restaurant revenue a year, median (p25, p75) | 298 (192, 465) million won | survey mean 405 million |
| Shops with an operating loss | 36.5% | plausible for Seoul small business, not fitted |

Household targets are national because the Seoul household table was not captured; Seoul incomes should sit above
them, so the simulated Seoul households are probably a little poor. This is the first gap to close.

## Policy scenarios (52 weeks after the bake week)

| Scenario | CPI y/y | Unemployment | Mean pay a month | Rent index | Shop vacancy |
|---|---|---|---|---|---|
| Baseline | 2.12% | 3.77% | 4.22 million | 102.1 | 4.69% |
| Minimum wage +10% | 2.66% | 3.93% | 4.27 million | 102.6 | 4.81% |
| Base rate -1.0 point | 2.82% | 3.15% | 4.25 million | 103.8 | 4.56% |
| Base rate +1.0 point | 1.50% | 4.43% | 4.20 million | 100.4 | 4.83% |
| Rent cap 2% a year | 2.11% | 3.77% | 4.22 million | 102.0 | 4.69% |
| Shop subsidy 300,000 won a month | 2.12% | 3.77% | 4.22 million | 102.1 | 4.11% |

Signs are tested (`tests/economy.mjs`); magnitudes depend on the assumed elasticities and are not yet fitted to
Korean episodes.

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
```

The government module's local tax and remote work settings flow in automatically (`incomeTaxScale`, `wfh`).
Node: `buildEconomy`, `assignIndustries(W, P, K, shops)` (works on any engine population, including projected years),
`householdBudgets`, `spendingFlows`, `bakeBase`, `runScenarios`.

## Next

Seoul specific household income table (Survey of Household Finances by region), commuting OD by industry, fitting
elasticities to past minimum wage and rate episodes, firm level wage posting, housing market with jeonse.
