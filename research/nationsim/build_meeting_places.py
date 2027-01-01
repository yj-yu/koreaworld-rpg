"""Bake a small server-only table of possible meal stops from the game's own map.

    python research/nationsim/build_meeting_places.py [--repo PATH] [--check]

Seoul uses the active shop lists in public/chunks. Elsewhere this reads the
same category-0 signs as scripts/bake-meal-hubs.mjs before averaging. The
output retains an observed point per cell, with no names or person records.
These are estimated meal opportunities, with no claims about current menus,
opening hours, building access or business status.
"""
from __future__ import annotations

import argparse
import json
import math
import re
import struct
import sys
import tempfile
from functools import lru_cache
from pathlib import Path

import numpy as np

if __name__ == "__main__":
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from nationsim.bake_io import inflate, read_macro, save_npz, tile_jobs
from nationsim.capacity import BUILT_CLASS, REPO, SKRB_MAGIC, foreign_mask

OUT = Path(__file__).with_name("data") / "meeting_places.npz"
CELL = 160
MAX_BYTES = 500_000
_SIGN = struct.Struct("<HHBB")

# Category 0 also contains bars and beverage shops. Require a meal cue and
# prefer clear restaurant or dish labels over a quick snack. This deliberately
# misses restaurants whose business name says nothing about the food.
_OTHER = re.compile("카페|커피|다방|베이커리|제과|주점|호프|맥주|포차|와인|칵테일|이자카야|마트|유통|도매|공장")
_MEAL = re.compile(
    "식당|음식점|밥집|백반|밥상|한식|정식|비빔밥|국밥|해장국|갈비|삼겹|고깃집|고기집|불고기|설렁탕|"
    "감자탕|삼계탕|곰탕|곰국|순댓국|순대국|찌개|전골|순두부|찜닭|닭갈비|해물탕|생선구이|횟집|초밥|"
    "스시|돈까스|돈가스|냉면|국수|라멘|우동|면옥|중화요리|짜장|자장면|짬뽕|마라탕|샤브|쌈밥|"
    "덮밥|도시락|레스토랑|뷔페|파스타|스테이크|카레|양꼬치")
_LIGHT = re.compile("분식|김밥|떡볶이|만두|샌드위치|샐러드|버거|피자|치킨|통닭|토스트")


def _signs(path, gx, gz, seoul):
    """Stream the SKRB shop tail one 16 km tile at a time, skipping geometry."""
    buf, offsets = read_macro(path, SKRB_MAGIC)
    for slot, (o, end) in enumerate(zip(offsets, offsets[1:])):
        tx, tz = gx * 32 + slot % 32, gz * 32 + slot // 32
        if o == end or (tx, tz) in seoul:
            continue
        if o + 3 > end:
            raise ValueError(f"{path}: short SKRB slot {slot}")
        buildings = buf[o] | buf[o + 1] << 8
        o += 2
        for _ in range(buildings):
            if o + 10 >= end:
                raise ValueError(f"{path}: short SKRB building")
            n = buf[o] & 15
            if 0 < n < 3:
                raise ValueError(f"{path}: invalid SKRB polygon")
            o += 4 + n * 4 if n else 10
        if o >= end:
            raise ValueError(f"{path}: missing SKRB shop count")
        signs = buf[o]
        o += 1
        for _ in range(signs):
            if o + _SIGN.size > end:
                raise ValueError(f"{path}: short SKRB sign")
            x, z, kind, size = _SIGN.unpack_from(buf, o)
            o += _SIGN.size
            if o + size > end:
                raise ValueError(f"{path}: short SKRB label")
            if kind == 0 and size:
                yield tx * 500 - 250 + x / 64, tz * 500 - 250 + z / 64, buf[o:o + size].decode("utf8")
            o += size
        if end - o > 1 or (o < end and buf[o]):
            raise ValueError(f"{path}: invalid SKRB padding")


def _cover(path):
    buf = inflate(path)
    if len(buf) not in (160008, 180008) or struct.unpack_from("<4sHH", buf) != (b"SKLC", 400, 40):
        raise ValueError(f"{path}: invalid 40 m SKLC tile")
    # The optional coastal bitmap concerns water only. Accept class 0 alone.
    return memoryview(buf)[8:160008]


