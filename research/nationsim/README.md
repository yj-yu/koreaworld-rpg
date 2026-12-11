# NationSim: server side nationwide NPC population (GPU prototype)

A research prototype of a server authoritative population simulator for all of South Korea, scaling to
millions of agents, built so that **the game client does zero simulation work**: the server sends trip
segments per 1 km tile and the client only decodes them and interpolates positions. Nothing here is imported by
the game; the feature is off by default. Design notes: `docs/research/NATION-SIM-GPU.md` (written by the lead).

Status: prototype. Populations, schedules and congestion parameters are **estimated** (flagged in the data and
in the wire format); see "Calibration" below.

## How it works

- **Closed form L0 plans.** Each agent's day is a pure function of `(seed, agent id, game day, archetype table of
  that day)`: up to 8 stops (home, work or school, lunch, back, outing, home, evening, home) with departure times.
  Segments alternate stay and trip; position inside a segment is `lerp(from, to, (t - t0) / (t1 - t0))`.
- **Event driven engine** (`engine.py`). Structure of arrays on torch CUDA (falls back to torch CPU or numpy, same
  code through `backend.py`). Per tick only agents whose segment ends inside the tick are touched: once per game
  hour the agents due in that hour are selected and sorted by event time (calendar window); each tick consumes a
  slice of that queue with `searchsorted`, plus a small pending set for agents rescheduled inside the hour.
  52 bytes per agent in total (21 static + 31 dynamic).
- **Exactness.** Stored times are float32 and both the engine and the brute force evaluator round at the same
  points, so the event driven state equals the closed form `plans.state_at()` bit for bit, on every backend, for
  any tick size (tests check this, also across midnight and over several days).
- **Meso traffic** (`traffic.py`, optional). Agents on motorised trips add load to 1 km cells (`bincount`) every
  5 game minutes; a BPR multiplier `1 + 0.15 (load / capacity)^4` (capped at 3) scales the duration of trips
  that start afterwards. The update cadence splits ticks, so results stay independent of the tick size.
- **Archetypes** (`archetypes.py`, AgentTorch style, arXiv 2409.10568). Behaviour parameters live in a 64 x 16
  table (6 roles x 8 variants), not per agent. `ArchetypeBrain` (rules) adapts the table to the day context
  (weekday, weather, event). `LLMArchetypeBrain` optionally asks an OpenAI compatible endpoint
  (`NSIM_LLM_BASE_URL`, `NSIM_LLM_MODEL`, `NSIM_LLM_API_KEY`; disabled when the URL is unset) and caches answers
  on disk by (archetype, base row, context, model). Any failure falls back to the rule row. Tests never touch the
  network.
- **Synthetic population** (`population.py`, `regions.py`, `capacity.py`). 159 regions: the 25 Seoul gu (resident
  and job weights from the 2025 Seoul living population at 03:00 and 14:00, measured) and the 134 atlas sigungu
  entries (sido totals re-split by building capacity, **estimated**). Homes are drawn in 1 km cells by residential
  capacity, workplaces by a gravity model between regions (15 km decay, 60 km cap) and then by non residential
  capacity inside the destination region, schools at fixed points of the home cell (children) or of the 2 x 2 km
  block cell with most school places (students). See "Synthetic population data" below.
- **World clock** (`clock.py`). UTC epoch ms to game time at 90 real seconds per game hour (configurable),
  never the local time zone.
- **Wire format** (`tiles.py`). Per 1 km tile `"tx_tz"` (meters from SEOUL_ORIGIN, x east, z south): 56 byte
  header (`NSIM`, version, flags, tile, snapshot game ms, count, agent scale, density by activity) + 20 byte
  records (id, activity, archetype, flags, destination activity, from/to as int16 decimeters relative to the tile,
  t0/t1 as seconds relative to the snapshot). Trips are rebased to start at the snapshot so `from` lies in the
  tile; far destinations switch to 10 m units (flag). By default only visible agents (transit, shop, leisure)
  are listed; the density block counts everyone.
- **Serving.** `server.py`: asyncio WebSocket (`websockets`, optional import). Client sends
  `{"sub": ["tx_tz", ...]}`, gets binary tiles only when their content changed, at most every 2 s.
  `bake_static.py`: hourly static tiles `nsim_<tx>_<tz>_<hour>.bin` + `manifest.json` for a CDN (R2) with no
  live server; with `--pack` (`layout="pack"`) one hour pack `nsim_h<hour>.bin` per game hour instead: 16 byte
  header (`NSPK`, version, entry size, count, hour), 16 byte entries (tx, tz, offset, length), then the unchanged
  tile blobs, so a static deploy holds 24 files.
- **Client** (`client/nationsim-feed.js`, about 3.3 KB gzip, no dependencies): `decodeTile`, `positionAt`,
  `gameMsFromUtc`, `gameClock`, `unpackHour` and `start({ wsUrl, staticBase, pack, getPlayerXZ, nowMs })` returning
  `{ segmentsNear(x, z, radiusM), clock(), busy(), agentScale(), stop() }`. It subscribes to the 3x3 tiles around the player (re-subscribes only
  on a tile change, polled once per second), falls back to static hourly tiles when the WebSocket fails, never
  throws into the caller, and does no per frame work except inside `segmentsNear`.

## Usage

```bash
# tests (numpy only)
python3 -m venv /tmp/nsim-venv && /tmp/nsim-venv/bin/pip install numpy pytest websockets
/tmp/nsim-venv/bin/python -m pytest -q research/nationsim/tests
node research/nationsim/client/test-decode.mjs
# with torch available the tests also run on torch CPU; NSIM_TEST_CUDA=1 adds CUDA

