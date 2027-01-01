"""Run the live NationSim tile server on the UTC world clock.

    python research/nationsim/run_server.py --agents 1000000 --seed 2026 --rate 0.5 --host 127.0.0.1 --port 8765

--rate is the maximum number of pushes per tile per real second (0.5 = one push per tile every 2 s; a tile is
only pushed when its content changed). --port 0 picks a free port. When listening, one line is printed and
flushed: "nationsim listening ws://HOST:PORT agents=N backend=..." (tests and scripts parse the port from it).
--calib kosis builds the population from the measured calibration (calib.py; default none: unchanged).
--detail metro splits the six regional metropolitan cities into their gu (regions.load_korea(detail=); default none).
--minds <url> connects the mind service (research/seoulsim/society/mind-service.mjs) through minds_bridge.py:
L1 promotion near players, L3 memory in {"agent": id} answers, per agent overrides (integration step 5; off by default).
--paths --path-workers N moves the route work of the path block into N worker processes (pathpool.py; same bytes).
SIGTERM or SIGINT shut down cleanly (exit code 0). GPU use goes through tools/gpu-run.sh on the shared machine.
"""
from __future__ import annotations

import argparse
import asyncio
import sys
import time
from pathlib import Path

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from nationsim import population, regions  # noqa: E402
from nationsim.backend import Backend  # noqa: E402
from nationsim.clock import WorldClock  # noqa: E402
from nationsim.engine import Engine  # noqa: E402
from nationsim.fanout import raise_nofile, stop_on_stdin_close  # noqa: E402
from nationsim.server import LiveServer, TileHub  # noqa: E402