def bake(repo: Path):
    public = repo / "public"
    atlas = json.loads((public / "data/korea-atlas.json").read_bytes())
    land = {(gx, gz): p for p, gx, gz in tile_jobs(repo, atlas["lcTiles"], "lc")}
    load = lru_cache(maxsize=6)(_cover)
    chunks = public / "chunks"
    manifest = json.loads((chunks / "manifest.json").read_bytes())
    if manifest["chunkSize"] != 500:
        raise ValueError("Expected 500 m chunks")
    seoul, cells = set(), {}
    counts = {"seoul": 0, "regional": 0}

    def urban(x, z):
        gx, px = divmod(math.floor(x / 40), 400)
        gz, pz = divmod(math.floor(z / 40), 400)
        path = land.get((gx, gz))
        return path is not None and load(path)[pz * 400 + px] == BUILT_CLASS

    def add(x, z, label, source):
        if _OTHER.search(label):
            return
        quality = 2 if _MEAL.search(label) else 1 if _LIGHT.search(label) else 0
        if not quality or not urban(x, z):
            return
        # Match the game's Math.round, including at negative half metres.
        x, z = math.floor(x + 0.5), math.floor(z + 0.5)
        if not urban(x, z):
            return
        counts[source] += 1
        cx, dx = divmod(x, CELL)
        cz, dz = divmod(z, CELL)
        dist2 = (dx - CELL // 2) ** 2 + (dz - CELL // 2) ** 2
        point = (-quality, dist2, x, z)
        # One vote per 40 m pixel even in a tower with dozens of listings.
        bit = 1 << (dx // 40 + (CELL // 40) * (dz // 40))
        best, mask = cells.get((cx, cz), (point, 0))
        cells[cx, cz] = min(best, point), mask | bit

    for key, chunk in manifest["chunks"].items():
        tx, tz = map(int, key.split(","))
        seoul.add((tx, tz))
        if not chunk.get("sFile"):
            continue
        if chunk["sFile"] != f"s_{tx}_{tz}.json":
            raise ValueError(f"Unexpected shop file for {key}")
        # upgrade-seoul-signs.mjs writes absolute world metres. Only the
        # binary regional signs have coordinates relative to their chunk.
        for row in json.loads((chunks / chunk["sFile"]).read_bytes()):
            x, z, _, kind, label = row[:5]
            if kind == 0 and label and -1 <= x - tx * 500 <= 501 and -1 <= z - tz * 500 <= 501:
                add(x, z, label, "seoul")
    for path, gx, gz in tile_jobs(repo, atlas["mTiles"], "m"):
        for x, z, label in _signs(path, gx, gz, seoul):
            add(x, z, label, "regional")

    # A second through fourth occupied pixel adds weak corroboration. The
    # centre distance is only a tie breaker. No synthetic centroids are saved.
    rows = sorted((x, z, -q + min(3, mask.bit_count() - 1)) for (q, _, x, z), mask in cells.values())
    if not rows:
        raise ValueError("No built-up meal locations found")
    x, z, w = np.array(rows, dtype="<i4").T
    keep = ~foreign_mask(x, z)
    arrays = {"x": x[keep], "z": z[keep], "w": w[keep].astype("u1")}
    meta = {
        "schema": "meeting-places/1", "estimated": True, "cell_m": CELL, "coordinates": "world_m",
        "source": [
            "public/chunks/s_*.json and public/korea/m_*.bin, category 0 map signs (shop register, Overture Maps)",
            "public/korea/lc_*.bin, ESA WorldCover 2021 (CC BY 4.0), 40 m built-up mask",
        ],
        "eligible_signs": counts, "points": int(keep.sum()),
        "weight": "meal cue 2 or light meal cue 1, plus up to three more occupied 40 m pixels",
    }
    return arrays, meta


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--repo", type=Path, default=REPO)
    ap.add_argument("--out", type=Path, default=OUT)
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args(argv)
    arrays, meta = bake(args.repo)
    if meta["points"] < 3000 or not all(meta["eligible_signs"].values()):
        raise ValueError("Incomplete national or Seoul meal data")
    out = args.out
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        staged = Path(tmp) / out.name
        save_npz(staged, arrays, meta)
        size = staged.stat().st_size
        if size > MAX_BYTES:
            raise ValueError(f"{size} bytes exceeds the {MAX_BYTES} byte limit")
        if args.check:
            with np.load(out, allow_pickle=False) as old, np.load(staged, allow_pickle=False) as new:
                if set(old) != set(new) or any(old[k].dtype != new[k].dtype or not np.array_equal(old[k], new[k])
                                              for k in new):
                    raise ValueError(f"{out}: stale meeting places")
        else:
            staged.replace(out)
    print(f"{meta['points']} meeting places, {size} bytes. Eligible signs {meta['eligible_signs']}")


if __name__ == "__main__":
    main()
