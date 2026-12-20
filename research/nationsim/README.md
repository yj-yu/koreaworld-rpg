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
  code through `backend.py`). Work is done per calendar window (one game hour, or the 5 minute congestion
  interval): at the window start the agents with an event in the window are selected with one compare and all
  their segments up to the window end are computed in a few big batches (entry i = state after i events).
  A tick only slices the window's time sorted events (searchsorted on a host copy of their times) and writes
  the agents that changed: about 25 small kernels and no host to device sync. `advance_to(t)` (or one long
  `step`) jumps window by window. On CUDA `make_plan` runs as one `torch.compile` (Inductor / Triton) kernel,
  bit identical to eager. 52 bytes per agent in total (21 static + 31 dynamic).
- **Exactness.** Stored times are float32 and both the engine and the brute force evaluator round at the same
  points, so the event driven state equals the closed form `plans.state_at()` bit for bit, on every backend, for
  any tick size (tests check this, also across midnight and over several days).
- **Meso traffic** (`traffic.py`, optional). Agents on motorised trips add load to 1 km cells (`bincount`) every
  5 game minutes; a BPR multiplier `1 + 0.15 (load / capacity)^4` (capped at 3) scales the duration of trips
  that start afterwards. The update cadence splits ticks, so results stay independent of the tick size.
- **Archetypes** (`archetypes.py`, AgentTorch style, arXiv 2409.10568). Behaviour parameters live in a 64 x 16
  table (6 roles x 8 variants), not per agent. `ArchetypeBrain` (rules) adapts the table to the day context
  (weekday, weather, event). `LLMArchetypeBrain` optionally asks a chat model for ten bounded behaviour factors
  per archetype and context (local model through `llm_local.py`, or an OpenAI compatible endpoint via
  `NSIM_LLM_BASE_URL`, `NSIM_LLM_MODEL`, `NSIM_LLM_API_KEY`), validates and clamps them, and caches rows in one
  JSON file by (archetype, context, prompt version). Any failure falls back to the rule row. Tests never touch a
  model or the network (see "Local LLM archetypes").
- **Synthetic population** (`population.py`, `regions.py`, `capacity.py`). 159 regions: the 25 Seoul gu (resident
  and job weights from the 2025 Seoul living population at 03:00 and 14:00, measured) and the 134 atlas sigungu
  entries (sido totals re-split by building capacity, **estimated**). Homes are drawn in 1 km cells by residential
  capacity, workplaces by a gravity model between regions (15 km decay, 60 km cap) and then by non residential
  capacity inside the destination region, schools at fixed points of the home cell (children) or of the 2 x 2 km
  block cell with most school places (students). Optional `load_korea(calib="kosis")` replaces the estimates
  with measured statistics already in the repo (sido and sigungu resident registration, age by region, jobs by
  sido, capital region commuting); see "Measured calibration (KOSIS)". See "Synthetic population data" below.
- **World clock** (`clock.py`). UTC epoch ms to game time at 90 real seconds per game hour (configurable),
  never the local time zone.
