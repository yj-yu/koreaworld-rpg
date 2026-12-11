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
- Rest of the country: 134 sido/sigungu entries of public/data/korea-atlas.json (centre, radius km). The atlas has
  no population, so resident weight = rounded sido population (approximate 2024 resident registration, embedded
  below) split over the sido's entries in proportion to 1 / radius (small radius is a proxy for dense cities).
  These weights are ESTIMATED and flagged as such. Job weight = resident weight.

Calibration hooks: load_region_csv() overrides weights from a CSV (for example KOSIS sigungu census counts).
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


def load_korea(repo: Path = REPO) -> Regions:
    rows = _seoul(repo) + _atlas(repo)
    k, x, z, r, res, job, est = zip(*rows)
    return Regions(list(k), np.array(x), np.array(z), np.array(r), np.array(res), np.array(job), np.array(est),
                   meta={"sources": ["public/data/world-static.json", "research/seoulsim/data/living-pop-gu-2025.json",
                                     "public/data/korea-atlas.json"],
                         "note": "non Seoul weights are estimated (sido total split by 1/radius)"})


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
