---
license: cc-by-4.0
language:
- ko
- en
pretty_name: "KO-OP research dataset: synthetic citizens and social simulation of Korea"
size_categories:
- 1M<n<10M
task_categories:
- other
tags:
- synthetic
- agent-based-model
- social-simulation
- digital-twin
- generative-agents
- korea
- seoul
configs:
- config_name: agents
  default: true
  data_files: synthetic_population/agents.csv.gz
- config_name: ties
  data_files: synthetic_population/ties.csv.gz
- config_name: schedules
  data_files: synthetic_population/schedules.csv.gz
- config_name: presence
  data_files: simulation/presence_by_gu_hour.csv
- config_name: od_weekday
  data_files: simulation/od_weekday_by_gu.csv
- config_name: contacts
  data_files: simulation/contacts_by_age.csv
- config_name: benchmark_people
  data_files: benchmark/tracks/society_seed1/people.csv
- config_name: benchmark_schedules
  data_files: benchmark/tracks/society_seed1/schedules.csv
- config_name: benchmark_ties
  data_files: benchmark/tracks/society_seed1/ties.csv
---

# KO-OP research dataset

> **Updated National Persona Dataset (51.2M, v1.0.0):** The synthetic persona dataset has been upgraded and separated into dedicated modular repositories covering all **51,217,221** residents of South Korea with 3 Korean narrative prose facets, bounded-rationality traits, and zero-copy domain extensions (`9.89 GiB`, tag `v1.0.0`).
> - Full 51.2M dataset: [yj2218/ko-personas-51m](https://huggingface.co/datasets/yj2218/ko-personas-51m) (`v1.0.0`)
> - Lightweight 10k / 100k sample: [yj2218/ko-personas-51m-sample](https://huggingface.co/datasets/yj2218/ko-personas-51m-sample) (`v1.0.0`)
>
> **전국 5,121만 명 최신 페르소나 데이터셋 안내 (`v1.0.0`):** 전국 17개 시도 **51,217,221명** 전체의 모듈형 페르소나와 한국어 줄글 3종 데이터셋은 별도 리포지토리로 분리 및 업그레이드되었습니다. 이 리포지토리(`koop-research`)는 시뮬레이션 출력, 벤치마크 트랙, 공공 통계 목표치, 연구 리포트 스냅샷 용도로 계속 유지됩니다.
> - 전체 5,121만 명 풀 데이터셋: [yj2218/ko-personas-51m](https://huggingface.co/datasets/yj2218/ko-personas-51m) (`v1.0.0`)
> - 초경량 1만 / 10만 명 샘플: [yj2218/ko-personas-51m-sample](https://huggingface.co/datasets/yj2218/ko-personas-51m-sample) (`v1.0.0`)

Synthetic citizens, simulation outputs and an agent benchmark from **KO-OP**, an ongoing open project that builds a
playable open-data digital twin of Korea ([code](https://github.com/yj-yu/koreaworld-rpg),
[project page](https://yj-yu.github.io/koreaworld-rpg/project/), [play on Hugging Face](https://huggingface.co/spaces/yj2218/ko-op),
[play on GitHub Pages](https://yj-yu.github.io/koreaworld-rpg/)).
Seoul is the most detailed region so far, so the person level files below cover Seoul; the national files cover all
17 provinces at an aggregate level.

**Every person in this dataset is synthetic.** People are generated from aggregate public statistics. No row describes
a real individual, and no personal data was used. Most quantities are model estimates, not measurements; files and
reports say which numbers are measured targets and which are assumptions.

This is a research snapshot of work in progress. The models are simple, several inputs are placeholders, and the
results should be read as a starting point for comparison, not as findings about Korean society.

## What is inside

| Path | Rows | What |
|---|---:|---|
| `synthetic_population/agents.csv.gz` | {{PEOPLE}} | one synthetic Seoul population ({{AGENTS}} residents plus inbound commuters, seed {{SEED}}): age, sex, role, household, home and work district, Big Five traits |
| `synthetic_population/ties.csv.gz` | {{TIES}} | social ties formed over {{DAYS}} simulated days (household, work, school, community, transit layers) |
| `synthetic_population/schedules.csv.gz` | {{SCHED}} | one weekday and one weekend day of activity segments for every resident |
| `simulation/presence_by_gu_hour.csv` | 1,200 | simulated vs observed share of people present per district, hour and day type |
| `simulation/od_weekday_by_gu.csv` | 625 | weekday origin to destination persons between the 25 districts |
| `simulation/contacts_by_age.csv` | 980 | contacts per person per day by layer and age band |
| `simulation/metrics.json` | | all run metrics (validation, mobility, contacts, network) |
| `projections/` | | outputs the game also uses: Seoul and 17 province population projections, economy base tables, district and national governance models, social problem lab results |
| `benchmark/` | | open research kit: track definitions with hashes, the synthetic people an agent plays on the society track, rule baseline results |
| `targets/` | | aggregate public statistics the models are calibrated or validated against, with sources |
| `reports/` | | method and result write-ups (model description, results, demography, economy, governance, AI society, coupled loops) |
| `manifest.json` | | engine version, git commit, parameters, input hashes and sha256 of every file |

### Columns

`agents`: `id`, `age`, `age_band`, `sex`, `role` (worker, student, child, retiree, homemaker, self_employed,
night_shift), `household_id` and `household_size` (empty for inbound commuters), `home_gu` (`outside_seoul` for inbound
commuters), `work_or_school_gu`, `inbound_commuter`, and five traits in 0 to 1 (`extraversion`, `agreeableness`,
`conscientiousness`, `neuroticism`, `openness`; drawn per person, not fitted to a survey).

`ties`: `source`, `target` (agent ids), `layer`, `days_met` (days out of {{DAYS}} on which the pair met).

`schedules`: `id`, `day_type`, `start_h`, `end_h` (hours from midnight), `activity`, `gu` (district where it happens).

`presence`: `simulated_share` and `observed_share` are the share of the day type total present in each district and
hour. Observed values are the 2025 Seoul living population (Seoul Open Data Plaza OA-15439), aggregated by district,
hour and weekday or weekend.

## How it was made

1. A synthetic population is drawn from census household and age structure; homes, jobs and schools are placed by
   estimated building capacity (floor area from open building data), then district job attraction is calibrated
   to one cell type only (weekday 14:00 living population).
2. Each person follows a daily routine; repeated contacts in households, workplaces, schools, the community and on
   transit become ties.
3. Everything else in the presence table is held out. In this snapshot the held out cells give Pearson r {{R_HOLDOUT}};
   because the resident level is an input this number is high by construction, and the per district 24 hour curves
   and the change from 03:00 in `reports/RESULTS.md` are the more informative checks.

Engine `seoulsim`, commit `{{COMMIT}}`. Rebuild exactly with

```bash
git clone https://github.com/yj-yu/koreaworld-rpg && cd koreaworld-rpg
node --max-old-space-size=8000 research/hf/build-dataset.mjs --agents {{AGENTS_RAW}} --days {{DAYS}} --seed {{SEED}}
```

The run is deterministic for a given seed and inputs; `manifest.json` lists input hashes so differences can be traced.

## Benchmark: bring your own agent

The `benchmark/` folder is the data side of the open research kit (`research/kit` in the code repository). An agent
model (JavaScript module, external program speaking JSON lines, any OpenAI compatible server, or a recorded run) plays
the same synthetic people as the rule baseline on fixed tracks:

- `society`: 60 people for 3 days with conversation, memory, reflection, news spread and survey answers
- `daily`: 100 people for one weekday with needs and time use

Only sleep hours has a real world target (2024 Korean Time Use Survey, 8.02 hours, ages 10 and over). The other
metrics are descriptive and meant for comparison with the baseline. The rule baseline reads the given traits directly,
so its trait fidelity is a ceiling, not a bar to beat.

```bash
npm run kit -- --agent rule --quick
npm run kit -- --agent llm --endpoint http://HOST:8000/v1 --model MODEL
```

## Limitations

- Building capacities, opinion priors and several behaviour parameters are estimates. Ties are an outcome of a
  contact model, not observed friendships.
- Validation covers presence by district and hour, household sizes and a few population statistics. Mobility,
  contact matrices and the network have no ground truth in this release.
- Personality traits are synthetic draws and should not be read as the distribution of personality in Seoul.
- Projections and policy outputs come from stylised models for experiments. They are not forecasts and say nothing
  about how any government decides.

## Sources and licences

The synthetic data and outputs in this dataset are released under **CC BY 4.0**. Inputs keep their own licences and
need credit when reused:

- Statistics Korea KOSIS (census, vital statistics, life tables, household and industry tables), Ministry of the
  Interior and Safety resident registration population, Seoul Open Data Plaza living population OA-15439 and facility
  tables: Korea Open Government Licence Type 1 (attribution).
- 2024 Korean Time Use Survey (Statistics Korea), KOGL Type 1.
- Building capacities that place homes and jobs were estimated from OpenStreetMap and Overture Maps buildings
  (ODbL 1.0, © OpenStreetMap contributors, Overture Maps Foundation) and MOLIT V-World building data (KOGL Type 1).
  Building level data is not part of this dataset; only district level results derived from it are.

Code that produced the data is MIT licensed in the repository.

## Citation

```bibtex
@software{koop2026,
  author       = {{KO-OP Contributors}},
  title        = {KO-OP: A Playable Open-Data Digital Twin of Korea},
  year         = {2026},
  version      = {0.1.0},
  url          = {https://github.com/yj-yu/koreaworld-rpg},
  note         = {Live demo: https://yj-yu.github.io/koreaworld-rpg/},
  license      = {MIT}
}
```

Contributions, other agent models and comparisons are welcome through issues and pull requests in the code repository.
