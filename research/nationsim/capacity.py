"""Per cell residential and non residential capacity, nationwide (ESTIMATED).

A cell is a 1 km square of the game frame (meters from SEOUL_ORIGIN, x east, z SOUTH; see regions.py), the same grid
as the nationsim wire tiles: cell (tx, tz) covers x in [tx * 1000, tx * 1000 + 1000), z likewise.

Inputs (all already in the repo, read only):
- public/korea/m_{gx}_{gz}.bin: nationwide building macro tiles (SKRB, deflate-raw, 16 km = 32 x 32 chunks of 500 m;
  layout in src/korea-stream.js readSlot, writer scripts/build-korea-buildings.mjs). Per building: use kind
  (1 apartment, 2 house, 3 commercial or office, 4 civic or education, 6 industrial), height, footprint polygon or
  oriented box. Sources there: V-World building GIS (AL_D164 / AL_D162) plus Overture gap fill. The original writer
  caps a 500 m chunk at 440 buildings. patch-korea-buildings-overture.mjs fills gaps up to 900. Counts equal to
  either cap suggest possible truncation. Inside Seoul the m tiles hold gap fills. The full Seoul building set
  lives in public/chunks and is summarised by public/data/citizens/capacity.bin (see below).
- public/korea/lc_{gx}_{gz}.bin: ESA WorldCover 2021 baked to 40 m (SKLC, deflate-raw; class 0 = built up,
  scripts/build-korea-landcover.py). Gives the built up area per cell, used as a fallback where building data is
  missing and as a land mask.
- public/data/citizens/capacity.bin: Seoul per 500 m chunk residents, jobs, students (SCAP, scripts/
  build-citizen-capacity.mjs; floor area from the full Seoul chunk buildings with archetype kinds, scaled to Seoul
  totals). Remove the city-wide scales, retaining the relative residential adjustment by district.

Method (same unit rates as scripts/build-citizen-capacity.mjs ASSUMPTIONS, so Seoul and the rest agree):
floor area = footprint x floors, floors = round(height / storey height of the kind) clamped to 1..80;
net = 0.8 x floor area; residential capacity (people) = net / 32 m2 for kinds 1 and 2; jobs = net / 25 m2 for
kind 3, net / 50 m2 for kind 6; kind 4 is split half education (students = net / 12 m2, staff = students / 15) and
half public jobs (net / 30 m2). Cells with built up land cover but no buildings get a low density fallback
(20 percent coverage, 1.5 floors, 70 percent residential). All of this is an ESTIMATE of capacity, not a count of
people: population.py only uses it as relative weights inside fixed regional totals.

Bake: python research/nationsim/build_capacity.py (writes research/nationsim/data/capacity_1km.npz).
"""
from __future__ import annotations

import json
import math
import struct
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np

from .bake_io import inflate, read_macro, save_npz, tile_jobs

REPO = Path(__file__).resolve().parents[2]
DATA = Path(__file__).resolve().parent / "data"
DEFAULT_PATH = DATA / "capacity_1km.npz"
CELL_M = 1000.0
CHUNK_M = 500.0
MACRO_CHUNKS = 32
SKRB_MAGIC = 0x42524B53
SKLC_MAGIC = 0x434C4B53
SCAP_MAGIC = 0x50414353
BUILT_CLASS = 0  # game cover id for WorldCover 50 built up

# Unit rates, mirrored from scripts/build-citizen-capacity.mjs (ASSUMED, not measured).
ASSUMPTIONS = {
    "net_ratio": 0.8, "m2_per_resident": 32.0, "m2_per_job_commercial": 25.0, "m2_per_job_industrial": 50.0,
    "m2_per_job_public": 30.0, "m2_per_student": 12.0, "students_per_staff": 15.0, "max_floors": 80,
    "civic_education_share": 0.5,
    # fallback for built up land cover without buildings
    "fallback_coverage": 0.2, "fallback_floors": 1.5, "fallback_res_share": 0.7,
}
# storey height by kind, from scripts/build-korea-buildings.mjs resolveHeight (the writer derived heights this way)
STOREY_M = {1: 2.95, 2: 3.05, 3: 3.65, 4: 3.65, 5: 3.65, 6: 4.8, 7: 3.65}
BUILDING_LIMITS = (440, 900)  # build-korea-buildings.mjs and patch-korea-buildings-overture.mjs