# benchmark (GPU shared machine: always through the guard, one job at a time)
tools/gpu-run.sh <python with torch> research/nationsim/bench.py --sizes 100000,1000000,5000000 --out out/nsim-bench.json
python research/nationsim/bench.py --backend numpy --sizes 100000        # CPU fallback

# live server and static bake
python research/nationsim/server.py --agents 1000000 --port 8765
python research/nationsim/bake_static.py --agents 1000000 --out out/nationsim-static --bbox -20000,-20000,20000,20000
python research/nationsim/tests/fixture.py   # regenerate the JS decoder fixture after a format change

# game integration (steps 1 and 2): static tiles for ?nationsim=1, crowd test, CPU benchmark
python research/nationsim/bake_seoul_tiles.py                 # demo City Hall to Gangnam -> public/nationsim/tiles (24 hour packs)
python research/nationsim/bake_seoul_tiles.py --area seoul    # all of Seoul -> out/nationsim-seoul-tiles (gitignored)
node research/nationsim/client/test-npc-feed.mjs              # npc-sim crowd from the feed; flag off untouched
node research/nationsim/client/bench-npc-feed.mjs             # npc-sim CPU: local population vs feed
```

Game integration (flag `?nationsim=1`, `?nationsim=wss://...` or localStorage `nationsim`; off by default):
`src/main.js` starts the feed (static base `nationsim/tiles`, `pack: 1`: one request per game hour, tiles sliced
from the cached pack; the WebSocket path is unchanged) and `window.__game.nationsim` exposes the handle
(`ui.gK` in `public/data/streamer-shaders.json`). `public/npc/npc-sim.js` then groups `segmentsNear()` into its
500 m chunk lists and builds crowd people from the server ids and archetypes (role = archetype / 8; same
deterministic name, age and household rules; activity to the ACTK keys) at the feed's world clock hour
(`handle.clock()`), without creating its 60,000 agent population. While the first tiles load it waits (old crowd
heuristic); when the feed has nobody in the area it falls back to the local population. Static tiles are one
baked weekday (game day 0, Monday); the feed shifts their times to the current game day. Hourly snapshots list
trips that start before the hour ends; a trip ends within about 25 game minutes, after which the person stands at
the destination until the next hour's file (crowd placement uses only the chunk and activity, so this is mostly
invisible).


Python API:

