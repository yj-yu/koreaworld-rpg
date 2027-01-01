"""Benchmark: population build, one full game day (event driven, 60 game second ticks), memory, tile encoding.

    tools/gpu-run.sh <gpu python> research/nationsim/bench.py --sizes 100000,1000000,5000000
    python research/nationsim/bench.py --backend numpy --sizes 100000          # CPU fallback

Keeps VRAM under --vram-cap-gb (torch per process memory fraction) and runs sizes one after another.
"""
from __future__ import annotations

import argparse
import gc
import json
import platform
import resource
import sys
import time
from pathlib import Path

import numpy as np

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from nationsim import population, regions, tiles  # noqa: E402
from nationsim.backend import Backend, torch  # noqa: E402
from nationsim.engine import Engine  # noqa: E402
from nationsim.schedule import DaySchedule  # noqa: E402
from nationsim.traffic import Traffic  # noqa: E402


def pct(a, p):
    return float(np.percentile(np.asarray(a) * 1000.0, p)) if len(a) else 0.0


def tile_bench(eng, center=(0, 0), reps=10, agent_scale=1.0):
    keys = tiles.neighborhood(*center)
    t_idx, t_enc, size, recs = [], [], 0, 0
    for _ in range(reps):
        t0 = time.perf_counter()
        idx = tiles.TileIndex(eng)
        eng.B.synchronize()
        t1 = time.perf_counter()
        enc = tiles.encode_tiles(idx, keys, agent_scale=agent_scale)
        t2 = time.perf_counter()
        t_idx.append(t1 - t0)
        t_enc.append(t2 - t1)
        size = sum(len(b) for b in enc.values())
        recs = sum((len(b) - tiles.HEADER.size) // tiles.REC.itemsize for b in enc.values())
    d = [tiles.decode_tile(b)["density"] for b in enc.values()]
    return {"index_ms_p50": pct(t_idx, 50), "encode_3x3_ms_p50": pct(t_enc, 50), "bytes_3x3": size,
            "records_3x3": recs, "agents_in_3x3": int(np.sum(d)),
            "encode_tiles_per_s": 9.0 / max(np.median(t_enc), 1e-9)}


def regional_schedule(R):
    """Per sido tables (17 groups) with a Busan festival and rain in Gangwon on day 0 (bench --regional)."""
    s = DaySchedule.for_regions(R)
    s.set_region(0, "부산", event="festival", event_name="Busan International Fireworks Festival")
    s.set_region(0, "강원", weather="rain")
    return s


def run(n, B, tick, congestion, seed=2026, init_chunk=250_000, regional=False, travel=None):
    res = {"agents": n, "backend": repr(B), "tick_s": tick, "congestion": congestion, "regional": regional,
           "travel": travel or "line"}
    if B.is_cuda:
        torch.cuda.empty_cache()
        torch.cuda.reset_peak_memory_stats()
    R = regions.load_korea()
    t0 = time.perf_counter()
    pop = population.build(R, n, seed)
    res["build_s"] = time.perf_counter() - t0
    t0 = time.perf_counter()
    tr = Traffic(B, agent_scale=pop.meta["agent_scale"]) if congestion else None
    sched = regional_schedule(R) if regional else None
    eng = Engine(pop, B, t_start=0.0, traffic=tr, init_chunk=init_chunk, schedule=sched,
                 travel=travel)
    res["region_groups"] = eng.G
    B.synchronize()
    res["compile_s"] = eng.compile_s   # torch.compile of make_plan (CUDA), not in init_s
    res["init_s"] = time.perf_counter() - t0 - eng.compile_s
    res["bytes_per_agent"] = eng.state_bytes_per_agent
    tile = {}
    tile_s = [0.0]

    def on_tick(e):
        t0 = time.perf_counter()
        if abs(e.now - 8.5 * 3600) < 1e-6:
            tile["morning_8h30"] = tile_bench(e, agent_scale=pop.meta["agent_scale"])
        if abs(e.now - 12 * 3600) < 1e-6:
            tile["noon"] = tile_bench(e, agent_scale=pop.meta["agent_scale"])
        tile_s[0] += time.perf_counter() - t0

    # day 0: device synchronised after every tick (honest per tick latency); tile benches excluded from the wall
    t0 = time.perf_counter()
    lat = eng.run_until(86400.0, tick, on_tick)
    wall = time.perf_counter() - t0 - tile_s[0]
    ev0 = eng.stats["events"]
    # day 1: throughput mode, no per tick sync (what a server that only reads state when it pushes would see)
    t0 = time.perf_counter()
    lat1 = eng.run_until(2 * 86400.0, tick, sync=False)
    B.synchronize()
    wall1 = time.perf_counter() - t0
    res.update({
        "day_wall_s": wall, "day1_nosync_wall_s": wall1, "ticks": len(lat), "events": ev0,
        "events_per_agent_day": ev0 / n,
        "tick_ms_p50": pct(lat, 50), "tick_ms_p99": pct(lat, 99), "tick_ms_max": pct(lat, 100),
        "day1_host_tick_ms_p50": pct(lat1, 50),
        "realtime_factor": (86400.0 * 25e-3) / max(wall, 1e-9),  # game day = 2160 real s
        "tiles": tile,
    })
    if B.is_cuda:
        res["peak_vram_mb"] = torch.cuda.max_memory_allocated() / 2**20
    res["peak_host_rss_mb"] = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024
    del eng, pop
    gc.collect()
    return res


def sync_probe(B, reps=200):
    """Median round trip of a tiny kernel plus host sync (shows GPU sharing: about 10 to 30 us on an idle card)."""
    if not B.is_cuda:
        return None
    x = torch.zeros(1024, device=B.device)
    t = []
    for _ in range(reps):
        t0 = time.perf_counter()
        (x + 1).sum().item()
        t.append(time.perf_counter() - t0)
    return float(np.median(t) * 1e6)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--sizes", default="100000,1000000")
    ap.add_argument("--backend", default="auto")
    ap.add_argument("--device", default=None)
    ap.add_argument("--tick", type=float, default=60.0)
    ap.add_argument("--congestion", action="store_true")
    ap.add_argument("--regional", action="store_true", help="per sido day tables (Busan festival, Gangwon rain)")
    ap.add_argument("--travel", default="line", choices=["line", "table"], help="trip time model (travel.py)")
    ap.add_argument("--vram-cap-gb", type=float, default=8.0)
    ap.add_argument("--out", default=None)
    a = ap.parse_args()
    B = Backend(a.backend, a.device)
    if B.is_cuda:
        total = torch.cuda.get_device_properties(0).total_memory
        torch.cuda.set_per_process_memory_fraction(min(1.0, a.vram_cap_gb * 2**30 / total))
    meta = {"date": time.strftime("%Y-%m-%d", time.gmtime()), "python": platform.python_version(),
            "torch": getattr(torch, "__version__", None), "numpy": np.__version__,
            "gpu": torch.cuda.get_device_name(0) if B.is_cuda else None, "cpu_count": __import__("os").cpu_count()}
    meta["sync_roundtrip_us_p50"] = sync_probe(B)
    out = {"meta": meta, "runs": []}
    for n in (int(s) for s in a.sizes.split(",")):
        r = run(n, B, a.tick, a.congestion, regional=a.regional, travel=a.travel)
        out["runs"].append(r)
        print(json.dumps(r), flush=True)
    if a.out:
        Path(a.out).parent.mkdir(parents=True, exist_ok=True)
        Path(a.out).write_text(json.dumps(out, indent=1), "utf8")


if __name__ == "__main__":
    main()
