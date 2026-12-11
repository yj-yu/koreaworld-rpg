"""Regions of South Korea used to place synthetic residents and jobs.

Coordinate frame (same as the game, src/npc/core.js SEOUL_ORIGIN and src/korea-stream.js toXZ):
    x = (lon - 126.978) * kx            meters, east positive
    z = -(lat - 37.5665) * kz           meters, SOUTH positive
    kx = 111320 * cos(37.5665 deg), kz = 110950
Tiles are 1 km squares: tx = floor(x / 1000), tz = floor(z / 1000).

Sources (read only, shipped in the repo):
- Seoul: 25 districts (gu) from public/data/world-static.json (centre and bbox). Resident weight = Seoul living
  population 2025, weekday 03:00 (research/seoulsim/data/living-pop-gu-2025.json, OA-15439); job weight =
  weekday 14:00. These are measured aggregates (estimated = False).
- Rest of the country: 134 sido/sigungu entries of public/data/korea-atlas.json (centre, radius km). By default
  the resident total per sido is the rounded sido population (approximate 2024 resident
  registration, embedded below). Inside a sido it is split by building capacity (capacity.py,
  research/nationsim/data/capacity_1km.npz): every 1 km cell with capacity goes to the nearest region centre
  (Seoul cells only to Seoul gu, other cells only to atlas regions), and a region gets the sido total times its
  share of the sido's residential capacity. Job weight = the same sido total split by non residential capacity.
  These weights are ESTIMATED and flagged as such. Without the capacity file (or load_korea(use_capacity=False))
  the old split by 1 / radius is used (small radius as a proxy for dense cities).
- Regions.cells (capacity.CellTable with .region) carries the cells to population.build, which then places homes in
  residential cells and workplaces in non residential cells. Seoul gu keep their measured totals; only the
  placement inside a gu uses the cells.

Measured calibration (optional): load_korea(calib="kosis") replaces the estimated totals with the resident
registration (2024-12 sido totals, 2026-11 sigungu shares), 2023 establishment census jobs by sido, age shares per
region (Regions.age_w) and a commuting OD fitted to the 2020 capital region census flows (Regions.od); see calib.py
and research/nationsim/data/kosis_calib.json. The default (calib=None) is unchanged.

Calibration hooks: load_region_csv() overrides weights from a CSV (for example KOSIS sigungu census counts); cell
placement inside a region stays capacity weighted, so CSV totals and cells combine.
"""
from __future__ import annotations

import csv
import json
import math
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np

REPO = Path(__file__).resolve().parents[2]
ORIGIN_LAT, ORIGIN_LON = 37.5665, 126.978
KX = 111320.0 * math.cos(math.radians(ORIGIN_LAT))
KZ = 110950.0

# Approximate resident population by sido, millions (rounded, 2024 order of magnitude). ESTIMATED.
SIDO_POP_M = {
    "서울": 9.4, "부산": 3.3, "대구": 2.37, "인천": 3.0, "광주": 1.42, "대전": 1.44, "울산": 1.10, "세종": 0.39,
    "경기": 13.6, "강원": 1.52, "충북": 1.59, "충남": 2.13, "전북": 1.75, "전남": 1.80, "경북": 2.55,
    "경남": 3.25, "제주": 0.67,
}


def to_xz(lat, lon):
    return (np.asarray(lon) - ORIGIN_LON) * KX, -(np.asarray(lat) - ORIGIN_LAT) * KZ


def to_latlon(x, z):
    return ORIGIN_LAT - np.asarray(z) / KZ, ORIGIN_LON + np.asarray(x) / KX


@dataclass
class Regions:
    keys: list[str]                 # "sido/sigungu"
    x: np.ndarray                   # centre, meters (float64)
    z: np.ndarray
    radius: np.ndarray              # placement radius, meters
    residents: np.ndarray           # relative resident weight (people)
    jobs: np.ndarray                # relative job weight
    estimated: np.ndarray           # bool per region
    meta: dict = field(default_factory=dict)
    cells: object = None            # capacity.CellTable with .region set, or None (disc placement)
    age_w: np.ndarray | None = None  # R x 14 age band shares per region (calib.py), None = population.AGE_W
    od: np.ndarray | None = None     # R x R home -> work weights (calib.py), None = population.gravity()

    def __len__(self) -> int:
        return len(self.keys)

    @property
    def any_estimated(self) -> bool:
        return bool(self.estimated.any())


