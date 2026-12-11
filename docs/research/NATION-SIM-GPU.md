# Nationwide NPC simulation on a GPU server (1M to 10M agents)

요약: 전국 규모(백만~천만 명) NPC 생활 시뮬레이션은 GPU 서버가 맡고, 게임 클라이언트는 받은 이동 구간을
보간해 그리기만 한다. 게임 플레이 중 클라이언트 연산은 지금보다 늘지 않는다(기능이 꺼져 있으면 0, 켜져 있으면
지금의 로컬 군중 계산을 대신함). 바로 연동하지 않고, 연구 모듈 `research/nationsim/`과 이 설계로 기틀만 둔다.

Status: research and foundation (2026-12-11). Nothing here is loaded by the game. This document extends
[LIVING-CITY-ARCHITECTURE.md](LIVING-CITY-ARCHITECTURE.md) (levels L0 to L3, world clock, subscribe by cell) from
Seoul to the whole country, and fixes the concrete pieces that the earlier plan left open: the GPU engine, the wire
format, the clock and the data plan.

## 1. Hard rule: no simulation cost in gameplay

The game already runs close to its budgets (total JS about 390 KB of 400 KB gzip, worker 15.4 of 15.6 KB). So:

- The simulator runs only on the server (or offline). The client never ticks agents.
- The client receives **trip segments** (from, to, t0, t1, activity), not positions. A position is one lerp at draw
  time for the few people actually rendered near the player (the existing caps: 14 named, about 40 crowd).
  A message is needed only when a segment changes, which for a walking or commuting person is minutes apart.
- The client code is a small optional module loaded at runtime from `public/` (like `public/npc/*.js` today), never
  part of the main bundle. With the feature off the cost is zero bytes and zero CPU.
- When it is on, it replaces work the client does today (`npc-sim.js` builds 60,000 agents in the browser), so the
  net client cost goes down.
- If no server is reachable the client falls back to static hourly snapshot tiles on the CDN, and if those are
  missing, to today's local crowd logic. Gameplay never waits on the network.

## 2. Why a GPU, and what actually runs on it

Measured today (RESULTS.md): the CPU L0 model does a simulated day for 1M agents in a few seconds per core. That is
already faster than real time, so the GPU is not needed for the basic schedule model. It earns its place for:

1. **Scale with richer behaviour**: 10M people (whole country) with traffic feedback, events and weather, updated at
   1 game minute resolution while many players watch different places.
2. **Vectorised what-if runs**: research mode runs many seeds or scenarios at once (ensembles), which maps directly to
   batched tensors.
3. **The LLM**: archetype re-planning and on-demand dialogue run on the same card (vLLM or transformers, open models).

The engine is designed so most agents cost nothing most of the time:

- **Event-driven closed form (L0)**. Each agent has a deterministic day plan from hash(seed, agent, day): a list of
  activities with start and end times. State changes only at segment boundaries. Per tick, only agents whose next
  event falls in the tick window are processed (a sorted next-event tensor or time buckets). At 1 game-minute ticks
  roughly 1% to 3% of agents change state per tick, even at rush hour.
- **On-demand positions**. Between events, position is a pure function of the current segment and time, so nothing
  is integrated per frame or per tick. Tiles nobody watches are never materialised.
- **Meso traffic coupling (optional)**. Agents in transit add load to coarse cells or road links with `scatter_add`;
  a BPR style multiplier `1 + a (v/c)^b` changes the duration of new trips that cross loaded cells. This is the
  mesoscopic idea used by MATSim style tools, done as tensor ops (GPU traffic simulators such as LPSim show that even
  microscopic simulation of millions of trips fits on one or two GPUs).
- **Structure of arrays**. About 32 to 64 bytes per agent (home and work coordinates, region, age band, role,
  archetype, current segment). 10M agents is under 1 GB of VRAM; the card (RTX 5090, 32 GB) is shared with other
  jobs, so the target is under 8 GB including the LLM-free engine.

