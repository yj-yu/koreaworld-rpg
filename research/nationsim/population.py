"""Synthetic nationwide population (seeded, reproducible).

Every agent gets: home (x, z), primary place (work or school; = home for retirees and homemakers), region id,
age band, role and archetype id. Placement:
- homes: region drawn by resident weight, then jittered uniformly in a disc of the region's placement radius;
- workplaces: destination region drawn by a gravity model P(b | a) ~ jobs_b * exp(-d_ab / decay) with a hard
  distance cap (own region always allowed), or by an explicit OD matrix (regions.load_od_csv);
  70 percent of self employed work near home;
- students and children: snapped to a coarse grid near home (2 km and 800 m), a stand in for real school points.

Age, role and variant shares below are ESTIMATED approximations; the output carries estimated = True.
Real calibration (hooks, no data shipped):
- KOSIS census, sigungu population by age and sex -> regions.load_region_csv + AGE_W per region;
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
    """Pick a column per row from row weight matrix m (R x R): vectorized conditional sampling."""
    R = m.shape[0]
    c = np.cumsum(m, axis=1)
    c = c / np.maximum(c[:, -1:], 1e-300)
    flat = (c + np.arange(R)[:, None]).ravel()
    col = np.searchsorted(flat, rows + u, side="right") - rows * R
    return np.clip(col, 0, R - 1)


def gravity(regions: Regions, decay_m: float = 15000.0, cap_m: float = 60000.0) -> np.ndarray:
    dx = regions.x[:, None] - regions.x[None, :]
    dz = regions.z[:, None] - regions.z[None, :]
    d = np.hypot(dx, dz)
    w = regions.jobs[None, :] * np.exp(-d / decay_m)
    w[d > cap_m] = 0.0
    np.fill_diagonal(w, np.maximum(np.diag(w), regions.jobs * 1e-9))
    return w


def _disc(rng, n, radius):
    r = radius * np.sqrt(rng.random(n))
    a = rng.random(n) * 2 * np.pi
    return r * np.cos(a), r * np.sin(a)


def build(regions: Regions, n: int, seed: int = 2026, od: np.ndarray | None = None, decay_m: float = 15000.0,
          cap_m: float = 60000.0, chunk: int = 2_000_000) -> Population:
    """Build n agents. Deterministic for (regions, n, seed, od). Processes in chunks to cap host memory."""
    rng = np.random.default_rng(seed)
    od_w = od if od is not None else gravity(regions, decay_m, cap_m)
    out = {k: [] for k in Population.STATIC_FIELDS}
    role_cdf = np.cumsum(ROLE_BY_AGE, axis=1)
    for s in range(0, n, chunk):
        m = min(chunk, n - s)
        reg = _cdf_pick(regions.residents, rng.random(m))
        jx, jz = _disc(rng, m, regions.radius[reg])
        hx, hz = regions.x[reg] + jx, regions.z[reg] + jz
        age = _cdf_pick(AGE_W, rng.random(m))
        role = np.minimum((rng.random(m)[:, None] > role_cdf[age] / role_cdf[age, -1:]).sum(1), 5)
        variant = _cdf_pick(VARIANT_MIX, rng.random(m))
        wreg = _rows_pick(od_w, reg, rng.random(m))
        wjx, wjz = _disc(rng, m, regions.radius[wreg])
        wx, wz = regions.x[wreg] + wjx, regions.z[wreg] + wjz
        local = (role == SELF_EMPLOYED) & (rng.random(m) < 0.7)
        lx, lz = _disc(rng, m, np.full(m, 1500.0))
        wx, wz = np.where(local, hx + lx, wx), np.where(local, hz + lz, wz)
        ux, uz = rng.random(m) * 2 - 1, rng.random(m) * 2 - 1
        for r_, jit, grid in ((STUDENT, 1500.0, 2000.0), (CHILD, 500.0, 800.0)):
            sel = role == r_
            wx = np.where(sel, (np.floor((hx + ux * jit) / grid) + 0.5) * grid, wx)
            wz = np.where(sel, (np.floor((hz + uz * jit) / grid) + 0.5) * grid, wz)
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
            "worker_role_id": WORKER}
    return Population(seed=seed, estimated=True, meta=meta, **arrays)
