"""Bake one typical weekday of hourly static tiles for the game (?nationsim=1 with no server).

    python research/nationsim/bake_seoul_tiles.py               # demo: Seoul City Hall to Gangnam -> public/nationsim/tiles
    python research/nationsim/bake_seoul_tiles.py --area seoul  # all of Seoul -> out/nationsim-seoul-tiles (gitignored)
    python research/nationsim/bake_seoul_tiles.py --per-tile    # old layout: one file per tile and hour
    python research/nationsim/bake_seoul_tiles.py --calib kosis --out out/nationsim-kosis  # measured calibration
    python research/nationsim/bake_seoul_tiles.py --area busan --calib kosis --detail metro --ident --paths --travel table
                                                                # Busan Seomyeon to Haeundae -> public/nationsim/tiles-busan

Default layout: one hour pack per game hour, nsim_h<hour>.bin (bake_static.pack_hour), 24 files plus manifest.json,
which the client fetches with start({ pack: true }) (src/main.js does).

Population: national synthetic population (1M agents, seed 2026), numpy backend, game day 0 = Monday (clock.py
default origin), hours 0..23, visible agents only (transit, shop, leisure). Deterministic: the same command writes
the same bytes. Sizes (measured 2026-12-11): demo 108 tiles x 24 h, packed 24 files, 2.2 MB (per tile: 2,592 files);
Seoul 1,104 tiles per hour, 12.9 MB (per tile: 26,512 files). Seoul goes to out/ and is meant for a CDN bucket;
point the client at it with a different staticBase.
--calib kosis builds the population from regions.load_korea(calib="kosis") (measured sido and sigungu residents, age
by region, commuting fitted gravity; see calib.py); the manifest then records "calib". Without the flag the output is
unchanged.
--paths adds the path block (waypoints along roads, roadpath.py; transit agents listed in the tile of their route
position) and --travel table the road and subway trip durations (subway trips underground); both off by default.
--path-codec delta (default) writes the waypoints in the compact path block (tiles.py header flag bit6), raw the
6 byte waypoints of the bit4 block (the previous demo, byte for byte).
--detail metro builds the regions with the six regional metropolitan cities split by gu (regions.load_korea(detail=
"metro")); the manifest then records "detail". --area busan bakes Seomyeon to Haeundae (the busiest regional city)
into public/nationsim/tiles-busan; the game reads nationsim/tiles, so serve that directory at nationsim/tiles (or
start the feed with staticBase pointing at it, see the README "Regional cities").
The committed demo is baked with every feature (measured 2026-12-11 with one-way streets, 35 s):
    python research/nationsim/bake_seoul_tiles.py --calib kosis --ident --paths --travel table
3.66 MB in 24 packs (gzip 2.83 MB; 19:00 0.46 MB, 8:00 0.44 MB, 0:00 to 5:00 under 9 KB each; with --path-codec
raw 5.45 MB, gzip 4.07 MB) against 2.21 MB with --calib kosis --ident --travel table alone; 68,209 records, 38,567
of them with waypoints (13.5 per path), 468 with an underground stretch.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "research"))

from nationsim import population, regions  # noqa: E402
from nationsim.backend import Backend  # noqa: E402
from nationsim.bake_static import bake, DAY  # noqa: E402
from nationsim.engine import Engine  # noqa: E402

# x0, z0, x1, z1 in meters from SEOUL_ORIGIN (City Hall), x east, z south
AREAS = {
    # City Hall (0, 0) to Gangnam station (about 4.4 km east, 7.6 km south) with a 2 km margin
    "demo": ((-2000, -2000, 7000, 10000), ROOT / "public" / "nationsim" / "tiles"),
    # Seoul bounding box (lon 126.76 to 127.18, lat 37.42 to 37.70)
    "seoul": ((-20000, -15000, 18000, 17000), ROOT / "out" / "nationsim-seoul-tiles"),
    # Busan: Seomyeon (35.158 N, 129.060 E; x 183.7 km, z 267.2 km) to Haeundae (35.163 N, 129.159 E; x 192.4 km)
    # with a 2 to 3 km margin (Busan station, Gwangalli and Centum City inside)
    "busan": ((181000, 263000, 195000, 271000), ROOT / "public" / "nationsim" / "tiles-busan"),
}


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--area", choices=sorted(AREAS), default="demo")
    ap.add_argument("--agents", type=int, default=1_000_000)
    ap.add_argument("--seed", type=int, default=2026)
    ap.add_argument("--out", default=None)
    ap.add_argument("--per-tile", action="store_true", help="old layout nsim_<tx>_<tz>_<hour>.bin")
    ap.add_argument("--ident", action="store_true", help="identity block (home, work, age band) per record, +50%% bytes")
    ap.add_argument("--calib", choices=("none", "kosis"), default="none",
                    help="kosis: calibrate regions to the measured statistics (research/nationsim/calib.py)")
    ap.add_argument("--detail", choices=("none", "metro"), default="none",
                    help="metro: regional metropolitan cities split by gu (regions.load_korea(detail='metro'))")
    ap.add_argument("--paths", action="store_true", help="add the path block (waypoints along roads, roadpath.py)")
    ap.add_argument("--travel", choices=("line", "table"), default="line",
                    help="trip durations: straight line (default) or road and subway table (subway underground)")
    ap.add_argument("--path-codec", choices=("raw", "delta"), default="delta",
                    help="with --paths: delta (compact block, header flag bit6, default) or raw (bit4 block)")
    a = ap.parse_args(argv)
    if a.agents <= 0:
        ap.error("--agents must be positive")
    bbox, out = AREAS[a.area]
    out = Path(a.out) if a.out else out
    calib = None if a.calib == "none" else a.calib
    detail = None if a.detail == "none" else a.detail
    pop = population.build(regions.load_korea(calib=calib, **({"detail": detail} if detail else {})), a.agents, a.seed)
    eng = Engine(pop, Backend("numpy"), t_start=0 * DAY, travel=a.travel)
    paths = None
    if a.paths:
        from nationsim import roadpath
        paths = roadpath.RoadPaths.load()
        if paths is None:
            raise SystemExit(f"--paths: {roadpath.DEFAULT_PATH} missing (build_travel.py --paths-only)")

    def describe(m, stage):
        files = list(stage.glob("nsim_*.bin"))
        total = sum(f.stat().st_size for f in files)
        m.update(area=a.area, bbox=bbox, agents=a.agents, seed=a.seed, weekday="mon", files=len(files), bytes=total)
        if calib:
            m["calib"] = calib
        if detail:
            m["detail"] = detail
        if a.travel != "line":
            m["travel"] = a.travel

    m = bake(eng, out, 0, bbox=bbox, agent_scale=pop.meta["agent_scale"], layout="tile" if a.per_tile else "pack",
             ident=a.ident, paths=paths, path_codec=a.path_codec, finalize=describe, prune=True)
    print(json.dumps({"out": str(out), "files": m["files"], "bytes": m["bytes"]}))


if __name__ == "__main__":
    main()