def _seoul(repo: Path):
    ws = json.loads((repo / "public/data/world-static.json").read_text("utf8"))["districts"]
    lp = json.loads((repo / "research/seoulsim/data/living-pop-gu-2025.json").read_text("utf8"))["tot"]
    out = []
    for d in ws:
        x, z = to_xz(d["lat"], d["lon"])
        la0, lo0, la1, lo1 = d["bbox"]
        r = 0.5 * min((la1 - la0) * KZ, (lo1 - lo0) * KX)
        wd = lp.get(d["code"], {}).get("wd")
        est = wd is None
        res = float(wd[3]) if wd else SIDO_POP_M["서울"] * 1e6 / 25
        job = float(wd[14]) if wd else res
        out.append(("서울/" + d["name"], float(x), float(z), r, res, job, est))
    return out


def _atlas(repo: Path):
    regs = json.loads((repo / "public/data/korea-atlas.json").read_text("utf8"))["regions"]
    inv = {}
    for sido, _sgg, _la, _lo, rkm in regs:
        inv[sido] = inv.get(sido, 0.0) + 1.0 / max(rkm or 8, 1)
    out = []
    for sido, sgg, la, lo, rkm in regs:
        x, z = to_xz(la, lo)
        share = (1.0 / max(rkm or 8, 1)) / inv[sido]
        res = SIDO_POP_M.get(sido, 1.0) * 1e6 * share
        out.append((f"{sido}/{sgg}", float(x), float(z), (rkm or 8) * 1000.0 * 0.6, res, res, True))
    return out


def load_korea(repo: Path = REPO, use_capacity: bool = True, capacity_path: str | Path | None = None,
               split: str = "sido", calib: str | None = None, calib_path: str | Path | None = None) -> Regions:
    """The 159 regions. calib=None (default): weights as described in the module doc (unchanged). calib="kosis":
    calibrate to the measured statistics in research/nationsim/data/kosis_calib.json after the cells are attached
    (sido and sigungu residents, sido jobs, age by region, commuting fitted gravity; see calib.py)."""
    if calib not in (None, "kosis"):
        raise ValueError("calib must be None or 'kosis'")
    rows = _seoul(repo) + _atlas(repo)
    k, x, z, r, res, job, est = zip(*rows)
    R = Regions(list(k), np.array(x), np.array(z), np.array(r), np.array(res), np.array(job), np.array(est),
                meta={"sources": ["public/data/world-static.json", "research/seoulsim/data/living-pop-gu-2025.json",
                                  "public/data/korea-atlas.json"],
                      "note": "non Seoul weights are estimated (sido total split by 1/radius)"})
    if use_capacity:
        from . import capacity
        cells = capacity.load(capacity_path or capacity.DEFAULT_PATH)
        if cells is not None:
            attach_cells(R, cells, split=split)
    if calib == "kosis":
        from . import calib as calib_mod
        calib_mod.apply(R, path=calib_path or calib_mod.DEFAULT_PATH)
    return R


def sido_of(regions: Regions) -> list[str]:
    return [key.split("/", 1)[0] for key in regions.keys]


