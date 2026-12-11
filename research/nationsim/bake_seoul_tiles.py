"""Bake one typical weekday of hourly static tiles for the game (?nationsim=1 with no server).

    python research/nationsim/bake_seoul_tiles.py               # demo: Seoul City Hall to Gangnam -> public/nationsim/tiles
    python research/nationsim/bake_seoul_tiles.py --area seoul  # all of Seoul -> out/nationsim-seoul-tiles (gitignored)
    python research/nationsim/bake_seoul_tiles.py --per-tile    # old layout: one file per tile and hour
    python research/nationsim/bake_seoul_tiles.py --calib kosis --out out/nationsim-kosis  # measured calibration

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
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--area", choices=sorted(AREAS), default="demo")
    ap.add_argument("--agents", type=int, default=1_000_000)
    ap.add_argument("--seed", type=int, default=2026)
    ap.add_argument("--out", default=None)
    ap.add_argument("--per-tile", action="store_true", help="old layout nsim_<tx>_<tz>_<hour>.bin")
    ap.add_argument("--ident", action="store_true", help="identity block (home, work, age band) per record, +50%% bytes")
    ap.add_argument("--calib", choices=("none", "kosis"), default="none",
                    help="kosis: calibrate regions to the measured statistics (research/nationsim/calib.py)")
    a = ap.parse_args()
    bbox, out = AREAS[a.area]
    out = Path(a.out) if a.out else out
    if out.exists():  # both layouts
        for f in out.glob("nsim_*.bin"):
            f.unlink()
    calib = None if a.calib == "none" else a.calib
    pop = population.build(regions.load_korea(calib=calib), a.agents, a.seed)
    eng = Engine(pop, Backend("numpy"), t_start=0 * DAY)
    m = bake(eng, out, 0, bbox=bbox, agent_scale=pop.meta["agent_scale"], layout="tile" if a.per_tile else "pack",
             ident=a.ident)
    files = list(out.glob("nsim_*.bin"))
    total = sum(f.stat().st_size for f in files)
    m.update(area=a.area, bbox=bbox, agents=a.agents, seed=a.seed, weekday="mon", files=len(files), bytes=total)
    if calib:
        m["calib"] = calib
    (out / "manifest.json").write_text(json.dumps(m, indent=1), "utf8")
    print(json.dumps({"out": str(out), "files": len(files), "bytes": total}))


if __name__ == "__main__":
    main()
