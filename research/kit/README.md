# Open research kit: run your own agent in a synthetic Korean city

This kit lets you plug your own agent model (a language model, a cognitive architecture, a rule system) into
the KO-OP social simulation and compare it with other agents on fixed, reproducible tasks. It is small and early.
We are sharing it to find collaborators, not to claim results.

What is public: the simulation code (MIT) and synthetic data only. Every person in the kit is generated from
aggregate public statistics (Seoul living population 2025, KOSIS tables, the 2024 Time Use Survey). No record
describes a real individual, and no real survey answers or interview transcripts are included.

## Quick start

Node 20 or newer. No `npm install` and no network are needed for the baseline.

```bash
npm run kit -- --agent rule --quick          # smoke run, about 2 seconds
npm run kit -- --agent rule --out out/kit/rule
npm run kit -- --agent module:research/kit/examples/contrarian-agent.mjs --out out/kit/contrarian
npm run kit:compare -- out/kit/rule out/kit/contrarian
```

Each run writes `results.json` (metrics per seed, mean and interval over seeds, agent call counts, track hash,
input hashes, git commit), `REPORT.md`, and example transcripts. The rule baseline is committed in
[`baselines/rule/`](baselines/rule/REPORT.md).

## Plugging in an agent

All components of the simulation ask the agent through one small contract. Return `null` to keep the built in
rule answer, so you can replace only the part you study.

```js
export default {
  name: 'my-agent',
  async ask({ kind, key, messages, fallback }) { return null; },   // AI society tier
  async decide({ key, persona, hour, where, motives, options, partners, fallback }) { return null; }, // daily life tier
};
```

| `--agent` | What it is |
|---|---|
| `rule` | built in rule model (baseline, deterministic) |
| `module:FILE.mjs` | a JavaScript module exporting the object above ([example](examples/contrarian-agent.mjs)) |
| `cmd:COMMAND` | any program that reads and writes JSON lines on stdin and stdout ([Python example](examples/python_agent.py)) |
| `llm` | an OpenAI compatible chat server (vLLM, SGLang, llama.cpp server, Ollama): `--endpoint URL --model NAME`, optional `--kinds dialogue,survey` to send only some components; an API key, if needed, is read from the `KIT_API_KEY` environment variable and never written to results |
| `replay:FILE.jsonl` | answers recorded with `--record` by an earlier run (reproduces a model run without the model) |

The `cmd:` protocol, one JSON object per line:

```
kit   -> agent  {"v":1,"id":0,"type":"hello"}
agent -> kit    {"id":0,"out":{"name":"my-agent"}}
kit   -> agent  {"v":1,"id":7,"type":"ask","kind":"survey","key":"w0:109:bfi_e","messages":[...],"fallback":{"answer":4}}
agent -> kit    {"id":7,"out":{"answer":5}}          (or "out": null to keep the fallback)
```

`ask` kinds and the JSON each one expects (`messages` already contains a chat prompt that asks for this shape):

| kind | When | Expected answer |
|---|---|---|
| `interview` | persona grounding, 9 life story questions per person | `{"answer": "text"}` |
| `reflect_expert` | three short summaries of the interview | `{"psychologist": "", "economist": "", "sociologist": ""}` |
| `plan` | hourly day plan, same number of items as the fallback | `{"items": [{"what": ""}]}` |
| `dialogue` | conversation when two people with a tie meet | `{"turns": [{"who": "A", "say": ""}], "share": [["A", "newsId"]], "stanceA": -1..1, "stanceB": -1..1}` |
| `reflect` | insights from recent memories | `{"insights": [{"text": "", "evidence": [ids]}]}` |
| `survey` | 5 point items, each wave asked twice | `{"answer": 1..5}` |

`decide` gets the person's needs (0 to 1), the time, where they are and the open options (for example `sleep`,
`eat_home`, `chat`, `cafe`), and returns `{"action": "<one option>", "reason": ""}`. It is asked only at salient
moments (a social option is open or a need is below 15 percent), as in the original LLM brain;
`--all-decisions` asks every step (that is a different track).