def build_args(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--agents", type=int, default=200_000)
    ap.add_argument("--seed", type=int, default=2026)
    ap.add_argument("--rate", type=float, default=0.5, help="max pushes per tile per second")
    ap.add_argument("--tick", type=float, default=0.5, help="real seconds between simulation steps")
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--stop-on-stdin-close", action="store_true", help="stop when a supervising process closes stdin")
    ap.add_argument("--backend", default="auto")
    ap.add_argument("--device", default=None)
    ap.add_argument("--max-records", type=int, default=4096)
    ap.add_argument("--heartbeat", type=float, default=5.0)
    ap.add_argument("--max-clients", type=int, default=10000)
    ap.add_argument("--relay-max-sub", type=int, default=4096,
                    help="tiles a relay peer (loopback only) may subscribe to; 0 disables relay peers")
    ap.add_argument("--send-timeout", type=float, default=10.0)
    ap.add_argument("--calib", choices=("none", "kosis"), default="none",
                    help="kosis: regions calibrated to the measured statistics (calib.py, regions.load_korea(calib=))")
    ap.add_argument("--detail", choices=("none", "metro"), default="none",
                    help="metro: regional metropolitan cities split by gu (regions.load_korea(detail=))")
    ap.add_argument("--synthetic", default="", help="WxH synthetic regions instead of Korea (tests)")
    ap.add_argument("--origin-utc-ms", type=int, default=0,
                    help="world clock origin (UTC ms of game day 0 00:00); default 0 = the shared world clock")
    ap.add_argument("--no-ident", action="store_true",
                    help="omit the per record identity block (home, work, age band; tiles.py flag bit3)")
    ap.add_argument("--llm-cache", default="", help="archetype LLM cache JSON (read only, rule fallback)")
    ap.add_argument("--paths", action="store_true",
                    help="add the path block (waypoints along roads for transit records; tiles.py flag bit4, "
                         "roadpath.py, needs data/roadpath_korea.npz); off by default")
    ap.add_argument("--path-codec", choices=("raw", "delta"), default="raw",
                    help="with --paths: raw (bit4 block, default) or delta (compact block, header flag bit6, about "
                         "half the path bytes; clients need the bit6 decoder, nationsim-feed.js)")
    ap.add_argument("--path-workers", type=int, default=0,
                    help="with --paths: route work in this many worker processes (pathpool.py, same tile bytes; "
                         "at most 8); 0 = in the engine thread (default)")
    ap.add_argument("--minds", default="",
                    help="mind service URL (research/seoulsim/society/mind-service.mjs): L1 promotion near players and "
                         "L3 memory in {\"agent\": id} answers (minds_bridge.py, integration step 5); off by default")
    ap.add_argument("--minds-every", type=float, default=10.0, help="real seconds between L1 promotion rounds")
    ap.add_argument("--minds-l1", type=int, default=64, help="agents promoted per L1 round at most")
    ap.add_argument("--minds-nudge", type=float, default=0.35,
                    help="share of promoted agents whose thought may change their day (ESTIMATED)")
    ap.add_argument("--travel", choices=("line", "table"), default="line",
                    help="trip durations: straight line (default) or the road and subway table (travel.py); with "
                         "--paths and table, subway trips go underground between stations")
    ap.add_argument("--personas", default="",
                    help="load synthetic KO-Personas from Parquet ('10pct', '51m', or directory path)")
    ap.add_argument("--play-calib", default="",
                    help="path to opt-in koop.playdata.v1 JSON/JSONL file or folder for KOSIS-MRP archetype calibration")
    return ap.parse_args(argv)


def make_hub(a) -> TileHub:
    if a.synthetic:
        w, h = (int(v) for v in a.synthetic.lower().split("x"))
        R = regions.synthetic(w, h)
    else:
        det = getattr(a, "detail", "none")
        R = regions.load_korea(calib=None if getattr(a, "calib", "none") == "none" else a.calib,
                               **({} if det == "none" else {"detail": det}))
    if getattr(a, "personas", ""):
        pop = population.load_ko_personas(a.personas, R, n=a.agents if a.agents > 0 else None, seed=a.seed)
    else:
        pop = population.build(R, a.agents, a.seed)
    brain = None
    if a.llm_cache:
        from nationsim.archetypes import LLMArchetypeBrain
        brain = LLMArchetypeBrain(cache_path=a.llm_cache, read_only=True)
    if getattr(a, "play_calib", ""):
        from nationsim.play_calibration import load_play_calibration
        brain = load_play_calibration(a.play_calib, base_brain=brain)
    clock = WorldClock(origin_utc_ms=a.origin_utc_ms)
    eng = Engine(pop, Backend(a.backend, a.device), brain=brain, clock=clock, t_start=clock.now().game_s,
                 travel=getattr(a, "travel", "line"))
    paths = None
    if a.paths:
        from nationsim import roadpath
        if not roadpath.DEFAULT_PATH.exists():
            raise SystemExit(f"--paths: {roadpath.DEFAULT_PATH} missing (build_travel.py --paths-only)")
        nw = min(8, max(0, getattr(a, "path_workers", 0)))
        if nw:
            from nationsim.pathpool import PathPool
            paths = PathPool(nw)
        else:
            paths = roadpath.RoadPaths.load()
        paths.path_codec = getattr(a, "path_codec", "raw")   # read by tiles.encode_tiles (server.py unchanged)
    Hub = TileHub
    if a.minds:
        from nationsim.minds_bridge import MindsTileHub as Hub
    return Hub(eng, clock, push_every=1.0 / max(a.rate, 1e-3), agent_scale=pop.meta["agent_scale"],
                   max_records=a.max_records, ident=not a.no_ident, regions=R, paths=paths)


def main(argv=None):
    a = build_args(argv)
    raise_nofile()
    t0 = time.perf_counter()
    hub = make_hub(a)
    build_s = time.perf_counter() - t0
    kw = dict(tick_real_s=a.tick, heartbeat_s=a.heartbeat, relay_max_sub=a.relay_max_sub,
              send_timeout=a.send_timeout, max_clients=a.max_clients, log=lambda m: print(m, flush=True))
    if a.minds:
        from nationsim.minds_bridge import MindClient, MindsBridge, MindsLiveServer
        bridge = MindsBridge(hub, MindClient(a.minds), every_s=a.minds_every, l1_max=a.minds_l1, nudge=a.minds_nudge)
        srv = MindsLiveServer(hub, bridge, **kw)
    else:
        srv = LiveServer(hub, **kw)

    def ready(port):
        if a.stop_on_stdin_close:
            stop_on_stdin_close(srv.stop)
        print(f"nationsim listening ws://{a.host}:{port} agents={a.agents} backend={hub.engine.B} "
              f"build_s={build_s:.2f}", flush=True)

    try:
        asyncio.run(srv.run(a.host, a.port, ready=ready))
    finally:
        if hasattr(hub.paths, "close"):
            hub.paths.close()
    s = srv.fan.snapshot()
    print(f"nationsim stopped ticks={s['sim_ticks']} errors={s['sim_errors']} delivered={s['delivered']}", flush=True)


if __name__ == "__main__":
    main()
