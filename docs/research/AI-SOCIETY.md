# SeoulSim AI society tier

Code: `research/seoulsim/society/` (Node only, never bundled into the game). Run with `npm run sim -- --society 200`.

## 한국어 요약

인구 모형(engine.mjs)이 데이터로 "누가 언제 어디에 있는지"를 정하면, 이 층은 그 위에서 서로 아는 시민 K명을 골라
최근 생성형 에이전트 연구의 요소를 부품으로 붙입니다: 인터뷰로 만든 페르소나, 기억 흐름과 반성, 하루 계획과 재계획,
실제로 마주친 사람끼리의 대화, 대화로 퍼지는 소식과 의견, 설문 응답과 그 재현성 평가. 부품마다 규칙 기본값이 있어서
GPU나 네트워크 없이 결정적으로 돌고, 원하는 부품만 LLM 서버(OpenAI 호환, vLLM 등)에 맡길 수 있으며, LLM 실행은 기록해
서버 없이 똑같이 재생할 수 있습니다. 부품을 하나씩 끄는 실험(--ablate)과 설정 해시로 결과가 어떤 설계에서 나왔는지 추적합니다.
모든 사람은 합성 인물이고 의견, 성향 초기값은 추정치입니다.

## Components and the work they follow

| Component | File | Follows | Rule default (no model) | LLM option (`kind`) |
|---|---|---|---|---|
| Persona grounding by interview, expert reflections, memory as text | `persona.mjs` | Park et al. 2024, *Generative Agent Simulations of 1,000 People* (arXiv 2411.10109); Simile's agentic twins (interviews plus behavioural data, memories kept as text files) | 9 question life story script answered from the synthetic person's attributes and Big Five traits; three expert summaries | `interview`, `reflect_expert`; real transcripts can be passed in (`opts.transcripts[id]`) without code changes |
| Memory stream, retrieval, reflection | `memory.mjs` | Park et al. 2023, *Generative Agents* (recency, importance, relevance; reflection over an importance threshold with evidence pointers) | token overlap relevance (or pluggable embeddings), insights from who and what recurs | `reflect` |
| Planning and re planning | `plan.mjs` | Generative Agents planning (outline, decomposition, reaction) | decomposes the calibrated schedule into hourly intentions; a friendly chat can insert a shared evening plan | `plan` (may rename intentions, never move time blocks) |
| Conversation between agents | `dialogue.mjs` | Generative Agents dialogue; OASIS (Yang et al. 2024, arXiv 2411.11581) and AgentSociety (Piao et al. 2025, arXiv 2502.08691) social exchange | Korean templates by relation, news telling, topic talk | `dialogue` (turns plus stated stances) |
| Opinions and news spread | `diffusion.mjs` | bounded confidence (Deffuant et al. 2000), independent cascade (Kempe et al. 2003), biased news agent from the *Silicon Society Cookbook* (Bueck-Kaeffer et al. 2026, arXiv 2605.00197) | three topics, three news items, media pull | through `dialogue` stances |
| Survey emulation and evaluation | `survey.mjs` | Argyle et al. 2023 silicon samples; normalised accuracy of the 1,000 people study (agreement divided by test retest agreement) | Likert answers from latent state plus response noise; test retest, answer distributions, total variation distance | `survey` |
| Configuration and reproducibility | `index.mjs` | EASE (Environments, Agents, Simulation engine, Evaluation; Sarangi et al. 2026, arXiv 2605.30258); Li and Tao 2026 position paper (arXiv 2603.00113) | config hashed into every output, environment owns who can meet, seeds, ablations | record and replay JSONL per seed |
| Concurrent cognitive controller (roles, norms, dynamic re-planning) | `cognitive-controller.mjs` (live in `mind-service.mjs`) | Project Sid, PIANO architecture (Altera 2024, arXiv 2411.00114): parallel modules, civic roles, norm spread, cognitive bottleneck | deterministic 4-module rule controller (goal arbitration, 6 civic roles, 5 civic norms diffusing over 5 contact layers, shock/reflection daily re-planning without mutating fixed demographic time blocks, single-focus selector) | optional `PooledBrain` LLM hooks (`cognition_plan`, `cognition_focus`); full open-ended multi-thousand-agent LLM civilization remains future work |

