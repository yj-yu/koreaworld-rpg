# nationsim client feed

Copy of `research/nationsim/client/nationsim-feed.js`, served outside the Vite bundle. The game loads it only when
the URL has `?nationsim=<wss url or 1>` or localStorage `nationsim` is set (see the `[NSIM]` line in `src/main.js`).
Off by default: no request, no work. Design: `docs/research/NATION-SIM-GPU.md`.

`tiles/`: one baked weekday of hourly static tiles for Seoul City Hall to Gangnam, the no server fallback for
`?nationsim=1`: 24 hour packs `nsim_h<hour>.bin` (108 tiles each, 3.66 MB in all, gzip 2.8 MB; largest pack
19:00 with 0.46 MB) plus `manifest.json`, baked with every feature: measured calibration, identity block, waypoints
along roads in the compact path block (header flag bit6, `path_codec` in the manifest; `--path-codec raw` gives
the older 6 byte waypoints, 5.45 MB) and the road and subway travel table (subway trips underground). The feed fetches one pack per game
hour (90 real seconds) and slices the 3x3 tiles around the player from it. Rebuild: `python
research/nationsim/bake_seoul_tiles.py --calib kosis --ident --paths --travel table` (about 30 s; without `--paths`
2.2 MB; all of Seoul: `--area seoul`, written to the gitignored `out/`). With the flag on, `public/npc/npc-sim.js` takes crowd people
from the feed; outside the baked area it falls back to its local population.

`tiles-busan/`: the same kind of bake for Busan, Seomyeon to Haeundae (14 x 8 km; 24 hour packs, 2.14 MB, gzip 1.62
MB), with gu level regions and the regional metro, light rail and KTX in the travel table (rail legs flagged
underground): `python research/nationsim/bake_seoul_tiles.py --area busan --calib kosis --detail metro --ident
--paths --travel table` (about 30 s). The game reads `nationsim/tiles` only (no change in `src/`); to view Busan,
serve a copy where `nationsim/tiles` is this directory, or start a feed from the console with `staticBase` set to
`new URL('nationsim/tiles-busan', document.baseURI).href` and `pack: true` (see the nationsim README, "Regional
cities").

Live server (`?nationsim=wss://...`): tiles carry an identity block (home, work or school, age band), so npc-sim
names each agent the same way on every client; `handle.agent(id)` and `__seoulsim.nsAgent(id)` return one agent
for inspecting or talking (only when called). The baked demo tiles carry the identity block too, so offline the
home and work dong come from the baked population as well.

Talking to an NPC (live server only): `handle.ask(id)` sends one `{"agent": id}` request and resolves to the
server's facts about that agent (region names, today's plan, day context; `research/nationsim/talk.py`) or null;
`__seoulsim.nsTalk(id)` turns the answer into a richer crowd person. Both cost nothing until called. Outside Seoul
npc-sim names feed agents by the nearest sigungu centre of `public/data/gov/korea-gov.json` (fetched once, flag on
only) instead of the nearest Seoul dong.