# The macro tiles (Overture gap fill) and the land cover also cover North Korea and Japan (Tsushima, Kyushu, western
# Honshu). Cells there are dropped. Approximate exclusion shapes (lon, lat), drawn from general geography with about
# 2 km tolerance (the DMZ is 4 km wide and empty); ESTIMATED, not an official boundary. Check: shop sign chunks
# (South Korean registry) inside these shapes are counted in the bake meta and should be about zero.
NORTH_KOREA_LONLAT = [  # south edge follows the NLL islands, the Han estuary and the MDL, then closes north
    (124.30, 38.03), (124.95, 38.03), (125.00, 37.83), (125.60, 37.76), (125.85, 37.76), (126.15, 37.84),
    (126.35, 37.85), (126.62, 37.85), (126.72, 37.97), (126.85, 38.05), (126.95, 38.14), (127.05, 38.20),
    (127.12, 38.29), (127.20, 38.33), (127.45, 38.33), (127.60, 38.28), (127.75, 38.25), (127.95, 38.27),
    (128.12, 38.32), (128.25, 38.33), (128.28, 38.60), (128.36, 38.64), (129.00, 38.64), (129.00, 39.50),
    (124.30, 39.50)]
JAPAN_BOXES = [  # lon0, lat0, lon1, lat1
    (129.62, 30.0, 140.0, 36.0),    # Kyushu, Honshu (Korean east coast stays west of 129.6 below 36 N)
    (129.00, 30.0, 140.0, 34.75),   # Tsushima, Iki
    (127.50, 30.0, 140.0, 34.00),   # Goto islands and the rest south of the Korean south coast, east of Jeju
]


def in_polygon(x: np.ndarray, y: np.ndarray, poly) -> np.ndarray:
    """Even odd rule point in polygon, vectorized over points."""
    x, y = np.asarray(x, np.float64), np.asarray(y, np.float64)
    inside = np.zeros(x.shape, bool)
    n = len(poly)
    for i in range(n):
        x1, y1 = poly[i]; x2, y2 = poly[(i + 1) % n]
        cond = (y1 > y) != (y2 > y)
        xi = x1 + (y - y1) * (x2 - x1) / ((y2 - y1) or 1e-300)
        inside ^= cond & (x < xi)
    return inside


def foreign_mask(x: np.ndarray, z: np.ndarray) -> np.ndarray:
    """True where a game frame point lies in North Korea or Japan (approximate shapes above)."""
    from .regions import to_latlon
    lat, lon = to_latlon(x, z)
    m = in_polygon(lon, lat, NORTH_KOREA_LONLAT)
    for lo0, la0, lo1, la1 in JAPAN_BOXES:
        m |= (lon >= lo0) & (lon < lo1) & (lat >= la0) & (lat < la1)
    return m


# flags per cell
F_SEOUL = 1        # cell holds at least 2 Seoul capacity.bin chunks (Seoul values used)
F_FALLBACK = 2     # residential / job capacity from land cover fallback (no buildings)
F_TRUNCATED = 4    # possible truncation, a 500 m chunk is at one of the two writer limits


# SKRB uses a 4 byte header followed by a 6 byte box or 3..15 pairs of uint16 coordinates.
_BOX = struct.Struct("<HBBHHBB")
_POLYS = [struct.Struct(f"<{2 * n}H") for n in range(16)]


