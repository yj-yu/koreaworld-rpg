# nationsim client feed

Copy of `research/nationsim/client/nationsim-feed.js`, served outside the Vite bundle. The game loads it only when
the URL has `?nationsim=<wss url or 1>` or localStorage `nationsim` is set (see the `[NSIM]` line in `src/main.js`).
Off by default: no request, no work. Design: `docs/research/NATION-SIM-GPU.md`.

`tiles/`: one baked weekday of hourly static tiles for Seoul City Hall to Gangnam, the no server fallback for
`?nationsim=1`: 24 hour packs `nsim_h<hour>.bin` (108 tiles each, 2.2 MB in all) plus `manifest.json`. The feed
fetches one pack per game hour (90 real seconds) and slices the 3x3 tiles around the player from it. Rebuild: `python research/nationsim/bake_seoul_tiles.py` (all of Seoul:
`--area seoul`, written to the gitignored `out/`). With the flag on, `public/npc/npc-sim.js` takes crowd people
from the feed; outside the baked area it falls back to its local population.