```python
from nationsim import regions, population
from nationsim.engine import Engine
from nationsim.backend import Backend
from nationsim import tiles
pop = population.build(regions.load_korea(), 1_000_000, seed=2026)
eng = Engine(pop, Backend("torch", "cuda"), t_start=7 * 3600)
eng.step(60.0)                                   # one game minute
idx = tiles.TileIndex(eng)
msgs = tiles.encode_tiles(idx, tiles.neighborhood(0, 0), agent_scale=pop.meta["agent_scale"])
```

## Measured numbers

Measured 2026-12-11 on the development machine: RTX 5090 32 GB, 32 CPU cores, torch 2.11 (CUDA 12.8), numpy 2.5,
Python 3.12. The GPU was **shared** with another team's jobs (about 15.6 GB of VRAM and up to 98 percent
utilisation in use by others), so GPU latencies are pessimistic. Every run: national population (159 regions),
start at day 0 00:00, simulate one full game day with 60 game second ticks (1440 ticks), event driven, no
congestion unless noted. A game day lasts 2160 real seconds at 90 s per game hour, so one tick has a 1.5 s real
time budget. Tile numbers: TileIndex rebuild (global sort by tile) and encoding of the 3x3 tiles around Seoul City
Hall (tile 0_0) at 12:00, default filter (visible agents only). Raw JSON: `bench.py --out`.

GPU (torch CUDA, VRAM capped at 8 GB per process):

| agents | build s | init s | day wall s | tick p50 / p99 / max ms | peak VRAM MB | events per agent day | index ms | 3x3 encode ms | 3x3 records / bytes |
|---:|---:|---:|---:|---|---:|---:|---:|---:|---|
| 100k | 0.04 | 0.41 | 31.0 | 32.0 / 44.8 / 56.0 | 214 | 5.07 | 0.4 | 1.1 | 113 / 2.8 KB |
| 1M | 0.36 | 0.73 | 32.5 | 32.5 / 45.1 / 45.7 | 592 | 5.07 | 1.5 | 10.6 | 973 / 20 KB |
| 5M | 2.09 | 2.20 | 33.2 | 32.6 / 45.5 / 51.0 | 2016 | 5.06 | 5.9 | 9.2 | 5108 / 103 KB |
| 10M | 4.16 | 4.96 | 35.2 | 32.9 / 46.0 / 95.6 | 4031 | 5.06 | 11.5 | 11.0 | 10074 / 202 KB |
| 1M + congestion | 0.39 | 1.00 | 34.8 | 24.8 / 56.5 / 57.2 | 595 | 5.07 | 1.5 | 10.3 | 975 / 20 KB |
| 10M + congestion | 3.85 | 4.70 | 36.8 | 27.3 / 55.3 / 58.9 | 4035 | 5.06 | 9.0 | 5.4 | 10083 / 202 KB |

CPU fallback (numpy, one process):

| agents | build s | init s | day wall s | tick p50 / p99 / max ms | peak RSS MB | index ms | 3x3 encode ms |
|---:|---:|---:|---:|---|---:|---:|---:|
| 100k | 0.04 | 0.36 | 0.9 | 0.41 / 2.1 / 16.5 | 285 | 6.4 | 1.0 |
| 1M | 0.38 | 4.13 | 10.5 | 2.5 / 23.1 / 736 | 723 | 99 | 2.5 |

(torch on CPU, measured before the single plan call change: 100k 4.7 s, 1M 15.1 s per game day.)

Reading the numbers:

- 10 million agents simulate a game day in 35 s on the GPU, 61 times faster than real time; the p99 tick
  (46 ms) uses 3 percent of the 1.5 s budget. State is 52 bytes per agent (520 MB at 10M); peak VRAM 4 GB includes
  init chunks and the tile sort.
- GPU tick time is flat from 100k to 10M: it is bound by kernel launches (about a thousand small kernels per
  tick for plan evaluation of the due agents), not by the number of agents. The host sync probe was 10 to 180 us
  depending on the other tenant. On the CPU, numpy wins below about 1M agents and grows about linearly
  (0.9 s at 100k, 10.5 s at 1M); the GPU wins above that. A fused kernel for `make_plan` (CUDA graph, Triton or a
  fixed `torch.compile` path) is the obvious next speedup; `torch.compile` currently fails in Inductor on the
  int64 hash ops.