- **Wire format** (`tiles.py`). Per 1 km tile `"tx_tz"` (meters from SEOUL_ORIGIN, x east, z south): 56 byte
  header (`NSIM`, version, flags, tile, snapshot game ms, count, agent scale, density by activity) + 20 byte
  records (id, activity, archetype, flags, destination activity, from/to as int16 decimeters relative to the tile,
  t0/t1 as seconds relative to the snapshot). Trips are rebased to start at the snapshot so `from` lies in the
  tile; far destinations switch to 10 m units (flag). By default only visible agents (transit, shop, leisure)
  are listed; the density block counts everyone. Optional identity block (header flag bit3, sent by the live
  server by default, `--no-ident` to drop it; static bakes only with `--ident`): 10 bytes per record after the
  records (home and primary place as int16 10 m units relative to the tile, age band), so every client names an
  agent from server facts. v1 readers that ignore the flag still decode the same records. Optional path block
  (flag bit4, `run_server.py --paths` / `bake_static.py --paths`, off by default): waypoints along roads for transit
  records, see "Road paths"; records are unchanged, so older readers keep working. The same waypoints can travel
  in the compact path block instead (flag bit6, `--path-codec delta`, the default of the bakes; see "Compact path
  block").
- **Serving.** `run_server.py` / `server.py`: asyncio WebSocket (`websockets`, optional import). Client sends
  `{"sub": ["tx_tz", ...]}`, gets binary tiles only when their content changed, at most `--rate` pushes per tile
  per second; engine work runs in a worker thread, pushes go through per client coalescing outboxes
  (`fanout.py`). `relay.py`: fan-out tier holding the client sockets with one upstream subscription per tile.
  `bake_static.py`: hourly static tiles `nsim_<tx>_<tz>_<hour>.bin` + `manifest.json` for a CDN (R2) with no
  live server; with `--pack` (`layout="pack"`) one hour pack `nsim_h<hour>.bin` per game hour instead: 16 byte
  header (`NSPK`, version, entry size, count, hour), 16 byte entries (tx, tz, offset, length), then the unchanged
  tile blobs, so a static deploy holds 24 files.
  The feed indexes the directory once and decodes up to nine nearby tiles together. A new hour replaces
  the previous snapshot even if it is empty. A failed download or invalid tile is retried after one, two
  and four polls. An individual tile returning HTTP 404 means there is no tile at that location.
  시간별 파일은 목록을 한 번 읽고 주변 타일을 최대 9개까지 함께 해석합니다. 새 시간대의 자료가
  비어 있어도 이전 시간대의 기록을 지웁니다. 내려받기에 실패하거나 내용이 잘못되면 조회 주기 기준
  1회, 2회, 4회 간격으로 다시 시도합니다. 개별 타일의 HTTP 404 응답은 빈 지역으로 처리합니다.
- **Client** (`client/nationsim-feed.js`, about 5.1 KB gzip, no dependencies): `decodeTile`, `positionAt` (follows
  the waypoints of the path block or the compact path block when a record has them), `underAt` (true while the agent rides the subway,
  underground block),
  `gameMsFromUtc`, `gameClock`, `unpackHour` and `start({ wsUrl, staticBase, pack, getPlayerXZ, nowMs })` returning
  `{ segmentsNear(x, z, radiusM), agent(id), clock(), busy(), agentScale(), stop() }`; `agent(id)` (click or talk
  hook, scans the cached tiles on demand) returns the latest segment of one agent with its identity fields. It subscribes to the 3x3 tiles around the player (re-subscribes only
  on a tile change, polled once per second), falls back to static hourly tiles when the WebSocket fails, never
  throws into the caller, and does no per frame work except inside `segmentsNear`.

## Regional contexts

`schedule.DaySchedule` is a calendar: game day -> national override plus overrides by region group (weather, event,
event name). Groups are the 17 sido (`DaySchedule.for_regions(regions)`, from `regions.sido_of`); a group's residents
are the agents whose home region has that sido. `Engine(pop, B, schedule=sched)` then builds per plan day a
`[G, K, P]` table (17 x 64 x 16 float32, 70 KB) from one context per group, and the window stack becomes
`[4 G, K, P]`; `make_plan` is unchanged and still reads each agent's row with one gather `table[idx, arch]`, with
`idx = day slot * G + group` computed from a per agent uint8 group (1 byte per agent, only with a schedule).
`plans.state_at` accepts the `[G, K, P]` table too, so the event driven state still equals the closed form bit for
bit, and the `torch.compile` path is the same function (tested compiled against eager on CUDA).

```python
sched = DaySchedule.for_regions(regions.load_korea())
sched.set_day(3, event="holiday")                               # everywhere
sched.set_region(5, "부산", event="festival", event_name="Busan International Fireworks Festival")
sched.set_region(5, "강원", weather="rain")                     # rain only in Gangwon
eng = Engine(pop, B, schedule=sched)
```

- Without a schedule nothing changes (G = 1, national `[K, P]` table). With a schedule but no regional overrides
  every group gets the national context, and states and tile bytes are identical to the national engine
  (`tests/test_regional.py`).
- A regional event sets `Context.region` to the sido name, so `LLMArchetypeBrain` gets its own cache entry and a
  prompt naming the region; contexts without a region keep their old keys (the committed example cache still
  matches). A weather only override keeps `region=""` and shares the cache entry of that weather nationally. The
  brain is asked once per distinct context, not once per group.
- Edits are meant to be made ahead of time: the engine rebuilds its tables after an edit, but segments already
  planned in the current window keep the old context. Days are game day indices; real dates come from the
  optional calendar (see "Calendar"). `set_region(...)` replaces the national event for that group (as before);
  `set_region(..., merge=True)` adds it, so a sido can carry a national holiday plus a festival.
- Region groups follow the estimated regions: a non Seoul home cell belongs to the nearest region centre, which can
  lie across a sido border, so group membership near borders is **estimated**. The festival and rain effects are
  the rule brain's ASSUMED factors.
- Cost (measured 2026-12-11, shared machine, `bench.py --regional` and a scratch A/B with 17 groups and no
  overrides): numpy 1M agents, one game day 5.3 to 6.3 s national vs 5.1 to 6.8 s regional over two runs (within the
  load noise, load average about 20); `make_plan` 2048 rows 0.59 vs 0.58 ms. CUDA (shared RTX 5090, compiled):
  1M agents 0.61 vs 0.54 to 0.60 s per game day, 10M agents 1.01 vs 1.10 to 1.13 s (up to about 10 percent, one run
  each); building 17 group tables for a day 1.8 to 2.0 ms (once per day, contexts shared through the brain cache).

## Calendar

Optional, off by default (no calendar: weekdays, tables and tile bytes are byte identical to before; checked
against the previous commit with a state and tile hash, and in `tests/test_calendar.py`).

- **Dates**: `WorldClock(origin_date="2026-09-21")` maps game day d to the date origin + d days (one game day =
  one calendar day); the weekday is the date's weekday (`origin_weekday` is then ignored), `GameTime.date`,
  `clock.date_of_day(d)`, `clock.day_of_date(date)`. A schedule filled from a calendar carries `origin_date`, and
  `Engine` uses it for its default clock (an explicit clock with another date is an error).
- **`calendar_kr.Calendar(origin_date)`** fills a `DaySchedule` per sido: `cal.schedule(regions, days)`.
  Nationwide event `holiday` (public holidays 2026 to 2028: fixed solar days, Seollal, Buddha's Birthday,
  Chuseok, election days, plus substitute holidays computed from the 대체공휴일 rules) and `vacation` (school
  vacations, **estimated**); per sido event `festival` from a small curated table (부산불꽃축제, 서울세계불꽃축제,
  진해군항제, 진주남강유등축제, 보령머드축제, 안동탈춤, 화천산천어, 대구치맥, 전주영화제, 함평나비, 인천펜타포트,
  탐라문화제; dates **approximate**). Weather stays a hook (`weather=fn(date, sido or None)`, no network).
  `cal.day_info(d, sido)` adds month, season and sunrise / sunset (computed, NOAA approximation; not used by the
  rule brain yet).
- **Several events per day**: `Context.extra` holds further events `(event, event_name, region)` (sorted, so the
  merge is deterministic and order independent); `Context.kinds` is the set of event kinds, and
  `ArchetypeBrain.rule_row` applies each kind once in a fixed order (holiday as weekend, weather, festival,
  vacation). Contexts with one event keep their old keys, so `LLMArchetypeBrain` cache entries (and the committed
  example cache) stay valid; a merged context gets its own key and the prompt lists the extra events ("also").
- Sources: 공휴일에 관한 법률 and 관공서의 공휴일에 관한 규정 (rules), KASI lunisolar calendar for the lunar dates
  (transcribed; tests check them against a computed new moon in KST, Meeus ch. 49). Not covered: years outside
  2026 to 2028 for lunar holidays (a warning), ad hoc temporary holidays, Workers' Day (5/1), Constitution Day
  (7/17). The vacation effect (students 0.4, children 0.15 times the commute probability) is ASSUMED.

## Usage

The Node checks use `python` on Windows and `python3` elsewhere. Set `PYTHON` to one executable path
to use a virtual environment, or `NSIM_PY` to override it for NationSim clients. The live tests start the
engine and relay at game time Thursday noon so the selected tiles contain active trips. On Windows the
test parent gives `run_server.py`, `relay.py` and `backbone.py` a pipe and `--stop-on-stdin-close`.
Closing it lets the service finish normally, including any backbone checkpoint. Only use this option with
a supervisor that holds stdin open. It is off by default.

Node 검사는 Windows에서 `python`, 그 외에서는 `python3`을 사용합니다. 가상 환경을 쓰려면
`PYTHON`에 실행 파일 경로를 넣으세요. NationSim 클라이언트에서는 `NSIM_PY`가 우선합니다.
실시간 전송 검사는 이동 중인 시민을 확인할 수 있도록 게임 시각 목요일 정오에 시작합니다.
Windows에서는 상위 프로세스가 `run_server.py`, `relay.py`, `backbone.py`에 표준 입력 파이프와
`--stop-on-stdin-close`를 전달합니다. 파이프를 닫으면 서버가 정상 종료하고 백본의 체크포인트도
저장됩니다. 표준 입력을 열어 두는 상위 프로세스가 있을 때만 이 옵션을 사용하세요. 기본값은 꺼짐입니다.

```bash
# tests (numpy only)
python3 -m venv /tmp/nsim-venv && /tmp/nsim-venv/bin/pip install numpy pytest websockets duckdb pyarrow
/tmp/nsim-venv/bin/python -m pytest -q research/nationsim/tests
node research/nationsim/client/test-decode.mjs
# with torch available the tests also run on torch CPU; NSIM_TEST_CUDA=1 adds CUDA

# benchmark (GPU shared machine: always through the guard, one job at a time)
tools/gpu-run.sh <python with torch> research/nationsim/bench.py --sizes 100000,1000000,5000000 --out out/nsim-bench.json
python research/nationsim/bench.py --backend numpy --sizes 100000        # CPU fallback
python research/nationsim/bench.py --backend numpy --sizes 1000000 --travel table   # road / subway travel table
python3 research/nationsim/build_travel.py   # rebuild data/travel_korea.npz (scipy, about 5 min)
python3 research/nationsim/build_travel.py --paths-only   # rebuild data/roadpath_korea.npz (scipy, 25 s, 5.7 GB RAM)

# live server, relay, load test, static bake
python research/nationsim/run_server.py --agents 1000000 --seed 2026 --rate 0.5 --host 127.0.0.1 --port 8765
python research/nationsim/relay.py --upstream ws://127.0.0.1:8765 --port 8766
python research/nationsim/loadtest.py --mode relay --clients 2000 --procs 4 --seconds 30 --agents 1000000
python research/nationsim/loadtest.py --clients 1000 --procs 4 --calib kosis --paths --travel table --origin-utc-ms <ms>   # full stack
python research/nationsim/bake_static.py --agents 1000000 --out out/nationsim-static --bbox -20000,-20000,20000,20000
python research/nationsim/tests/fixture.py   # regenerate the JS decoder fixture after a format change

# game integration (steps 1 and 2): static tiles for ?nationsim=1, crowd test, CPU benchmark
python research/nationsim/bake_seoul_tiles.py                 # demo City Hall to Gangnam -> public/nationsim/tiles (24 hour packs)
python research/nationsim/bake_seoul_tiles.py --area seoul    # all of Seoul -> out/nationsim-seoul-tiles (gitignored)
python research/nationsim/bake_seoul_tiles.py --calib kosis --out out/nationsim-kosis   # measured calibration
python research/nationsim/bake_seoul_tiles.py --calib kosis --ident --paths --travel table   # the committed demo (every feature, compact path block, 3.64 MB)
python research/nationsim/build_kosis.py                      # rebuild data/kosis_calib.json (--check: compare)
python -m nationsim.calib --agents 1000000                    # (from research/) before / after validation tables
node research/nationsim/client/test-npc-feed.mjs              # npc-sim crowd from the feed; flag off untouched
node research/nationsim/client/bench-npc-feed.mjs             # npc-sim CPU: local population vs feed

# step 3: two players see the same NPCs (starts run_server.py + relay.py, two feed clients; pytest runs it too)
NSIM_PY=/tmp/nsim-venv/bin/python node research/nationsim/client/test-two-players.mjs
node research/nationsim/client/test-ident.mjs                 # identity block, agent(id), npc-sim naming
python research/nationsim/tests/fixture_ident.py              # regenerate the identity block fixture
node research/nationsim/client/test-path.mjs                  # path block: decoder, positionAt, feed, npc-sim route
python research/nationsim/tests/fixture_path.py               # regenerate the path block fixture
python research/nationsim/run_server.py --agents 1000000 --paths   # live tiles with waypoints along roads
python research/nationsim/run_server.py --agents 1000000 --paths --travel table   # plus subway trips underground
node research/nationsim/client/test-under.mjs                 # underground block: decoder, underAt, feed, npc-sim
python research/nationsim/tests/fixture_under.py              # regenerate the underground block fixture
python research/nationsim/run_server.py --agents 1000000 --paths --travel table --path-codec delta   # compact path block
NSIM_PY=/tmp/nsim-venv/bin/python node research/nationsim/client/test-dpath.mjs   # compact path block: fixture, bit4 codec, real trips JS = Python
python research/nationsim/tests/fixture_dpath.py              # regenerate the compact path block fixtures

# step 4: talking to an NPC ({"agent": id} through the relay, feed ask(id), npc-sim nsTalk(id))
NSIM_PY=/tmp/nsim-venv/bin/python node research/nationsim/client/test-talk.mjs

# step 5: L1 and L3 with the mind service (rule brain: no model, no network beyond loopback)
node research/seoulsim/society/mind-service.mjs --port 8787 &
python research/nationsim/run_server.py --agents 1000000 --minds http://127.0.0.1:8787
NSIM_PY=/tmp/nsim-venv/bin/python node research/nationsim/client/test-minds.mjs

# archetype LLM cache with a local model (GPU guard; writes the generated example cache)
tools/gpu-run.sh <gpu python> research/nationsim/llm_local.py --out research/nationsim/data/llm_archetypes_example.json
python research/nationsim/run_server.py --llm-cache research/nationsim/data/llm_archetypes_example.json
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

Step 3 (live server, one relay, two players): a feed agent is the same person on every client. npc-sim derives
name, sex and household from the id and the role from the archetype (as before); with the identity block the
home dong, work or school dong, the story and the age (inside the server's age band) come from what the server
holds, not from where the agent happens to be. `handle.agent(id)` and `__seoulsim.nsAgent(id)` (npc-sim, returns
the crowd person) are the hooks for inspecting or talking to an NPC; both do nothing until called and do not exist
with the flag off. `client/test-two-players.mjs` (measured 2026-12-11, synthetic 40k agents, world clock set to
12:00): two clients 600 m apart through one relay, at one pinned game time, hold the same snapshots of the shared
tile, the same 52 ids, positions equal to the bit, the same identity strings for every agent, and home and work
within 4.9 m (10 m quantisation) of the server population; about 4 s wall time. The voice persona borrowed from
the caller's district pool can still differ between players at different places (it is not part of identity).

Step 4 (talking to a nationwide NPC): a text request `{"agent": id, "rid": r}` on the WebSocket returns
`{"agent": {...}, "rid": r}` to the asking socket only (`talk.agent_info`): archetype (id, name, role, variant),
age band, home and work (meters), region and work region (`{key, sido, sigungu}` from `regions`; work region =
nearest region centre), the day context of the agent's region group (weekday, weather, event), the archetype
parameter row of that context and its factors relative to the weekday clear baseline (the `FACTORS` terms of
`archetypes.py`), today's closed form plan (stays and trips with times in seconds of the calendar day, the
`state_at` rules, uncongested) and the engine's current segment; `{"agent": null, "error": ...}` for an unknown id.
It is computed only on request, in the engine thread (serialised with ticks, no per tick cost): 0.8 ms per ask
and about 2.2 KB of JSON at 1M agents on numpy. `fanout.py` limits asks per client like subscriptions (token
bucket 2 per s, burst 5, at most 4 pending; refused asks get `"error": "rate"` or `"busy"` at once); a trusted relay
peer (loopback, `"relay": true`) gets 200 per s and 256 pending because it forwards the asks of all its players
and limits each of them itself. `relay.py` forwards an ask upstream with its own request id and routes the reply,
with the client's rid restored, back to the asking client only (`--ask-timeout`, default 5 s; upstream loss fails
pending asks at once). The feed client's `ask(id, ms = 4000)` returns a Promise of that object, or null in static
mode, without a link, on timeout or refusal; nothing is sent until it is called. npc-sim's `nsTalk(id, k)` (a
Promise) builds the crowd person with the answer: the home and work region named by the server (outside Seoul the
sido and sigungu, in Seoul the dong when it lies in the server's gu), today's plan as game plan rows and a story
with the day, the departure, work or school hours, lunch and outings and what the person is doing now; without an
answer it equals `nsAgent(id, k)`. Positions outside Seoul are also named without a server: npc-sim looks up the
nearest of the 228 sigungu centres of `public/data/gov/korea-gov.json` (fetched once, only with the flag on and
only when a feed agent is named) instead of the nearest Seoul dong. With the flag off npc-sim is unchanged: who()
and person() over 141,948 calls (tiles, hours, weekdays and weekends) equal origin/main. `client/test-talk.mjs`
(synthetic 40k agents, clock pinned to Thursday 12:00): two concurrent asks and an unknown id through the relay;
identity equals the server population exactly, the current segment equals `plans.state_at` at the answer's game
time bit for bit, every plan segment of the day equals `state_at` in its middle, the parameter row equals the rule
table of the day; about 1 s after the server is up. Limits: the plan is uncongested (with `traffic` on, trip
arrival times differ from the engine's); non Seoul region names are the atlas entries the population uses (134,
some carry a landmark, for example "동구 대전역"), coarser than the 228 sigungu npc-sim uses without a server.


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

Measured 2026-12-11 on the development machine: RTX 5090 32 GB, 32 CPU cores, torch 2.11 (CUDA 12.8), Triton
3.6, numpy 2.5, Python 3.12. The GPU was **shared** with another tenant (about 15.6 GB of VRAM and 57 to 98
percent utilisation in use by others, host sync round trip 130 us instead of about 20 us), and the CPU had a load
average of about 16, so all latencies are pessimistic and vary run to run by up to 2x. Every run: national
population (159 regions), start at day 0 00:00, simulate one full game day with 60 game second ticks (1440
ticks), no congestion unless noted. A game day lasts 2160 real seconds at 90 s per game hour, so one tick has a
1.5 s real time budget. "day s" synchronises the device after every tick (honest per tick latency; tile benches
excluded); "day, no sync s" is the following game day without per tick syncs (throughput, what a server that only
reads state when it pushes sees). Tile numbers: TileIndex rebuild and encoding of the 3x3 tiles around Seoul City
Hall (tile 0_0) at 12:00, default filter. Raw JSON: `bench.py --out`.

GPU (torch CUDA, VRAM capped at 8 GB per process; `torch.compile` of `make_plan` once per process: 6 s, not
included in init):

| agents | build s | init s | day s | day, no sync s | tick p50 / p99 / max ms | peak VRAM MB | events per agent day | index ms | 3x3 encode ms | 3x3 records / bytes |
|---:|---:|---:|---:|---:|---|---:|---:|---:|---:|---|
| 100k | 0.04 | 0.16 | 2.3 | 0.38 | 2.3 / 15.9 / 45.9 | 230 | 5.07 | 1.5 | 10.2 | 113 / 2.8 KB |
| 1M | 0.43 | 0.10 | 1.9 | 0.48 | 0.22 / 11.9 / 23.2 | 655 | 5.07 | 1.5 | 10.4 | 973 / 20 KB |
| 5M | 2.03 | 0.28 | 2.3 | 0.73 | 1.0 / 18.0 / 50.4 | 1453 | 5.06 | 6.6 | 9.5 | 5108 / 103 KB |
| 10M | 4.25 | 0.79 | 2.7 | 0.99 | 2.3 / 21.7 / 73.0 | 2722 | 5.06 | 9.1 | 7.6 | 10074 / 202 KB |
| 1M + congestion | 0.61 | 0.26 | 6.5 | 4.35 | 2.4 / 17.1 / 46.4 | 635 | 5.07 | 0.4 | 1.4 | 975 / 20 KB |
| 10M + congestion | 4.30 | 0.72 | 7.0 | 5.31 | 2.4 / 16.8 / 25.2 | 2040 | 5.06 | 7.2 | 9.0 | 10083 / 202 KB |

Before the window engine (same machine and day, per tick event queue, eager `make_plan`): game day 31.0 s (100k),
32.5 s (1M), 33.2 s (5M), 35.2 s (10M), 34.8 s and 36.8 s with congestion; tick p50 / p99 32 / 46 ms at every
size; init 4.96 s at 10M.

CPU fallback (numpy, one process):

| agents | build s | init s | day s | tick p50 / p99 / max ms | peak RSS MB | index ms | 3x3 encode ms |
|---:|---:|---:|---:|---|---:|---:|---:|
| 100k | 0.05 | 0.45 | 0.51 | 0.02 / 10.1 / 75 | 292 | 6.6 | 1.1 |
| 1M | 0.42 | 4.60 | 5.8 | 0.42 / 105 / 778 | 744 | 115 | 3.3 |

(before: 100k 0.9 s and 1M 10.5 s per game day, tile benches included; torch on CPU, measured before the single
plan call change: 100k 4.7 s, 1M 15.1 s.)

Reading the numbers:

- 10 million agents simulate a game day in 2.7 s on the shared GPU with a sync after every tick (800 times
  faster than real time) and in 1.0 s without; the p99 tick (22 ms) uses 1.5 percent of the 1.5 s budget.
  State is 52 bytes per agent (520 MB at 10M); peak VRAM 2.7 GB includes init chunks, window tables and the
  tile sort.
- What was slow before: not the GPU work (under 1 ms per tick) but host to device syncs, 5 to 10 per tick
  (`.item()` of the queue searchsorted, boolean masks, the loop over due agents, and hidden ones: every
  `torch.where` with a Python scalar copied that scalar from pageable host memory, which synchronises), each
  costing about 2 ms on the shared card, plus about 560 small kernels per tick for `make_plan`. Now a tick has
  no sync and about 25 kernels; all syncs (about 6) happen once per window. The per tick p50 of 2.3 ms in the
  synced runs is the sync wait itself under the other tenant (0.2 ms when the card was quieter, 0.1 ms host
  time without sync).
- p99 and max ticks are the window refills (24 per day; with congestion 288, but smaller). The refill of the
  busiest hour at 10M (4 M agents, 5.4 M events) took 70 to 125 ms with the compiled `make_plan` and 150 to
  330 ms eager, depending on the other tenant; on the same inputs the compiled kernel is 7 to 15 times faster
  than the few hundred eager kernels, the rest of a refill is syncs and gathers.
- `torch.compile` notes: `emulate_precision_casts` keeps the float32 rounding points and disables FMA
  contraction, so compiled and eager agree bit for bit (tests run the CUDA engine against the eager brute
  force). The seed is passed as a 0-d tensor (as a changing Python int Inductor mistyped the hash xor, the
  error seen before), sizes are marked dynamic and the single compile uses a large warm up batch, because the
  kernel's block size is tuned for the size hint of the compile (tiny hint: about 10 times slower); the FX
  graph cache is off for the same reason. `NSIM_COMPILE=0` or `Engine(compile=False)` uses eager.
- Congestion splits the day into 5 minute windows (the multiplier changes only there), so it costs 288
  refills; at 7 s per game day it is launch and sync bound, about the same at 1M and 10M.
- On the CPU the window engine evaluates plans in batches of 2048 agents (numpy temporaries stay in cache) and
  is about 1.8 times faster than before; the 1M max tick is the 07:00 to 08:00 refill.
- Correctness checks (pytest: 26 on numpy, 32 with torch CPU, 37 with CUDA): event driven state equals the
  closed form bit for bit (also after `advance_to` jumps over days); identical state and event counts for ticks
  of 37, 45, 60 and 900 s and for one long step, with and without congestion; numpy and torch agree bit for bit.
- The live server, relay and LLM numbers are in the next three sections.

## Live server (measured 2026-12-11, CPU numpy backend, GPU shared and not used)

`run_server.py` keeps the engine on the UTC world clock and pushes changed tiles. Why connections used to drop,
reproduced across processes with the original `server.py` (2M agents, game noon, one client subscribed to the 25
busiest tiles and stopped reading, a second client read a 3x3): the second client received 45, 36, 27 frames in
the first three 10 s windows, then **nothing for about 20 s** until the server's keepalive killed the stalled
socket (close 1006). Root cause: the single loop that advanced the simulation also did `await ws.send()` per
client in sequence with no timeout, so one slow or non reading peer (or a client busy decoding) filled its
socket buffer and blocked the push loop, the simulation and every other client; keepalive then cut the slow
peer (and, before that, any peer whose pongs could not be read). Two further hazards in the same loop: any
exception in a tick ended the loop and closed every connection, and engine work (catch up re-init after a pause:
4 s at 1M on numpy) ran inside the event loop. In process smoke tests never showed it because the only client
read everything. Same test with the new server: 45 frames in every 10 s window for 60 s.

Fixes: engine step, catch up, tile index and encoding run in one worker thread (`run_in_executor`); delivery
goes through `fanout.py` (sync write when the socket buffer is small, otherwise a per client coalescing outbox,
at most one pending blob per tile, drained by a writer task with a 10 s send timeout that closes only that
client with 1013); per tile encode at most `--rate` per second whatever the number of subscribers; tick
exceptions are logged and counted, the server keeps running; ping_interval 15 s, ping_timeout 30 s, write_limit
256 KB, incoming max_size 64 KB, max_queue 16; subscription messages are token bucket limited (2 per s, burst 5);
a text heartbeat `{"hb": game_ms, "n": clients}` every 5 s lets a client tell "nothing changed" (night, quiet
tile) from a dead link; `{"stats": 1}` and `{"hot": n}` text requests; SIGTERM or SIGINT exit cleanly with code
0. `tests/test_live.py` starts `run_server.py` as a subprocess on a free port, a client in another process
subscribes to the 9 busiest tiles for 10 s and must decode at least 20 pushes and 5 heartbeats, then SIGTERM
must give exit code 0 (about 8 s for the test).

## Relay (measured 2026-12-11)

`relay.py` holds the client sockets, keeps ONE upstream connection to the engine subscribed to the union of the
client tiles (`{"sub": [...], "relay": true}`, accepted from loopback peers up to `--relay-max-sub` 4096 tiles),
caches the latest blob per tile (a joining client gets its tiles at once), keeps unwatched tiles 10 s (no churn
at tile borders) and reconnects upstream with backoff while clients stay connected.

`loadtest.py`: engine (`run_server.py`, 1M agents, numpy, `--rate 0.5`, clock shifted to Wednesday 12:00 so runs
are comparable) + relay + 4 or 8 client processes, every client on the 3x3 tiles around one of the 32 most
occupied tiles (players cluster), 5 s ramp then 30 s. Latency = receive wall time minus the UTC time of the
tile's snapshot game time, after the first (possibly cached) frame per tile; it includes the engine tick that
encodes the due tiles. CPU is percent of one core over the steady window. Same machine for everything (32 cores),
so the numbers are an upper bound on cost, not a network test.

| run | clients | client msgs/s | client MB/s | latency p50 / p99 ms | engine msgs (35 s) | engine MB | engine loop lag max ms | engine CPU % | relay CPU % | relay RSS MB |
|---|---:|---:|---:|---|---:|---:|---:|---:|---:|---:|
| relay (a) | 500 | 2105 | 11.5 | 337 / 775 | 3404 | 16.3 | 9 | 15 | 34 | 77 |
| relay | 1000 | 4343 | 22.5 | 468 / 1082 | 3956 | 18.2 | 9 | 13 | 48 | 111 |
| relay | 2000 | 8383 | 42.7 | 896 / 2306 | 3956 | 18.2 | 6 | 13 | 89 (peak 101) | 180 |
| direct (a) | 500 | 2013 | 10.3 | 305 / 767 | 73033 | 380 | 642 | 42 | - | - |
| direct | 2000 | 7900 | 40.3 | 861 / 2155 | 277803 | 1419 | 2114 | 93 | - | - |

(a) measured before the synchronous write path was added to `fanout.py` (per client writer task only); the other
rows use the final code.

Reading the table: with the relay the engine sends each changed tile once (about 4000 messages and 18 MB in
35 s for 160 to 170 subscribed tiles, flat from 500 to 2000 clients) instead of once per client (70 times fewer
messages at 2000 clients), and its event loop stays responsive (lag under 10 ms against 2.1 s when it serves
2000 sockets itself; the engine RSS is 2.3 GB at 1M agents on numpy either way). Zero connect errors, zero
drops, zero slow client closes in every run. One relay process (pure Python, one core) handles about 2000
clients at 8400 msgs/s and 43 MB/s before its core saturates, which is where its latency grows; scale out with
one relay per zone (the Durable Object shape of the design) or several relay processes behind the same engine.
The 300 ms floor at 500 clients is the numpy engine encoding the due tiles at 1M agents (tick max 210 to 430
ms), not the relay. Before the synchronous write path was added (per client writer task only), the same relay
saturated at about 6900 msgs/s with p50 2.7 s at 2000 clients.

## Full stack measurements (2026-12-11)

Everything on at once: measured calibration (`--calib kosis`), identity block, path block (`--paths`) and the road
and subway travel table (`--travel table`), one relay, `loadtest.py` clients through the relay. Same machine as
above (32 cores, GPU shared with another tenant, load average 6 to 10 from other jobs). The live numbers below
were taken before the one-way streets commit (c4cd76bb6); the demo bake and the cache numbers marked "one-way"
after it.

Static demo tiles (`public/nationsim/tiles`, `bake_seoul_tiles.py --calib kosis --ident --paths --travel table`,
historical measurements of the raw bit4 path block with one-way streets, before the regional road refresh.
The committed packs use the compact block. See "Compact path block").
24 hour packs, 5.45 MB (gzip 4.07 MB), against 2.21 MB without `--paths`. Largest packs
8:00 0.82 MB, 19:00 0.74 MB, 20:00 0.61 MB, 9:00 0.59 MB; 0:00 to 5:00 under 9 KB each. 68,209 records, 38,567
with waypoints (13.5 per path, 6 bytes each: the waypoints are 3.1 MB of the 3.2 MB the path block adds), 468 with
an underground stretch. Bake 32 s on one core. Leaving paths out of hours 0 to 5 saves almost nothing (those packs
are tiny); the compact path block ("Compact path block") cuts the waypoints from 3.2 MB to 1.4 MB. The
static client is unchanged (`client/test-npc-feed.mjs` and the other client tests pass on the new packs).

`loadtest.py` gained `--calib`, `--paths`, `--travel`, `--no-ident`, `--max-records` (passed to `run_server.py`)
and `--origin-utc-ms` (pins the game clock; the runs below set it so the clients start at about 7:50 and 11:50 of
a Wednesday), and reports MB per second and the tick p99; `run_server.py` gained `--calib none|kosis`. Each run:
5 s ramp, 30 s steady (60 s at 10M), clients on the 3x3 tiles around one of the 32 busiest tiles, `--rate 0.5`.
Latency = receive time minus the UTC time of the snapshot, after the first frame per tile.

1M agents, numpy backend, one engine process, one relay:

| run | clients | client msgs/s | client MB/s | latency p50 / p99 ms | engine MB/s | engine tick p99 / max ms | engine loop lag max ms | engine CPU % | engine RSS MB | relay CPU % | relay RSS MB |
|---|---:|---:|---:|---|---:|---|---:|---:|---:|---:|---:|
| 8:00 full, before the cache fix | 200 | 335 | 2.2 | 5035 / 5766 | 0.12 | 5491 / 5523 | 164 | 100 | 2536 | 6 | 56 |
| 8:00 full | 200 | 737 | 5.0 | 1309 / 3291 | 0.75 | 3086 / 3147 | 330 | 58 | 2536 | 12 | 56 |
| 8:00 full | 1000 | 3520 | 24.1 | 1824 / 3114 | 0.74 | 2189 / 5066 | 337 | 60 | 2536 | 50 | 110 |
| 8:00 full | 2000 | 6626 | 45.3 | 2773 / 3963 | 0.71 | 2008 / 5532 | 309 | 64 | 2536 | 95 | 179 |
| 12:00 full | 200 | 764 | 4.2 | 662 / 1757 | 0.49 | 1689 / 1737 | 193 | 54 | 2535 | 11 | 55 |
| 12:00 full | 1000 | 3776 | 21.6 | 1451 / 2419 | 0.50 | 1211 / 2795 | 190 | 47 | 2536 | 48 | 111 |
| 12:00 full | 1500 | 4829 | 39.3 | 3130 / 6814 | 0.69 | 1426 / 3249 | 185 | 47 | 2536 | 100 | 145 |
| 12:00 full (a) | 2000 | 3506 | 33.3 | 12563 / 19371 | 0.49 | 2103 / 3720 | 441 | 55 | 2535 | 100 | 179 |
| 8:00 no paths | 2000 | 8397 | 16.1 | 439 / 1071 | 0.24 | 305 / 970 | 21 | 15 | 2593 | 40 | 181 |

(a) relay saturated: latency grows without bound (reproduced twice). Zero connect errors, drops or slow client
closes in every run. The engine sends each changed tile once (0.5 to 0.75 MB/s for 160 to 220 tiles), flat in
the number of clients.

10M agents, torch CUDA engine (through `tools/gpu-run.sh`), same features:

| run | clients | client msgs/s | client MB/s | latency p50 / p99 ms | engine tick max ms | loop lag max ms | engine CPU % | engine RSS MB | relay CPU % | relay RSS MB |
|---|---:|---:|---:|---|---:|---:|---:|---:|---:|---:|
| 8:00 full | 200 | 38 | 2.5 | 35322 / 36619 | 34126 | 2149 | 100 | 5377 | 6 | 543 |
| 8:00 full | 1000 | 125 | 7.3 | no second frame in 65 s | 35686 | 2085 | 100 | 5242 | 18 | 594 |
| 12:00 full | 1000 | 554 | 16.6 | 17531 / 33359 | 25050 | 2991 | 100 | 3948 | 44 | 592 |
| 8:00 no paths | 1000 | 2005 | 35.2 | 10170 / 12543 | 298 | 70 | 15 | 1982 | 100 | 592 |

Where the time goes (in process profile of `TileHub.encode_changed`, 189 to 202 tiles around the 32 busiest tiles,
8:00, a push round every 4 ticks of 20 game s):

| | 1M numpy | 10M CUDA |
|---|---:|---:|
| first round (cold caches) | 5.4 to 6.5 s | 35 to 39 s (47 s profiled) |
| later rounds, before the fixes | 4.3 to 4.4 s | not measured unprofiled (21 s profiled) |
| later rounds, after the fixes | 1.15 s (with one-way streets: 1.2 to 1.35 s, tests running alongside) | 9.3 to 9.5 s |
| new trips per round / cached trips | 2.5k / 40k | 24k / 384k |
| cell graphs touched per round | 418 | 389 |
| bytes per tile push | 7 KB | 67 KB |
| path cache memory | 0.3 GB | 1.8 GB (trips 1.4 GB) |

Fixes (tile bytes unchanged, checked byte for byte on the bake and the profile runs; `tests/test_path_cache.py`):
1. Cache thrash. The cell graph LRU (128) and the trip LRU (30k) were smaller than one push round's working set
   (418 cell graphs, 38k trips at 1M), so every round rebuilt every cell graph and trip. `RoadPaths.reserve(n_tiles,
   agents)` sizes them to the watched tiles (cells 3 per tile + 64, at most 4096; trips and coarse routes 256 per tile
   per million agents, at most 1M); `TileHub.encode_changed` and `bake_static.bake` call it. Warm round at 1M: 4.4 s
   to 1.15 s; the server went from 100 percent of a core and 5 s latency to about 60 percent and 1.3 to 1.8 s; the
   demo bake from 34 s to 29 s.
2. `RoadPaths._road_trip` built its leg keys with numpy scalar indexing (4.3 s self time per profiled round at 10M,
   the largest single item); now one `tolist()`.

What remained at 10M with paths was pure Python route work in the engine thread: building new trips (two
`node_of` lookups, the compiled coarse A*, the polyline; about 50 us per trip, 17 s of the cold round), street legs
(`CellGraph.ends`, street A*, Douglas Peucker `_dp`, 24 s of the cold round), route positions of every transit
candidate within `PATH_RING` of a watched tile and the waypoints of the listed records. A round needed about 9.4 s
for 80 game s of new trips, so at 40 game s per real second the engine fell behind (4.7 times too slow) and rounds
stayed at 25 to 35 s. `--max-records 1024` does not help (tiles hold about 500 records at 10M).

Route worker processes (`--path-workers N`, `pathpool.py`, "Road paths" item 8; measured 2026-12-11, same machine,
load average 4 to 8 from other jobs). Tile bytes unchanged: `tests/test_path_pool.py` (raw and delta codecs, one
way, subway) and a replay of every `RoadPaths` call of 5 captured push rounds at 10M (8:00, 191 tiles, 80 game s
apart) and 4 at 1M compared result by result with one `RoadPaths`: 0 differences. Moving `_dp`, `ends` or the
polyline into C was not done: `_dp` uses numpy dot products (BLAS, possibly fused multiply add), so a C version
would not round the same way.

Route work alone (replay of the captured calls, no engine; warm = rounds 2 to 5):

| | 1M, one thread | 1M, 4 workers | 10M, one thread | 10M, 8 workers |
|---|---:|---:|---:|---:|
| cold round | 6.7 s | 3.2 s | 40.2 s | 8.2 s |
| warm round | 1.26 s | 0.39 to 0.43 s (8 workers: 0.29 s) | 9.1 to 10.6 s | 1.8 s (each worker 1.3 to 1.4 s) |

Of the 10M one thread warm round 1.5 to 2 s were full passes of the cyclic garbage collector over the caches
(8.6 s with it off); workers freeze their caches out of it. In process server loop at 10M (CUDA, 8 workers, game
time advanced by 40 x the real round time, 191 tiles): the cold round takes 8.5 to 9.2 s, then rounds converge to
1.9 to 2.6 s (workers 1.25 to 1.9 s, the rest is engine thread work outside the route code: tile index, gathers,
membership, record and path block encoding, about 0.7 s), against the 2 s of one push interval. Workers hold
about 0.2 GB each plus their cell graphs (about 400 per worker, 0.6 MB each) and trips (1 / N each).

Live, `loadtest.py` as above (it gained `--path-workers` and samples the server's child processes as `workers`,
summed), `--path-workers 4` at 1M and 8 at 10M (CPU in percent of one core):

| run | clients | client msgs/s | client MB/s | latency p50 / p99 ms | engine tick p99 / max ms | engine CPU % | engine RSS MB | workers CPU % | workers RSS MB | relay CPU % |
|---|---:|---:|---:|---|---|---:|---:|---:|---:|---:|
| 1M 8:00, before (one thread) | 200 | 737 | 5.0 | 1309 / 3291 | 3086 / 3147 | 58 | 2536 | | | 12 |
| 1M 8:00 | 200 | 850 | 5.7 | 394 / 806 | 1090 / 1810 | 18 | 2536 | 64 | 1899 | 13 |
| 1M 8:00, 8 workers | 200 | 844 | 5.8 | 294 / 946 | 917 / 1398 | 23 | 2559 | 83 | 3678 | 14 |
| 1M 8:00, before | 1000 | 3520 | 24.1 | 1824 / 3114 | 2189 / 5066 | 60 | 2536 | | | 50 |
| 1M 8:00 | 1000 | 4240 | 29.9 | 1112 / 1687 | 998 / 2682 | 13 | 2536 | 59 | 1920 | 56 |
| 1M 12:00, before | 200 | 764 | 4.2 | 662 / 1757 | 1689 / 1737 | 54 | 2535 | | | 11 |
| 1M 12:00 | 200 | 856 | 5.4 | 270 / 1274 | 1221 / 1231 | 20 | 2536 | 38 | 1640 | 14 |
| 1M 12:00, before | 1000 | 3776 | 21.6 | 1451 / 2419 | 1211 / 2795 | 47 | 2536 | | | 48 |
| 1M 12:00 | 1000 | 4266 | 27.0 | 839 / 1775 | 1087 / 1799 | 13 | 2536 | 37 | 1642 | 59 |
| 10M 8:00, before | 200 | 38 | 2.5 | 35322 / 36619 | - / 34126 | 100 | 5377 | | | 6 |
| 10M 8:00 | 200 | 479 | 32.4 | 4429 / 7778 | 4608 / 5745 | 31 | 2736 | 541 | 8300 | 78 |
| 10M 8:00, before | 1000 | 125 | 7.3 | no second frame in 65 s | - / 35686 | 100 | 5242 | | | 18 |
| 10M 8:00 | 1000 | 598 | 40.6 | 10539 / 14886 (b) | 4786 / 7300 | 30 | 2716 | 568 | 8291 | 98 |
| 10M 12:00, before (this run) | 200 | 126 | 4.3 | 19576 / 22944 | 20493 / 20493 | 100 | 3931 | | | 11 |
| 10M 12:00 | 200 | 669 | 32.9 | 1853 / 8299 | 1118 / 1894 | 33 | 2378 | 358 | 5667 | 84 |
| 10M 12:00, before | 1000 | 554 | 16.6 | 17531 / 33359 | - / 25050 | 100 | 3948 | | | 44 |
| 10M 12:00 | 1000 | 1291 | 41.5 | 8812 / 14708 (b) | 1659 / 2357 | 22 | 2593 | 348 | 5703 | 100 |

(b) relay saturated (98 to 100 percent CPU at 40 MB/s): the latency is the relay's, the engine keeps its ticks.
Zero connect errors, drops or slow closes. The 10M runs start at 7:41 and 11:41 game time (the build takes about
11 s of the 40 s lead) and the p99 includes the cold round and the catch up after it.

Remaining gap: at 10M and 8:00 the engine still falls behind somewhat (rounds about 2 to 2.6 s in process, tick
p99 4.6 s live with the relay and the client processes on the same machine, against 2 s per push interval; so
about 1.3 to 2.3 times short at the morning peak); at noon it keeps up (tick p99 1.1 to 1.7 s). The worker side is
at the 8 process cap, and about 0.7 s of each round is engine thread work outside the route code; next steps would
be overlapping that work with the workers (encode the records of a tile while its waypoints are computed), fewer
duplicated cell graphs (shared memory), or an engine shard per region.

What one server serves:

- Engine, 1M agents on numpy with every feature and `--path-workers 4`: about 200 busy tiles (32 player clusters)
  at 0.5 pushes per s, push latency p50 0.3 to 0.4 s with few clients (0.8 to 1.1 s at 1000 clients, relay
  included), engine 13 to 20 percent of one core and 2.5 GB, the 4 workers 40 to 65 percent and 1.6 to 1.9 GB
  together. In the engine thread alone (no workers): one round 1.2 s warm, 50 to 65 percent of a core, latency 0.7
  to 1.3 s, trouble from about 300 to 350 busy tiles. Without paths the engine idles at 15 percent with 0.3 s
  ticks.
- Engine, 10M on CUDA: fine without paths (ticks under 0.3 s, 15 percent CPU, 2 GB RSS). With paths it needs
  `--path-workers 8`: noon keeps up (tick p99 1.1 to 1.7 s, latency p50 1.9 s with 200 clients), the 8:00 peak is
  still 1.3 to 2.3 times too slow (latency p50 4.4 s with 200 clients, against 35 s in one thread). Workers take
  3.5 to 5.7 cores and 5.7 to 8.3 GB together.
- Relay: bound by bytes, about 45 MB/s per relay process (one core) whatever the message count (16 MB/s at 40
  percent without paths, 45 MB/s at 95 percent with). One full feature client at a busy hour takes 22 to 33 KB/s (5
  to 8 KB without paths at 1M, 35 KB at 10M without paths), so one relay serves about 1000 to 1500 players with
  paths at 1M, about 2000 to 2500 without paths, and under 1000 at 10M. Past that its latency grows without bound,
  so add relays before 80 percent CPU: one relay per about 1000 players with paths.
- Shards: add an engine shard (regions split between processes, each with its own relay set) when the watched busy
  tiles of one engine pass about 300 at 1M with paths in the engine thread, or for the morning peak at 10M with
  paths even with 8 route workers.
- RAM: engine 2.5 GB (1M numpy) or 4 to 5.4 GB (10M CUDA, path caches 1.8 GB included; 2.4 to 2.7 GB with route
  workers, which then hold the caches: 1.6 to 1.9 GB for 4 workers at 1M, 5.7 to 8.3 GB for 8 at 10M, so about 11
  GB in all at 10M), relay 55 to 180 MB at 1M and about 600 MB at 10M (outboxes of 67 KB tiles).

## Local LLM archetypes (measured 2026-12-11, GPU shared)

`llm_local.LocalChatBackend` runs `Qwen/Qwen2.5-VL-7B-Instruct` (already in the team HF cache; text only, the
vision tower stays on the CPU) with transformers 5.26 and torch 2.11, bf16, greedy, batches of 16 prompts,
`HF_HUB_OFFLINE=1`, always through `tools/gpu-run.sh`. The VRAM budget is min(16 GB, free minus 3 GB); decoder
layers that do not fit stay in host RAM. The other cached models are vision or 3D models (DINO, SAM, OWLv2,
Kandinsky, TRELLIS, TripoSR), so Qwen2.5-VL is the only usable text model; nothing was downloaded.

Prompt (one per archetype and context, about 460 tokens): the person (role and variant in words), the context
(weekday or weekend with "offices and schools open / closed", weather, named event and region), the archetype's
weekday clear baseline, and ten bounded factors (commute, lunch, outing and evening probability factors,
departure, outing and evening shifts in hours, duration, leisure radius and speed factors, each with [min, max]).
The model answers one JSON object with a short `reason` and the factors. Validation: first JSON object in the
reply, at least 6 finite numeric factors (missing ones neutral), each clamped to its bounds; the factors are
applied to the baseline row, then every column is clamped to `BOUNDS` and to a trust region of plus or minus 35
percent of the column range around the rule row of the same context. Anything else (no JSON, too few factors,
exception, load failure) keeps the rule row and is not cached. Cache: one JSON file keyed by sha256 of
(archetype, context key, prompt version), entries keep the factors, the reason, the final row and which values
were clamped. A server can use a cache read only (`run_server.py --llm-cache`, no model needed, misses fall back
to rules).

Run: 48 archetypes x 3 contexts (Wednesday clear; Saturday rain; Saturday clear with "Busan International
Fireworks Festival, in Busan"), 144 prompts, 144 valid replies, 0 fallbacks; 0 factors out of bounds; trust
region clamps: 17, 58 and 84 column values in the three contexts. Timing depends on the other tenant: with 30
GB free (all 28 layers on the GPU, an earlier prompt version) 3.9 s per batch of 16, **0.24 s per prompt**, peak
VRAM 16.1 GB; for the committed cache 15.6 GB were free, 23 of 28 layers fit, peak VRAM 12.6 GB and it took 54
to 80 s per batch, 5.4 s per prompt (layer streaming over PCIe). Load 4 to 9 s. The model is freed after the run.
Samples (factors, then the model's reason):

- Saturday rain, worker/standard: commute 0.0, everything else neutral; "on a weekend with closed schools and
  offices, so they are likely not commuting".
- Saturday rain, retiree/standard: outing 0.0, evening 0.0, lunch 0.0; "less likely to include an outing due to
  the rain". The trust region keeps outing_p at 0.19 instead of 0 (rule row 0.54); evening_p 0 (rule 0.24).
- Festival, retiree/standard: evening 2.5, outing 2.5, leisure radius 2.0; "attending the Busan International
  Fireworks Festival".
- Festival, worker/standard: commute 1.2 on a Saturday (wrong) with evening 2.5 and leisure radius 4.0; the
  trust region caps commute_p at 0.46 (rule row 0.11).

So the 7B model gets the direction of weekend, rain and festival effects mostly right but is inconsistent
(weekend commute sometimes kept, magnitudes at the bounds), which is why the bounds and the trust region are
not optional. `data/llm_archetypes_example.json` (136 KB, flagged `"generated": true`) is the committed output;
`tests/test_archetypes.py` serves all three contexts from it with no model and checks bounds.
Hook still needed outside this module: the engine builds one national table per day (`Engine.context` has no
region), so a regional event table (the festival context applies to Busan residents) needs a per region table
lookup in `engine.py` / `plans.py`.

## Synthetic population data (all already in the repo, no downloads)

The 1 km table in `data/capacity_1km.npz` is an estimate. Run
`python research/nationsim/build_capacity.py` to rebuild it from the inputs below. The bake checks the
atlas entries, SKRB records and signs, SKLC rasters including coastal sea masks, and SCAP counts and scales.
A failed bake leaves the last complete file in place. Coordinates are metres from SEOUL_ORIGIN,
x east and z south. A cell is `floor(x / 1000), floor(z / 1000)`.

전국 1 km 격자별 거주, 일자리, 학교 수용량은 추정치입니다. `python research/nationsim/build_capacity.py`로
다시 만듭니다. 목록에 있는 건물, 토지 피복 타일과 서울 자료를 검증한 뒤 완성된 파일을 교체합니다.
건물 8,346,774동을 읽고 국외 추정 영역을 제외한 82,608개 격자를 사용합니다. 층수는 서울과 같이
0.5층에서 올립니다. 서울의 구별 거주 보정은 유지합니다. 지역 안에서 배치할 때의 상대 가중치이므로
수용량을 실제 인구로 볼 수 없습니다. 원본의 440동 또는 보강 자료의 900동에 도달한 청크는
일부 건물이 빠졌을 가능성이 있습니다. 두 상한 사이의 수만으로 누락을 판단하지 않습니다.

| Input | Format | Used for |
|---|---|---|
| `public/korea/m_{gx}_{gz}.bin` (741 files) | SKRB macro tiles, deflate-raw, 16 km = 32 x 32 chunks of 500 m; per building kind (1 apartment, 2 house, 3 commercial, 4 civic or education, 6 industrial), height, footprint polygon or box (reader: `src/korea-stream.js` readSlot; writer: `scripts/build-korea-buildings.mjs`; V-World building GIS plus Overture gap fill) | floor area per cell, 8,346,774 buildings |
| `public/korea/lc_{gx}_{gz}.bin` (727 files) | SKLC, deflate-raw, 400 x 400 u8 at 40 m, ESA WorldCover 2021 mapped to game cover (0 = built up) | built up area, fallback where no buildings |
| `public/data/citizens/capacity.bin` | SCAP, per 500 m Seoul chunk residents, jobs, students (from the full Seoul chunk buildings, `scripts/build-citizen-capacity.mjs`) | Seoul cells with the city scales removed and relative district adjustments retained |
| `public/data/korea-atlas.json` | 134 regions `[sido, name, lat, lon, radius km]`, tile lists | region centres; the repo has no sido or sigungu boundaries |
| `research/nationsim/data/kosis_calib.json` (from `research/seoulsim/data/korea-targets.json`, `research/seoulsim/data/economy-kr.json`, `public/data/social/korea-social.json`; `build_kosis.py`) | measured sido age table, sigungu population and 65+, sido jobs, capital region commuting | only with `load_korea(calib="kosis")`, see below |
| `public/data/world-static.json`, `research/seoulsim/data/living-pop-gu-2025.json` | Seoul gu centres, living population by hour | Seoul gu totals (measured) |

Method (ESTIMATED; unit rates mirror `scripts/build-citizen-capacity.mjs`): floor area = footprint x floors
(height / storey height of the kind), net = 0.8 x floor area; residents = net / 32 m2 (kinds 1, 2); jobs = net / 25
m2 (commercial), / 50 m2 (industrial), civic split half education (students = net / 12 m2, staff = students / 15)
and half public jobs (net / 30 m2). Built up cells without buildings get a low density fallback (3145 cells, 0.3
percent of residents). The macro tiles and the land cover also cover North Korea and Japan; those cells are dropped
with an approximate exclusion shape (`capacity.NORTH_KOREA_LONLAT`, `JAPAN_BOXES`, about 2 km tolerance); none of
the 90,584 chunks with Korean shop signs falls inside it. Result: 82,608 cells, raw residential capacity 66.17M
people units (1.28 x the default population), so only relative weights are used.

Regions: every cell goes to the nearest region centre (Seoul cells, 2 or more Seoul chunks, only to Seoul gu; the
rest only to atlas entries). Seoul gu keep their measured totals. For every other sido the rounded sido total is
split over its regions by residential capacity (jobs: the same total by non residential capacity);
`load_korea(split="national")` splits the non Seoul total at once instead (cells near a sido border can belong to
a region of the neighbouring sido, so each region is an approximate catchment). Outside Seoul,
the raw capacity to population ratio by sido ranges from 1.03 to 1.66. The Chuncheon catchment holds
about 284,000 people in this model and Ulleungdo about 6,500. `load_korea(use_capacity=False)` and
`population.build(..., use_cells=False)` give the previous disc placement unchanged (synthetic regions too).

### Measured calibration (KOSIS)

`regions.load_korea(calib="kosis")` (default `None`: everything above, unchanged byte for byte) calibrates the
regions to measured statistics that other teams already put in the repo. Nothing is downloaded.

What the repo holds (inventory, 2026-12-11):

| File | Geography | Content | Period | Source |
|---|---|---|---|---|
| `research/seoulsim/data/korea-targets.json` `ageStructure.registration2024` | 17 sido | resident registration population by sex and 21 five year bands (sum 51,217,221) | 2024-12 | KOSIS DT_1B04005N (MOIS) |
| same, `migration2024.od` and `byAge` | 17 x 17 sido | movers (residential moves, not commuting) by origin and destination, in and out movers by 5 year age | 2024 | KOSIS DT_1B26003_A01, DT_1B26001_A04 |
| same, `births2024`, `deaths2024`, `projection2022`, `meanAge` | 17 sido | births, TFR, deaths, rates, 2022 based projection, mean age | 2024, 2026-11 | Statistics Korea, MOIS |
| same, `households`, `international` | national | married prevalence, living with parents, one person share (36.1 percent measured, rest assumed) | | flagged `measured: false` where assumed |
| `public/data/korea-demography.json` | 17 sido | model output of `research/seoulsim/korea.mjs` (projections 2025 to 2052), not measurement | | estimated |
| `public/data/social/korea-social.json` `units` | 228 sigungu (city level, 수원시 not split into gu; Gwangju under the merged 전남광주) | registered Korean nationals, 0 to 4, 65+ | 2026-11 | MOIS jumin.mois.go.kr |
| `research/seoulsim/data/economy-kr.json` `national` | 17 sido | workers by sido and industry; households; per capita income; 6 commuting flows between Seoul, Incheon and Gyeonggi | jobs 2023, commuting 2020 | KOSIS DT_1K52D01; 2020 census via KIRI |
| `public/data/gov/korea-gov.json` | 230 sigungu | population (via Wikipedia list of MOIS 2025-10), area | 2025-10 | not used (secondary source) |

No file records a licence; KOSIS and MOIS publish these tables for free reuse with source attribution (not
re-verified). There is no sigungu age table beyond 0 to 4 and 65+, no household table by region, and no commuting
table outside the capital region or below sido level.

Run `python research/nationsim/build_kosis.py --check` to reproduce the 20 KB calibration file.
It records the sources, periods and licence note. All three statistical files are hashed in full.
The two multipurpose map files contribute the region mapping inputs. For the atlas these are province, name,
latitude and longitude in row order. For Seoul they are the sorted set of district names. The hashes cover
compact UTF-8 JSON followed by one line feed, so rebuilding an unrelated landmark leaves calibration unchanged.

`python research/nationsim/build_kosis.py --check`로 통계 보정 파일을 원본과 대조합니다. 통계 파일 세 개는
파일 전체를 비교합니다. 지도 파일 두 개는 지역 연결에 쓰이는 전국 시도, 이름, 위도, 경도 순서와 서울의
정렬된 자치구 이름 목록을 비교합니다. 이와 관계없는 건물이 바뀌어도 통계 보정을 다시 할 필요가 없습니다.

Method (`calib.py`):

- **Region residents**: each sigungu keeps its 2026-11 share of its sido, applied to the 2024-12 sido total, so the
  17 sido totals equal the registration exactly (region level). Mapping onto the 159 regions (stored per sigungu in
  the file): Seoul gu 1:1; elsewhere a sigungu goes to the atlas entries of its sido whose first name token matches
  (111 sigungu, for example 수원시 -> its 4 entries, split by residential capacity), else to the nearest atlas entry
  of its sido (92 sigungu without an entry, for example 경산시 -> 경주시, 양구군 -> 춘천시). Regions remain nearest centre
  catchments, so a region's total is measured while its cells may not match the real boundary. 90 regions fed only
  by their own sigungu get `estimated = False` (all 25 Seoul gu among them; Seoul uses registration instead of the
  living population at 03:00).
- **Jobs**: each sido's job weights are scaled to the 2023 establishment census (25.4M); the split inside a sido is
  still building capacity (Seoul gu: living population at 14:00).
- **Age and roles**: `Regions.age_w` (R x 14) is the sido age table with each region's 65+ share tilted to its
  sigungu's measured 65+ share (IPF inside the sido, so the sido band totals stay exact); `population.build` draws
  the age band from the home region's row. Roles follow from age through `population.ROLE_BY_AGE`, so the role mix
  per region (children, students, workers, retirees, homemakers, self employed) changes with the measured age
  structure, while the role shares per age band stay the national estimate.
- **Commuting**: `Regions.od` replaces the gravity default. The decay is fitted (grid 2 to 80 km) to the share of
  Seoul, Incheon and Gyeonggi resident commuters who work in another of these sido (15.9 percent: the six 2020
  census flows over employed residents = jobs + out - in commuters, a derived denominator), then a factor per
  ordered sido pair of the three makes each of the six flows match. Result: decay 4.4 km (default 15 km), pair
  factors 0.39 (Gyeonggi -> Incheon) to 2.3 (Seoul -> Gyeonggi). The 2024 migration matrix is not used: residential
  moves are not commutes.

Validation (`python -m nationsim.calib --agents 1000000`, seed 2026; sampled agents times the agent scale, so small
sido carry sampling noise of about 1 percent at 1M agents; the region weights match exactly):

| sido | measured 2024-12 | before | err | after | err |
|---|---:|---:|---:|---:|---:|
| 서울 | 9,331,828 | 9,940,205 | +6.5% | 9,364,045 | +0.3% |
| 부산 | 3,266,598 | 3,282,433 | +0.5% | 3,250,398 | -0.5% |
| 대구 | 2,363,629 | 2,361,951 | -0.1% | 2,359,782 | -0.2% |
| 인천 | 3,021,010 | 2,987,707 | -1.1% | 3,002,046 | -0.6% |
| 광주 | 1,408,422 | 1,424,949 | +1.2% | 1,411,803 | +0.2% |
| 대전 | 1,439,157 | 1,438,259 | -0.1% | 1,438,026 | -0.1% |
| 울산 | 1,098,049 | 1,093,247 | -0.4% | 1,089,185 | -0.8% |
| 세종 | 390,685 | 398,406 | +2.0% | 396,933 | +1.6% |
| 경기 | 13,694,685 | 13,592,923 | -0.7% | 13,694,717 | +0.0% |
| 강원 | 1,517,766 | 1,514,646 | -0.2% | 1,511,625 | -0.4% |
| 충북 | 1,591,177 | 1,595,798 | +0.3% | 1,596,031 | +0.3% |
| 충남 | 2,136,574 | 2,132,737 | -0.2% | 2,143,748 | +0.3% |
| 전북 | 1,738,690 | 1,743,964 | +0.3% | 1,732,320 | -0.4% |
| 전남 | 1,788,819 | 1,797,409 | +0.5% | 1,783,281 | -0.3% |
| 경북 | 2,531,384 | 2,562,164 | +1.2% | 2,543,754 | +0.5% |
| 경남 | 3,228,380 | 3,252,136 | +0.7% | 3,230,731 | +0.1% |
| 제주 | 670,368 | 669,154 | -0.2% | 668,794 | -0.2% |
| mean abs error | | | 1.0% | | 0.4% |

| age group | measured national | before | after | sido max abs diff before | after |
|---|---:|---:|---:|---:|---:|
| 0-9 | 6.1% | 7.0% | 6.1% | 2.8 pt | 1.0 pt |
| 10-19 | 9.0% | 9.0% | 9.0% | 3.7 pt | 0.3 pt |
| 20-39 | 24.6% | 25.0% | 24.5% | 6.3 pt | 0.5 pt |
| 40-64 | 40.3% | 40.0% | 40.3% | 2.8 pt | 1.2 pt |
| 65+ | 20.0% | 19.0% | 20.0% | 8.4 pt | 0.5 pt |

| commuters (share of employed residents of the origin) | measured 2020 | before | after |
|---|---:|---:|---:|
| 서울 -> 인천 | 1.2% | 5.1% | 1.2% |
| 서울 -> 경기 | 9.4% | 21.3% | 9.4% |
| 인천 -> 서울 | 10.5% | 38.0% | 10.5% |
| 인천 -> 경기 | 11.9% | 25.2% | 11.9% |
| 경기 -> 서울 | 16.8% | 42.3% | 16.8% |
| 경기 -> 인천 | 1.6% | 7.1% | 1.6% |
| gravity decay | | 15.0 km | 4.4 km |
| all commuters crossing a sido border (no national measurement) | | 31.9% | 9.3% |
| sampled workers crossing a sido border, capital region | | 43.0% | 16.1% |
| median home to work distance, workers | | 17.1 km | 8.6 km |

Commuter shares are expected values from the OD weights (workers plus the 30 percent of self employed who commute);
the sampled worker line counts built agents whose work cell lies in another sido. Still ESTIMATED with
`calib="kosis"`: the split of a sigungu over several atlas entries and every placement inside a region (building
capacity), the region catchments, role shares per age band, schools, the gravity form and its decay outside the
capital region (fitted only to capital region flows, so commutes elsewhere may be too short), and 2020 commuting
applied to 2024 residents.

Calibration hooks for other real data:

- `regions.load_region_csv(R, path, "residents" | "jobs")`: KOSIS sigungu population or NPS workplace counts per
  region key; cell placement inside each region stays capacity weighted. With real sigungu boundaries (SGIS) the
  nearest centre assignment in `capacity.assign_regions` should be replaced by point in polygon.
- `regions.load_od_csv()`: NPS or census commuting flows as `population.build(..., od=...)`.
- `capacity.ASSUMPTIONS`: floor area per person and per job; fit them to the building register (건축물대장, floor
  area and use per building) and the census of establishments (전국사업체조사, jobs per sigungu).
- `regions.cell_people(R)`: estimated residents and jobs per cell, for validation against SGIS 1 km grid
  population (격자 인구) or the Seoul living population by hour.

## Optional KO-Personas datasets

These are synthetic people. The age, sex and province totals come from the registration tables in this
repository. Names, family relationships, addresses and individual behaviour are simulated. Neither build
needs the other. Install NumPy, DuckDB and PyArrow in a Python environment, then run either command.
Omit `--out` to use the paths for `--personas 10pct` or `--personas 51m`. With a custom directory, pass the
same path to `--personas`. The full build writes several GiB. Keep enough room for a second copy when rebuilding.

```sh
python scripts/build_ko_personas_10pct.py --out out/people-sample
python scripts/build_ko_personas_full_51m.py --out out/people-full
python research/nationsim/run_server.py --personas out/people-sample --agents 2000 --backend numpy
```

The builder checks column names, row counts and the order of every agent ID in all five modules before
replacing the dataset. It writes Parquet checksums last and leaves local extensions alone. Stop readers
before replacing a dataset in use. An update to an existing directory replaces files individually.

The server samples without replacement and keeps the original ID for each selected row. It checks those
IDs across the demographics, locations and behaviour files even when the row groups differ. Only selected
row groups need decoding. Larger loads stream in batches and assign the nearest region in metres. In a tie
the first region wins. The agent and conversation card remain labelled as estimates.

The loader and codec integration tests use `data/ko-personas-10pct` if present. On a fresh checkout pytest
builds the 10% dataset once in a temporary directory and removes it after the session. Allow about 420 MiB
for the files. For a small offline check without that build, run
`python -m pytest research/nationsim/tests/test_ko_personas_sample.py`.

### 합성 인구 자료 선택하기

시도, 성별, 연령대별 인원은 저장소의 주민등록 통계에서 가져옵니다. 이름과 가족 관계, 거주지,
개인의 행동은 시뮬레이션을 위한 추정입니다. Python 환경에 NumPy, DuckDB, PyArrow를 설치한 뒤
위의 표본 또는 전국판 생성 명령 중 하나를 실행합니다. 두 자료는 각각 독립적으로 만들 수 있습니다.
`--out`을 생략하면 서버의 `--personas 10pct` 또는 `--personas 51m`에 대응하는 경로에 저장합니다.
직접 지정한 경로는 서버의 `--personas`에도 그대로 사용합니다. 전국판은 수 GiB가 필요하고,
다시 생성할 때는 기존 파일과 새 파일을 모두 담을 공간이 필요합니다.

생성기는 다섯 파일의 열 이름, 행 수, 전체 시민 ID 순서를 검사한 뒤 기존 파일을 하나씩 교체합니다.
체크섬을 마지막에 기록하고 별도 확장 파일은 남겨 둡니다. 기존 자료를 교체할 때는 읽는 프로그램을
먼저 종료하세요.

서버는 중복 없이 표본을 뽑고 각 시민의 원래 ID를 보존합니다. 인구, 위치, 행동 파일마다 행을 나눈
단위가 달라도 선택한 행의 ID를 대조합니다. 표본이 들어 있는 묶음만 읽고, 큰 자료는 나누어 처리합니다.
거주지에서 미터 단위로 가장 가까운 지역을 찾고 거리가 같으면 먼저 나오는 지역을 고릅니다.
시민과 대화 카드에는 모형 추정임을 표시합니다.

로더와 코덱 통합 시험은 `data/ko-personas-10pct`가 있으면 그 자료를 읽습니다. 새로 받은 저장소에서는
pytest가 임시 폴더에 10% 표본을 한 번 만들고 시험이 끝나면 지웁니다. 파일에 약 420 MiB가 필요합니다.
표본을 만들지 않고 작은 입력으로 검사하려면 `python -m pytest research/nationsim/tests/test_ko_personas_sample.py`를 실행합니다.

## Travel times (optional road and subway table, ESTIMATED speeds)

Default trips stay straight line x 1.3 at one door to door speed (`travel=None` or `"line"`, byte identical to
before: `tests/test_travel.py` checks the engine state digest recorded on the previous code). `Engine(pop, B,
travel="table")` (or a `travel.TravelTable`; `state_at(..., travel=...)`, `bench.py --travel table`) uses
`data/travel_korea.npz` instead. Built offline, no path finding at run time:

### Replacing static snapshots / 시연 파일 교체

`bake_static.py` and `bake_seoul_tiles.py` write into a temporary `.nsim-stage-*` directory on the output
volume. Allow space for both generations. The demo builder retires old NSIM files when switching
layouts. Library calls to `bake()` keep other hours by default. The manifest describes the requested hours.
Files are replaced individually, with the manifest last. For a live site build in a separate directory
and switch after success. If a process stops abruptly or rollback fails, check `.nsim-previous` for the
previous files before removing it or publishing again.

두 생성기는 출력 폴더 안에 임시 자료를 만듭니다. 두 세대의 자료를 모두 담을 공간이 필요합니다.
시연 자료의 저장 방식을 바꾸면 이전 형식의 NSIM 파일을 정리합니다. `bake()`의 기본 설정은
요청하지 않은 시간의 파일을 남깁니다. 목록에는 이번에 요청한 시간만 적습니다.
파일을 하나씩 바꾼 뒤 목록을 마지막에 교체합니다. 운영 중에는 다른 폴더에서 생성을 마친 뒤
서비스 경로를 바꾸세요. 작업이 강제 종료됐거나 복구가 실패했다면 다음 작업 전에
`.nsim-previous`에 남은 이전 파일을 확인하세요.

### Rebuilding the road tables / 도로망과 통행 시간표 재생성

Use `python research/nationsim/build_travel.py --paths` with NumPy and SciPy to build both archives.
`--workers 1` runs serially. Multiple workers receive the graph once per process on Windows and Linux.
The archives have fixed member order, timestamps and file attributes. Build the capacity table first.
After changing statistical inputs, run `python research/nationsim/build_kosis.py` and verify with `--check`.
Rebuild both demo areas with the commands below and check their manifests before publishing them.

NumPy와 SciPy를 설치한 환경에서 수용량 자료를 먼저 만든 뒤
`python research/nationsim/build_travel.py --paths`로 경로와 시간표를 함께 만듭니다.
`--workers 1`은 순차 실행입니다. Windows와 Linux에서 병렬 실행 시 도로망은 작업 프로세스마다 한 번만
넘깁니다. 통계 원본이 바뀌면 `python research/nationsim/build_kosis.py`로 통계 입력을 다시 만들고
`--check`로 확인합니다. 마지막으로 아래 명령에 따라 서울과 부산 시연 자료를 모두 만들고 목록과 대조합니다.

서울 청크와 전국 SKRR의 일방통행 표시는 차량 경로에 적용하고, 보행 경로에서는 양방향을 허용합니다.
램프와 고속도로의 연결 지점이 표시된 구간은 같은 지점을 공유해야 진입할 수 있습니다.
지나가는 길이 가깝다는 이유만으로 연결하지 않습니다. 연결 정보가 없는 옛 도로와 자료가 끊긴 곳의
보정, 1 km 격자 안에서 합친 도로, 통행 속도와 대칭인 통행 시간표는 모형 추정입니다.
같은 평면 좌표에 놓인 위아래 도로가 분리되지 않을 수 있습니다. 모형은 주변에 합법적인 경로를 찾지
못한 구간을 `drive_fallback`에 집계하고 역방향 비용을 높여 다시 탐색합니다. 실제 운전 안내에 사용할 수 없습니다.

The current travel table is 5.95 MB including regional rail. The 24 hourly packs for the Seoul demo
total 3,641,696 bytes (2.82 MB with gzip), with 67,926 records, 38,458 paths and 516,444 waypoints.
The Busan demo has 38,470 records, 20,915 paths and 278,542 waypoints in 2,138,366 bytes.
These are seeded simulations. A record can appear across hours and tiles.

지역 철도까지 포함한 시간표는 5.95 MB입니다. 서울 시연의 24개 시간대 자료는 3,641,696바이트로
기록 67,926건에 경로 38,458개와 경유지 516,444개가 들어 있습니다. 부산 시연은 2,138,366바이트로
기록 38,470건에 경로 20,915개와 경유지 278,542개가 들어 있습니다. 모의실험의 같은 사람이 여러
시간대와 구역에 등장할 수 있습니다.

Data (all already in the repo, read only, no downloads):

| Input | Content | Licence |
|---|---|---|
| `public/korea/r_*.bin` (529 SKRR tiles) | roads outside Seoul, 1.64M lines, 11.6M points, routed carriageways, ramps and address roads | MOIS TL_SPRD_MANAGE, NGII surveys (KOGL Type 1), OpenStreetMap (ODbL-1.0) |
| `public/chunks/c_*.bin` (2624 Seoul chunks) | Seoul roads classes 0 to 5 (motorway / trunk to service; footways, paths and streams skipped) | OpenStreetMap via Overture, ODbL-1.0 |
| `public/data/tunnel-roads.json` | Seoul tunnels and underpasses (not in the chunks) | OpenStreetMap via Overture, ODbL-1.0 |
| `public/data/subway-stations.json` | 307 Seoul subway stations, lines, station links | OpenStreetMap via Overture (ODbL-1.0), Wikidata (CC0) |
| `data/capacity_1km.npz` | built density per cell (urban / rural speed blend) | estimated (see above) |

Also present but not used: `public/korea/rw_*.json` (surface rail tracks outside Seoul, no tunnels, so no network),
`public/korea/bs_*.json` and `public/data/bus-boards.json` (bus stops with route numbers but no route geometry or
order), `public/data/road-structures.bin` (bridges, tunnels for rendering), `public/data/road-names/` (names only).
The table therefore contains ODbL derived data (treat the file as ODbL-1.0, plus KOGL Type 1 attribution).

Method (`roadgraph.py`):

1. Join road segments on their shared vertices at 0.1 m resolution. For mapped carriageways and ramps
   (`REGIONAL_ROUTED` in `src/chunk-decode.js`), shared vertices supply the junctions. These roads do not
   acquire proximity links just because they pass above a street. Coincident vertices in the projected
   data can still join different levels. For the remaining network, connect
   860,987 dangling ends to nearby segments within 5 m, with 1,817 estimated border links and 63 tunnel
   links. Legacy expressways without mapped junctions still have 1,078 estimated access links within
   30 m of a local road, with a 1 km detour penalty. An additional 2,437 links bridge gaps of up to
   500 m between road components at nodes with local street access.
2. Node graph: every 1 km cell splits into the connected components of its own road pieces (a cell cut by a river
   without a bridge gives two nodes); the node sits at the length weighted centroid; segments crossing a cell
   border link two nodes with time (|rep_a - a| + |a b| + |b - rep_b|) / speed. 285,913 nodes and 320,445 unordered pairs.
3. Speeds, km/h, urban / rural, blended by log density between 500 and 5000 people units per km2 (ASSUMED, order
   of the Seoul TOPIS daytime averages in the city): national expressway 80 / 95, urban expressway 50 / 90,
   daero or primary 24 / 60, wide ro or secondary 22 / 50, ro or tertiary 20 / 40, gil or residential 15 / 30,
   service 10 / 20. Peak congestion stays with `traffic.py` (BPR multiplier on road trips).
4. Access: a 500 m sub cell maps to the node with the most road length in it; a sub cell keeps its own node only
   when that node is badly connected to the cell's main node (18,832 sub cells, rivers and ridges), otherwise the main
   node: 100,464 access nodes. Sub cells without roads take the nearest node within 3 km.
5. Exact shortest times (scipy Dijkstra) are compressed into: a local table (each access node to the main node of
   the 5 x 5 surrounding cells, u8 in 16 s units), and mean seconds per straight meter per zone pair for longer
   trips: 2 km zones (window +-3 zones, from a 1 hour limited Dijkstra of all 134,501 candidate nodes), 4 km zones
   (window +-6) and 16 km zones (all pairs), both from full Dijkstra of one source per 4 km zone (6,838), u8 log
   scale. Islands (no road link): ferry estimate 30 min + line route at 30 km/h (ASSUMED).
6. Vehicle paths follow the one way flags of both the Seoul chunks and regional SKRR roads in the order of
   the points. There are 73,858 flagged polylines across 261 regional tiles. The separate tunnel file lacks
   directions. Duplicate segments use the union of their directions. Connectors follow the direction of the
   street they join. The 1 km graph collapses direction within each component of a cell and retains the fastest
   crossing in each allowed direction. Of the 320,445 node pairs, 16,097 have only one direction. Missing links
   can leave nodes with no way in or out. The model added 725 estimated reverse edges to restore reachability.
   The local table takes the larger time and the zone ratios average both directions, keeping the time estimate
   symmetric even where the route differs. Walks use the undirected graph.
7. Subway: station graph per line (OSM links plus the Euclidean minimum spanning tree of each line's stations,
   because the OSM links have gaps), 32 km/h commercial speed, track 1.15 x straight, 30 s dwell, 3 min wait,
   4 min transfer, 1 min vertical access per end (all ASSUMED); all 307 x 306 station times (u16 s) and the 3
   nearest stations within 2 km of every 250 m cell. Trip = min over the 3 x 3 station pairs of walk + ride + walk.

Run time (`travel.py`): access node of both ends (one gather each), access time (straight x 1.25 at the local
street speed), local table when the cells are within 2, else node distance x zone ratio (2 km, 4 km, 16 km,
first with data), plus the 480 s overhead; the trip takes the faster of road and subway, walks (line route under
1.5 km) are unchanged, and subway trips are not slowed by road congestion. Only gathers, + - * /, sqrt, floor,
min, max, so the event driven engine equals the closed form on numpy, torch CPU and CUDA (tested); the lookup runs
outside the compiled `make_plan` (trip durations were already computed outside it). torch's float64 sqrt on the
CPU is not correctly rounded, so durations can differ from numpy in the last bit (as with the line model); modes
and table entries agree exactly.

Measured 2026-12-11 (same machine as above, GPU shared):

| | value |
|---|---|
| build (8 processes, `build_travel.py`) | 5.0 to 5.5 min wall, 35 CPU min, 5.7 GB peak RSS; byte identical on rebuild (also with 7 processes) |
| same with one way (measured 2026-12-11, load from other jobs) | 4.6 to 4.8 min wall (graph 20 s, 1 s more for one way), 5.8 GB peak RSS; byte identical on rebuild with 7 processes; `--no-oneway` gives the previous file byte for byte |
| file `data/travel_korea.npz` | 5.15 MB (local table 1.9, zone ratios 1.9, nodes 0.7, sub cell grid 0.4, subway 0.2); with one way 259 bytes more |
| numpy, 1M agents, one game day (60 s ticks) | line 4.3 s, table 6.8 s; init 2.3 s / 9.6 s; peak RSS 756 / 839 MB |
| CUDA, 10M agents, one game day | synced 2.77 s / 3.12 s, no sync 1.07 s / 1.44 s; init 0.8 s / 2.4 s; peak VRAM 2823 / 2850 MB |

Accuracy of the compression (1500 synthetic commutes, table road time vs exact Dijkstra on the node graph between
the same access nodes, absolute log error): p50 0.06, p90 0.20 (line model against the same exact times: p50
0.28, p90 0.67); by distance 0 to 3 km p50 0.01 / p90 0.14, 3 to 8 km 0.06 / 0.21, 8 to 20 km 0.07 / 0.21, 20 to
70 km 0.06 / 0.19; bias under 2 percent. This measures the table, not reality: the node graph itself is ESTIMATED.

With one way (measured 2026-12-11, 1496 commutes of a 20k population, table against the exact directed time from
the origin's to the destination's access node, network part only): p50 0.073, p90 0.223, bias 1.2 percent
(the undirected table against undirected exact times on the same trips: p50 0.071, p90 0.220); by distance 0 to
3 km 0.014 / 0.144, 3 to 8 km 0.088 / 0.276, 8 to 20 km 0.078 / 0.217, 20 to 70 km 0.071 / 0.212. The exact
directed times are asymmetric (|log(T(a, b) / T(b, a))| p90 0.066, p99 0.23, 25 percent of the commutes differ by
more than 1 percent between directions) and 0 / 3.5 / 16 percent longer than undirected (p50 / p90 / p99); the
symmetric lookup cannot show the direction. Road seconds of random trips of 1.5 to 30 km against the previous
table: Seoul median +1.9 percent, mean +3.4 percent, p99 +26 percent (65 percent of the trips change); outside
Seoul 0.8 percent of the trips change (Seoul access nodes on the way).

Spot checks (minutes door to door: line model, road, subway, chosen trip; no congestion):

| from | to | km | line | road | subway | trip |
|---|---|---:|---:|---:|---:|---:|
| Seoul City Hall | Gangnam station | 8.8 | 35 | 38 | 43 | 38 |
| Jamsil | Konkuk Univ. (across the Han) | 4.1 | 21 | 23 | 18 | 18 |
| Seoul City Hall | Yeouido (across the Han) | 6.5 | 28 | 29 | 36 | 29 |
| Nowon | Guro | 23.1 | 80 | 61 | 103 | 61 |
| Gimpo Wolgot | Paju Gyoha (estuary, no bridge) | 4.0 | 20 | 77 | - | 77 |
| Gangnam | Bundang | 15.1 | 55 | 41 | - | 41 |
| Seoul City Hall | Suwon | 33.4 | 111 | 71 | - | 71 |
| Seoul City Hall | Daejeon | 139.6 | 440 | 169 | - | 169 |
| Seoul City Hall | Busan | 327.3 | 1021 | 351 | - | 351 |
| Seoul City Hall | Jeju (no road) | 452.9 | 1410 | ferry | - | 1212 |

Limits: positions move on the straight line unless the path block is on (see "Road paths"; with it subway trips
also go underground between stations); one mode choice rule (faster of road and subway) for everyone,
no car ownership, no buses, no rail outside Seoul (subway data covers the 307 Seoul stations; lines leaving Seoul
end at the city limit), no KTX; long trips are 10 to 20 percent slower than typical off peak driving (Daejeon 2 h
50 min door to door against about 2 h) because access is at cell centroids and expressway speeds blend with
density; one way streets only in Seoul and only where a road crosses a cell border, the lookup is symmetric (the
larger or the mean of both directions), no turn costs; within a 1 km cell travel is straight to the node
centroid; the local table uses the destination cell's main node (a destination sub cell with its own node
across a river takes the larger of both directions); the subway graph fills link gaps with a spanning tree
(wrong where a line has a loop or branches); every speed, wait and penalty above is an assumption to calibrate
against TOPIS speeds and the household travel survey.

## Road paths (optional path block, `--paths`, off by default)

Trip durations can follow the road network, but positions used to move on the straight line, so on screen people
walked through buildings and across the Han. With `--paths` (`run_server.py`, `bake_static.py`;
`tiles.encode_tiles(..., paths=roadpath.RoadPaths())`) every transit record of an encoded tile carries waypoints
along roads. Nothing runs at tick time and the client still does one lerp: `positionAt` walks the waypoints with the
same time fraction it used for the straight line. With `--paths` the server and the bake also list a transit agent
in the tile of its route position (`path_tiles`, below), and with `--travel table` subway trips go underground
between stations (underground block, below).

Wire format (tiles.py, header flag bit4): after the records and the identity block, per record a u8 count n, then n
waypoints of 6 bytes (i16 x, i16 z in decimeters relative to the tile, u16 fraction of the record span [t0, t1]).
The first waypoint is the road position at t0 (fraction 0), after the last one the agent goes straight to 'to'
(fraction 1). Records are unchanged: v1 readers and identity block readers decode the same records
(`client/test-path.mjs`, `tests/test_paths.py`).

Underground block (header flag bit5, only when a waypoint of the tile is underground): after the path block, for
every record with n > 0 waypoints, ceil(n / 8) bytes of bits (least significant first); bit k = the agent is
underground from waypoint k to waypoint k + 1 (after the last one: to 'to'). Readers that stop after the path block
(the previous JS decoder, `tiles.decode_tile` without bit5) see the same records and waypoints. JS: `rec.ug` (0 or
1 per waypoint), `underAt(rec, nowMs)`, `seg.under` from `segmentsNear` and `agent(id)`; npc-sim leaves agents
with `under` out of the crowd (flag off: unchanged, `who()` and `person()` compared with the previous file, 0
differences). Python: `decode_tile(...)["under"]`, `tiles.under_at(dec, now_ms)` (`client/test-under.mjs`,
`tests/test_path_tiles.py`).

### Compact path block (header flag bit6, `--path-codec delta`)

Relays are bound by bytes, and waypoints were most of them (6 bytes each, gzip barely helps). The compact block
carries the same paths and underground flags in about 2.7 bytes per waypoint. Selectable everywhere: `tiles.
encode_tiles(..., path_codec="delta")` / `encode_records`, `bake_static.bake(path_codec=)`, `bake_static.py` and
`bake_seoul_tiles.py --path-codec raw|delta` (default delta for these two CLIs), `run_server.py --path-codec
delta` (default raw; it sets `paths.path_codec`, which `encode_tiles` reads, so `server.py` is unchanged). The
library default stays raw (bit4), so every existing caller and test gets the same bytes; `--path-codec raw`
rebakes the previous demo byte for byte. `tiles.recode(buf)` rewrites a bit4 tile as a compact one (records
untouched) without running the simulation.

Format (full grammar in the `tiles.py` docstring): bit6 replaces bit4 (never both), so readers without bit6 see
the records and the identity block and no paths (bit5 alone is ignored by them). After the identity block, one
entry per record, all LEB128 varints, signed values zigzag coded: a header `n * 4 + u * 2 + f`; the first waypoint
only when it is not the record's `from` (f; with `path_tiles` it always is); then per waypoint k >= 1 a token that
is a new point (step from the previous waypoint in whole meters), an earlier point of the tile's table of points,
or a run of "the point that followed this one last time" (trips on the same streets share legs: 57 percent of the
demo's waypoints after the first are repeats, three quarters of those successors coded in runs), and the fraction as the difference
from the speed of the previous waypoint pair applied to the next step (integer arithmetic on correctly rounded
doubles, the same in Python and JS); with u, run lengths of the underground flags. Waypoints are rounded to whole
meters (within 0.5 m per axis of the exact point, 0.55 m of the bit4 block; positions at any time within 1 m),
fractions are the bit4 integers, underground flags the same. JS: `decodeTile` gives the same `rec.path` and
`rec.ug` as for the bit4 block, so `positionAt`, `underAt`, the feed and npc-sim are unchanged.

Measured (2026-12-11, 1M agents, `--calib kosis`, identity block, `--travel table`, `path_tiles`, Wednesday):

| tiles | records | bit4 bytes per record (gzip) | compact bytes per record (gzip) | encode warm bit4 / compact |
|---|---:|---:|---:|---|
| 3x3 around (0, 0), 8:00 | 608 | 125.2 (93.3) | 65.7 (55.6) | 28 / 29 ms |
| 3x3 around (-7, 4), the busiest Seoul tile, 8:00 | 889 | 116.8 (86.5) | 63.9 (53.2) | 34 / 44 ms |
| 3x3 around (0, 0), 12:00 | 1074 | 45.8 (35.6) | 39.4 (30.5) | 16 / 19 ms |
| 3x3 around (7, 6), the busiest Seoul tile, 12:00 | 1343 | 41.8 (31.5) | 37.4 (28.2) | 20 / 23 ms |

So a relay at about 45 MB/s carries about 1.9 times the 8:00 tiles (paths make the morning records 120 bytes)
and 1.1 times the 12:00 ones. Historical demo measurements before the regional road refresh (`bake_seoul_tiles.py --calib kosis --ident --paths --travel table`, 35
s): 3.66 MB against 5.45 MB (gzip 2.83 MB against 4.07 MB; 53.6 against 79.9 bytes per record), path and
underground blocks 1.42 MB against 3.22 MB for 520,280 waypoints; 8:00 pack 0.44 MB against 0.82 MB, 12:00 0.29
against 0.33 MB, 19:00 0.46 against 0.74 MB. JS decode of an hour pack (node, 108 tiles, median): 8:00 3.3 ms
against 0.7 ms for the bit4 pack, 12:00 0.9 against 0.3 ms, 19:00 2.4 against 0.6 ms (once per game hour, 90 real
s). Python decode of the 24 demo packs 0.6 s. Feed module 5,205 bytes with gzip -9 (was 4,728).
Tests: `tests/test_dpath.py` (fixture, round trip against the bit4 codec, old readers, varints, recode, codec
selection, empty tiles, real road trips around (0, 0), (4, 7) and the adjacent column, and real subway trips within 1 m with the same
underground flags at every sampled time, determinism, overlapping requests) and `client/test-dpath.mjs` (JS
decoder, positionAt and underAt against Python, against the bit4 fixture, readers without bit6, feed, and every
hour pack of the current demo. JS and Python decode the same waypoint doubles for 38,458 paths).

Design (`roadpath.py`, numpy only at run time; the reasons are measured below):

1. Coarse route of the whole trip on a baked node graph (`data/roadpath_korea.npz`, 2.78 MB, built with
   `build_travel.py --paths-only` from the same graph as the travel table: 285,913 nodes, one per road component of a
   1 km cell, 321,311 edge records with the midpoint of the crossing road segment). Weighted A* on length, cached per
   (origin node, destination node). Trip time is spread over origin, crossing midpoints, destination by straight
   length, so a trip's position at a given time is the same in every tile and every snapshot.
2. Street route only near the tile: each leg of that polyline lies in one 1 km cell; legs in the tile and the 8
   cells around it are routed by A* on the road vertices of the cell plus 300 m, read on demand from the repo's
   road chunks (`public/chunks`, `public/korea/r_*.bin`, `public/data/tunnel-roads.json`, joined like the build:
   shared vertices, 5 m snapping, Seoul and national border, tunnels, expressway access), then simplified (3 m).
   Cached per trip and leg; a leg between two crossing midpoints is shared by all trips that use it.
3. Per record: the rest of the trip from the snapshot position until it leaves the window, at most 24 waypoints.
4. Tile membership by route position (`tiles.encode_tiles(..., path_tiles=True)`, on with `--paths` in
   `server.TileHub` and `bake_static.bake`): transit agents whose straight line tile is within `PATH_RING` = 3
   tiles of a requested tile are candidates; `RoadPaths.positions` gives their route position at the snapshot (the
   first waypoint of their record; legs whose cell is not next to a requested tile are not routed, since a street
   route stays within 300 m of its cell) and the agent is listed in that tile, its record starting there. Agents
   without a route keep the straight line tile; an agent whose route position is more than `PATH_RING` tiles from
   its straight line tile is in no tile, so membership never depends on which tiles are encoded together
   (overlapping requests give the same bytes, an agent is in one tile only; tested). The bake also encodes the
   tiles next to occupied ones (written when they hold an agent).
5. Subway trips (`Engine(travel="table")`, `--travel table` in `run_server.py` and `bake_static.py`): the engine
   keeps no mode, so `RoadPaths.subway_pairs` repeats the table's choice for the transit records being encoded
   (same arithmetic as `TravelTable.trip_duration` and `subway_seconds`, with the agent's speed scale of the plan
   day; host float64, so a last bit difference against a torch engine could flip a tie) and returns the entry and
   exit station. The trip becomes: walk on streets to the entry station (as any road trip), underground along the
   station chain (fastest route on the station graph of `roadgraph.build_subway`: OSM links plus the spanning tree
   fill, same ASSUMED times, rebuilt at first use with numpy and heapq; straight between stations, pieces of at
   most 500 m), walk on streets from the exit station. Time is split as the table does: walk at the walking speed,
   leg by leg on the station graph route: wait and vertical access (and any change made there) held at the entry
   station, every change of line held at its station for the change time, vertical access at the exit, and each
   ride between two stations at its own graph time (constant speed). A Seoul Station to Busan Station trip holds
   1,440 s at Seoul Station before the first train movement.
6. One way streets (`RoadPaths(oneway=True)`, the default, needs the version 2 graph built with one way): a road
   trip longer than a walk (straight line x 1.3 at least `plans.WALK_MAX_M`, as `plans.trip_duration`) is a
   vehicle trip. Its coarse route uses the directed edge records (version 2 file: records sorted by ei, ej, dir;
   dir bit 0 ei to ej, bit 1 ej to ei, bit 2 the record of the undirected graph; a pair whose carriageways cross
   the border at two points has a record and a midpoint per direction; 321,311 records for 320,445 pairs,
   2.78 MB), its street legs the directed cell graph (one way chunk pieces only in their direction).
   A leg end within 30 m (`SNAP_EDGE_M`) of a one way piece starts at its head or ends at its tail, so the
   vehicle joins the carriageway that goes its way (the crossing midpoints lie on such pieces). A leg without a
   legal route inside its cell plus 300 m (one way data gaps, a carriageway whose way back leaves the window: 3
   to 5 percent of the vehicle legs in central Seoul) takes the route with the least wrong way driving (against
   the direction at 50 times the cost, `WRONG_WAY_X`), counted in `stats["drive_fallback"]`. Walks, the walks to
   and from subway stations and `RoadPaths(oneway=False)` use the undirected graph. The undirected records
   in version 2 match version 1 edges built from the same road inputs with `--no-oneway`. Turns cost nothing.
7. Both A* searches run in an optional compiled helper (`_astar.c`, about 80 lines of C, built once per process
   with the system `cc` into a private temporary directory that is removed after loading; nothing is installed;
   `NSIM_ASTAR=py` or no compiler: the pure Python loop). Same heap order, closed set and arithmetic (heuristic
   `sqrt(dx * dx + dz * dz)`, compiled without fast math or contraction), so both give the same routes (tested on
   random graphs, random directed graphs and on the undirected, directed and wrong way road graphs; `_astar.c` is
   unchanged, the search only follows the adjacency it is given). The work arrays of the compiled search (g,
   parent, stamps) are one set per thread shared by all searches (a new stamp per call, so nothing left by another
   graph counts), and the searches of one cell graph share its vertex coordinates: about 0.25 MB less per cell
   graph, same routes.
8. Route worker processes (`pathpool.PathPool(n)`, `run_server.py --paths --path-workers N`, off by default, at
   most 8): the same `RoadPaths` interface on N subprocesses (`pathpool.py` run as a script, length prefixed
   pickles over stdin and stdout, torch blocked at import so a worker does not load it). Every route function is a
   pure function of its inputs and the baked graph (caches only store results), so splitting rows changes nothing:
   rows go to worker (agent id mod N), always the same one, so each worker's trip cache keeps its agents warm, and
   results are put back in row order. `positions` also computes, in the same pass, the waypoints of every candidate
   whose route position falls in a requested tile (the record it is about to get), so the encoder's later
   `waypoints` calls are lookups, checked against all arguments of the request (anything else goes to the workers
   on demand); `subway_pairs` is elementwise and split by rows. A worker freezes its caches out of the cyclic
   garbage collector after each request (they hold millions of objects without cycles; full collections cost 1.5
   to 2 s per round at 10M), and its trip and coarse caps are sized for 1 / N of the agents (same total as one
   `RoadPaths`). Tile bytes are identical to one `RoadPaths` for both path codecs (`tests/test_path_pool.py`, with
   one way and subway trips; also replayed on the 10M captures below: 0 differences over 5 rounds). Workers exit
   when their pipe closes (server exit or crash). Cost: each worker builds its own cell graphs (about 400 x 0.6 MB
   at 10M, the main RAM cost) and they are rebuilt in every worker on the cold round.

Alternatives rejected: a precomputed next hop table (every node towards every 4 km and 16 km zone) would be tens of
MB to hundreds of MB and still only reach cell centroids; one full road vertex path per trip would need the
country's 10.9M road points in memory and long searches. The coarse graph plus street routes near watched tiles
costs 40 MB for the graph and bounded caches (at least 128 cell graphs x about 0.3 MB, 30k trips x about 4 KB, 50k
coarse routes x about 0.5 KB; `RoadPaths.reserve(n_tiles, agents)` grows them with the watched tiles, see "Full
stack measurements"). The coarse cost is length, not time: fastest routes detour over urban expressways, their
road position at 8:00 was 3.5 km (median) off the straight line in central Seoul against 0.5 km for shortest routes
(when the tile came from the straight line, 8 percent of records then fell outside the window and kept the straight
line, against 58 percent; with membership by route position the ring of candidate tiles would have to grow).
Membership alternatives: assigning by the coarse polyline position is cheaper but disagrees with the drawn street
position near tile borders; pruning ring candidates by a detour bound (route length at most a x straight length + b)
does not work: measured route positions are up to 3.6 km off the line at noon (5.6 times the trip length for short
trips across the Han) and 2.6 times the trip length at 8:00.

Measured 2026-12-11 (numpy, 1M agents, 3 x 3 tiles at City Hall, identity block on, one core):

| | noon | 8:00 |
|---|---:|---:|
| records (transit) | 1274 (473) | 946 (939) |
| transit records with waypoints | 468 | 875 |
| waypoints per path | 7.6 | 15.9 |
| bytes per record, ident / ident + paths | 30.4 / 48.2 | 30.5 / 119.9 |
| extra bytes per record with a path | 48.5 | 96.6 |
| encode, no paths | 2.6 ms | 2.4 ms |
| encode with paths, cold (first time in the area) | 278 ms | 450 ms |
| same snapshot again (cached) | 10.6 ms | 17.2 ms |
| live pushes 80 game s apart (2 real s), p50 / p90 | 60 / 75 ms | 91 / 104 ms |

A static bake of 6 x 6 km, 24 hours at 1M (packs, identity block) grows from 1.08 MB to 2.97 MB (gzip 0.77 to 2.28
MB) and from 10 s to 20 s. Loading the graph takes about 0.1 s. Accuracy (120 random Seoul trips, samples every
10 m along the waypoints, 150 m around both ends left out): distance to the nearest road polyline p50 0.4 m, p95 2.2
m, p99 2.9 m, 0.3 percent above 15 m (legs whose ends have no connected road within 400 m stay straight). Two
snapshots 4 game minutes apart place the same agent within 1.1 m at the same time. Han crossings (Jamsil to Konkuk,
Yeouido to Mapo, Gangnam to City Hall, Seongsu to Apgujeong, Magok to Goyang) are on a bridge at every point over the
water.

Measured again 2026-12-11 after tile membership, subway and the compiled A* (same machine, shared, load about 7;
two runs each, both shown where they differ; `cold` = fresh `RoadPaths`, `cached` = the same snapshot again):

| | noon cold | noon cached | 8:00 cold | 8:00 cached |
|---|---:|---:|---:|---:|
| before (previous version, `--paths`) | 281 / 279 ms | 10.1 / 12.3 ms | 445 / 499 ms | 18.5 / 16.7 ms |
| same bytes, compiled A* (`path_tiles=False`) | 214 / 232 ms | 7.7 / 7.5 ms | 276 / 298 ms | 12.6 / 12.1 ms |
| same, Python A* (no compiler) | 363 ms | 7.8 ms | 515 ms | 12.2 ms |
| `--paths` now (membership by route position) | 370 / 398 ms | 24 / 19 ms | 746 / 725 ms | 46 / 41 ms |
| same, Python A* | 582 ms | 19 ms | 1763 ms | 45 ms |
| `--paths --travel table` (subway underground) | 354 ms | 20 ms | 793 ms | 47 ms |

The cached cost with membership is mostly `RoadPaths.positions` over the candidates (7273 transit agents in the
9 x 9 tiles at 8:00, 2082 at noon; each is a cache lookup and two bisections). Records with membership: 8:00 1088 (1081
transit, all with waypoints, against 939 transit listed by the straight line), 130.7 bytes per record; noon 1273
(472 transit), 48.6 bytes per record. Every listed trip now starts in its tile (before: records up to about 1.3 km
outside). `PATH_RING` trades cost against agents that are in no tile: against a ring of 5, a ring of 3 misses 1.0
percent of the transit agents of the 3 x 3 at 8:00 (1081 of 1092) and 0.2 percent at noon, a ring of 2 misses 3.4
percent at 8:00 (cold about 610 ms, cached 32 ms). With the travel table 1 to 2 percent of the trips near City Hall are
subway trips (7 records with underground waypoints in the 3 x 3 at 8:00 at 1M): the table mostly prefers the
road. The Python fallback converts the graphs to stdlib arrays on first use (about 0.1 s, in the cold numbers).
The static bake of 6 x 6 km, 24 hours at 1M (packs, identity block, `--paths`) now takes 17.6 s against 16.2 s
before (this run; 6.4 s without paths) and holds 3.34 MB against 2.97 MB (gzip 2.38 against 2.28 MB): every
listed trip has waypoints now.

Measured 2026-12-11 with one way (1M agents, 3 x 3 tiles at City Hall, identity block, `--paths` with membership,
compiled A*, one core, machine shared; `oneway=False` / `oneway=True`):

| | noon | 8:00 |
|---|---:|---:|
| encode cold | 353 / 384 ms | 663 / 853 ms |
| same snapshot again (cached) | 17.4 / 18.5 ms | 41.5 / 45.9 ms |
| records (with waypoints) | 1273 (471) / 1271 (469) | 1088 (1081) / 965 (958) |
| waypoints per path, bytes per record | 7.7, 48.6 / 7.6, 48.3 | 16.6, 130.7 / 16.8, 131.8 |
| vehicle legs routed directed, of them without a legal route | 79, 2 | 547, 16 |

At 8:00 the 3 x 3 lists 11 percent fewer agents with one way (the same with `PATH_RING` 5 or 8: vehicle routes
around City Hall's one way streets put them elsewhere at the snapshot, not a membership miss).

Limits: one way streets only from the Seoul chunks (national roads and tunnels two way), a few percent of the vehicle
legs drive a short stretch against a one way street (no legal route inside the cell graph), turns cost nothing (no
turn restrictions or turn penalties: an edge based search would double the state and the C helper); cost is length,
so expressways are not preferred; underground legs
are straight between stations (no track geometry), wait and transfer times are the table's assumptions, and the
subway choice is recomputed on the host from the stored (float32) trip ends, so a trip at the exact tie of road and
subway could be drawn on the other mode; agents whose route position is more than `PATH_RING` tiles from their
straight line tile are in no tile (1 percent at 8:00 near City Hall); after 24 waypoints or outside the window the
agent goes straight to its destination (it then belongs to tiles the client does not hold); at 10M agents expect
about 10 times the cold and live encode costs above until the 4096 record cap per tile (the routing runs in the
engine thread; the Python parts left are the per trip bookkeeping, street graph building and simplification).

## Step 5: L1 and L3 with the mind service

The mind layer is not duplicated here. `research/seoulsim/society/mind-service.mjs` (another team's service, used
read only) keeps memories, reflections, thoughts and dialogue memory for the people near players and batches the model
calls. `minds_bridge.py` is only the adapter, on only with `run_server.py --minds <url>` (off by default; without it
the server is byte for byte the step 4 server).

Mapping between the two:

| | NationSim | mind service |
|---|---|---|
| id | agent id `i` (u32, tile record) | `"nsim:<i>:0"`, the uuid npc-sim.js already gives replica 0 of agent `i`, so the game's own `?minds` poll and the bridge reach the same mind; replicas `k > 0` are client side people without a server mind |
| profile | `talk.agent_info(i)`: role, archetype, age band, home and work region, today's plan, day context, current segment | `{name, age (band middle), job (the npc-sim word for the role), activity (home, work, school, transit, out), place (region of the current place), home, work, plan ("07:40-08:10 transit>work, ..."), day ("목요일, 비"), archetype, region, nsim: i, estimated}`; name: the one npc-sim shows for replica 0 (`names.py`, below), so a mind the bridge reaches first is not given a name the service invents; npc-sim's own poll sends the same name and the service merges profiles |
| time | engine game seconds since the world clock origin | `t` in hours: `game_s / 3600` (= `day * 24 + hour`); npc-sim sends the same value when the feed is on |
| L3 | `{"agent": id}` | `POST /observe` (the talk as a memory, `who: ["player"]`), `POST /tick` for that id; the answer gets `agent.mind = {id, thought, mood, memories, reflections, level: "L3", override}` (the relay and the feed pass it through unchanged) |
| L1 | visible agents (transit, shop, leisure) in the tiles players stand on: a subscribed tile whose 8 neighbours are subscribed too (the centre of a client's 3 x 3); all subscribed tiles if none | one `POST /tick` per round (`--minds-every` real seconds, default 10, at most `--minds-l1` agents, default 64), sent from a bridge thread, applied in the engine thread at the next tick |

Nudges (ESTIMATED rules, deterministic per seed, agent and game day): a low mood or a tired thought sends the agent
home now; food or shop words add a shop stop, walk or weather words a leisure stop, 150 to 600 m from where it is, 15
to 35 or 30 to 70 minutes (07:00 to 21:30 only, agents out of home only). Only the share `--minds-nudge` of agents
(default 0.35) follows its thought, at most once per game day. After the stop the agent goes to the first later stay
of its closed form plan it can still reach before that stay ends and holds it until its planned end, so it then
continues with its own next trip. The engine is never written: overrides live in `OverlayEngine`, a read view in
front of the engine that the tile encoder, the hot tiles and the answers use. Every other agent is the closed form
bit for bit (tests compare all segments and all tile records), and dropping an override gives the closed form back at
once. An override is dropped when it ends, or when its agent is in no subscribed tile (demotion: nobody sees the
jump); a catch-up re-init of the engine drops all of them. The answer's `plan` and `now` show the override
(`override: "shop"`), so npc-sim tells the changed day. With `?nationsim` and `?minds` both on, `nsTalk(id)` adds
the thought to the persona and to `sim.mind` (and to the citizen board's `minds`); if the server has no bridge it
asks the mind service itself with the same id. With both flags off, or only `?minds`, npc-sim output equals
origin/main (`client/test-minds.mjs` compares `who()` and `person()` with origin/main's file).

Cost (measured 2026-12-11, CPU numpy backend, 1M agents, rule brain stand in): one L1 round in the engine thread
(candidate tiles, the facts of 32 agents, sending; then applying 32 thoughts, making up to 32 overrides with their
plan lookups) 85 ms to start and 147 ms to apply plus start the next one, every 10 s; with 32 overrides active a 3 x 3
encode takes 10.1 ms instead of 8.5 ms and the tile index is unchanged within noise (49 to 68 ms). Model latency is never in the
engine thread (bridge thread; an L1 round's answer is applied at the first tick after it arrives).

Server stats (`{"stats": 1}`) add `minds_l1_ticks`, `minds_l1_promoted`, `minds_l3_asks`, `minds_overrides`,
`minds_active_overrides`, `minds_override_ids`, `minds_demoted`, `minds_expired`, `minds_errors`. The mind service
being down costs nothing but the mind: answers then carry `mind: null` and no override is made. Limits: an override
ignores congestion (trip times are uncongested; under congestion the rejoined stay can end a little earlier or later
than the engine's, and the agent then snaps to the engine's segment); an L3 ask waits for the service (2 s timeout);
overrides are not persisted and are not shared between server processes; the nudge words match the service's rule
thoughts and plain Korean model thoughts, nothing more. The follow ups below remove the first two limits.

### Step 5 follow ups: names, persistence, congestion

- Names: `names.py` ports npc-sim's name rule (`ident(i * 64 + k)`: `mix(id, 2026)`, sex bit, weighted surname,
  two given name syllables). The surname table and the syllable lists are not copied: they are read from
  `public/npc/npc-sim.js` itself (the one source). The bridge sends `name` in every profile (`mind_profile()`, L1 and
  L3); `to_profile()` itself still has no name. `tests/test_names.py` runs npc-sim in node for 315 ids (replica 0,
  and some replicas k > 0, ids up to 2^25) and requires the Python names to be identical. If npc-sim.js cannot be
  read the profile simply has no name (step 5 behaviour).
- Persistence (optional, off by default): `MindsBridge(state_path=...)`, or the environment variable
  `NSIM_MINDS_STATE=<file>` for `run_server.py --minds` (no new flag needed). The file is one JSON object
  `{version, seed, n, day, overrides, used, estimated}`: the active overrides (with their segments and thought) and
  the once per agent and day bookkeeping. It is written (temporary file, then an atomic rename) only when that state
  changed, checked once per tick and after an L3 answer. At start it is read back only if seed, agent count and the
  engine's game day all match; overrides that already ended, other days and ids out of range are dropped, so a
  restart on another day does nothing. Restored overrides are not demoted for being unseen during the first
  `restore_grace_s` real seconds (default 60) after the first tick, so reconnecting players see the same detour;
  after that the usual demotion applies. Stats add `minds_restored` and `minds_saves`. One writer per file: two live
  engine processes would overwrite each other's file; a second process started later begins from the first one's
  state, but live sharing between running engine processes is not done (one engine process is the design; relays
  share it).
- Congestion: with the engine's traffic on, every override trip is the base duration times the engine's current
  multiplier (mean of origin and destination cells at the last update, walking trips unscaled), exactly what the
  engine applies to a trip starting now. Tests check with `Traffic` on that override segments and the decorated plan
  stay contiguous and that trip times are base x multiplier (some > 1). The rejoined stay still ends at its closed
  form plan time (uncongested plan, as `talk.day_plan`); when congestion delays the engine's own arrival past a
  planned departure, the engine's segment differs a little at the rejoin, and the agent snaps to it when the
  override ends.
- An ask computes the agent facts once before the mind call (for the profile) and once after it (the answer
  reflects the new override and the time after the wait); step 5 computed them a third time.

Still open: the nudge words; an L3 ask waits for the service (2 s timeout); live sharing of overrides between
concurrently running engine processes; the rejoin under congestion uses plan times, not the engine's congested times.

## Regional cities (regional rail, gu regions, Busan demo)

Goal: regional cities with the same detail as Seoul where the repo has data. Three optional parts; the defaults
(`travel=None` or `"line"`, `load_korea()` and `load_korea(calib="kosis")` without `detail`, talk output without
`detail`) are byte identical to before (`tests/test_regional_metro.py` checks region and population digests
recorded on origin/main and the road and Seoul subway arrays of the table).

Regional data already in the repo (inventory, 2026-12-11):

| File | Content | Source, licence | Used |
|---|---|---|---|
| `public/data/railways.json` (`src`, `s`, `k`) | tile index of `public/korea/rw_*.json` (234 tiles) | OSM via Overture 2026-11-18.0, ODbL-1.0 | no: surface tracks, catenary masts and platforms without names; tunnels dropped, so the mostly underground metros are missing |
| `public/korea/bs_*.json` (419 tiles) | OSM bus stops outside Seoul: position, name, stop id, route numbers (no route order) | OSM via Overture, ODbL-1.0 | station positions (stops named "<station>역") |
| `public/korea/cp_*.bin`, `m_*.bin`, `lc_*.bin` | building capacity, building macro tiles, WorldCover land cover | OSM via Overture (ODbL-1.0), ESA WorldCover 2021 (CC BY 4.0) | already in `capacity.py` |
| `public/data/social/korea-social.json` | 228 sigungu: centre (Wikidata), residents 2026-11, ages | MOIS resident registration (KOGL), Wikidata (CC0) | gu centres of `detail="metro"` |
| `public/data/gov/korea-gov.json` | sigungu area, population, number of eup / myeon / dong (`emd`, counts only) and public facilities | Wikipedia lists (CC BY-SA), Overture places (CDLA-Permissive-2.0) | gu areas |
| `public/data/korea-atlas.json` | 134 atlas regions outside Seoul, 81 named places | curated | default regions (unchanged) |
| `public/data/seoul-dongs.json` | 184 Seoul dong names with gu and centre | curated (repo) | dong of Seoul labels |
| eup / myeon / dong names outside Seoul | not in the repo (only counts per sigungu; about 1,700 bus stops named after a dong office, 18 in Busan) | | not used |

Regional rail (`regional.py`, `build_regional_rail.py`, `data/regional_rail.json`, all ESTIMATED): 21 lines, 371
stations: Busan 1 to 4, Busan Gimhae LRT, Donghae line Busan to Ulsan, Daegu 1 to 3, Daejeon 1, Gwangju 1,
Incheon 1 and 2, KTX and SRT trunk lines (Gyeongbu, Honam, Jeolla, Gyeongjeon, Gangneung, Jungang; main stops
only). Station order is transcribed from the operators' line maps (the repo has no regional station data); 177
positions are measured (median of OSM bus stops named "<station>역" within 900 m of the approximate point, moved
p50 184 m, p90 581 m), the rest approximate. Speeds and waits are ASSUMED by kind (metro 32 km/h, 240 to 300 s
wait; light rail 30 km/h; Donghae line 50 km/h, 600 s; KTX 170 km/h, 1200 s wait, 300 s access per end, 1200 s
transfer). The combined network (674 stations, the 307 Seoul stations first; KTX 서울역, 용산, 수서, 청량리 merge
into the Seoul station) is added to `data/travel_korea.npz` as `rg_*` arrays (5.95 MB total), and a trip takes
the fastest of road, Seoul subway and this network. Rail legs in the path block run along the station chain with
the underground flag ("in a train"; elevated lines and KTX too).

```bash
python3 research/nationsim/build_regional_rail.py         # data/regional_rail.json (--check: compare)
python3 research/nationsim/build_travel.py                # full table incl. rg_* (4 min 43 s with 8 processes, 5.8 GB RSS)
python3 research/nationsim/build_travel.py --add-regional  # only replace the rg_* arrays (seconds, same bytes)
python3 research/nationsim/build_travel.py --no-regional   # the table before, byte for byte
```

Measured (2026-12-11; door to door, uncongested): 노포 to 남포 (Busan line 1) 65 min by metro against 68 by road;
상무 to 문화전당 (Gwangju) 28 against 31; 서면 to 해운대 stays on the road (38 against 47); Seoul City Hall to
Busan station 3 h 35 min (subway, KTX) against 6 h 6 min by road, to Gwangju Songjeong 2 h 56 min, 수서 to
Dong Daegu 2 h 34 min. Of 300k home to work trips with `calib="kosis"`, 0.5 percent of Busan residents and 0.1 to
0.2 percent elsewhere get a faster trip; Seoul trips inside Seoul are unchanged (tested on 60k agents and 40k
random Seoul station pairs). The rebuilt table changed two records of the Seoul demo (a commuter next to KTX
Gwangmyeong now rides the KTX), so `public/nationsim/tiles` was re-baked (hours 9 and 19, +70 bytes). The full
road table and `data/roadpath_korea.npz` rebuild to the same bytes.

Finer regions (`regions.load_korea(detail="metro")`, `run_server.py --detail metro`, `bake_seoul_tiles.py --detail
metro`; off by default): the 26 atlas entries of 부산, 대구, 인천, 광주, 대전 and 울산 become one region per gu or gun
(49, keys "부산/해운대구"), plus the gu of 창원시 and 청주시 without an atlas entry (5, approximate office
coordinates); 187 regions. With `calib="kosis"` every one of these gu gets its own measured residents. With
`detail` set, `talk.agent_info` adds `dong` (Seoul: nearest named dong of the gu), `near_station` (nearest station
of the combined network within 1.5 km) and `label` to `region` and `work_region`, for example "부산 해운대구
해운대역 근처" or "서울 강남구 역삼동"; `minds_bridge` uses the label as the place. Without dong names outside Seoul
there is no "우동"; npc-sim already names regional feed agents by the nearest sigungu of `korea-gov.json`.

Busan demo (`public/nationsim/tiles-busan`, Seomyeon to Haeundae, 14 x 8 km incl. Busan station, Gwangalli and
Centum City):

```bash
python research/nationsim/bake_seoul_tiles.py --area busan --calib kosis --detail metro --ident --paths --travel table
```

The 24 packs total 2.14 MB (gzip 1.62 MB) with 86 to 110 tiles per hour. The largest pack at 19:00 is 0.25 MB.
Of 20,915 paths, 193 include regional rail. There are 3,655 records at 8:00. `tests/test_regional_metro.py` re-bakes hours 8
and 12 byte for byte; `client/test-busan.mjs` decodes every pack in JS like Python and runs the feed on it. The
game always reads `nationsim/tiles`, so to look at Busan without touching `src/`: serve a copy of the site where
`nationsim/tiles` is the Busan directory (or bake with `--out public/nationsim/tiles` locally, do not commit),
open `?nationsim=1` and go to Seomyeon; or start a second feed from the console with
`(await import(new URL('nationsim/nationsim-feed.js', document.baseURI).href)).start({ staticBase: new
URL('nationsim/tiles-busan', document.baseURI).href, pack: true, getPlayerXZ: () => [x, z] })`.

Limits: station order and positions are curated and partly approximate; trains are not scheduled (one assumed
wait per line kind), express trains that skip stops, the Busan to Gimhae and Daegu to Gumi commuter trains,
ITX and Mugunghwa are missing; KTX is used for commutes when it is faster door to door (no fare, no reservation);
road times are uncongested, so the metro wins less often than in reality; dong names exist only for Seoul.

## Known limitations

- By default trips are straight line (detour factor 1.3). With `travel="table"` durations come from the road
  network and the Seoul subway (see "Travel times"); mode choice is the faster of road and subway for everyone (no
  car ownership, no bus). Positions follow roads only with the path block (`--paths`, see "Road paths"; then a
  transit agent is listed in the tile of its route position and subway trips go underground); without it they are
  interpolated on the straight line, and the tile an agent is listed in comes from that line.
- Congestion is a cell level BPR proxy with assumed capacity; no links, no transit crowding.
- Schedules are rule based assumptions (no fit to the Time Use Survey yet); no night shift agents (everyone is
  home at some point every night), no multi day travel, no household coupling.
- By default non Seoul region weights are estimated (sido totals split by building capacity); with
  `calib="kosis"` region totals come from sigungu registration, but sigungu without an atlas entry are lumped into
  the nearest entry of their sido and the gravity decay is fitted on capital region flows only; regions are nearest
  centre catchments, not administrative areas; school points are hashed points in
  residential cells, not real schools; inside a 1 km cell homes and workplaces are uniform (not on buildings).
- Counts at 440 or 900 buildings in a 500 m chunk suggest possible truncation. Of the input chunks,
  770 are at one of these limits. After the geographic filter, 25 cells carry this flag and hold
  0.66 percent of the residents under the default split. Dense areas may still be underrepresented.
- The tile index is rebuilt for each push (a global sort); fine at 10M agents on a GPU, but a per tile
  incremental index would be needed for many concurrent snapshot times.
- One engine process, one GPU; one relay process saturates one CPU core at about 2000 busy clients; no persistence (state is regenerated from seeds plus the clock, which is the point of the
  closed form, but L1 changes such as relationships are out of scope here).
- On the shared development GPU a synced tick is dominated by the sync wait (see the sync probe); the work per
  tick itself is about 0.1 ms. Window refills are not spread over ticks, so they set the p99.

## Calibration

- Done (`load_korea(calib="kosis")`, see "Measured calibration (KOSIS)"): sido and sigungu residents (resident
  registration), age by region (sido 5 year table, sigungu 65+), sido jobs (establishment census), gravity decay
  and capital region pair factors (2020 census commuting).
- Still open: full sigungu age and sex tables and sigungu boundaries (SGIS) to drop the nearest entry mapping
  (`regions.load_region_csv` accepts sigungu counts per region key); NPS workplace to residence sigungu flows or the
  full census commuting table (`regions.load_od_csv()` gives an OD matrix for `population.build(..., od=...)`, which
  overrides `Regions.od`); employment and student rates by region (the establishment census counts jobs at the
  workplace and leaves out farm households, so it is not used for role shares).
- Seoul living population (OA-15439, already used for the Seoul weights): validation of presence by gu and hour.
- Time Use Survey and household travel survey: departure and duration distributions of the archetype table.
- Road speeds (for example TOPIS) for the congestion capacity and the BPR parameters, and for
  `roadgraph.SPEED_KMH` of the travel table.

## Files

| File | What |
|---|---|
| `backend.py` | numpy / torch shim, portable 32 bit hashing |
| `clock.py` | world clock (UTC ms to game day, hour, weekday; optional calendar date) |
| `regions.py` | regions, coordinate frame, capacity split of region totals, CSV calibration hooks, `load_korea(calib=)` |
| `calib.py` | KOSIS calibration (residents, jobs, age by region, fitted commuting OD) and before / after validation |
| `build_kosis.py`, `data/kosis_calib.json` | converter and derived measured inputs (sources, periods, licence note inside) |
| `capacity.py`, `build_capacity.py` | 1 km residential and non residential capacity from repo buildings and land cover |
| `data/capacity_1km.npz` | baked cell table (estimated) |
| `population.py` | synthetic population (homes, workplaces, schools in capacity cells) |
| `archetypes.py` | archetype table, rule brain, optional LLM brain |
| `schedule.py` | day calendar with regional (sido) overrides of weather and events (replace or merge) |
| `calendar_kr.py` | real calendar: Korean public holidays 2026 to 2028, school vacations (estimated), festivals by sido (approximate), daylight; fills a `DaySchedule` |
| `plans.py` | closed form plans, brute force `state_at` (national or per region group tables) |
| `engine.py` | event driven engine |
| `traffic.py` | meso traffic coupling |
| `travel.py` | optional travel time table lookup (road network, Seoul subway, regional rail set), `Engine(travel="table")` |
| `regional.py`, `build_regional_rail.py`, `data/regional_rail.json` | combined rail network (regional metro, light rail, Donghae line, KTX, SRT; curated stations, assumed times) |
| `roadgraph.py`, `build_travel.py` | offline build of the travel time table and the road path graph (scipy) |
| `data/travel_korea.npz` | baked travel time table (estimated speeds; ODbL-1.0 derived data, KOGL Type 1) |
| `roadpath.py` | waypoints along roads for transit records at tile encode time (path block, `--paths`), route positions for tile membership, subway trips underground |
| `_astar.c` | optional compiled A* for `roadpath.py` (built at first use with the system C compiler, Python fallback) |
| `data/roadpath_korea.npz` | baked road node graph for `roadpath.py` (ODbL-1.0 derived data, KOGL Type 1) |
| `tiles.py` | wire format, tile index, encode and decode |
| `server.py`, `run_server.py` | live tile server (engine thread + fan-out), CLI |
| `talk.py` | facts about one agent on request (`{"agent": id}`): region, plan of the day, day context |
| `fanout.py` | client sockets, subscriptions, per client coalescing outbox (server and relay) |
| `relay.py` | fan-out relay, one upstream subscription per tile, tile cache |
| `loadtest.py` | multi process load test (engine, relay, simulated clients) |
| `llm_local.py` | local transformers backend for `LLMArchetypeBrain`, example cache generator |
| `data/llm_archetypes_example.json` | GENERATED example LLM cache (3 contexts x 48 archetypes) |
| `bake_static.py` | static CDN bake |
| `bench.py` | benchmark (`--regional`: 17 sido tables, Busan festival, Gangwon rain) |
| `client/nationsim-feed.js` | reference JS client (decode, lerp, `start()` feed) |
| `client/test-decode.mjs`, `client/fixture-*` | cross language test and fixture |
| `client/test-ident.mjs`, `tests/fixture_ident.py`, `tests/test_ident.py` | identity block, `agent(id)`, npc-sim naming |
| `client/test-path.mjs`, `tests/fixture_path.py`, `tests/test_paths.py` | path block, roads, bridges, determinism |
| `client/test-under.mjs`, `tests/fixture_under.py`, `tests/test_path_tiles.py` | underground block, membership by route position, subway trips, compiled A* = Python, default bytes |
| `client/test-dpath.mjs`, `tests/fixture_dpath.py`, `tests/test_dpath.py` | compact path block: fixture, against the bit4 codec, old readers, recode, real road and subway trips within 1 m, JS = Python on every demo pack |
| `tests/test_path_cache.py` | `RoadPaths.reserve` cache caps, cache size never changes tile bytes |
| `tests/test_oneway.py` | one way streets: a known one way pair, vehicle routes never against the chunk direction, walks undirected, directed A* C = Python, determinism, rebuilds |
| `client/test-two-players.mjs` | step 3: engine + relay subprocesses, two feed clients see the same NPCs |
| `client/test-talk.mjs`, `tests/test_talk.py` | step 4: `{"agent": id}` through the relay, `ask(id)`, `nsTalk(id)` |
| `minds_bridge.py` | step 5: adapter to the mind service (profiles, L1 rounds, L3 answers, per agent overrides in `OverlayEngine`), `run_server.py --minds` |
| `client/test-minds.mjs`, `tests/test_minds.py` | step 5: profile mapping, only the promoted agent changes, demotion, live server with the mind service, npc-sim equal to origin/main with the flags off |
| `tests/test_regional_metro.py`, `client/test-busan.mjs` | regional rail used where faster, Seoul unchanged, gu regions and place labels, default digests, Busan demo re-bake and JS decode |
| `tests/` | pytest suite (`tests/test_kosis.py`: calibration) |
