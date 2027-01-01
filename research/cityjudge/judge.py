"""The judge: how many more (or fewer) people were in each cell, each hour, than on an ordinary day.

ordinary day = median of the same weekday within five weeks (of Sundays, if the day is a public holiday), leaving out public
holidays and other listed event days at the venue, scaled by how the rest of the city moved that day and hour (cells more than 6 km from the venue).
Hours run from 06:00 on the event day to 05:00 the next morning, so a night belongs to the day it started on.
"""
from __future__ import annotations

import datetime as dt
from pathlib import Path

import numpy as np

from grid import centres, within

HOURS = [h % 24 for h in range(6, 30)]                          # the 24 slots of an event day
CORE, RING, FAR = 700.0, 3000.0, 6000.0                         # metres
# Public holidays on weekdays (and Seollal, Chuseok weekends) in the months used here.
HOLIDAYS = set("""20231002 20231003 20231009 20231225 20240101 20240209 20240210 20240211 20240212 20240301 20240410
20240506 20240515 20240606 20240815 20240916 20240917 20240918 20241001 20241003 20241009 20241225 20250101 20250127
20250128 20250129 20250130 20250303 20250505 20250506 20250603 20250606 20250815 20251003 20251005 20251006 20251007
20251008 20251009 20251225 20260101 20260216 20260217 20260218 20260302 20260505 20260525 20260603 20260817 20260924
20260925 20260926 20261005 20261009 20261225 20270101""".split())


def day_add(day: str, n: int) -> str:
    return (dt.datetime.strptime(day, "%Y%m%d") + dt.timedelta(days=n)).strftime("%Y%m%d")


def weekday(day: str) -> int:
    return dt.datetime.strptime(day, "%Y%m%d").weekday()


class City:
    """Hourly headcounts of all built months found in a folder of ``.npz`` files.

    ``people`` says who is counted as ``tot``: "tot", the Korean nationals, or "all", with foreign residents and visitors.
    """

    def __init__(self, folder, keys=("tot",), months=None, people="tot"):
        files = sorted(p for p in Path(folder).glob("*.npz") if months is None or p.stem in months)
        if not files:
            raise FileNotFoundError(f"no built months in {folder}")
        loaded = []
        for p in files:
            z = np.load(p, allow_pickle=True)
            loaded.append(([str(c) for c in z["cells"]], [str(d) for d in z["days"]], {k: z[people if k == "tot" else k] for k in keys}))
        self.cells = np.array(sorted(set.intersection(*[set(c) for c, _, _ in loaded])))
        self.xy = centres(self.cells)
        self.at, self.data = {}, []
        for cells, days, arrays in loaded:
            take = np.searchsorted(np.array(cells), self.cells) if cells == sorted(cells) else \
                np.array([{c: i for i, c in enumerate(cells)}[c] for c in self.cells])
            for i, d in enumerate(days):
                if "tot" in arrays and np.isnan(arrays["tot"][i]).all():
                    continue                                    # the files of foreigners are missing for this day
                self.at[d] = len(self.data)
                self.data.append({k: a[i][:, take] for k, a in arrays.items()})

    def has(self, day):
        return day in self.at

    def night(self, day, key="tot"):
        """[24 slots, cells] from 06:00 on; the hours after midnight are missing if the next day is not loaded."""
        a = np.full((24, len(self.cells)), np.nan, np.float32)
        a[:18] = self.data[self.at[day]][key][6:]
        nxt = day_add(day, 1)
        if nxt in self.at:
            a[18:] = self.data[self.at[nxt]][key][:6]
        return a

    def reference_days(self, day, skip=(), weeks=5):
        """Same weekday (Sundays for a public holiday), no holiday (nor a holiday the next morning), not in ``skip``."""
        shift = weekday(day) - 6 if day in HOLIDAYS else 0
        out = []
        for w in range(-weeks, weeks + 1):
            d = day_add(day, 7 * w - shift)
            if d != day and (w or shift) and d in self.at and d not in HOLIDAYS and day_add(d, 1) not in HOLIDAYS and d not in skip:
                out.append(d)
        return out


def ordinary(city, day, lat, lon, skip=(), key="tot"):
    ref = city.reference_days(day, skip)
    if len(ref) < 2:
        raise ValueError(f"{day}: only {len(ref)} ordinary days to compare with")
    stack = np.stack([city.night(d, key) for d in ref])
    with np.errstate(all="ignore"):
        base = np.nanmedian(stack, 0)
    far = ~within(city.xy, lat, lon, FAR)
    y = city.night(day, key)
    scale = np.nansum(y[:, far], 1) / np.maximum(np.nansum(base[:, far], 1), 1)
    scale = np.where(np.isfinite(scale) & (scale > 0), scale, 1.0)
    return base * scale[:, None], ref


def excess(city, day, lat, lon, skip=(), key="tot"):
    """[24 slots, cells] people above the ordinary day, and the days that defined it."""
    base, ref = ordinary(city, day, lat, lon, skip, key)
    return city.night(day, key) - base, base, ref


def read(city, event, skip=(), core=CORE, ring=RING, span=None):
    """What the city did at one event: size and hour of the crowd, its hourly curve, and what happened around it."""
    lat, lon = event["at"]
    ex, base, ref = excess(city, event["day"], lat, lon, skip)
    inside, around = within(city.xy, lat, lon, core), within(city.xy, lat, lon, ring, core + 1e-6)
    curve, near = ex[:, inside].sum(1), ex[:, around].sum(1)
    use = np.arange(24) if span is None else np.array([i for i in range(24) if span[0] <= i <= span[1]])
    use = use[np.isfinite(curve[use])]
    peak = use[np.argmax(curve[use])]
    before = np.arange(max(0, peak - 8), max(1, peak - 1))
    ring_base = base[:, around].sum(1)
    return {"day": event["day"], "size": float(curve[peak]), "hour": HOURS[peak], "slot": int(peak), "curve": curve,
            "ring": near, "ring_share": float(near[before].sum() / ring_base[before].sum()), "ref": ref,
            "field": ex, "base": base}


def city_change(city, day, skip=()):
    """Share of the city's people who are in another cell than on an ordinary day, for each clock hour."""
    ref = city.reference_days(day, skip)
    if len(ref) < 2:
        return None
    y = city.data[city.at[day]]["tot"]
    base = np.median(np.stack([city.data[city.at[d]]["tot"] for d in ref]), 0)
    base = base * (y.sum(1) / np.maximum(base.sum(1), 1))[:, None]
    return np.abs(y - base).sum(1) / np.maximum(y.sum(1), 1)


def suspect_days(city, limit=2.0):
    """Days when the whole city differed from its ordinary days far more than usual: {day: worst hour's multiple}.

    A single event cannot do this. It is a fault in the published file, a storm or a long weekend, and a number read on such
    a day carries a warning.
    """
    change = {d: c for d in sorted(city.at) if d not in HOLIDAYS and (c := city_change(city, d)) is not None}
    if not change:
        return {}
    usual = np.median(np.stack(list(change.values())), 0)
    worst = {d: float((c / np.maximum(usual, 1e-9)).max()) for d, c in change.items()}
    return {d: round(w, 2) for d, w in worst.items() if w > limit}