- About 5 events per agent per day: only those agents are touched; the hourly calendar refill (one compare and a
  sort of the agents due in the hour) explains the CPU max tick.
- A 3x3 neighbourhood in central Seoul at noon is about 20 KB per push at 1M agents and 200 KB at 10M with the
  visible filter; the record cap (`max_records`, default 4096 per tile) or the density block keep far LOD cheap.
- Correctness checks (pytest, 31 tests on numpy, torch CPU and CUDA): event driven state equals the closed form
  bit for bit; identical state for ticks of 37, 60 and 900 s, with and without congestion; numpy and torch agree
  bit for bit.
- The WebSocket server was smoke tested in process (client subscribes to 3x3 tiles, 30 changed tile pushes
  received and decoded).

## Synthetic population data (all already in the repo, no downloads)

`capacity.py` bakes a nationwide 1 km cell table (`data/capacity_1km.npz`, 0.83 MB, byte reproducible:
`python research/nationsim/build_capacity.py`, about 5 s with 8 processes, under 0.5 GB RAM). Cells use the wire
tile grid (meters from SEOUL_ORIGIN, x east, z south, cell `floor(x / 1000), floor(z / 1000)`).

| Input | Format | Used for |
|---|---|---|
| `public/korea/m_{gx}_{gz}.bin` (741 files) | SKRB macro tiles, deflate-raw, 16 km = 32 x 32 chunks of 500 m; per building kind (1 apartment, 2 house, 3 commercial, 4 civic or education, 6 industrial), height, footprint polygon or box (reader: `src/korea-stream.js` readSlot; writer: `scripts/build-korea-buildings.mjs`; V-World building GIS plus Overture gap fill) | floor area per cell, 8.18M buildings |
| `public/korea/lc_{gx}_{gz}.bin` (727 files) | SKLC, deflate-raw, 400 x 400 u8 at 40 m, ESA WorldCover 2021 mapped to game cover (0 = built up) | built up area, fallback where no buildings |
| `public/data/citizens/capacity.bin` | SCAP, per 500 m Seoul chunk residents, jobs, students (from the full Seoul chunk buildings, `scripts/build-citizen-capacity.mjs`) | Seoul cells (divided back by its scales so units match) |
| `public/data/korea-atlas.json` | 134 regions `[sido, name, lat, lon, radius km]`, tile lists | region centres; the repo has **no** sigungu population and no sido or sigungu boundaries |
| `public/data/world-static.json`, `research/seoulsim/data/living-pop-gu-2025.json` | Seoul gu centres, living population by hour | Seoul gu totals (measured) |

Method (ESTIMATED; unit rates mirror `scripts/build-citizen-capacity.mjs`): floor area = footprint x floors
(height / storey height of the kind), net = 0.8 x floor area; residents = net / 32 m2 (kinds 1, 2); jobs = net / 25
m2 (commercial), / 50 m2 (industrial), civic split half education (students = net / 12 m2, staff = students / 15)
and half public jobs (net / 30 m2). Built up cells without buildings get a low density fallback (3145 cells, 0.3
percent of residents). The macro tiles and the land cover also cover North Korea and Japan; those cells are dropped
with an approximate exclusion shape (`capacity.NORTH_KOREA_LONLAT`, `JAPAN_BOXES`, about 2 km tolerance); none of
the 90,584 chunks with Korean shop signs falls inside it. Result: 82,608 cells, raw residential capacity 65.4M
people units (1.28 x the population), so only relative weights are used.

Regions: every cell goes to the nearest region centre (Seoul cells, 2 or more Seoul chunks, only to Seoul gu; the
rest only to atlas entries). Seoul gu keep their measured totals. For every other sido the rounded sido total is
split over its regions by residential capacity (jobs: the same total by non residential capacity);
`load_korea(split="national")` splits the non Seoul total at once instead (cells near a sido border can belong to
a region of the neighbouring sido, so a region is a catchment, not an administrative unit). Per sido the raw
capacity to population ratio is 1.0 to 1.6, so both splits agree within about 25 percent per sido. Spot checks:
Chuncheon catchment 281k (registered about 286k), Ulleung 6.6k (about 9k). `load_korea(use_capacity=False)` and
`population.build(..., use_cells=False)` give the previous disc placement unchanged (synthetic regions too).