Every answer goes through the same validation the simulation uses. An invalid answer is replaced by the rule
answer and counted, and `compliance.validShare` reports the share that passed.

## Tracks and metrics

A track fixes everything except the agent: population (20,000 synthetic residents of Seoul plus inbound
commuters), seeds 1, 2, 3, the sample of people the agent plays, days and config. The track hash in each result
says which track was run; only results with the same hash are compared.

| Track | Setup | Agent calls per seed (about) |
|---|---|---|
| `society` | 60 connected people, 3 days: interviews, plans, conversations that carry 3 news items and 3 local topics, memory reflection, survey at start and end | 3,500 |
| `daily` | 100 people, one weekday in 15 minute steps | 1,700 |

| Metric | Reading |
|---|---|
| `news.reachFinal`, `news.daysToHalf` | how far news travelled through conversations |
| `survey.testRetestStart/End` | same answer when asked twice; note constant answers also score 1 |
| `survey.traitFidelity` | Spearman r between Big Five survey answers and the traits in the persona the agent was given (the rule model reads the traits directly, so its 0.90 is a ceiling reference, not a bar) |
| `survey.answerEntropyBits` | spread of answers (0 means everyone answered the same) |
| `opinions.sdChange`, `meanShift`, `assortativityEnd` | convergence or polarisation of opinions, and whether people who met ended up alike |
| `timeUse.sleepAbsError` | gap to the measured 2024 Time Use Survey mean sleep, 8.02 h (Statistics Korea, nationwide, ages 10+) |
| `needs.crisisShare`, `social.*` | needs left in crisis, number and outcome of social actions |
| `compliance.validShare` | share of agent answers that passed validation |

Rule baseline (mean over 3 seeds): news reach 0.54, trait fidelity 0.90, test retest 0.68, sleep 8.29 h
(gap 0.27 h), crisis share 0.044. Full table: [baselines/rule/REPORT.md](baselines/rule/REPORT.md).

## Reproducibility

- The rule model and the simulation are deterministic for a seed; `tests/research-kit.mjs` checks this and
  checks that the committed baseline and data snapshot still match the code.
- Model runs are reproduced from recordings: run with `--record`, share the `record-<track>-<seed>.jsonl` files,
  and anyone can rerun with `--agent replay:FILE` without the model or a GPU.
- Results carry the kit version, track hash, git commit and SHA-256 of every input file.

## Synthetic data

[`data/`](data/) holds the 60 people of the society track, seed 1: `people.csv` (age, sex, role, home and work
district, household size, Big Five), `ties.csv` (household, work, school and community ties among them),
`schedules.csv` (where each person is, 3 weekdays), `personas-example.md` (persona documents as the rule model
writes them). Regenerate with `node research/kit/export-data.mjs`. The full synthetic population with all ties
can be exported with `npm run sim -- --agents 200000 --days 1 --seeds 1 --export-network --out out/population`.

## Limitations

- Most metrics have no ground truth in this kit. They show how agents differ inside the same simulated city, not
  how well any agent reproduces real people. Real survey answers would be needed for that
  (`normalizedAccuracy` in `research/seoulsim/society/survey.mjs` is the hook).
- Starting opinions are placeholder gradients (age, openness), marked estimated in the code.
- The society sample is small (60 people, 3 days) so that a model run fits on one GPU in reasonable time. Seed to
  seed intervals are wide for some metrics.
- Personas are synthetic and Korean language; prompts are a mix of English instructions and Korean content.

## Contributing

We would be glad to hear from people working on generative agents, social simulation or survey emulation.
Useful contributions: results of your agent (open an issue or a pull request with `results.json`, `REPORT.md` and,
if you can, the record files), new tracks or metrics with a clear reading, and real world validation targets with
a public source. Please keep secrets (API keys, endpoints with credentials) out of shared files. Model
description: [SEOULSIM-ODD.md](../../docs/research/SEOULSIM-ODD.md), AI society tier:
[AI-SOCIETY.md](../../docs/research/AI-SOCIETY.md). To cite, see [CITATION.cff](../../CITATION.cff).
