# SeoulSim: a living Seoul, headless

SeoulSim is the social simulation behind the citizens of KoreaWorld RPG. It runs in Node without a browser,
is deterministic for a given seed, and scales to the full population of Seoul.

- Population tier: every resident (and every inbound commuter) has an age, sex, household, home, job or school and a
  daily routine. Presence by district and hour is calibrated and validated against the 2025 Seoul living population.
- Contacts and ties: households, work teams, school classes, chance meetings out in town and on transit; repeated
  contacts become ties of a social network.
- Autonomy tier: for the people near the player (or any focus set), Sims style needs, personality, actions,
  relationships and memory in 15 minute ticks.
- Brains: deterministic utility brain by default; salient decisions can go to an LLM server on a GPU machine
  (OpenAI compatible API) with full record and replay.

## Quick start

```bash
npm run sim -- --agents 200000 --days 7 --seeds 1,2,3 --out out/seoulsim
npm run sim -- --agents 200000 --days 7 --seeds 1,2,3 --wfh 0.3 --out out/remote-work
npm run sim -- --agents 50000 --days 2 --seeds 1 --live 500 --export-network --out out/live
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
| `society/` | AI society tier: interview personas, memory and reflection, planning, dialogue, opinion and news spread, survey emulation, EASE config (`--society K`, `--ablate`), see [AI-SOCIETY.md](../../docs/research/AI-SOCIETY.md) |
| `run.mjs` | command line runner, exports, multi seed summary, report |
| `experiments.mjs` | reference experiments behind `docs/research/RESULTS.md` |
| `data/living-pop-gu-2025.json` | Seoul living population 2025 by district, hour and day type (OA-15439 aggregate) |
| `data/targets.json` | measured targets and tagged assumptions |

Documentation: [model description (ODD)](../../docs/research/SEOULSIM-ODD.md),
[results](../../docs/research/RESULTS.md), [living city architecture](../../docs/research/LIVING-CITY-ARCHITECTURE.md).

Data licences: Seoul Open Data Plaza (OA-15439) and KOSIS tables are public statistics (Korea Open Government
Licence type 1, attribution). Building derived capacities follow the licences listed in the main README.