## How a run works

1. `snowball()` picks a connected sample of K people from the tie network (household, work team, school class, community), so the sampled people actually know each other.
2. Each person gets attributes from the population tier, an interview, expert summaries, a grounding document (`doc`, Markdown) and a memory stream seeded with the interview.
3. Opinions start from assumed age and openness gradients plus noise (placeholders, flagged estimated); each news item starts with a few people.
4. Survey wave 0 and a retest.
5. Each day: the population tier's schedule gives everyone's location per hour; each tie meets at most once a day at the first hour both are in the same place (household ties at home, not while commuting) with a per layer probability; a meeting becomes a conversation that may pass news and move opinions; evening media exposure; nightly reflection when enough has happened.
6. Survey wave 1 and a retest; metrics: encounters by layer, dialogues, news reach per day, opinion mean, sd, bimodality, clusters, extreme share and assortativity over encounter edges, reflections, re plans, memories per agent, survey test retest and distributions.

## Mechanism ablation (negative controls)

`--ablate dialogue,memory,opinions,media,planning` switches components off. With dialogue off, news cannot spread beyond its seeds; the test suite checks this, which guards against outcomes that do not depend on the mechanism they are attributed to (Li and Tao 2026).

Example (15,000 resident agents, 2 days, seeds 1 and 2, society of 60 for 2 days): final news reach 0.34 with dialogue, 0.05 (seed share only) without.

For the live server stack (`macro-service.mjs` + `mind-service.mjs` + `cognitive-controller.mjs`), `npm run bench:ablation` (`scripts/bench-ablation-ease.mjs`) emits a canonical EASE reproducibility manifest (`configHash`), runs a 3-seed 6-arm negative-control ablation matrix (`full_stack`, `no_kalman`, `no_variance_floor`, `no_contact_calib`, `no_dialogue_or_norms`, `no_reflection_tree`), and evaluates zero-leakage rolling 4-week walk-forward out-of-sample calibration skill. Verbatim multi-seed results are recorded in [BACKGROUND-SIM-BENCHMARK.md](BACKGROUND-SIM-BENCHMARK.md).

## Using a GPU server

```
npm run sim -- --agents 200000 --days 3 --seeds 1 --society 500 \
  --society-brain llm --endpoint http://gpu-box:8000/v1 --model <served model> \
  --society-kinds dialogue,survey,reflect --society-record out/soc.jsonl
npm run sim -- ... --society 500 --society-brain replay --society-replay out/soc.jsonl
```

Only the listed kinds go to the server; the rest use the rule defaults. Records are written per seed (`soc-<seed>.jsonl`).
Answers are validated (shape, ranges, item counts); invalid or failed calls fall back to the rule answer and are counted as failures.

## Bring your own agent

The [open research kit](../../research/kit/README.md) wraps this tier so researchers can plug in their own agent
(JavaScript module, any program over JSON lines, OpenAI compatible server, or a recording) and compare it with the
rule baseline on fixed tracks (`npm run kit`). Only code and synthetic data are published.

## Limits

- All people are synthetic. No real interview or survey answers are in this repository, so the normalised accuracy hook has no ground truth yet; it will once a study collects answers (Simile style interviews plus a later survey wave).
- Opinion priors and topic gradients are assumptions. Replace them with survey based priors (for example Korean General Social Survey items) before drawing conclusions about Seoul.
- The base model choice has the largest effect on LLM social simulation outcomes (Silicon Society Cookbook), so report the model with every LLM result and compare against the rule baseline.

## Sources

