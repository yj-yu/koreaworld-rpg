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
