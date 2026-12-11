"""Bake the travel time table (ESTIMATED speeds) from road and subway data already in the repo.

    python3 research/nationsim/build_travel.py [--out research/nationsim/data/travel_korea.npz] [--workers 8]
    python3 research/nationsim/build_travel.py --paths-only     # only data/roadpath_korea.npz (road paths, about 2 min)
    python3 research/nationsim/build_travel.py --no-oneway      # ignore one way streets: the files before one way

One way streets (OSM flags of the Seoul chunks) are on by default: directed edges for the road table and the road
path graph (version 2 with edge directions); --no-oneway reproduces the previous files byte for byte.

Needs numpy and scipy (build only; the run time lookup in travel.py needs numpy or torch). Reads public/korea/r_*.bin,
public/chunks/c_*.bin, public/data/tunnel-roads.json, public/data/subway-stations.json and
research/nationsim/data/capacity_1km.npz (see roadgraph.py). Deterministic: the same inputs give the same bytes.
No network access.
"""
from __future__ import annotations

import argparse
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))  # research/ so that "import nationsim" works

from nationsim import roadgraph, roadpath, travel  # noqa: E402

SOURCES = {
    "national_roads": "public/korea/r_*.bin: MOIS road name address map TL_SPRD_MANAGE (KOGL Type 1)",
    "seoul_roads": "public/chunks/c_*.bin, public/data/tunnel-roads.json: OpenStreetMap via Overture (ODbL-1.0)",
    "subway": "public/data/subway-stations.json: OpenStreetMap via Overture (ODbL-1.0), Wikidata (CC0-1.0)",
    "density": "research/nationsim/data/capacity_1km.npz (estimated)"}
LICENSE = "ODbL-1.0 (contains data derived from OpenStreetMap) and KOGL Type 1"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--out", default=str(travel.DEFAULT_PATH))
    ap.add_argument("--workers", type=int, default=8)
    ap.add_argument("--paths", action="store_true", help="also write the road path graph (roadpath.py)")
    ap.add_argument("--paths-only", action="store_true", help="only write the road path graph")
    ap.add_argument("--paths-out", default=str(roadpath.DEFAULT_PATH))
    ap.add_argument("--no-oneway", action="store_true", help="undirected road graph (ignore one way streets)")
    a = ap.parse_args(argv)
    t0 = time.time()
    g = roadgraph.build_graph(oneway=not a.no_oneway)
    if a.paths or a.paths_only:
        p_arrays, p_meta = roadgraph.build_paths(g)
        p_meta["sources"] = SOURCES
        p_meta["license"] = LICENSE
        pout = Path(a.paths_out)
        travel.save_npz(pout, p_arrays, p_meta)
        print(f"[roadpath] -> {pout} ({pout.stat().st_size / 1e6:.2f} MB), {p_meta['nodes']} nodes, "
              f"{p_meta['edges']} edges")
        if a.paths_only:
            return
    tb = roadgraph.build_tables(g, workers=a.workers)
    sub_arrays, sub_meta = roadgraph.build_subway()
    stats = {**g["stats"], **tb.pop("stats")}
    timings = {k: stats.pop(k) for k in ("build_graph_s", "build_tables_s")}   # not in the file (reproducible bytes)
    arrays = {**tb, **sub_arrays}
    meta = {
        "version": travel.VERSION, "estimated": True, "subway": sub_meta, "stats": stats,
        "params": {"k_log_min": roadgraph.K_LOG_MIN, "k_log_max": roadgraph.K_LOG_MAX,
                   "speed_kmh_urban_rural": roadgraph.SPEED_KMH, "urban_density": roadgraph.URBAN_DENS,
                   "snap_m": roadgraph.SNAP_M, "border_m": roadgraph.BORDER_M, "r_local": roadgraph.R_LOCAL,
                   "local_unit_s": roadgraph.LOCAL_UNIT_S, "zones_km": [roadgraph.Z2, roadgraph.Z4, roadgraph.Z16],
                   "windows": [roadgraph.W2, roadgraph.W4], "acc_detour": roadgraph.ACC_DETOUR,
                   **({} if a.no_oneway else {"oneway": True})},
        "sources": SOURCES,
        "license": LICENSE,
    }
    out = Path(a.out)
    travel.save_npz(out, arrays, meta)
    print(f"[travel] -> {out} ({out.stat().st_size / 1e6:.2f} MB) in {time.time() - t0:.1f} s {timings}")
    for k, v in sorted(arrays.items()):
        print(f"  {k:12s} {str(v.dtype):8s} {str(v.shape):18s} {v.nbytes / 1e6:7.2f} MB raw")


if __name__ == "__main__":
    main()