- Park et al. 2023, Generative Agents: Interactive Simulacra of Human Behavior.
- Park et al. 2024, Generative Agent Simulations of 1,000 People, https://arxiv.org/abs/2411.10109
- Simile (agentic twins, behavioural foundation models), https://www.zenml.io/llmops-database/building-digital-twins-at-population-scale-from-generative-agents-to-behavioral-foundation-models
- Yang et al. 2024, OASIS: Open Agent Social Interaction Simulations with One Million Agents, https://arxiv.org/abs/2411.11581
- Piao et al. 2025, AgentSociety, https://arxiv.org/abs/2502.08691
- Altera 2024, Project Sid: Many-agent simulations toward AI civilization, https://arxiv.org/abs/2411.00114
- Bueck-Kaeffer et al. 2026, The Silicon Society Cookbook, https://arxiv.org/abs/2605.00197
- Sarangi et al. 2026, EASE configuration for reproducible LLM social simulations, https://arxiv.org/abs/2605.30258
- Li and Tao 2026, Position: AI Agents Are Not (Yet) a Panacea for Social Simulation, https://arxiv.org/abs/2603.00113
- Deffuant et al. 2000, Mixing beliefs among interacting agents; Kempe et al. 2003, Maximizing the spread of influence.

## Mind layer service (L1 promotion, L3 dialogue memory)

`research/seoulsim/society/mind-service.mjs` keeps memories, reflections, thoughts and dialogue memory only for the
people players are near, on top of a population of millions whose movement runs elsewhere (the GPU engine in
`research/nationsim`, or SeoulSim and the game's `npc-sim.js`). Following OASIS and AgentSociety, model cost scales
with the active set, not the population:

- Every person has a stable id. Nothing is stored for people who are never promoted; a profile comes from the caller
  or is derived from the id.
- Promotion happens when a client reports a person on screen or a player talks to them. A promoted mind holds a
  MemoryStream (recency, importance, relevance, reflection). At most `hot` minds stay in memory (LRU); demoted minds
  fold into a short summary (top 12 memories) in a bounded cold store and come back with it.
- Each tick an active mind reflects when enough has happened and forms one short thought. Dialogue (`chat`) retrieves
  memories and stores both lines, so a person remembers a player who comes back.
- All model calls go through `PooledBrain`: bounded concurrency (so an OpenAI compatible GPU server such as vLLM or
  SGLang batches them), a response cache, and the rule fallback on any failure. Replies are cleaned of dashes and
  middle dots. With the rule brain everything is deterministic and offline.
- HTTP API without dependencies (`npm run sim:mind -- --port 8787 [--brain llm --endpoint http://gpu:8000/v1 --model M]`):
  `POST /observe`, `POST /tick`, `POST /chat`, `GET /snapshot?ids=`, `GET /stats`. The game opts in with
  `?minds=<url>` (or localStorage `minds`): every 10 s `npc-sim.js` sends the simulated people on screen (id, name, age,
  job, activity, home) and the citizen board shows the thought the service returns.

Benchmark (`npm run sim:mind:bench`, 5,000,000 ids, 300 players each seeing 30 people per game hour, meetings and one
chat per 10 players, hot set 20,000), measured in the cloud container:

| Brain | Active people per game hour | Wall time per game hour | Thoughts per second | Heap |
|---|---:|---:|---:|---:|
| rule brain | 8,371 | 274 ms | 30,557 | 193 MB |
| simulated GPU server, 150 ms per call, 64 in flight | 8,371 | 24.3 s | 345 | 34 MB |
| simulated GPU server, 150 ms per call, 512 in flight | 8,369 | 2.6 s | 3,241 | 71 MB |

At 90 real seconds per game hour, a GPU server that answers 512 requests in parallel at about 150 ms keeps every
on-screen person of 300 players thinking once per game hour with time to spare; the population size itself costs
nothing until people are promoted. The latency figures are a stand-in for a real server (not measured on a GPU).