def decode_macro(path: Path, gx: int, gz: int):
    """Return building centres, kinds, heights and areas, plus at-limit and signed chunk centres."""
    buf, offs = read_macro(path, SKRB_MAGIC)
    cxs, czs, kinds, hs, areas, trunc, signed = [], [], [], [], [], [], []
    for sl, (o, end) in enumerate(zip(offs, offs[1:])):
        if o == end:
            continue
        if end > len(buf) or end & 1 or end < o + 3:
            raise ValueError(f"{path}: invalid SKRB slot {sl} bounds")
        tz = gz * MACRO_CHUNKS + (sl >> 5)
        tx = gx * MACRO_CHUNKS + (sl & 31)
        bx, bz = tx * CHUNK_M - 250.0, tz * CHUNK_M - 250.0
        nb = buf[o] | (buf[o + 1] << 8)
        o += 2
        if nb in BUILDING_LIMITS:
            trunc.append((bx + CHUNK_M, bz + CHUNK_M))
        for _ in range(nb):
            if o + _BOX.size >= end:
                raise ValueError(f"{path}: incomplete SKRB building in slot {sl}")
            hd, h8, _, qx, qz, w, d = _BOX.unpack_from(buf, o)
            nv = hd & 15
            if nv == 0:
                cx, cz = bx + qx / 64.0, bz + qz / 64.0
                a = w * d * 0.25
                o += _BOX.size
            else:
                o += 4
                if nv < 3 or o + nv * 4 >= end:
                    raise ValueError(f"{path}: invalid SKRB polygon in slot {sl}")
                q = _POLYS[nv].unpack_from(buf, o)
                o += nv * 4
                # Use local integer units for the shoelace sum. Absolute coordinates can lose
                # precision for small footprints far from Seoul.
                cx = bx + sum(q[::2]) / (64 * nv)
                cz = bz + sum(q[1::2]) / (64 * nv)
                twice = 0
                for i in range(0, len(q), 2):
                    twice += q[i - 2] * q[i + 1] - q[i - 1] * q[i]
                a = abs(twice) / (2 * 64**2)
            cxs.append(cx)
            czs.append(cz)
            kinds.append((hd >> 4) & 7)
            hs.append(max(3.5, h8 * 0.5) if h8 <= 180 else 90.0 + (h8 - 180) * 5.0)
            areas.append(a)
        count = buf[o]
        o += 1
        if count:
            signed.append((bx + CHUNK_M, bz + CHUNK_M))
        for _ in range(count):
            if o + 6 > end:
                raise ValueError(f"{path}: incomplete SKRB sign in slot {sl}")
            o += 6 + buf[o + 5]
        if o > end or end - o > 1 or (o < end and buf[o] != 0):
            raise ValueError(f"{path}: invalid SKRB slot {sl} length")
    return (np.array(cxs), np.array(czs), np.array(kinds, np.uint8), np.array(hs), np.array(areas), trunc, signed)


def building_capacity(kind: np.ndarray, height: np.ndarray, footprint: np.ndarray):
    """Raw (unscaled) residents, jobs and students per building from kind, height and footprint."""
    A = ASSUMPTIONS
    storey = np.full(kind.shape, 3.65)
    for k, s in STOREY_M.items():
        storey[kind == k] = s
    # Heights are positive. Match Math.round in build-citizen-capacity.mjs at half storeys.
    floors = np.clip(np.floor(height / storey + 0.5), 1, A["max_floors"])
    net = footprint * floors * A["net_ratio"]
    res = np.where((kind == 1) | (kind == 2), net / A["m2_per_resident"], 0.0)
    edu = A["civic_education_share"]
    stu = np.where(kind == 4, net * edu / A["m2_per_student"], 0.0)
    jobs = np.select([kind == 3, kind == 6, kind == 4, kind == 7],
                     [net / A["m2_per_job_commercial"], net / A["m2_per_job_industrial"],
                      stu / A["students_per_staff"] + net * (1 - edu) / A["m2_per_job_public"],
                      net / A["m2_per_job_public"]], 0.0)
    return res, jobs, stu, net