Prior art that shaped this:

| Work | Idea we take |
|---|---|
| AgentTorch / Large Population Models (MIT, arXiv 2409.10568, 2507.09901) | millions of agents on one GPU; **LLM archetypes**: behaviour comes from K archetypes, not one LLM call per agent |
| FLAME GPU 2 (Sheffield, 2023) | GPU agent frameworks reach millions of agents (Sugarscape to 16M); spatial message partitioning instead of all-to-all |
| OASIS (camel-ai, arXiv 2411.11581) | one million LLM-backed agents is feasible when activation is sparse and time-driven |
| AgentSociety (Tsinghua, arXiv 2502.08691) | city-scale generative agents (10k to 30k) need distributed messaging; LLM cost scales with active agents, so keep the active set small |
| LPSim (Berkeley, arXiv 2406.08496) | millions of trips on 1 to 2 GPUs by graph partitioning |
| MATSim | activity-based day plans plus a mesoscopic network loading loop |

## 3. Levels, from the whole country down to one conversation

| Level | Who | Where it runs | Cost model |
|---|---|---|---|
| L0 population | everyone (target 10M, start 1M) | GPU server, event-driven | per event, not per agent per tick |
| L0.5 archetypes | K = 64 to 256 behaviour profiles | GPU server; LLM re-plans on context change (weekday, weather, big event), cached | a few hundred LLM calls per game day |
| L1 autonomy | people near any player (promoted) | server, small worker per active zone | utility AI per tick for thousands, not millions |
| L2 embodied | the dozens drawn on screen | browser (existing NPC manager) | lerp + existing animation |
| L3 dialogue | the person a player talks to | GPU LLM, on demand (existing NemotronBridge) | one call per player utterance |

Promotion and demotion keep identity: an L2 crowd person is an L0 person (stable id), so a player can follow
someone home, and a second player in the same place sees the same people.

## 4. World clock

Today the hour comes from time-of-day presets and the day from the client's local clock, so a server and a client
cannot agree. The fix is an authoritative mapping from UTC epoch milliseconds to (game day, game hour, weekday) at a
fixed rate (90 real seconds per game hour, as the game uses), never using the local time zone. The server publishes
its clock origin; the client computes game time from `Date.now()` plus a measured offset. Offline play keeps the
current behaviour.

## 5. Wire format (client decodes and lerps only)

Tiles are 1 km squares keyed `tx_tz` in the game's meter frame (the same grid as the baked prop tiles
`bake_{tx}_{tz}.json`). For the whole country the frame stays relative to SEOUL_ORIGIN in meters with int32 tile
ids, which avoids float precision trouble because records are relative to the tile origin.

Per tile, little-endian binary:

- header: magic `NSIM`, version, flags, tile tx and tz, snapshot game time, record count
- records (trip segments): agent id, activity, archetype, from and to positions relative to the tile origin in
  decimeters, t0 and t1 relative to the snapshot time
- a small density summary per activity for far crowds (the client already draws density-based crowds)

Rough size: about 16 to 20 bytes per record. A busy downtown tile at rush hour with 2,000 people outdoors is about
40 KB before compression, sent once and then only changed segments; a 3 x 3 neighbourhood is well inside a normal
mobile connection. A player streams only the tiles around them (the radius the NPC manager already uses, about 250
m, so usually 1 to 4 tiles).

Transport:

- live: WebSocket (or WebTransport later) subscription `{"sub": ["tx_tz", ...]}`, server pushes on change, rate
  limited per tile;
- static fallback: hourly snapshot tiles baked by the same engine and served from R2 next to the chunk files, so the
  feature works with no live server at all (everyone sees the same schedule, just without live events).

## 6. Deployment shape

