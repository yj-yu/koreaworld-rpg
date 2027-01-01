"""Turn portal zips into compact hourly arrays.

    python build.py OUT.npz IN.zip [IN.zip ...]

OUT holds ``cells`` (ids), ``days`` (yyyymmdd) and float32 arrays [day, hour, cell]: ``tot`` (Korean nationals) plus their age
bands ``kid`` (0-19), ``y20``, ``a30`` (30-49), ``a50`` (50-64), ``old`` (65+) and ``f`` / ``m``. Give the two files of
foreigners (residents and visitors) along with the Korean one and OUT also holds ``all``, everybody together. The portal serves
the foreigners of a few days as an empty table; ``all`` is NaN on those days and the judge passes over them. Counts of three
people or fewer are hidden behind ``*``; they enter as 1.5.
"""
from __future__ import annotations

import io
import sys
import zipfile
from multiprocessing import Pool

import numpy as np

HIDDEN = 1.5
# columns after the total: 14 male age bands, then 14 female ones
BANDS = {"kid": (0, 1, 2), "y20": (3, 4), "a30": (5, 6, 7, 8), "a50": (9, 10, 11), "old": (12, 13)}
KEYS = ("tot", *BANDS, "f", "m")
FOREIGN = ("FORN_LONG", "FORN_TEMP")                            # in the names of the files of foreigners


def _number(s):
    s = s.strip().strip('"')
    if s == "*":
        return HIDDEN
    return float(s) if s else 0.0


def read_csv(raw: bytes):
    """One day: yyyymmdd, cell ids, hours, and the KEYS columns."""
    try:
        import pandas as pd
    except ImportError:                                         # slow path, same result
        text = _decode(raw).splitlines()[1:]
        rows = [r.split(",") for r in text if r.strip()]
        day, hour, cell = rows[0][0].strip('"'), [int(r[1].strip('"')) for r in rows], [r[3].strip().strip('"') for r in rows]
        table = np.array([[_number(x) for x in r[4:33]] for r in rows], np.float32)
    else:
        df = pd.read_csv(io.StringIO(_decode(raw)), dtype=str, keep_default_na=False)
        day, hour = df.iloc[0, 0].strip(), df.iloc[:, 1].astype(int).tolist()
        cell = df.iloc[:, 3].str.strip().tolist()
        table = np.stack([pd.to_numeric(df.iloc[:, j].str.strip().replace("*", str(HIDDEN)), errors="coerce")
                          .fillna(0).to_numpy(np.float32) for j in range(4, 33)], 1)
    male, female = table[:, 1:15], table[:, 15:29]
    col = {"tot": table[:, 0], "f": female.sum(1), "m": male.sum(1)}
    for k, ix in BANDS.items():
        col[k] = male[:, ix].sum(1) + female[:, ix].sum(1)
    return day, np.array(cell), np.array(hour), col


def read_foreign(raw: bytes):
    """One day of a file of foreigners: only its total is used (the rest is by nationality). None if the table is empty."""
    rows = [r.split(",", 5) for r in _decode(raw).splitlines()[1:] if r.strip()]
    if not rows:
        return None
    clean = [[x.strip().strip('"') for x in r[:5]] for r in rows]
    return clean[0][0], np.array([r[3] for r in clean]), np.array([int(r[1]) for r in clean]), \
        {"all": np.array([_number(r[4]) for r in clean], np.float32)}


def _decode(raw: bytes) -> str:
    for enc in ("cp949", "utf-8-sig"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    raise ValueError("unknown text encoding")


def _one(job):
    path, name = job
    with zipfile.ZipFile(path) as z:
        return (read_foreign if any(f in name for f in FOREIGN) else read_csv)(z.read(name))


def build(zips, out, workers=4):
    jobs = []
    for path in zips:
        with zipfile.ZipFile(path) as z:
            jobs += [(path, n) for n in z.namelist() if n.lower().endswith(".csv")]
    if workers > 1:
        with Pool(workers) as p:
            days = p.map(_one, jobs, chunksize=1)
    else:
        days = [_one(j) for j in jobs]
    days = [d for d in days if d is not None]
    order = sorted({d[0] for d in days if "tot" in d[3]})
    days = [d for d in days if d[0] in order]
    foreign = [d[0] for d in days if "all" in d[3]]
    keys = (*KEYS, "all") if foreign else KEYS
    cells = np.unique(np.concatenate([np.unique(d[1]) for d in days]))
    data = {k: np.zeros((len(order), 24, len(cells)), np.float32) for k in keys}
    for day, cell, hour, col in days:
        i, at = order.index(day), np.searchsorted(cells, cell)
        if foreign and "tot" in col:
            col = {**col, "all": col["tot"]}
        for k in col:                                           # a cell can span two districts, so add
            np.add.at(data[k][i], (hour, at), col[k])
    if foreign:
        for i, day in enumerate(order):
            if foreign.count(day) != len(FOREIGN):
                data["all"][i] = np.nan
    np.savez_compressed(out, cells=cells, days=np.array(order), **data)
    return len(order), len(cells)


if __name__ == "__main__":
    print("%d days, %d cells" % build(sys.argv[2:], sys.argv[1]))