def attach_cells(regions: Regions, cells, seoul_prefix: str = "서울/", split: str = "sido") -> Regions:
    """Assign capacity cells to regions and re-split the non Seoul totals by building capacity (ESTIMATED).

    Seoul gu (keys starting with seoul_prefix) keep their resident and job weights. split="sido" (default): for
    every other sido the total of its regions' current resident weights is kept and redistributed in proportion to
    the residential capacity of the cells each region received; job weights likewise with the non residential
    capacity. A region that received no cell gets weight 0 unless its whole sido has no capacity (then nothing
    changes). split="national": the non Seoul total is split over all non Seoul regions at once (province totals then
    follow the buildings; useful because cells go to the nearest centre, which can cross a sido border)."""
    if split not in ("sido", "national"):
        raise ValueError("split must be 'sido' or 'national'")
    from . import capacity
    seoul = np.array([k.startswith(seoul_prefix) for k in regions.keys])
    reg = capacity.assign_regions(cells, regions.x, regions.z, seoul)
    cells.region = reg
    R = len(regions)
    cap_res = np.bincount(reg, weights=cells.res, minlength=R)
    cap_job = np.bincount(reg, weights=cells.jobs, minlength=R)
    sido = np.array(sido_of(regions))
    res, job = regions.residents.astype(np.float64).copy(), regions.jobs.astype(np.float64).copy()
    groups = np.unique(sido[~seoul]) if split == "sido" else [None]
    for s_ in groups:
        m = ((sido == s_) if s_ is not None else np.ones(R, bool)) & ~seoul
        tot = res[m].sum()
        if cap_res[m].sum() > 0:
            res[m] = tot * cap_res[m] / cap_res[m].sum()
        if cap_job[m].sum() > 0:
            job[m] = tot * cap_job[m] / cap_job[m].sum()
    regions.residents, regions.jobs, regions.cells = res, job, cells
    regions.meta = dict(regions.meta)
    regions.meta["sources"] = list(regions.meta.get("sources", [])) + ["research/nationsim/data/capacity_1km.npz"]
    regions.meta["note"] = ("non Seoul weights are estimated: sido total split over regions by building capacity "
                            "(cells assigned to the nearest region centre); Seoul gu totals measured, placement "
                            "inside a gu by capacity")
    regions.meta["capacity"] = {"split": split, "cells": len(cells), "cells_with_res": int((cells.res > 0).sum()),
                                "regions_without_cells": int((np.bincount(reg, minlength=R) == 0).sum())}
    return regions


def cell_people(regions: Regions):
    """Estimated residents and jobs per cell of regions.cells: region weight times the cell's share of the region's
    capacity. Returns (residents, jobs) float64 arrays aligned with regions.cells, or None without cells."""
    c = regions.cells
    if c is None:
        return None
    R = len(regions)
    out = []
    for w, tot in ((c.res, regions.residents), (c.jobs, regions.jobs)):
        s = np.bincount(c.region, weights=w, minlength=R)
        out.append(np.where(s[c.region] > 0, tot[c.region] * w / np.maximum(s[c.region], 1e-300), 0.0))
    return tuple(out)


def synthetic(n_regions: int = 6, seed: int = 1) -> Regions:
    """Small synthetic region set for tests (no repo files)."""
    rng = np.random.default_rng(seed)
    x = rng.uniform(-30000, 30000, n_regions)
    z = rng.uniform(-30000, 30000, n_regions)
    w = rng.uniform(0.5, 2.0, n_regions) * 1e5
    return Regions([f"syn/{i}" for i in range(n_regions)], x, z, np.full(n_regions, 3000.0), w, w * rng.uniform(0.5, 1.5, n_regions),
                   np.ones(n_regions, bool), meta={"note": "synthetic test regions"})


def load_region_csv(regions: Regions, path: str | Path, column: str = "residents") -> Regions:
    """Override resident or job weights from a CSV with columns key,<column> (key = "sido/sigungu").

    Intended for KOSIS census counts (sigungu population by age and sex, summed) or NPS workplace counts.
    Rows that match get estimated = False.
    """
    idx = {k: i for i, k in enumerate(regions.keys)}
    arr = getattr(regions, column).copy()
    est = regions.estimated.copy()
    with open(path, newline="", encoding="utf8") as f:
        for row in csv.DictReader(f):
            i = idx.get(row["key"])
            if i is not None:
                arr[i] = float(row[column])
                est[i] = False
    setattr(regions, column, arr)
    regions.estimated = est
    return regions


def load_od_csv(regions: Regions, path: str | Path) -> np.ndarray:
    """Read a home -> work flow matrix (CSV columns home_key,work_key,flow), for example the NPS
    workplace-residence sigungu flows or the census commuting table. Returns an R x R float64 matrix that
    population.build() accepts as od= instead of the gravity model."""
    idx = {k: i for i, k in enumerate(regions.keys)}
    m = np.zeros((len(regions), len(regions)))
    with open(path, newline="", encoding="utf8") as f:
        for row in csv.DictReader(f):
            a, b = idx.get(row["home_key"]), idx.get(row["work_key"])
            if a is not None and b is not None:
                m[a, b] += float(row["flow"])
    return m
