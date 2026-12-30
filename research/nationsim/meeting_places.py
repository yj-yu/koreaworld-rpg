"""Lunch places in the served world. All distances and preferences are estimates.

A compact index shared by all residents. Data and computation stay on the
server. A 200 m cell looks across its boundaries; shortlist two alternatives,
then measure from the actual work/home anchor. Coordinates are in game metres.
"""
from __future__ import annotations

from functools import lru_cache
import hashlib
from io import BytesIO
import json
from pathlib import Path
import zipfile

import numpy as np

DEFAULT_PATH = Path(__file__).resolve().parent / "data" / "meeting_places.npz"
MAX_BYTES = 500_000
MAX_POINTS = 150_000
REACH = 340  # plus up to 6 m per axis to spread visitors within the same built pixel
# A change to the destination rule invalidates only short-lived route overlays.
ROUTE_VERSION = "lunch1"


def _index(x, z, w):
    """Each populated 1 km square indexes 25 cells. No per-agent arrays."""
    # Origins less than 350 m from a point can be at most two 200 m
    # cells away. Include boundary neighbours in both axes.
    x, z, w = map(np.asarray, (x, z, w))
    if x.ndim != 1 or not 0 < len(x) <= MAX_POINTS or x.shape != z.shape or x.shape != w.shape:
        raise ValueError("invalid lunch table shape")
    # Check before narrowing, so a bad coordinate cannot wrap into a real one.
    if (any(a.dtype.kind not in "iu" for a in (x, z, w)) or
            min(int(x.min()), int(z.min())) < -600000 or max(int(x.max()), int(z.max())) > 600000 or
            w.min() <= 0 or w.max() > 255):
        raise ValueError("invalid lunch table bounds")
    x, z, w = (a.astype(np.int32, copy=False) for a in (x, z, w))

    x0, z0 = int(x.min() // 1000 - 1), int(z.min() // 1000 - 1)
    width, height = int(x.max() // 1000 - x0 + 2), int(z.max() // 1000 - z0 + 2)
    blocks = np.zeros((height, width), dtype=np.int32)
    ix, iz = x // 1000 - x0, z // 1000 - z0
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            blocks[iz + j, ix + i] = 1
    count = int(blocks.sum())
    # Bound both the resident arrays and the temporary scatter buffers for
    # malformed sparse tables. The national bake occupies 46,108 blocks.
    if count > 150_000:
        raise ValueError("lunch index too sparse")
    blocks[blocks > 0] = 25 * np.arange(1, count + 1, dtype=np.int32)
    # Keep the two smallest scores per cell. Pack a deterministic tie-break
    # (the sorted venue index) below the score for the scatter minimum.
    none = np.iinfo(np.int64).max
    best = np.full(25 * (count + 1), none, np.int64)
    second = best.copy()
    idx = np.arange(1, len(x) + 1, dtype=np.int64)
    for i in range(-2, 3):
        for j in range(-2, 3):
            a, b = x // 200 + i, z // 200 + j
            cell = blocks[b // 5 - z0, a // 5 - x0] + b % 5 * 5 + a % 5
            dist2 = (a * 200 + 100 - x) ** 2 + (b * 200 + 100 - z) ** 2
            # A few nearby food businesses carry a small preference.
            cost = (dist2 + 10000) // (10 + np.minimum(w, 5))
            rank = cost.astype(np.int64) * (len(x) + 1) + idx
            old = best[cell]
            np.minimum.at(best, cell, rank)
            np.minimum.at(second, cell, np.where(rank == best[cell], old, rank))

    def unpack(values):
        return np.where(values == none, 0, values % (len(x) + 1)).astype(np.int32)

    return (x0, z0, blocks, unpack(best), unpack(second),
            np.concatenate((x[:1], x)), np.concatenate((z[:1], z)))


def load(path=DEFAULT_PATH):
    # Hash and index the same snapshot, even when an offline bake replaces it.
    with Path(path).open("rb") as f:
        raw = f.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        raise ValueError("lunch archive too large")
    return _decode(raw)


@lru_cache(maxsize=1)
def _decode(raw):
    # The baker emits 1-D numeric NPY v1 arrays only. Bound the expanded
    # data and verify the declared length before NumPy can allocate from it.
    fields = {"x": "<i4", "z": "<i4", "w": "u1", "meta": "u1"}
    data = {}
    try:
        with zipfile.ZipFile(BytesIO(raw)) as archive:
            if sorted(archive.namelist()) != sorted(name + ".npy" for name in fields):
                raise ValueError("unexpected lunch archive members")
            for name, dtype in fields.items():
                member = archive.getinfo(name + ".npy")
                limit = 8192 if name == "meta" else MAX_POINTS
                if member.file_size > 1024 + limit * np.dtype(dtype).itemsize:
                    raise ValueError("lunch array too large")
                payload = archive.read(member)
                f = BytesIO(payload)
                if np.lib.format.read_magic(f) != (1, 0):
                    raise ValueError("invalid lunch array format")
                shape, _, dt = np.lib.format.read_array_header_1_0(f)
                if (dt != np.dtype(dtype) or len(shape) != 1 or not 0 < shape[0] <= limit or
                        len(payload) - f.tell() != shape[0] * dt.itemsize):
                    raise ValueError("invalid lunch array")
                data[name] = np.frombuffer(payload, dt, offset=f.tell())
    except (zipfile.BadZipFile, EOFError) as exc:
        raise ValueError("invalid lunch archive") from exc
    meta = json.loads(data["meta"].tobytes())
    x, z, w = (data[k] for k in ("x", "z", "w"))
    if (not isinstance(meta, dict) or meta.get("schema") != "meeting-places/1" or
            meta.get("coordinates") != "world_m" or meta.get("estimated") is not True or
            meta.get("points") != len(x) or meta.get("cell_m") != 160 or w.max() > 5):
        raise ValueError("invalid lunch metadata or weights")
    # Duplicate cells would make the second choice the same destination.
    if x.shape != z.shape or not ((x[1:] > x[:-1]) | ((x[1:] == x[:-1]) & (z[1:] > z[:-1]))).all():
        raise ValueError("invalid lunch coordinate order")
    cells = np.stack((x // 160, z // 160), axis=1)
    if len(np.unique(cells, axis=0)) != len(x):
        raise ValueError("duplicate lunch cell")
    index = _index(x, z, w)
    digest = hashlib.sha256(raw).hexdigest()[:16]
    return ROUTE_VERSION + "-" + digest, index


def on(B, index):
    return index[:2] + tuple(B.asarray(a) for a in index[2:])


def nearby(B, index, x, z):
    """Return indexes of the nearer and farther shortlisted points. Zero is absent."""
    x0, z0, blocks, first, second, xs, zs = index
    # Avoid squaring a distant int32 offset after clipping to a border cell.
    x, z = B.cast(x, "f64"), B.cast(z, "f64")
    a, b = B.cast(B.floor(x / 200), "i64"), B.cast(B.floor(z / 200), "i64")
    bx = B.clip(a // 5 - x0, 0, blocks.shape[1] - 1)
    bz = B.clip(b // 5 - z0, 0, blocks.shape[0] - 1)
    cell = blocks[bz, bx] + b % 5 * 5 + a % 5
    i, j = first[cell], second[cell]
    d = (xs[i] - x) ** 2 + (zs[i] - z) ** 2
    e = (xs[j] - x) ** 2 + (zs[j] - z) ** 2
    other = (j > 0) & (e < d)
    i, j = B.where(d <= REACH**2, i, 0), B.where(e <= REACH**2, j, 0)
    return B.where(other, j, i), B.where(other, i, j)


def regular(B, index, x, z, daily, jx, jz, fallback_x, fallback_z):
    # A usual lunch spot on most days, sometimes the next closest. Keep
    # the old independent outing if neither qualifies or they explore.
    a, b = nearby(B, index, x, z)
    spot = B.where(daily < 0.7, a, B.where(daily < 0.9, b, 0))
    xs, zs = index[-2:]
    def disperse(values, jitter, fallback):
        point = values[spot]
        edge = point // 40 * 40
        pos = B.clip(point + jitter * 6, edge + 0.25, edge + 39.75)
        return B.where(spot > 0, pos, fallback)
    return disperse(xs, jx, fallback_x), disperse(zs, jz, fallback_z)
