"""Synthetic nationwide population (seeded, reproducible).

Every agent gets: home (x, z), primary place (work or school; = home for retirees and homemakers), region id,
age band, role and archetype id. Placement when the regions carry capacity cells (regions.load_korea() with
research/nationsim/data/capacity_1km.npz, see capacity.py):
- homes: region drawn by resident weight, then a 1 km cell of that region drawn by residential capacity, then a
  uniform point inside the cell (so every home lies in a cell with residential capacity > 0);
- workplaces: destination region drawn by a gravity model P(b | a) ~ jobs_b * exp(-d_ab / decay) with a hard
  distance cap (own region always allowed; jobs_b = non residential capacity of the region), or by an explicit OD
  matrix (regions.load_od_csv); then a cell of that region drawn by non residential capacity, uniform inside it;
  70 percent of self employed work within 1.5 km of home;
- schools: children (0-9) go to the school point of their home cell; students (10-19, and the student share of
  20-24) to the school point of the 2 x 2 km block around home: the block cell with the most school places
  (education floor area), else the most residential capacity. A school point is a fixed, hashed spot within 300 m
  of the cell centre, so everyone in the same catchment shares it. A stand in for real school locations.
Without cells (synthetic regions or no capacity file) the old placement is used: homes and workplaces uniform in a
disc of the region's placement radius, schools snapped to a 2 km (children 800 m) grid near home.

Age, role and variant shares below are ESTIMATED approximations; the output carries estimated = True.
regions.load_korea(calib="kosis") (calib.py) sets measured age shares per region (Regions.age_w, used instead of
AGE_W) and a fitted commuting OD (Regions.od, used instead of gravity()); roles per age band stay ROLE_BY_AGE.
Further calibration hooks:
- KOSIS census, sigungu population by age and sex -> regions.load_region_csv;
- NPS (national pension) workplace-residence sigungu flows or the census commuting table -> regions.load_od_csv;
- Seoul living population (OA-15439, already used for Seoul resident/job weights) for validation by hour.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from types import SimpleNamespace

import numpy as np

from .archetypes import N_VARIANTS, VARIANT_MIX, WORKER, STUDENT, CHILD, RETIREE, HOMEMAKER, SELF_EMPLOYED
from .regions import Regions

AGE_BANDS = ("0-9", "10-14", "15-19", "20-24", "25-29", "30-34", "35-39", "40-44", "45-49", "50-54", "55-59",
             "60-64", "65-69", "70+")
AGE_W = np.array([7, 4.5, 4.5, 5.5, 6.5, 6.5, 6.5, 7.5, 8, 8.5, 8, 8, 6.5, 12.5]) / 100.0  # ESTIMATED
# role shares per age band: worker, student, child, retiree, homemaker, self employed (ESTIMATED)
_R = {
    0: [0, 0, 1, 0, 0, 0], 1: [0, 1, 0, 0, 0, 0], 2: [0.08, 0.92, 0, 0, 0, 0], 3: [0.45, 0.45, 0, 0, 0.05, 0.05],
    4: [0.75, 0.05, 0, 0, 0.13, 0.07], 5: [0.75, 0.05, 0, 0, 0.13, 0.07],
    **{b: [0.66, 0, 0, 0, 0.18, 0.16] for b in range(6, 10)},
    10: [0.5, 0, 0, 0.1, 0.2, 0.2], 11: [0.5, 0, 0, 0.1, 0.2, 0.2],
    12: [0.25, 0, 0, 0.55, 0.08, 0.12], 13: [0.07, 0, 0, 0.85, 0.03, 0.05],
}
ROLE_BY_AGE = np.array([_R[b] for b in range(len(AGE_BANDS))], np.float64)


@dataclass
class Population:
    seed: int
    home_x: np.ndarray   # float32 meters (frame: see regions.py)
    home_z: np.ndarray
    work_x: np.ndarray
    work_z: np.ndarray
    region: np.ndarray   # int16
    age: np.ndarray      # uint8 age band
    role: np.ndarray     # uint8
    arch: np.ndarray     # uint8 archetype id
    estimated: bool = True
    meta: dict = field(default_factory=dict)
    lunch: tuple | None = field(default=None, repr=False)  # one optional table, independent of population size

    @property
    def n(self) -> int:
        return int(self.home_x.shape[0])

    STATIC_FIELDS = ("home_x", "home_z", "work_x", "work_z", "region", "age", "role", "arch")

    @property
    def bytes_per_agent(self) -> int:
        return sum(getattr(self, f).dtype.itemsize for f in self.STATIC_FIELDS)

    def to(self, B) -> SimpleNamespace:
        """Static arrays on backend B (same attribute names)."""
        ns = SimpleNamespace(seed=self.seed, n=self.n, estimated=self.estimated)
        if self.lunch is not None:
            from .meeting_places import on
            ns.lunch = on(B, self.lunch)
        for f in self.STATIC_FIELDS:
            setattr(ns, f, B.asarray(getattr(self, f)))
        return ns


def _cdf_pick(w: np.ndarray, u: np.ndarray) -> np.ndarray:
    c = np.cumsum(w, dtype=np.float64)
    return np.minimum(np.searchsorted(c / c[-1], u, side="right"), len(w) - 1)


def _rows_pick(m: np.ndarray, rows: np.ndarray, u: np.ndarray) -> np.ndarray:
    """Pick a column per row from row weight matrix m (R x C, e.g. the R x R OD weights or R x 14 age shares):
    vectorized conditional sampling."""
    R, C = m.shape
    c = np.cumsum(m, axis=1)
    c = c / np.maximum(c[:, -1:], 1e-300)
    flat = (c + np.arange(R)[:, None]).ravel()
    col = np.searchsorted(flat, rows + u, side="right") - rows * C
    return np.clip(col, 0, C - 1)


def gravity(regions: Regions, decay_m: float = 15000.0, cap_m: float = 60000.0) -> np.ndarray:
    dx = regions.x[:, None] - regions.x[None, :]
    dz = regions.z[:, None] - regions.z[None, :]
    d = np.hypot(dx, dz)
    w = regions.jobs[None, :] * np.exp(-d / decay_m)
    w[d > cap_m] = 0.0
    np.fill_diagonal(w, np.maximum(np.diag(w), regions.jobs * 1e-9))
    return w


class _GroupedPicker:
    """Vectorized weighted choice of an item within a group (cells within a region): one global cumulative sum over
    items sorted by group, a per group base and total, and a single searchsorted for all draws."""

    def __init__(self, weights: np.ndarray, group: np.ndarray, n_groups: int):
        w = np.maximum(np.asarray(weights, np.float64), 0.0)
        self.order = np.argsort(group, kind="stable")
        ws, gs = w[self.order], np.asarray(group)[self.order]
        self.cum = np.cumsum(ws)
        start = np.searchsorted(gs, np.arange(n_groups), side="left")
        end = np.searchsorted(gs, np.arange(n_groups), side="right")
        base = np.where(start > 0, self.cum[np.maximum(start - 1, 0)], 0.0)
        self.base = base
        self.total = np.where(end > start, self.cum[np.maximum(end - 1, 0)] - base, 0.0)
        pos_idx = np.where(ws > 0, np.arange(len(ws)), -1)
        last = np.maximum.accumulate(pos_idx) if len(ws) else pos_idx
        self.first = start
        self.last = np.where(end > start, last[np.maximum(end - 1, 0)], -1)
        self.ok = (self.total > 0) & (self.last >= start)

    def pick(self, g: np.ndarray, u: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        """Item index (original order) for groups g with uniforms u; valid is False where the group is empty."""
        valid = self.ok[g]
        v = self.base[g] + u * self.total[g]
        k = np.searchsorted(self.cum, v, side="right")
        k = np.clip(k, self.first[g], np.maximum(self.last[g], self.first[g]))
        k = np.clip(k, 0, max(len(self.cum) - 1, 0))
        return self.order[k] if len(self.order) else k, valid


def _hash01(key: np.ndarray, salt: int) -> np.ndarray:
    """Deterministic uniform [0, 1) from an int64 key (splitmix style finaliser, numpy wraparound)."""
    with np.errstate(over="ignore"):
        h = (np.asarray(key, np.uint64) + np.uint64(salt)) * np.uint64(0x9E3779B97F4A7C15)
        h ^= h >> np.uint64(31)
        h *= np.uint64(0xBF58476D1CE4E5B9)
        h ^= h >> np.uint64(29)
    return (h >> np.uint64(11)).astype(np.float64) / float(1 << 53)


class CellPlacement:
    """Precomputed per cell lookups for population.build (homes, jobs, schools). Built once per Regions."""

    SCHOOL_SPREAD_M = 300.0

    def __init__(self, regions: Regions):
        c = regions.cells
        R = len(regions)
        self.cells = c
        self.x0, self.z0 = c.x0.astype(np.float64), c.z0.astype(np.float64)
        self.home = _GroupedPicker(c.res, c.region, R)
        self.work = _GroupedPicker(c.jobs, c.region, R)
        n = len(c)
        key = (c.tz.astype(np.int64) + 32768) * 65536 + (c.tx.astype(np.int64) + 32768)
        sp = self.SCHOOL_SPREAD_M
        self.school_x = c.cx + (_hash01(key, 11) * 2 - 1) * sp
        self.school_z = c.cz + (_hash01(key, 23) * 2 - 1) * sp
        # 2 x 2 km block: the cell with most school places, else most residential capacity
        bkey = np.floor_divide(c.tz, 2).astype(np.int64) * 65536 + np.floor_divide(c.tx, 2).astype(np.int64)
        score = c.students + 1e-6 * c.res
        order = np.lexsort((-score, bkey))  # by block, best first
        bs = bkey[order]
        head = np.r_[True, bs[1:] != bs[:-1]] if n else np.zeros(0, bool)
        best_of_run = order[head]
        run_id = np.cumsum(head) - 1
        self.block_school = np.empty(n, np.int64)
        self.block_school[order] = best_of_run[run_id]


def _disc(rng, n, radius):
    r = radius * np.sqrt(rng.random(n))
    a = rng.random(n) * 2 * np.pi
    return r * np.cos(a), r * np.sin(a)


def build(regions: Regions, n: int, seed: int = 2026, od: np.ndarray | None = None, decay_m: float = 15000.0,
          cap_m: float = 60000.0, chunk: int = 2_000_000, use_cells: bool = True) -> Population:
    """Build n agents. Deterministic for (regions, n, seed, od, use_cells). Processes in chunks to cap host memory.
    use_cells=False forces the disc placement even when regions.cells is set. Calibrated regions (calib.py) carry
    regions.od (used when od is None) and regions.age_w (age band drawn from the home region's row, same number of
    random draws, so uncalibrated regions give the same bytes as before)."""
    rng = np.random.default_rng(seed)
    if od is None and getattr(regions, "od", None) is not None:
        od = regions.od
    od_w = od if od is not None else gravity(regions, decay_m, cap_m)
    age_w = getattr(regions, "age_w", None)
    cp = CellPlacement(regions) if (use_cells and regions.cells is not None) else None
    out = {k: [] for k in Population.STATIC_FIELDS}
    role_cdf = np.cumsum(ROLE_BY_AGE, axis=1)
    cell_m = cp.cells.cell_m if cp is not None else 1000.0
    for s in range(0, n, chunk):
        m = min(chunk, n - s)
        reg = _cdf_pick(regions.residents, rng.random(m))
        if cp is None:  # same draw order as before cells existed (synthetic regions stay byte identical)
            jx, jz = _disc(rng, m, regions.radius[reg])
            hx, hz = regions.x[reg] + jx, regions.z[reg] + jz
        age = _cdf_pick(AGE_W, rng.random(m)) if age_w is None else _rows_pick(age_w, reg, rng.random(m))
        role = np.minimum((rng.random(m)[:, None] > role_cdf[age] / role_cdf[age, -1:]).sum(1), 5)
        variant = _cdf_pick(VARIANT_MIX, rng.random(m))
        wreg = _rows_pick(od_w, reg, rng.random(m))
        if cp is None:
            wjx, wjz = _disc(rng, m, regions.radius[wreg])
            wx, wz = regions.x[wreg] + wjx, regions.z[wreg] + wjz
        else:
            u = rng.random((6, m))
            hc, hok = cp.home.pick(reg, u[0])
            wc, wok = cp.work.pick(wreg, u[3])
            hx, hz = cp.x0[hc] + u[1] * cell_m, cp.z0[hc] + u[2] * cell_m
            wx, wz = cp.x0[wc] + u[4] * cell_m, cp.z0[wc] + u[5] * cell_m
            for ok_, r_, ax, az in ((hok, reg, hx, hz), (wok, wreg, wx, wz)):
                bad = np.flatnonzero(~ok_)
                if len(bad):  # region without capacity cells: disc fallback (seeded by the chunk, not the stream)
                    brng = np.random.default_rng([seed, s, int(r_ is wreg)])
                    dx, dz = _disc(brng, len(bad), regions.radius[r_[bad]])
                    ax[bad] = regions.x[r_[bad]] + dx
                    az[bad] = regions.z[r_[bad]] + dz
        local = (role == SELF_EMPLOYED) & (rng.random(m) < 0.7)
        lx, lz = _disc(rng, m, np.full(m, 1500.0))
        wx, wz = np.where(local, hx + lx, wx), np.where(local, hz + lz, wz)
        ux, uz = rng.random(m) * 2 - 1, rng.random(m) * 2 - 1
        for r_, jit, grid in ((STUDENT, 1500.0, 2000.0), (CHILD, 500.0, 800.0)):
            sel = role == r_
            gx_, gz_ = (np.floor((hx + ux * jit) / grid) + 0.5) * grid, (np.floor((hz + uz * jit) / grid) + 0.5) * grid
            if cp is not None:
                sc = cp.block_school[hc] if r_ == STUDENT else hc
                gx_ = np.where(hok, cp.school_x[sc], gx_)
                gz_ = np.where(hok, cp.school_z[sc], gz_)
            wx, wz = np.where(sel, gx_, wx), np.where(sel, gz_, wz)
        stay = (role == RETIREE) | (role == HOMEMAKER)
        wx, wz = np.where(stay, hx, wx), np.where(stay, hz, wz)
        out["home_x"].append(hx.astype(np.float32)); out["home_z"].append(hz.astype(np.float32))
        out["work_x"].append(wx.astype(np.float32)); out["work_z"].append(wz.astype(np.float32))
        out["region"].append(reg.astype(np.int16)); out["age"].append(age.astype(np.uint8))
        out["role"].append(role.astype(np.uint8)); out["arch"].append((role * N_VARIANTS + variant).astype(np.uint8))
    arrays = {k: np.concatenate(v) for k, v in out.items()}
    people = float(regions.residents.sum())
    meta = {"regions": len(regions), "people_represented": people, "agent_scale": people / max(n, 1),
            "estimated_regions": int(regions.estimated.sum()), "roles": np.bincount(arrays["role"], minlength=6).tolist(),
            "worker_role_id": WORKER, "placement": "cells" if cp is not None else "discs"}
    if cp is not None:
        meta["cells"] = len(cp.cells)
    if "calib" in regions.meta:
        meta["calib"] = regions.meta["calib"]["name"]
    return Population(seed=seed, estimated=True, meta=meta, **arrays)


_AGE_CUTS = np.array([10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70], dtype=np.int16)


def resolve_ko_personas_dir(spec: str) -> "Path":
    """Resolve '10pct', '51m', or an explicit path to a KO-Personas Parquet directory."""
    from pathlib import Path
    from .regions import REPO

    if spec in ("10pct", "ko-personas-10pct"):
        p = REPO / "data/ko-personas-10pct"
    elif spec in ("51m", "full", "ko-personas-51m"):
        p = REPO / "data/ko-personas-51m"
    else:
        p = Path(spec)
    if not (p / "core_demographics.parquet").exists():
        raise FileNotFoundError(f"KO-Personas dataset not found at {p}")
    return p


def _persona_batches(path, cols, ids, total):
    """Yield only requested rows, ordered by physical id across arbitrary row groups."""
    import pyarrow as pa
    import pyarrow.parquet as pq

    names = ["agent_id", *cols]
    with pq.ParquetFile(path) as file:
        if file.metadata.num_rows != total:
            raise ValueError(f"{path.name}: expected {total} rows, found {file.metadata.num_rows}")
        missing = set(names).difference(file.schema_arrow.names)
        if missing:
            raise ValueError(f"{path.name}: missing columns {sorted(missing)}")

        if not pa.types.is_integer(file.schema_arrow.field("agent_id").type):
            raise ValueError(f"{path.name}: expected integer agent_id")
        start = out = 0
        for group in range(file.num_row_groups):
            stop = start + file.metadata.row_group(group).num_rows
            if ids[out] < stop:
                for batch in file.iter_batches(batch_size=262_144, columns=names, row_groups=[group]):
                    end = start + batch.num_rows
                    limit = int(ids.searchsorted(end))
                    if limit > out:
                        selected = ids[out:limit]
                        if len(selected) != batch.num_rows:
                            batch = batch.take(selected - start)
                        for col in names:
                            if col not in ("work_lat", "work_lon") and batch.column(col).null_count:
                                raise ValueError(f"{path.name}: null {col} in rows [{start}, {end})")
                        if not np.array_equal(batch.column("agent_id").to_numpy(), selected):
                            raise ValueError(f"{path.name}: agent_id mismatch in rows [{start}, {end})")
                        values = {c: batch.column(c).to_numpy(zero_copy_only=False) for c in cols}
                        yield slice(out, limit), values
                        out = limit
                        if out == len(ids):
                            return
                        if ids[out] >= stop:
                            break
                    start = end
            start = stop
        raise ValueError(f"{path.name}: missing agent_id {ids[out]}")


def _persona_inputs(directory, ids, total):
    modules = [
        ("core_demographics.parquet", ["age", "lfp_status", "ksco7_id"]),
        ("spatial_kinship_od.parquet", ["home_lon", "home_lat", "work_lon", "work_lat"]),
        ("psyche_behavior.parquet", ["lifestyle_archetype"]),
    ]
    streams = [_persona_batches(directory / file, cols, ids, total) for file, cols in modules]
    # Sparse samples can decode the three independent files concurrently.
    # Each worker retains only its selected rows. Stream large results serially.
    if len(ids) <= 250_000 and len(ids) * 20 < total:
        from concurrent.futures import ThreadPoolExecutor
        with ThreadPoolExecutor(max_workers=len(streams)) as pool:
            return list(pool.map(list, streams))
    return streams


def _region_lookup(regions, size):
    """Build a bounded nearest-region lookup with the same tie order as np.argmin."""
    rx = np.asarray(regions.x, dtype=np.float64)
    rz = np.asarray(regions.z, dtype=np.float64)
    if not 0 < len(rx) <= 32768 or not (np.isfinite(rx).all() and np.isfinite(rz).all()):
        raise ValueError("expected finite region centres with int16 indices")

    def direct(x, z):
        result = np.empty(x.size, dtype=np.int16)
        step = max(1, 1_000_000 // len(rx))
        for lo in range(0, x.size, step):
            sl = slice(lo, lo + step)
            d2 = (x[sl, None] - rx) ** 2 + (z[sl, None] - rz) ** 2
            result[sl] = np.argmin(d2, axis=1)
        return result

    # A grid pays off when many agents share the same neighbourhood. Include
    # nearby coastal homes. More distant points still use the direct comparison.
    side = 2048  # metres, power of two so cell edges stay exact
    x0, z0 = int(rx.min() // side) - 16, int(rz.min() // side) - 16
    nx, nz = int(rx.max() // side) - x0 + 17, int(rz.max() // side) - z0 + 17
    cells = nx * nz
    if size < 250_000 or cells > 250_000 or cells * len(rx) > 25_000_000:
        return direct

    # For each axis compute the nearest and farthest possible distance from a
    # region centre to a cell. Only discard a centre when its lower bound is
    # strictly larger than another centre's upper bound in the same cell.
    def bounds(start, length, centres):
        lo = (start + np.arange(length))[:, None] * side
        hi = lo + side
        return (np.maximum(0, np.maximum(lo - centres, centres - hi)) ** 2,
                np.maximum((lo - centres) ** 2, (hi - centres) ** 2))

    x_min, x_max = bounds(x0, nx, rx)
    z_min, z_max = bounds(z0, nz, rz)
    counts = np.empty(cells, dtype=np.int32)
    groups = []
    step = max(1, 500_000 // len(rx))
    for start in range(0, cells, step):
        tile = np.arange(start, min(start + step, cells))
        ix, iz = tile % nx, tile // nx
        limit = (x_max[ix] + z_max[iz]).min(axis=1)
        keep = x_min[ix] + z_min[iz] <= limit[:, None]
        counts[tile] = keep.sum(axis=1)
        groups.append(np.nonzero(keep)[1].astype(np.int16))
    candidates = np.concatenate(groups)
    offsets = counts.cumsum() - counts

    def nearest(x, z):
        ix = np.floor(x / side).astype(np.int64) - x0
        iz = np.floor(z / side).astype(np.int64) - z0
        outside = (ix < 0) | (ix >= nx) | (iz < 0) | (iz >= nz)
        tile = np.where(outside, 0, ix + iz * nx)
        first, count = offsets[tile], counts[tile]
        result = candidates[first]
        best = (x - rx[result]) ** 2 + (z - rz[result]) ** 2
        active = np.flatnonzero(count > 1)
        # Candidate IDs are ascending. Strict improvement preserves the first tie.
        for rank in range(1, int(count.max())):
            other = candidates[first[active] + rank]
            d2 = (x[active] - rx[other]) ** 2 + (z[active] - rz[other]) ** 2
            closer = d2 < best[active]
            update = active[closer]
            result[update], best[update] = other[closer], d2[closer]
            active = active[count[active] > rank + 1]
        if outside.any():
            result[outside] = direct(x[outside], z[outside])
        return result

    return nearest


def load_ko_personas(spec: str, regions: Regions, n: int | None = None, seed: int = 2026, *,
                     keep_occupation: bool = False) -> Population:
    """Load synthetic KO-Personas agents or a sorted, seeded sample without replacement.

    Scan only the required row groups and columns. Each module uses physical row
    numbers as agent IDs, including the IDs used for the lazy conversation cards.
    """
    import json
    import pyarrow.parquet as pq
    from .regions import to_xz

    data_dir = resolve_ko_personas_dir(spec).resolve()
    dicts = json.loads((data_dir / "dictionaries.json").read_text("utf8"))
    core = data_dir / "core_demographics.parquet"
    total = pq.read_metadata(core).num_rows
    if not total:
        raise ValueError(f"{core.name}: no agents")
    if dicts.get("total_agents", total) != total:
        raise ValueError(f"dictionaries.json: expected {total} agents")
    # Original releases used the December 2024 register and omitted this numeric field.
    people = float(dicts.get("people_represented", 51_217_221))
    if not np.isfinite(people) or people <= 0:
        raise ValueError("dictionaries.json: invalid people_represented")
    if n is not None and 0 < n < total:
        ids = np.random.default_rng(seed).choice(total, size=n, replace=False).astype(np.int64, copy=False)
        ids.sort()
    else:
        ids = np.arange(total, dtype=np.int64)
    size = len(ids)
    demographics, locations, personality = _persona_inputs(data_dir, ids, total)
    # The optional host-side observer can use the same occupation as a
    # conversation card without a random Parquet query on each simulation
    # step. One byte per person, no GPU copy and no new source column.
    labels = dicts.get("ksco7")
    keep_jobs = keep_occupation and isinstance(labels, list) and 0 < len(labels) <= 255
    jobs = np.full(size, 255, np.uint8) if keep_jobs else None
    age = np.empty(size, dtype=np.uint8)
    role = np.full(size, HOMEMAKER, dtype=np.uint8)
    counts = np.zeros(6, dtype=np.int64)
    for sl, columns in demographics:
        years, lfp, job = columns["age"], columns["lfp_status"], columns["ksco7_id"]
        if jobs is not None:
            jobs[sl] = np.where((job >= 0) & (job < len(labels)), job, 255)
        age[sl] = np.searchsorted(_AGE_CUTS, years, side="right")
        r = role[sl]
        r[years >= 65] = RETIREE
        employed = lfp == 1
        r[employed] = WORKER
        r[employed & ((job == 5) | (job == 6))] = SELF_EMPLOYED
        r[(years >= 10) & ((years < 19) | ((years <= 24) & (lfp == 0)))] = STUDENT
        r[years < 10] = CHILD
        counts += np.bincount(r, minlength=6)

    home_x, home_z, work_x, work_z = (np.empty(size, dtype=np.float32) for _ in range(4))
    region = np.empty(size, dtype=np.int16)
    nearest = _region_lookup(regions, size)
    for sl, columns in locations:
        if not ((np.abs(columns["home_lat"]) <= 90).all() and (np.abs(columns["home_lon"]) <= 180).all()):
            raise ValueError("spatial_kinship_od.parquet: invalid home coordinates")
        hx, hz = to_xz(columns["home_lat"].astype(np.float64), columns["home_lon"].astype(np.float64))
        wx, wz = to_xz(columns["work_lat"].astype(np.float64), columns["work_lon"].astype(np.float64))
        stay = (role[sl] == RETIREE) | (role[sl] == HOMEMAKER) | ~np.isfinite(wx) | ~np.isfinite(wz)
        home_x[sl], home_z[sl] = hx, hz
        work_x[sl], work_z[sl] = np.where(stay, hx, wx), np.where(stay, hz, wz)
        region[sl] = nearest(hx, hz)

    arch = np.empty(size, dtype=np.uint8)
    for sl, columns in personality:
        arch[sl] = role[sl] * N_VARIANTS + columns["lifestyle_archetype"] % N_VARIANTS

    meta = {
        "regions": len(regions),
        "people_represented": people,
        "agent_scale": people / size,
        "estimated_regions": int(regions.estimated.sum()),
        "roles": counts.tolist(),
        "worker_role_id": WORKER,
        "placement": "ko_personas_parquet",
        "source": dicts.get("schema", data_dir.name),
        "ko_personas": {"dir": str(data_dir), "total_rows": total, "agent_ids": ids},
    }
    if jobs is not None:
        meta["ko_personas"].update(occupation=jobs, ksco7=labels)
    return Population(seed=seed, home_x=home_x, home_z=home_z, work_x=work_x, work_z=work_z,
                      region=region, age=age, role=role, arch=arch, estimated=True, meta=meta)