```
 GPU box (RTX 5090)                             edge (optional)                 browser
 +--------------------------------+            +--------------------+         +--------------------+
 | nationsim engine (torch, CUDA) | -- tiles ->| fan-out per zone   | --ws--> | nationsim-feed.js  |
 | archetype LLM (vLLM, cached)   |            | (Durable Object or |         | decode + lerp only |
 | dialogue LLM (on demand)       |            |  plain WS server)  |         | existing renderer  |
 | bake_static -> R2 hourly tiles | -- R2 ---->| CDN                | --http->| fallback           |
 +--------------------------------+            +--------------------+         +--------------------+
```

The GPU box never accepts game traffic directly in production; a fan-out tier (Cloudflare Durable Object per zone,
or a small relay) holds client connections, so the engine sees one subscriber per zone. The multiplayer server that
exists today (external, players only, 16 per room) is unchanged.

## 7. Data plan for the whole country

Everything synthetic must be marked `estimated` until calibrated.

| Need | Source (public) | Status |
|---|---|---|
| population by sigungu, age, sex, household | KOSIS census (인구주택총조사) | to import |
| where people work (sigungu to sigungu) | NPS workplace and residence flows (국민연금 직장 거주지 이동), census commuting tables where published | to import |
| hourly presence | Seoul living population (already used by SeoulSim); other cities if published | Seoul done |
| building capacity | the nationwide building tiles already streamed by `korea-stream.js` | derivable |
| time use | Statistics Korea Time Use Survey (생활시간조사) | to import |
| personas for named people | Nemotron-Personas-Korea (already imported for Seoul) | Seoul done |

Population synthesis is iterative proportional fitting on the census margins per sigungu, homes placed by building
capacity, work and school places by a distance-decay gravity model fitted to the NPS flows.

## 8. Integration steps (later, each small and reversible)

1. Clock: add the UTC-based game clock behind a flag; no behaviour change while the flag is off.
2. Static tiles: bake hourly snapshot tiles for Seoul with the engine; let `npc-sim.js` read crowd segments from a
   tile when present instead of building 60,000 agents locally. Measure that client CPU and bytes go down.
3. Live server for one zone with one fan-out relay; compare what two players see.
4. Archetype LLM loop with caching; then the whole country with census data.
5. L1 promotion and L3 dialogue memory on the server.

Each step must keep the existing budgets and pass the existing gates; the first two need no server at all.

Status (2026-12-11), all behind the flag, which stays off by default:

| Step | State | Evidence |
|---|---|---|
| 1. Clock | done | `gameClock()` in the feed; every client derives the same game hour from UTC |
| 2. Static tiles | done | 24 hour packs for City Hall to Gangnam (2.3 MB); `npc-sim.js` `prep()` 4.0 ms to 0.09 ms with the feed |
| 3. Live server, relay, two players | done | `client/test-two-players.mjs`: same ids, bit-equal positions, equal identities on two clients through one relay |
| 4. Talk to one agent | done | `{"agent": id}` request (`talk.py`), `ask(id)` in the feed, `nsTalk(id)` in `npc-sim.js`; 0.8 ms per ask at 1M |
| 4. Archetype LLM | prototype | local Qwen2.5 7B, 144 of 144 answers valid after bounds and trust region; cached JSON |
| 4. Whole country data | partial | 1 km building capacity grid (estimated); KOSIS, SGIS and commuting data still to load |
| 5. L1 promotion, L3 memory | prototype | `minds_bridge.py` with the existing mind service; `client/test-minds.mjs`, `tests/test_minds.py` |

