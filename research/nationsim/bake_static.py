"""Bake hourly static tile snapshots for CDN hosting (no live server needed; the client's graceful fallback).

Writes <out>/nsim_<tx>_<tz>_<hour>.bin for hours 0..23 of one game day plus <out>/manifest.json, or with
layout="pack" (--pack) one file per hour <out>/nsim_h<hour>.bin holding all tiles of that hour (see pack_hour). A client that
cannot reach the WebSocket fetches the file of the current game hour for its 3x3 tiles and lerps the segments
(agents hold at their destination once a segment ends, until the next hour's file).

    python research/nationsim/bake_static.py --agents 1000000 --day 0 --out out/nationsim-static \
        --bbox -20000,-20000,20000,20000
"""
from __future__ import annotations

import argparse
import json
import math
import operator
import struct
import sys
from pathlib import Path

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from nationsim import population, regions, tiles  # noqa: E402
from nationsim.backend import Backend  # noqa: E402
from nationsim.bake_io import staged_tiles  # noqa: E402
from nationsim.engine import Engine  # noqa: E402

DAY = 86400.0

# Hour pack (one file per game hour, so a static deploy holds 24 files instead of tiles x 24):
#   16 byte header: "NSPK", u8 version 1, u8 0, u16 entry size 16, u32 count, u32 hour
#   count entries:  i32 tx, i32 tz, u32 offset (from file start), u32 length   (sorted by tz, tx)
#   then the unchanged per tile NSIM blobs (tiles.py), so the client's decodeTile works on a slice.
PACK_MAGIC, PACK_VERSION, PACK_HEADER, PACK_ENTRY = b"NSPK", 1, 16, 16


def pack_hour(blobs: dict, hour: int) -> bytes:
    """blobs: {"tx_tz": bytes} -> one hour pack."""
    if hour not in range(24):
        raise ValueError("expected an NSPK hour from 0 to 23")
    keys = sorted(blobs, key=lambda k: tuple(int(v) for v in k.split("_"))[::-1])
    off = PACK_HEADER + PACK_ENTRY * len(keys)
    head = [PACK_MAGIC, struct.pack("<BBHII", PACK_VERSION, 0, PACK_ENTRY, len(keys), hour)]
    for k in keys:
        tx, tz = (int(v) for v in k.split("_"))
        head.append(struct.pack("<iiII", tx, tz, off, len(blobs[k])))
        off += len(blobs[k])
    return b"".join(head + [blobs[k] for k in keys])


def unpack_hour(buf: bytes, expected_hour: int | None = None) -> dict:
    """Index an NSPK v1 file. Check the directory and headers before returning any tiles."""
    if len(buf) < PACK_HEADER or buf[:4] != PACK_MAGIC or buf[4] != PACK_VERSION:
        raise ValueError("not an NSPK v1 hour pack")
    size, count, hour = struct.unpack_from("<HII", buf, 6)
    if hour > 23 or (expected_hour is not None and expected_hour != hour):
        raise ValueError("unexpected NSPK hour")
    end = PACK_HEADER + count * size
    if size < PACK_ENTRY or end > len(buf):
        raise ValueError("invalid NSPK index")
    out = {}
    snapshot = None
    for i in range(count):
        tx, tz, off, n = struct.unpack_from("<iiII", buf, PACK_HEADER + i * size)
        key = f"{tx}_{tz}"
        if key in out or off < end or off + n > len(buf):
            raise ValueError(f"invalid NSPK tile entry {key}")
        end = off + n
        blob = bytes(buf[off:end])
        _, _, _, _, x, z, ms, *_ = tiles.read_header(blob)
        if (x, z) != (tx, tz) or ms % 86_400_000 != hour * 3_600_000 or (snapshot is not None and ms != snapshot):
            raise ValueError(f"mismatched NSPK tile {key} at hour {hour}")
        snapshot = ms
        out[key] = blob
    return out