Calibration hooks for real data:

- `regions.load_region_csv(R, path, "residents" | "jobs")`: KOSIS sigungu population or NPS workplace counts per
  region key; cell placement inside each region stays capacity weighted. With real sigungu boundaries (SGIS) the
  nearest centre assignment in `capacity.assign_regions` should be replaced by point in polygon.
- `regions.load_od_csv()`: NPS or census commuting flows as `population.build(..., od=...)`.
- `capacity.ASSUMPTIONS`: floor area per person and per job; fit them to the building register (건축물대장, floor
  area and use per building) and the census of establishments (전국사업체조사, jobs per sigungu).
- `regions.cell_people(R)`: estimated residents and jobs per cell, for validation against SGIS 1 km grid
  population (격자 인구) or the Seoul living population by hour.

## Known limitations

- Straight line trips (detour factor 1.3), no road or transit network; positions on a trip are not on roads.
- Congestion is a cell level BPR proxy with assumed capacity; no links, no transit crowding.
- Schedules are rule based assumptions (no fit to the Time Use Survey yet); no night shift agents (everyone is
  home at some point every night), no multi day travel, no household coupling.
- Non Seoul region weights are estimated (sido totals split by building capacity; no sigungu population in the
  repo); regions are nearest centre catchments, not administrative areas; school points are hashed points in
  residential cells, not real schools; inside a 1 km cell homes and workplaces are uniform (not on buildings).
- The macro tiles keep at most 440 buildings per 500 m chunk (largest first); 1177 chunks hit the cap and their
  cells hold 15 percent of the residents, so dense low rise areas are somewhat under weighted.
- The tile index is rebuilt for each push (a global sort); fine at 10M agents on a GPU, but a per tile
  incremental index would be needed for many concurrent snapshot times.
- One process, one GPU; no persistence (state is regenerated from seeds plus the clock, which is the point of the
  closed form, but L1 changes such as relationships are out of scope here).
- On the shared development GPU per tick latency is dominated by host to device synchronisation (see the sync
  probe); the work per tick itself is small.

## Calibration (hooks, no data shipped)

- KOSIS census, sigungu population by age and sex: `regions.load_region_csv(regions, path, "residents")`, and
  per region age shares in place of `population.AGE_W` (see also "Synthetic population data" above).
- NPS workplace to residence sigungu flows or the census commuting table: `regions.load_od_csv()` gives an OD
  matrix for `population.build(..., od=...)` instead of the gravity model.
- Seoul living population (OA-15439, already used for the Seoul weights): validation of presence by gu and hour.
- Time Use Survey and household travel survey: departure and duration distributions of the archetype table.
- Road speeds (for example TOPIS) for the congestion capacity and the BPR parameters.

## Files

| File | What |
|---|---|
| `backend.py` | numpy / torch shim, portable 32 bit hashing |
| `clock.py` | world clock (UTC ms to game day, hour, weekday) |
| `regions.py` | regions, coordinate frame, capacity split of region totals, CSV calibration hooks |
| `capacity.py`, `build_capacity.py` | 1 km residential and non residential capacity from repo buildings and land cover |
| `data/capacity_1km.npz` | baked cell table (estimated) |
| `population.py` | synthetic population (homes, workplaces, schools in capacity cells) |
| `archetypes.py` | archetype table, rule brain, optional LLM brain |
| `plans.py` | closed form plans, brute force `state_at` |
| `engine.py` | event driven engine |
| `traffic.py` | meso traffic coupling |
| `tiles.py` | wire format, tile index, encode and decode |
| `server.py`, `bake_static.py` | WebSocket server, static CDN bake |
| `bench.py` | benchmark |
| `client/nationsim-feed.js` | reference JS client (decode, lerp, `start()` feed) |
| `client/test-decode.mjs`, `client/fixture-*` | cross language test and fixture |
| `tests/` | pytest suite |
