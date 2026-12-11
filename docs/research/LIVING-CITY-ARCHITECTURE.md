# Living city architecture: from SeoulSim to millions of living citizens

Goal: every citizen in the game is a simulated person with a home, a household, a job or school, a daily routine,
needs, relationships and memories, and the whole city keeps living in the background whether or not a player is
watching. Large language model agents running on a GPU server add depth to the moments that matter.

This document is the plan; the parts marked **built** exist in `research/seoulsim/`.

## 1. Three levels of detail for people

| Level | Who | Resolution | State per person | Where it runs |
|---|---|---|---|---|
| L0 population | all residents and commuters (about 10.7 million) | hourly, closed form | about 16 bytes (home, work, role, age, sex, household, seed) | headless simulator (**built**: `engine.mjs`) |
| L1 autonomy | people near any player, plus a rotating sample | 15 minute ticks | motives, traits, current action, relationships, memory (about 1 KB) | headless simulator (**built**: `autonomy.mjs`) |
| L2 embodied | people inside the player's view | every frame | animation, path, dialogue | the browser game (existing NPC system) |
| L3 agentic | a few salient people (the one the player talks to, story characters) | event driven | long term memory, reflections | GPU LLM server through the Brain interface (**built**: `LLMBrain`, `ReplayBrain`) |

Promotion and demotion: when a player approaches, L0 people in nearby cells are promoted to L1 (their motive state is
initialised from time of day and their last known schedule), and people in view become L2. Leaving demotes them; the
only state that survives demotion is what L0 can carry (relationships above a threshold, a short memory summary). This
is the same idea as level of detail in rendering and as the "off screen" simulation of open world games.

Why closed form at L0: an agent's location at any time is a pure function of (seed, day, role, home, work). The
simulator never has to store 10 million positions; the game can ask "who is in this cell at 14:30" and compute the
answer from the cell's residents and workers only (the game already does this for crowd density in
`scripts/lib/citizen-sim.mjs`, `queryLocal`).

## 2. Scaling numbers (measured)

`docs/research/RESULTS.md` lists the measured cost. With 1 million agents a simulated day takes a few seconds on one
CPU core in Node (typed arrays, no objects per agent) and the process uses about 1.3 GB. The full population (about
10 million) therefore needs tens of seconds per simulated day on one core, which is far faster than real time
(a game day lasts 36 minutes at 90 s per game hour). Hot loops are embarrassingly parallel by cell and can move to
worker threads or a compiled language when needed.

## 3. Background service

```
                +---------------------------- world clock ----------------------------+
                |                                                                     |
 census, OD,    v                                                                     |
 time use  -> [ L0 population sim ]  -- per cell digests -->  [ state store (KV, R2) ] |
                |        ^                                          |                 |
                | promote/demote                                    | subscribe by    |
                v        |                                          | cell            |
          [ L1 autonomy workers ] <-- salient decisions --> [ GPU LLM server (vLLM) ] |
                |                                                   |                 |
                +---------------- events, relationship changes -----+                 |
                                          |                                           |
                                    [ game clients ]  <---- WebSocket, cells near the player
```

- **World clock**: one authoritative clock (the game already runs 90 s per game hour).
- **State store**: L0 needs only its inputs (agents are regenerated from seeds) plus a log of changes
  (relationships, moves, job changes). Shard by 2 km zone; a Cloudflare Durable Object per zone or a small VM with
  a key value store both work. Static digests (who lives where, schedules) go to R2 next to the chunk files.
- **L1 workers**: one worker per active zone ticks the autonomy model for promoted people.
- **LLM server**: OpenAI compatible endpoint on a GPU box. Only salient decisions go there, batched per tick;
  memory is summarised before prompting (Generative Agents style retrieval by recency, importance and relevance).
  Every call is logged so a run can be replayed exactly for research (`ReplayBrain`).
- **Clients** subscribe to the cells around the player and receive the people in them with their current action;
  the browser renders and animates (L2), and sends player interactions back as events.

## 4. Research mode

The same simulator runs headless and deterministic for experiments: fixed seeds, recorded inputs with SHA-256,
multi seed confidence intervals, held out validation against the Seoul living population, exports of presence, OD
matrices, contact matrices and tie networks (see `SEOULSIM-ODD.md`). Interventions (remote work today; transit
closures, events, weather, policy scenarios next) are command line switches.

## 5. Roadmap

The AI society tier (interview personas, memory and reflection, planning, dialogue, opinion and news spread, survey emulation) is in `research/seoulsim/society/`; see [AI-SOCIETY.md](AI-SOCIETY.md) for the component list and the papers each one follows.
The yearly coupled loop (population, daily life, economy, city government, news, society opinion, policy) is `research/seoulsim/loop.mjs`; results in [LOOP.md](LOOP.md). The national version over 17 provinces and 228 si-gun-gu is
`research/seoulsim/loop-korea.mjs` ([LOOP-KOREA.md](LOOP-KOREA.md)).

Outside Seoul the game's street citizens come from a regional synthetic population (`public/npc/region-pop.js`, used
by `public/npc/npc-sim.js`). Its chunk capacity is baked from real buildings: `scripts/bake-korea-capacity.mjs` turns the
national building macro tiles (`public/korea/m_*.bin`, V-World and Overture footprints, heights and use, plus the real
shop signs of each chunk) into residents, jobs, school places and shop visits per 500 m chunk with the same floor area
rules as Seoul's `capacity.bin`, then scales residents to each si-gun-gu's registered population (chunk to nearest centre)
and jobs to each province's employment in `public/data/economy/national.json`. Output: `public/korea/cp_*.bin` (546 tiles,
1.5 MB) and `public/data/npc/korea-capacity.json`. The role mix follows the province's 65+ and 0 to 14 shares
(`public/data/korea-demography.json`); jobs and pay come from the national economy. When the capacity files cannot be
read, a Gaussian kernel around si-gun-gu centres is the fallback. All values are estimates.

`scripts/bake-korea-pulses.mjs` runs the same regional population (30,000 agents, 24 km window) for eight large cities
and writes Seoul-shaped pulse files (`public/data/news/pulse-<id>.json`: hourly presence per district, top commuting
pairs, departure hour curve), which the news layer uses for those cities' rush hour congestion.


1. **Done**: L0 population with calibration and validation, contacts, ties, autonomy tier, Brain interface with
   LLM record and replay, research exports.
2. **Next**: bake per cell resident digests (household, routine, traits) so the game's visible citizens are these
   people: each person on the street has a home cell, a household and a schedule taken from L0, and the existing
   NPC renderer only animates them.
3. Fit schedule parameters to the Time Use Survey diaries and the Seoul household travel survey; add the commuting
   OD from the census (district to district) as a second calibration target.
4. Background service: world clock, zone shards, persistence of relationships and memories.
5. GPU LLM agents for L3: dialogue, plans and reflections for salient people, with budgets per zone.
