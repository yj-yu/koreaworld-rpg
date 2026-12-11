"""Bake hourly static tile snapshots for CDN hosting (no live server needed; the client's graceful fallback).

Writes <out>/nsim_<tx>_<tz>_<hour>.bin for hours 0..23 of one game day plus <out>/manifest.json. A client that
cannot reach the WebSocket fetches the file of the current game hour for its 3x3 tiles and lerps the segments
(agents hold at their destination once a segment ends, until the next hour's file).

    python research/nationsim/bake_static.py --agents 1000000 --day 0 --out out/nationsim-static \
        --bbox -20000,-20000,20000,20000
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from nationsim import population, regions, tiles  # noqa: E402
from nationsim.backend import Backend  # noqa: E402
from nationsim.engine import Engine  # noqa: E402

DAY = 86400.0


def bake(engine: Engine, out: Path, day: int = 0, hours=range(24), bbox=None, min_count: int = 1,
         agent_scale: float = 1.0, include: str = "visible", tick: float = 60.0) -> dict:
    """engine must start at or before day * 86400. bbox: (x0, z0, x1, z1) meters or None for all tiles."""
    out.mkdir(parents=True, exist_ok=True)
    manifest = {"format": "NSIM", "version": tiles.VERSION, "day": day, "hours": {}, "tile_m": tiles.TILE_M,
                "frame": "meters from SEOUL_ORIGIN (37.5665, 126.978), x east, z south",
                "name": "nsim_{tx}_{tz}_{hour}.bin", "estimated": True, "agent_scale": agent_scale}
    for h in hours:
        t = day * DAY + h * 3600.0
        if engine.now < t:
            engine.run_until(t, tick)
        index = tiles.TileIndex(engine, t)
        occ = [(tx, tz) for tx, tz, n in index.occupied() if n >= min_count and _inside(tx, tz, bbox)]
        written = 0
        for a in range(0, len(occ), 256):
            for key, buf in tiles.encode_tiles(index, occ[a:a + 256], include, agent_scale=agent_scale).items():
                (out / f"nsim_{key}_{h}.bin").write_bytes(buf)
                written += 1
        manifest["hours"][str(h)] = written
    (out / "manifest.json").write_text(json.dumps(manifest, indent=1), "utf8")
    return manifest


def _inside(tx, tz, bbox) -> bool:
    if bbox is None:
        return True
    x0, z0, x1, z1 = bbox
    return x0 <= tx * tiles.TILE_M < x1 and z0 <= tz * tiles.TILE_M < z1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--agents", type=int, default=200_000)
    ap.add_argument("--seed", type=int, default=2026)
    ap.add_argument("--day", type=int, default=0)
    ap.add_argument("--out", default="out/nationsim-static")
    ap.add_argument("--bbox", default="-20000,-20000,20000,20000", help="x0,z0,x1,z1 meters, or 'all'")
    ap.add_argument("--backend", default="auto")
    ap.add_argument("--device", default=None)
    a = ap.parse_args()
    bbox = None if a.bbox == "all" else tuple(float(v) for v in a.bbox.split(","))
    pop = population.build(regions.load_korea(), a.agents, a.seed)
    eng = Engine(pop, Backend(a.backend, a.device), t_start=a.day * DAY)
    m = bake(eng, Path(a.out), a.day, bbox=bbox, agent_scale=pop.meta["agent_scale"])
    print(json.dumps(m["hours"]))


if __name__ == "__main__":
    main()
