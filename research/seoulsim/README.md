# SeoulSim: a living Seoul, headless

SeoulSim is the social simulation behind the citizens of KoreaWorld RPG. It runs in Node without a browser,
is deterministic for a given seed, and scales to the full population of Seoul.

- Population tier: every resident (and every inbound commuter) has an age, sex, household, home, job or school and a
  daily routine. Presence by district and hour is calibrated and validated against the 2025 Seoul living population.
- Contacts and ties: households, work teams, school classes, chance meetings out in town and on transit; repeated
  contacts become ties of a social network.
- Autonomy tier: for the people near the player (or any focus set), needs-based utility AI, personality, actions,
  relationships and memory in 15 minute ticks.
- Life course tier: a yearly population model (births, deaths, marriage, divorce, leaving home, moving between
  districts, migration in and out of Seoul, school, work, retirement) calibrated to 2024 Korean vital and migration
  statistics, projected to 2051 and validated against the official projections. See [DEMOGRAPHY.md](../../docs/research/DEMOGRAPHY.md).
- Brains: deterministic utility brain by default; salient decisions can go to an LLM server on a GPU machine
  (OpenAI compatible API) with full record and replay.

## Bring your own agent

The [open research kit](../kit/README.md) runs any agent model (JavaScript module, external program over JSON
lines, OpenAI compatible server, or a recorded run) on fixed benchmark tracks with synthetic people, and compares
it with the rule baseline: `npm run kit -- --agent rule --quick`.

## Quick start

```bash
npm run sim -- --agents 200000 --days 7 --seeds 1,2,3 --out out/seoulsim
npm run sim -- --agents 200000 --days 7 --seeds 1,2,3 --wfh 0.3 --out out/remote-work
npm run sim -- --agents 50000 --days 2 --seeds 1 --live 500 --export-network --out out/live
npm run sim:demography        # life course projection 2025 to 2051, rewrites docs/research/DEMOGRAPHY.md and the game's public/data/demography.json (about 2 minutes)
npm run sim:korea             # 17 provinces 2025 to 2052, four scenarios, rewrites docs/research/KOREA-DEMOGRAPHY.md and public/data/korea-demography.json (about 3 minutes)
npm run sim:experiments        # regenerates docs/research/RESULTS.md (about 1 to 2 minutes)
```

LLM agents (any OpenAI compatible server, for example vLLM):

```bash
npm run sim -- --agents 50000 --days 1 --live 200 --brain llm --endpoint http://GPU_HOST:8000/v1 --model MODEL --record out/llm.jsonl --out out/llm
npm run sim -- --agents 50000 --days 1 --live 200 --brain replay --replay out/llm.jsonl --out out/llm-replay
```

## Files

| File | What |
|---|---|
| `engine.mjs` | population synthesis, calibration, schedules, contacts, ties, metrics |
| `autonomy.mjs` | needs and autonomy tier, Brain interface (`UtilityBrain`, `LLMBrain`, `ReplayBrain`) |
| `loop.mjs` | coupled yearly loop: demography, daily life, economy, city government, news, AI society, policy rule (`npm run sim:loop`, [LOOP.md](../../docs/research/LOOP.md)) |
| `society/mind-service.mjs`, `mind-bench.mjs` | mind layer service for millions of ids: promotion of on-screen people, memory and reflection, thoughts, dialogue memory, pooled GPU LLM calls, HTTP API (`npm run sim:mind`, `npm run sim:mind:bench`, [AI-SOCIETY.md](../../docs/research/AI-SOCIETY.md)) |
| `psyche-fit.mjs`, `public/npc/psyche.js` | citizen psychology: Big Five with age and sex shifts, life satisfaction, loneliness, social isolation, stress, trust, daily affect, time poverty, jeong and nunchi as interpretive lenses; age intercepts fitted to Statistics Korea and KDCA figures, slopes from meta-analyses, held-out checks (`npm run sim:psyche`, [PSYCHE.md](../../docs/research/PSYCHE.md)). In game: mood talk, keeping lonely citizens company, possession start needs, board indicators, time machine loneliness line |
| `loop-korea.mjs` | the same yearly loop for all of Korea: province demography, national economy (17 provinces by 16 industries), national government over 228 si-gun-gu, news, an opinion sample in every province, policy rule (`npm run sim:loop:korea`, [LOOP-KOREA.md](../../docs/research/LOOP-KOREA.md)) |
| `fit-weekend.mjs` | fits weekend schedule parameters to the living population (even districts fit, odd districts held out) |
| `society/` | AI society tier: interview personas, memory and reflection, planning, dialogue, opinion and news spread, survey emulation, EASE config (`--society K`, `--ablate`), see [AI-SOCIETY.md](../../docs/research/AI-SOCIETY.md) |
| `demography.mjs` | yearly life course model (vital events, households, moves, migration, school and work), `toEnginePopulation()` for future year daily runs |
| `demography-run.mjs` | projection runner with seeds, scenarios, validation, report and game data |
| `data/demography-targets.json` | vital statistics, migration and life table targets with sources (measured or assumed) |
| `korea.mjs` | national province model (17 si-do, measured 2024 migration by age between provinces, official assumption scenarios) |
| `korea-run.mjs` | national runner, validation against the 2022 based provincial projection, report and game data |
| `data/korea-targets.json` | 2024 province births, deaths, movers, ages and the provincial projection, with sources (measured or estimated) |
| `run.mjs` | command line runner, exports, multi seed summary, report |
| `experiments.mjs` | reference experiments behind `docs/research/RESULTS.md` |
| `data/living-pop-gu-2025.json` | Seoul living population 2025 by district, hour and day type (OA-15439 aggregate) |
| `data/targets.json` | measured targets and tagged assumptions |

Documentation: [model description (ODD)](../../docs/research/SEOULSIM-ODD.md),
[results](../../docs/research/RESULTS.md), [living city architecture](../../docs/research/LIVING-CITY-ARCHITECTURE.md).

Data licences: Seoul Open Data Plaza (OA-15439) and KOSIS tables are public statistics (Korea Open Government
Licence type 1, attribution). Building derived capacities follow the licences listed in the main README.

## Governance layer

`npm run sim:policy` (research/seoulsim/governance.mjs) adds districts and dongs, public service capacity from open
facility data, demand from the simulated population, the city budget, policy levers (remote work, transit fare, local
tax, housing supply, budget shares, equity weighting) and a citizen satisfaction model. It bakes
`public/data/gov/seoul-gov.json` for the in-game 시정 dashboard (Shift+I) and writes
[docs/research/GOVERNANCE.md](../../docs/research/GOVERNANCE.md). Formulas shared with the game: `public/gov/gov-model.js`.