def bake(engine: Engine, out: Path, day: int = 0, hours=range(24), bbox=None, min_count: int = 1,
         agent_scale: float = 1.0, include: str = "visible", tick: float = 60.0, layout: str = "tile",
         ident: bool = False, paths=None, path_tiles: bool | None = None, path_codec: str = "raw", *,
         finalize=None, prune=False) -> dict:
    """engine must start at or before day * 86400. bbox: (x0, z0, x1, z1) meters or None for all tiles.
    layout: "tile" (one file per tile and hour) or "pack" (one file per hour, pack_hour).
    ident: add the identity block (home, primary place, age band) to every tile (tiles.py, about 50 percent more bytes).
    paths: a roadpath.RoadPaths to add the path block (waypoints along roads for transit records, tiles.py bit4).
    path_tiles (default: on with paths): transit agents are listed in the tile of their route position, so tiles
    next to occupied ones are encoded too (written when they hold an agent).
    path_codec (with paths): "raw" (bit4 block, 6 bytes per waypoint) or "delta" (compact bit6 block, tiles.py).
    finalize(manifest, stage) can append metadata before publication. Set prune only for a full replacement."""
    path_tiles = paths is not None if path_tiles is None else bool(path_tiles) and paths is not None
    hours = [operator.index(hour) for hour in hours]
    if layout not in ("pack", "tile") or not hours or any(h not in range(24) for h in hours):
        raise ValueError("expected a pack or tile layout and hours from 0 to 23")
    if hours != sorted(set(hours)) or not math.isfinite(tick) or tick <= 0:
        raise ValueError("expected strictly increasing hours and a positive tick")
    if engine.now > day * DAY + hours[0] * 3600:
        raise ValueError("engine has advanced past the first requested snapshot")
    if bbox is not None and (len(bbox) != 4 or not all(map(math.isfinite, bbox)) or
                             bbox[0] >= bbox[2] or bbox[1] >= bbox[3]):
        raise ValueError("expected finite bounds x0,z0,x1,z1 with positive width and height")
    manifest = {"format": "NSIM", "version": tiles.VERSION, "day": day, "hours": {}, "tile_m": tiles.TILE_M,
                "frame": "meters from SEOUL_ORIGIN (37.5665, 126.978), x east, z south",
                "name": "nsim_h{hour}.bin" if layout == "pack" else "nsim_{tx}_{tz}_{hour}.bin", "layout": layout,
                "estimated": True, "agent_scale": agent_scale, "ident": bool(ident)}
    if paths is not None:
        manifest["paths"] = True
        if path_codec != "raw":
            manifest["path_codec"] = path_codec
    with staged_tiles(out, prune=prune) as stage:
        for h in hours:
            t = day * DAY + h * 3600.0
            if engine.now < t:
                engine.run_until(t, tick)
            index = tiles.TileIndex(engine, t)
            occ = [(tx, tz) for tx, tz, n in index.occupied() if n >= min_count and _inside(tx, tz, bbox)]
            base = set(occ)
            if path_tiles:     # a route position can lie next to the tiles occupied by straight line positions
                occ = sorted({(tx + dx, tz + dz) for tx, tz in occ for dx in (-1, 0, 1) for dz in (-1, 0, 1)
                              if _inside(tx + dx, tz + dz, bbox)})
            if paths is not None and hasattr(paths, "reserve"):   # cache room for one batch (same bytes, fewer rebuilds)
                paths.reserve(min(len(occ), 256), int(getattr(engine, "n", 1_000_000)))
            written, blobs = 0, {}
            for a in range(0, len(occ), 256):
                for key, buf in tiles.encode_tiles(index, occ[a:a + 256], include, agent_scale=agent_scale,
                                                     ident=ident, paths=paths, path_tiles=path_tiles,
                                                     path_codec=path_codec).items():
                    if path_tiles and tiles.parse_key(key) not in base and not any(struct.unpack_from("<6I", buf, 32)):
                        continue
                    if layout == "pack":
                        blobs[key] = buf
                    else:
                        (stage / f"nsim_{key}_{h}.bin").write_bytes(buf)
                    written += 1
            if layout == "pack":
                (stage / f"nsim_h{h}.bin").write_bytes(pack_hour(blobs, h))
            manifest["hours"][str(h)] = written
        if finalize is not None:
            finalize(manifest, stage)
        (stage / "manifest.json").write_bytes(json.dumps(manifest, indent=1, allow_nan=False).encode("utf8"))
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
    ap.add_argument("--pack", action="store_true", help="one file per hour (nsim_h<hour>.bin) instead of per tile")
    ap.add_argument("--ident", action="store_true", help="add the identity block (home, work, age band)")
    ap.add_argument("--paths", action="store_true", help="add the path block (waypoints along roads, roadpath.py)")
    ap.add_argument("--travel", choices=("line", "table"), default="line",
                    help="trip durations: straight line (default) or road and subway table (subway underground)")
    ap.add_argument("--path-codec", choices=tiles.PATH_CODECS, default="delta",
                    help="with --paths: delta (compact block, header flag bit6, default) or raw (bit4 block)")
    a = ap.parse_args()
    if a.agents <= 0:
        ap.error("--agents must be positive")
    bbox = None if a.bbox == "all" else tuple(float(v) for v in a.bbox.split(","))
    pop = population.build(regions.load_korea(), a.agents, a.seed)
    eng = Engine(pop, Backend(a.backend, a.device), t_start=a.day * DAY, travel=a.travel)
    paths = None
    if a.paths:
        from nationsim import roadpath
        paths = roadpath.RoadPaths.load()
        if paths is None:
            raise SystemExit(f"--paths: {roadpath.DEFAULT_PATH} missing (build_travel.py --paths-only)")
    m = bake(eng, Path(a.out), a.day, bbox=bbox, agent_scale=pop.meta["agent_scale"], layout="pack" if a.pack else "tile",
             ident=a.ident, paths=paths, path_codec=a.path_codec)
    print(json.dumps(m["hours"]))


if __name__ == "__main__":
    main()
