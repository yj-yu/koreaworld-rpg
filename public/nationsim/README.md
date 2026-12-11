# nationsim client feed

Copy of `research/nationsim/client/nationsim-feed.js`, served outside the Vite bundle. The game loads it only when
the URL has `?nationsim=<wss url or 1>` or localStorage `nationsim` is set (see the `[NSIM]` line in `src/main.js`).
Off by default: no request, no work. Design: `docs/research/NATION-SIM-GPU.md`.
