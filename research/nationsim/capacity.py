"""Per cell residential and non residential capacity, nationwide (ESTIMATED).

A cell is a 1 km square of the game frame (meters from SEOUL_ORIGIN, x east, z SOUTH; see regions.py), the same grid
as the nationsim wire tiles: cell (tx, tz) covers x in [tx * 1000, tx * 1000 + 1000), z likewise.

Inputs (all already in the repo, read only):
- public/korea/m_{gx}_{gz}.bin: nationwide building macro tiles (SKRB, deflate-raw, 16 km = 32 x 32 chunks of 500 m;
  layout in src/korea-stream.js readSlot, writer scripts/build-korea-buildings.mjs). Per building: use kind
  (1 apartment, 2 house, 3 commercial or office, 4 civic or education, 6 industrial), height, footprint polygon or
  oriented box. Sources there: V-World building GIS (AL_D164 / AL_D162) plus Overture gap fill. The writer keeps at
  most 440 buildings per 500 m chunk (largest and tallest first), so very dense chunks are truncated; such chunks are
  counted in the output meta. Inside Seoul the m tiles only hold gap fill buildings; the full Seoul building set
  lives in public/chunks and is summarised by public/data/citizens/capacity.bin (see below).
- public/korea/lc_{gx}_{gz}.bin: ESA WorldCover 2021 baked to 40 m (SKLC, deflate-raw; class 0 = built up,
  scripts/build-korea-landcover.py). Gives the built up area per cell, used as a fallback where building data is
  missing and as a land mask.
- public/data/citizens/capacity.bin: Seoul per 500 m chunk residents, jobs, students (SCAP, scripts/
  build-citizen-capacity.mjs; floor area from the full Seoul chunk buildings with archetype kinds, scaled to Seoul
  totals). Divided back by its scales so that its units match the raw nationwide estimate below.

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
import zlib
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np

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
MAX_BLDG_PER_CHUNK = 440  # writer cap (scripts/build-korea-buildings.mjs)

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
F_TRUNCATED = 4    # at least one 500 m chunk hit the 440 building cap of the macro tiles


def _inflate(path: Path) -> bytes:
    return zlib.decompress(path.read_bytes(), -15)


def _poly_area(pts: np.ndarray) -> float:
    x, z = pts[0::2], pts[1::2]
    return 0.5 * abs(float(np.dot(x, np.roll(z, -1)) - np.dot(z, np.roll(x, -1))))


def decode_macro(path: Path, gx: int, gz: int):
    """Decode one SKRB macro tile. Returns (cx, cz, kind, height_m, footprint_m2, truncated, signed) where the first
    five are numpy arrays per building (centroid in game meters); truncated lists the (x, z) centres of chunks at the
    440 building cap and signed the centres of chunks with at least one shop sign (Korean small business registry,
    so only South Korean chunks have signs)."""
    buf = _inflate(path)
    if len(buf) < 4104 or int.from_bytes(buf[:4], "little") != SKRB_MAGIC:
        raise ValueError(f"{path}: not an SKRB macro tile")
    offs = np.frombuffer(buf, "<u4", count=1025, offset=4)
    cxs, czs, kinds, hs, areas, trunc, signed = [], [], [], [], [], [], []
    rd16 = lambda o: buf[o] | (buf[o + 1] << 8)  # noqa: E731
    for sl in range(1024):
        o0, o1 = int(offs[sl]), int(offs[sl + 1])
        if o1 <= o0 + 2:
            continue
        tz = gz * MACRO_CHUNKS + (sl >> 5)
        tx = gx * MACRO_CHUNKS + (sl & 31)
        bx, bz = tx * CHUNK_M - 250.0, tz * CHUNK_M - 250.0  # dequantised coord = base - 250 + q / 64
        o = o0
        nb = rd16(o); o += 2
        if nb >= MAX_BLDG_PER_CHUNK:
            trunc.append((tx * CHUNK_M + 250.0, tz * CHUNK_M + 250.0))
        for _ in range(nb):
            hd = rd16(o); h8 = buf[o + 2]; nv = hd & 15; kd = (hd >> 4) & 7; o += 4
            h = max(3.5, h8 * 0.5) if h8 <= 180 else 90.0 + (h8 - 180) * 5.0
            if nv == 0:
                cx = bx + rd16(o) / 64.0; cz = bz + rd16(o + 2) / 64.0
                a = (2 * buf[o + 4] * 0.25) * (2 * buf[o + 5] * 0.25)
                o += 6
            else:
                q = np.frombuffer(buf, "<u2", count=nv * 2, offset=o).astype(np.float64) / 64.0
                o += nv * 4
                q[0::2] += bx; q[1::2] += bz
                cx = float(q[0::2].mean()); cz = float(q[1::2].mean())
                a = _poly_area(q) if nv >= 3 else 0.0
            cxs.append(cx); czs.append(cz); kinds.append(kd); hs.append(h); areas.append(a)
        if o < o1 and buf[o] > 0:
            signed.append((tx * CHUNK_M + 250.0, tz * CHUNK_M + 250.0))
    return (np.array(cxs), np.array(czs), np.array(kinds, np.uint8), np.array(hs), np.array(areas), trunc, signed)


def building_capacity(kind: np.ndarray, height: np.ndarray, footprint: np.ndarray):
    """Raw (unscaled) residents, jobs and students per building from kind, height and footprint."""
    A = ASSUMPTIONS
    storey = np.full(kind.shape, 3.65)
    for k, s in STOREY_M.items():
        storey[kind == k] = s
    floors = np.clip(np.rint(height / storey), 1, A["max_floors"])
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
    """Built up area and land area (m2) per 1 km cell of one SKLC 16 km tile: dict (tx, tz) -> (built, land)."""
    buf = _inflate(path)
    if int.from_bytes(buf[:4], "little") != SKLC_MAGIC:
        raise ValueError(f"{path}: not an SKLC tile")
    n = buf[4] | (buf[5] << 8); cell = buf[6] | (buf[7] << 8)
    cov = np.frombuffer(buf, np.uint8, count=n * n, offset=8).reshape(n, n)  # [z row, x col]
    per = int(round(CELL_M / cell))
    m = n // per
    c = cov[: m * per, : m * per].reshape(m, per, m, per)
    px = cell * cell
    built = (c == BUILT_CLASS).sum(axis=(1, 3)) * px
    land = ((c != 13) & (c != 255)).sum(axis=(1, 3)) * px
    x0 = gx * MACRO_CHUNKS * CHUNK_M; z0 = gz * MACRO_CHUNKS * CHUNK_M
    tx0, tz0 = int(math.floor(x0 / CELL_M)), int(math.floor(z0 / CELL_M))
    return tx0, tz0, built.astype(np.float64), land.astype(np.float64)


def decode_scap(path: Path):
    """Seoul capacity.bin: arrays tx, tz (500 m chunk index), residents, jobs, students (scaled), and the scales."""
    b = path.read_bytes()
    if int.from_bytes(b[:4], "little") != SCAP_MAGIC:
        raise ValueError(f"{path}: not SCAP")
    n = int.from_bytes(b[8:12], "little")
    rs, js = np.frombuffer(b, "<f4", count=2, offset=12)
    rec = np.frombuffer(b, np.dtype([("tx", "<i2"), ("tz", "<i2"), ("res", "<u4"), ("jobs", "<u4"), ("stu", "<u4"),
                                     ("retail", "<u2"), ("leisure", "<u2")]),
                        count=n, offset=24)
    return rec, float(rs), float(js)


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
        path.parent.mkdir(parents=True, exist_ok=True)
        np.savez_compressed(path, tx=self.tx.astype(np.int16), tz=self.tz.astype(np.int16),
                            res=self.res.astype(np.float32), jobs=self.jobs.astype(np.float32),
                            students=self.students.astype(np.float32), built_m2=self.built_m2.astype(np.float32),
                            flags=self.flags.astype(np.uint8),
                            meta=np.frombuffer(json.dumps(self.meta, ensure_ascii=False).encode("utf8"), np.uint8))


def _key(tx, tz):
    return (np.asarray(tz, np.int64) + 32768) * 65536 + (np.asarray(tx, np.int64) + 32768)


def load(path: Path | str = DEFAULT_PATH) -> CellTable | None:
    """Load the baked cell table, or None when the file is missing (callers then fall back to discs)."""
    path = Path(path)
    if not path.exists():
        return None
    d = np.load(path)
    meta = json.loads(bytes(d["meta"]).decode("utf8"))
    return CellTable(d["tx"].astype(np.int32), d["tz"].astype(np.int32), d["res"].astype(np.float64),
                     d["jobs"].astype(np.float64), d["students"].astype(np.float64), d["built_m2"].astype(np.float64),
                     d["flags"].astype(np.uint8), meta=meta)


def _macro_job(args):
    path, gx, gz = args
    cx, cz, kind, h, a, trunc, signed = decode_macro(Path(path), gx, gz)
    res, jobs, stu, net = building_capacity(kind, h, a)
    tx = np.floor(cx / CELL_M).astype(np.int64); tz = np.floor(cz / CELL_M).astype(np.int64)
    tt = np.array([[math.floor(x / CELL_M), math.floor(z / CELL_M)] for x, z in trunc], np.int64).reshape(-1, 2)
    sg = np.array(signed, np.float64).reshape(-1, 2)
    return tx, tz, res, jobs, stu, net, len(kind), tt, sg


def bake(repo: Path = REPO, workers: int = 8, verbose: bool = True) -> CellTable:
    """Build the nationwide cell table from the repo files (deterministic). See build_capacity.py."""
    atlas = json.loads((repo / "public/data/korea-atlas.json").read_text("utf8"))
    mt, lt = atlas["mTiles"], atlas["lcTiles"]
    macros = sorted({(mt[i], mt[i + 1]) for i in range(0, len(mt), 2)})
    lcs = sorted({(lt[i], lt[i + 1]) for i in range(0, len(lt), 2)})
    jobs_in = [(str(repo / f"public/korea/m_{gx}_{gz}.bin"), gx, gz) for gx, gz in macros
               if (repo / f"public/korea/m_{gx}_{gz}.bin").exists()]
    if workers > 1:
        from concurrent.futures import ProcessPoolExecutor
        with ProcessPoolExecutor(workers) as ex:
            parts = list(ex.map(_macro_job, jobs_in, chunksize=4))
    else:
        parts = [_macro_job(j) for j in jobs_in]
    acc: dict[int, np.ndarray] = {}

    def add(key, col, val):
        u, inv = np.unique(key, return_inverse=True)
        s = np.bincount(inv, weights=val)
        for kk, vv in zip(u.tolist(), s.tolist()):
            row = acc.get(kk)
            if row is None:
                row = acc[kk] = np.zeros(7)
            row[col] += vv

    n_bldg, trunc_keys, signed = 0, [], []
    for tx, tz, res, jobs, stu, net, nb, tt, sg in parts:
        signed.append(sg)
        n_bldg += nb
        if nb:
            k = _key(tx, tz)
            add(k, 0, res); add(k, 1, jobs); add(k, 2, stu); add(k, 3, net)
        if len(tt):
            trunc_keys.extend(_key(tt[:, 0], tt[:, 1]).tolist())
    # Seoul from capacity.bin (500 m chunks -> 1 km cells), in raw units
    rec, rscale, jscale = decode_scap(repo / "public/data/citizens/capacity.bin")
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
    for gx, gz in lcs:
        p = repo / f"public/korea/lc_{gx}_{gz}.bin"
        if not p.exists():
            continue
        tx0, tz0, b, land = decode_landcover(p, gx, gz)
        jj, ii = np.nonzero(land > 0)
        for j, i in zip(jj.tolist(), ii.tolist()):
            kk = int(_key(tx0 + i, tz0 + j))
            built[kk] = built.get(kk, 0.0) + b[j, i]
    A = ASSUMPTIONS
    keys = sorted(set(acc) | set(seoul) | {k for k, v in built.items() if v > 0})
    n = len(keys)
    out = np.zeros((n, 5)); flags = np.zeros(n, np.uint8)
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
        out[i] = (r, j, s, bm, 0)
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
        "truncated_chunks": len(tset), "seoul_cells": int((flags & F_SEOUL).astype(bool).sum()),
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