Step 5: L1 and L3 with the mind service. The mind layer already exists in `research/seoulsim/society/mind-service.mjs`
(memory, reflection, thoughts, dialogue memory, pooled model calls for the people near players); NationSim does not
build a second one. `research/nationsim/minds_bridge.py` maps agent `i` to the mind id `nsim:<i>:0` (npc-sim's uuid of
replica 0), its facts from `talk.agent_info` (identity, today's plan, day context, current activity, region) to the
service's profile format, and engine time to the service's hours (`game_s / 3600`). With `run_server.py --minds <url>`
(off by default) an `{"agent": id}` ask is L3: the talk becomes a memory, the answer carries the thought (`agent.mind`).
Every 10 s the visible agents in the tiles players stand on are L1: promoted in one `/tick` call. A thought or a low
mood may change one agent's next hours (an extra shop or leisure stop, or home now, then back to its closed form plan
at the first stay it can still reach). These overrides live in a read view in front of the engine (`OverlayEngine`),
not in `engine.py`: the engine stays the closed form for everyone, tiles differ only in that agent's record, and
demotion (the agent leaves every subscribed tile, or the override ends) restores the closed form at once. With
`?nationsim` and `?minds` both on, `nsTalk(id)` shows the thought; with the flags off npc-sim is unchanged.

Model features added since the first measurements, each off unless asked for and byte-identical to the
previous output when off (tests prove it):

- Regional day contexts (`schedule.py`): one behaviour table per sido, so a festival or rain can apply to one
  province only. Cost at 10M on the GPU: about 1.01 s to 1.10 s per game day.
- Real calendar (`calendar_kr.py`): game day = calendar day from a start date, public holidays with substitute
  days, Seollal and Chuseok for 2026 to 2028, school vacations (estimated), sido festivals (approximate dates),
  several events per day.
- Road network travel times (`travel.py`, `roadgraph.py`): exact shortest path times over the national road
  address roads, Seoul OSM roads and tunnels and the Seoul subway, compressed into a 5 MB table. Median error
  against exact times 6 percent (the straight line model: 28 percent). Cost at 10M: 2.77 s to 3.12 s per game day.
- Identity block in tiles: home, work and age band per agent, so every client tells the same story for one id.
- Positions along roads (optional path block, `--paths`, off by default): transit records carry up to 24 waypoints
  along roads, so people no longer cut through blocks and rivers. Routes are computed only for encoded tiles (coarse
  route on a 2.7 MB node graph, street routes near the tile from the road chunks, cached); the client still does one
  lerp. At 1M agents a 3 x 3 push costs 60 to 90 ms more and 18 to 90 bytes more per record.

Server robustness: delivery goes through per client outboxes with a send timeout, so one slow client can no
longer stall the simulation or the others (the cause of the disconnects seen earlier). One relay process serves
about 2,000 busy clients on one core; the engine then sends each changed tile once, 70 times fewer messages than
direct connections at 2,000 clients.

## 9. Module in this repo

`research/nationsim/` holds the prototype: synthetic population, event-driven torch engine, archetype interface
(rule table, optional LLM through an OpenAI compatible endpoint, off by default), clock, tile encoder and decoder,
reference JS decoder (`client/nationsim-feed.js`, not imported by the game), a minimal WebSocket server, a static
tile baker, tests and a benchmark. Its README has the measured numbers.

Measurements (2026-12-11, RTX 5090 shared with another job, one game day at 60 s ticks):

| Agents | First engine, day (s) | Window engine, day (s) | Window engine, no per-tick sync (s) | Peak VRAM |
|---|---|---|---|---|
| 1M (GPU) | 32.5 | 1.9 | 0.48 | |
| 10M (GPU) | 35.2 | 2.7 | 0.99 | 2.7 GB |
| 10M (GPU) with congestion | 36.8 | 7.0 | 5.3 | |
| 1M (CPU numpy) | 10.5 | 5.8 | | 723 MB RSS |

The first engine was bound by host synchronisation, not by agents (5 to 10 syncs per tick on a shared card). The
window engine computes every segment of the agents due in a window (one game hour, or one congestion interval)
in a few large batches and makes each tick a sync-free slice; the plan kernel is compiled with `torch.compile`
and stays bit-identical to the brute-force closed form. At 10M a game day (2,160 real seconds) now runs about 800 times faster than
real time with a sync every tick and about 2,000 times without. Remaining cost: the 24 hourly refills (70 to 125 ms each at 10M) and, with
congestion, 288 refills per day.