def decode_landcover(path: Path, gx: int, gz: int):
    """Built up area and land area (m2) per 1 km cell of one SKLC 16 km tile: (tx0, tz0, built, land)."""
    buf = inflate(path)
    if len(buf) < 8 or int.from_bytes(buf[:4], "little") != SKLC_MAGIC:
        raise ValueError(f"{path}: not an SKLC tile")
    n, cell = struct.unpack_from("<HH", buf, 4)
    # Coastal tiles have a trailing one-bit sea mask. Capacity needs only the cover classes.
    if (n, cell) != (400, 40) or len(buf) not in (8 + n * n, 8 + n * n + n * n // 8):
        raise ValueError(f"{path}: invalid SKLC dimensions or payload size")
    cov = np.frombuffer(buf, np.uint8, count=n * n, offset=8).reshape(n, n)
    per = int(CELL_M / cell)
    m = n // per
    c = cov.reshape(m, per, m, per)
    px = cell * cell
    built = (c == BUILT_CLASS).sum(axis=(1, 3)) * px
    land = ((c != 13) & (c != 255)).sum(axis=(1, 3)) * px
    x0 = gx * MACRO_CHUNKS * CHUNK_M; z0 = gz * MACRO_CHUNKS * CHUNK_M
    tx0, tz0 = int(math.floor(x0 / CELL_M)), int(math.floor(z0 / CELL_M))
    return tx0, tz0, built.astype(np.float64), land.astype(np.float64)


def decode_scap(path: Path):
    """Seoul capacity.bin: arrays tx, tz (500 m chunk index), residents, jobs, students (scaled), and the scales."""
    b = path.read_bytes()
    if len(b) < 24 or int.from_bytes(b[:4], "little") != SCAP_MAGIC:
        raise ValueError(f"{path}: not SCAP")
    version, flags, n, rs, js = struct.unpack_from("<HHIff", b, 4)
    if version != 1 or flags != 1:
        raise ValueError(f"{path}: expected estimated SCAP v1")
    if not all(math.isfinite(v) and v > 0 for v in (rs, js)):
        raise ValueError(f"{path}: invalid SCAP scales")
    dtype = np.dtype([("tx", "<i2"), ("tz", "<i2"), ("res", "<u4"), ("jobs", "<u4"), ("stu", "<u4"),
                      ("retail", "<u2"), ("leisure", "<u2")])
    if not n or len(b) != 24 + n * dtype.itemsize:
        raise ValueError(f"{path}: invalid SCAP record count")
    rec = np.frombuffer(b, dtype, count=n, offset=24)
    if np.unique(_key(rec["tx"], rec["tz"])).size != n:
        raise ValueError(f"{path}: duplicate SCAP chunks")
    return rec, rs, js


@dataclass
class CellTable:
    """Cells with any capacity, sorted by (tz, tx). Capacities are raw estimated people units (see module doc)."""
    tx: np.ndarray            # int32 cell index (1 km)
    tz: np.ndarray
    res: np.ndarray           # float64 residential capacity (people, estimated)
    jobs: np.ndarray          # float64 non residential capacity (jobs, estimated)
    students: np.ndarray      # float64 school places (estimated)
    built_m2: np.ndarray      # float64 built up land cover area
    flags: np.ndarray         # uint8, F_* bits
    cell_m: float = CELL_M
    meta: dict = field(default_factory=dict)
    region: np.ndarray | None = None   # int32 region id per cell, set by assign_regions

    def __len__(self) -> int:
        return int(self.tx.shape[0])

    @property
    def x0(self) -> np.ndarray:
        return self.tx * self.cell_m

    @property
    def z0(self) -> np.ndarray:
        return self.tz * self.cell_m

    @property
    def cx(self) -> np.ndarray:
        return (self.tx + 0.5) * self.cell_m

    @property
    def cz(self) -> np.ndarray:
        return (self.tz + 0.5) * self.cell_m

    def lookup(self, tx: np.ndarray, tz: np.ndarray) -> np.ndarray:
        """Index of cells (tx, tz) in the table, -1 where absent. Vectorized (sorted keys + searchsorted)."""
        key = _key(np.asarray(tx), np.asarray(tz))
        k = _key(self.tx, self.tz)
        order = np.argsort(k, kind="stable")
        ks = k[order]
        i = np.clip(np.searchsorted(ks, key), 0, len(ks) - 1)
        return np.where(ks[i] == key, order[i], -1)

    def save(self, path: Path = DEFAULT_PATH) -> None:
        arrays = {"tx": self.tx.astype(np.int16), "tz": self.tz.astype(np.int16),
                  "res": self.res.astype(np.float32), "jobs": self.jobs.astype(np.float32),
                  "students": self.students.astype(np.float32), "built_m2": self.built_m2.astype(np.float32),
                  "flags": self.flags.astype(np.uint8)}
        save_npz(path, arrays, self.meta)


def _key(tx, tz):
    return (np.asarray(tz, np.int64) + 32768) * 65536 + (np.asarray(tx, np.int64) + 32768)


def load(path: Path | str = DEFAULT_PATH) -> CellTable | None:
    """Load the baked cell table, or None when the file is missing (callers then fall back to discs)."""
    path = Path(path)
    if not path.exists():
        return None
    with np.load(path, allow_pickle=False) as d:
        meta = json.loads(bytes(d["meta"]).decode("utf8"))
        return CellTable(d["tx"].astype(np.int32), d["tz"].astype(np.int32), d["res"].astype(np.float64),
                         d["jobs"].astype(np.float64), d["students"].astype(np.float64), d["built_m2"].astype(np.float64),
                         d["flags"].astype(np.uint8), meta=meta)


def _macro_job(args):
    cx, cz, kind, h, a, trunc, signed = decode_macro(*args)
    res, jobs, stu, _ = building_capacity(kind, h, a)
    # Only send per-cell sums to the parent. Share the same group index across all three estimates.
    keys, inv = np.unique(_key(np.floor(cx / CELL_M), np.floor(cz / CELL_M)), return_inverse=True)
    sums = np.column_stack([np.bincount(inv, weights=v) for v in (res, jobs, stu)])
    tt = np.array([[math.floor(x / CELL_M), math.floor(z / CELL_M)] for x, z in trunc], np.int64).reshape(-1, 2)
    sg = np.array(signed, np.float64).reshape(-1, 2)
    return keys, sums, len(kind), _key(tt[:, 0], tt[:, 1]), sg


def bake(repo: Path = REPO, workers: int = 8, verbose: bool = True) -> CellTable:
    """Build the nationwide cell table from the repo files (deterministic). See build_capacity.py."""
    atlas = json.loads((repo / "public/data/korea-atlas.json").read_text("utf8"))
    jobs_in = tile_jobs(repo, atlas["mTiles"], "m")
    lcs = tile_jobs(repo, atlas["lcTiles"], "lc")
    rec, rscale, jscale = decode_scap(repo / "public/data/citizens/capacity.bin")
    if workers > 1:
        from concurrent.futures import ProcessPoolExecutor
        with ProcessPoolExecutor(workers) as ex:
            parts = list(ex.map(_macro_job, jobs_in, chunksize=4))
    else:
        parts = [_macro_job(j) for j in jobs_in]
    acc: dict[int, np.ndarray] = {}
    n_bldg, trunc_keys, signed = 0, [], []
    for keys, sums, nb, tt, sg in parts:
        signed.append(sg)
        n_bldg += nb
        for key, row in zip(keys.tolist(), sums):
            if key in acc:
                acc[key] += row
            else:
                acc[key] = row
        trunc_keys.extend(tt.tolist())
    # Seoul from capacity.bin (500 m chunks -> 1 km cells), in raw units
    stx = np.floor(rec["tx"] * CHUNK_M / CELL_M).astype(np.int64)
    stz = np.floor(rec["tz"] * CHUNK_M / CELL_M).astype(np.int64)
    sk = _key(stx, stz)
    su, sinv, scnt = np.unique(sk, return_inverse=True, return_counts=True)
    s_res = np.bincount(sinv, weights=rec["res"] / rscale)
    s_job = np.bincount(sinv, weights=rec["jobs"] / jscale)
    s_stu = np.bincount(sinv, weights=rec["stu"].astype(np.float64))
    seoul = {kk: (s_res[i], s_job[i], s_stu[i], int(scnt[i])) for i, kk in enumerate(su.tolist())}
    # land cover
    built = {}
    for job in lcs:
        tx0, tz0, b, land = decode_landcover(*job)
        jj, ii = np.nonzero(land > 0)
        for j, i in zip(jj.tolist(), ii.tolist()):
            kk = int(_key(tx0 + i, tz0 + j))
            built[kk] = built.get(kk, 0.0) + b[j, i]
    A = ASSUMPTIONS
    keys = sorted(set(acc) | set(seoul) | {k for k, v in built.items() if v > 0})
    n = len(keys)
    out = np.zeros((n, 4)); flags = np.zeros(n, np.uint8)
    tset = set(trunc_keys)
    for i, kk in enumerate(keys):
        row = acc.get(kk)
        r, j, s = (row[0], row[1], row[2]) if row is not None else (0.0, 0.0, 0.0)
        if kk in seoul:
            sr, sj, ss, nch = seoul[kk]
            r += sr; j += sj; s += ss  # m tiles hold only gap fill buildings inside Seoul: add, no double count
            if nch >= 2:
                flags[i] |= F_SEOUL
        bm = built.get(kk, 0.0)
        if r + j <= 0 and bm > 0:
            net = bm * A["fallback_coverage"] * A["fallback_floors"] * A["net_ratio"]
            r = net * A["fallback_res_share"] / A["m2_per_resident"]
            j = net * (1 - A["fallback_res_share"]) / A["m2_per_job_commercial"]
            flags[i] |= F_FALLBACK
        if kk in tset:
            flags[i] |= F_TRUNCATED
        out[i] = (r, j, s, bm)
    karr = np.array(keys, np.int64)
    tz = (karr // 65536 - 32768).astype(np.int32); tx = (karr % 65536 - 32768).astype(np.int32)
    foreign = foreign_mask((tx + 0.5) * CELL_M, (tz + 0.5) * CELL_M) & ~(flags & F_SEOUL).astype(bool)
    sg = np.concatenate(signed)
    signed_foreign = int(foreign_mask(sg[:, 0], sg[:, 1]).sum())
    dropped = {"cells": int(foreign.sum()), "res": float(out[foreign, 0].sum()), "jobs": float(out[foreign, 1].sum()),
               "signed_chunks_inside_mask": signed_foreign, "signed_chunks": int(len(sg))}
    keep = ~foreign
    tx, tz, out, flags = tx[keep], tz[keep], out[keep], flags[keep]
    meta = {
        "estimated": True, "cell_m": CELL_M, "assumptions": ASSUMPTIONS, "storey_m": STOREY_M,
        "sources": ["public/korea/m_*.bin (V-World building GIS + Overture, via scripts/build-korea-buildings.mjs)",
                    "public/korea/lc_*.bin (ESA WorldCover 2021, CC BY 4.0, via scripts/build-korea-landcover.py)",
                    "public/data/citizens/capacity.bin (Seoul, scripts/build-citizen-capacity.mjs)"],
        "macro_tiles": len(jobs_in), "landcover_tiles": len(lcs), "buildings": int(n_bldg),
        "truncated_chunks": len(trunc_keys), "building_limits": list(BUILDING_LIMITS),
        "seoul_cells": int((flags & F_SEOUL).astype(bool).sum()),
        "truncated_cells": int((flags & F_TRUNCATED).astype(bool).sum()),
        "fallback_cells": int((flags & F_FALLBACK).astype(bool).sum()), "foreign_dropped": dropped,
        "seoul_scap_scales": [rscale, jscale],
        "raw_totals": {"res": float(out[:, 0].sum()), "jobs": float(out[:, 1].sum()), "students": float(out[:, 2].sum())},
    }
    if verbose:
        print(json.dumps({k: v for k, v in meta.items() if k not in ("assumptions", "storey_m", "sources")}))
    return CellTable(tx, tz, out[:, 0], out[:, 1], out[:, 2], out[:, 3], flags, meta=meta)


def assign_regions(cells: CellTable, rx: np.ndarray, rz: np.ndarray, seoul_mask: np.ndarray) -> np.ndarray:
    """Region id per cell: nearest region centre (Voronoi on centres). Seoul cells (F_SEOUL) may only go to Seoul
    regions (seoul_mask True) and other cells only to non Seoul regions. Chunked to cap memory."""
    is_seoul = (cells.flags & F_SEOUL).astype(bool)
    out = np.empty(len(cells), np.int32)
    cx, cz = cells.cx, cells.cz
    big = 1e30
    for s in range(0, len(cells), 20000):
        sl = slice(s, s + 20000)
        d2 = (cx[sl, None] - rx[None, :]) ** 2 + (cz[sl, None] - rz[None, :]) ** 2
        bad = is_seoul[sl, None] != seoul_mask[None, :]
        d2 = np.where(bad, big, d2)
        out[sl] = np.argmin(d2, axis=1)
    return out