Population (`capacity.py`): homes, jobs and school places come from a 1 km capacity grid built from the 8.18M
nationwide building footprints and heights already in the repo plus WorldCover built-up land; Seoul gu keep their
measured totals, other provinces are split by residential capacity (estimated until KOSIS and SGIS data arrive).

The game hook is one line in `src/main.js` (`[NSIM]`), off by default: only `?nationsim=<wss url or 1>` or
localStorage `nationsim` loads `public/nationsim/nationsim-feed.js` (outside the bundle). It does not yet replace
the local crowd; that is integration step 2.

Status, full stack (2026-12-11; numbers in the nationsim README, "Full stack measurements"): with measured
calibration, identity block, road paths and the road and subway travel table all on, one engine process at 1M
agents (numpy) serves about 200 busy tiles at 0.5 pushes per second (push latency p50 0.7 to 1.8 s, 50 to 65
percent of one core, 2.5 GB RAM) after a cache sizing fix (the path caches were smaller than one push round and
were rebuilt every round: 4.4 s to 1.15 s per round). The bottleneck there is the single engine thread doing the
route work in Python. Clients cost bytes, not engine time: one relay process carries about 45 MB/s, which is about
1000 to 1500 players with paths at a busy hour (2000 to 2500 without), so add a relay per about 1000 players with
paths and keep each under 80 percent CPU. At 10M on the GPU the engine is fine without paths (ticks under 0.3 s).
With paths the route work now runs in up to 8 worker processes (`run_server.py --paths --path-workers N`,
`pathpool.py`; rows split by agent id, results merged in row order, tile bytes identical, tested for both path
codecs): a warm push round at 10M went from about 9.4 s to 1.8 s of route work (cold 40 s to 8 s), noon keeps up
(tick p99 1.1 to 1.7 s, latency p50 1.9 s instead of 20 s), the 8:00 peak is still about 1.3 to 2.3 times too slow
(latency p50 4.4 s instead of 35 s; part of each round is engine thread work outside the route code), at about 11
GB RAM in all. At 1M four workers bring latency p50 to 0.3 to 0.4 s. For the 10M morning peak with paths, add an
engine shard by region. The static demo tiles now carry every feature (3.66 MB for 24 hour packs with the compact path block).

Regional cities (2026-12-11, nationsim README "Regional cities"): the travel table now also holds a combined rail
network (`rg_*` arrays: Seoul subway plus Busan, Daegu, Daejeon, Gwangju and Incheon metro and light rail, the
Donghae line and KTX / SRT trunk lines; 674 stations, order curated from line maps, 177 regional positions measured
from OSM bus stops, speeds and waits assumed), so a trip takes the fastest of road, Seoul subway and that network
and rail legs are drawn along the station chain (Seoul City Hall to Busan station 3 h 35 min instead of 6 h by road;
trips inside Seoul unchanged). `load_korea(detail="metro")` splits the six regional metropolitan cities into 49 gu
and gun (plus 5 gu of Changwon and Cheongju), measured residents with `calib="kosis"`, and talk labels such as
"부산 해운대구 해운대역 근처" (no dong names outside Seoul in the repo). A Busan demo (Seomyeon to Haeundae, 2.14 MB
in 24 packs) is in `public/nationsim/tiles-busan`. Defaults stay byte identical.

## References

- Chopra et al., On the limits of agency in agent-based models (LLM archetypes, AgentTorch), arXiv 2409.10568
- Chopra, Large Population Models, arXiv 2507.09901
- Richmond et al., FLAME GPU 2, Software: Practice and Experience, 2023
- Yang et al., OASIS: Open Agent Social Interaction Simulations with One Million Agents, arXiv 2411.11581
- Piao et al., AgentSociety, arXiv 2502.08691
- Jiang et al., LPSim, large scale multi-GPU traffic simulation, arXiv 2406.08496
- Horni, Nagel, Axhausen (eds.), The Multi-Agent Transport Simulation MATSim, 2016
