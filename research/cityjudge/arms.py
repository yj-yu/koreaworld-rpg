"""Forecasters. Each one sees the event sheet, the ordinary day, and only the events that ended before this one.

A forecast is a dict: ``size`` (people in the venue core at the peak), ``slot`` (peak hour, counted from 06:00) and
``field`` ([24 slots, cells], people added to or taken from the ordinary day).
"""
from __future__ import annotations

import numpy as np

from grid import CELL, to_metres, within

SCOPE = 3000.0          # metres around the venue in which a past event is copied
COMES_EARLY = 3.0       # hours before the start when the first people arrive (the patch's assumption)
LEAVES_IN = 1.5         # hours after the end until the last people have left (the patch's assumption)
STREET = {"countdown", "street concert", "fireworks", "christmas", "halloween"}


def start_hour(event):
    h, m = map(int, event["start"].split(":"))
    return h + m / 60


def family(event):
    return event["kind"] if event["kind"] in STREET else "match"


def _pack(city, venue, field):
    inside = within(city.xy, *venue["at"], venue["core"])
    curve = field[:, inside].sum(1)
    slot = int(np.argmax(curve))
    return {"size": float(curve[slot]), "slot": slot, "field": field}


def no_change(city, event, venue, past):
    return {"size": 0.0, "slot": None, "field": np.zeros((24, len(city.cells)), np.float32)}


def footprint(city, venue):
    """Share of the crowd in each cell: the open ground written in the event sheet, as a band around its lines."""
    step, half = 25.0, venue["width"] / 2
    w = np.zeros(len(city.cells))
    at = {(int(x // CELL), int(y // CELL)): i for i, (x, y) in enumerate(city.xy)}
    seen = set()
    for a, b in venue["open"]:
        ax, ay = to_metres(*a)
        bx, by = to_metres(*b)
        lo = np.minimum([ax, ay], [bx, by]) - half
        hi = np.maximum([ax, ay], [bx, by]) + half
        gx, gy = np.meshgrid(np.arange(lo[0], hi[0], step), np.arange(lo[1], hi[1], step))
        dx, dy = bx - ax, by - ay
        t = np.clip(((gx - ax) * dx + (gy - ay) * dy) / max(dx * dx + dy * dy, 1e-9), 0, 1)
        near = np.hypot(gx - ax - t * dx, gy - ay - t * dy) <= half
        for x, y in zip(gx[near], gy[near]):
            key = (int(x // step), int(y // step))
            cell = at.get((int(x // CELL), int(y // CELL)))
            if cell is not None and key not in seen:
                seen.add(key)
                w[cell] += 1
    return w / w.sum()


def presence(event):
    """Share of the full crowd present in each hour slot: a ramp up to the start, everyone until the end, a ramp down."""
    t = np.arange(0, 24, 1 / 12) + 6 + 1 / 24
    s, e = start_hour(event), start_hour(event) + event["hours"]
    p = np.clip(np.minimum((t - s + COMES_EARLY) / COMES_EARLY, (e + LEAVES_IN - t) / LEAVES_IN), 0, 1)
    return p.reshape(24, 12).mean(1)


def patch(city, event, venue, size):
    """The city as code: open the ground named in the sheet, let ``size`` people in and out around the hours named."""
    return _pack(city, venue, np.outer(presence(event), footprint(city, venue) * size).astype(np.float32))


def announced(city, event, venue, past):
    n = event.get("announced", {}).get("count") or venue.get("capacity")
    return patch(city, event, venue, n) if n else None


def pick(event, past):
    """The most similar earlier event: same place and family, then same family, then any street event."""
    fam = family(event)
    for test in (lambda e: e["venue"] == event["venue"] and family(e) == fam, lambda e: family(e) == fam,
                 lambda e: fam != "match" and family(e) != "match"):
        hit = [r for r in past if test(r["event"])]
        if hit:
            return max(hit, key=lambda r: r["event"]["day"])
    return None


def move(city, field, venue_from, venue_to, slots):
    """Carry an excess field to another venue (whole cells) and another start (whole hours)."""
    ax, ay = to_metres(*venue_from["at"])
    bx, by = to_metres(*venue_to["at"])
    dx, dy = round((bx - ax) / CELL), round((by - ay) / CELL)
    out = np.zeros_like(field)
    keep = within(city.xy, *venue_from["at"], SCOPE)
    at = {(int(x // CELL), int(y // CELL)): i for i, (x, y) in enumerate(city.xy)}
    src = np.where(keep)[0]
    dst = np.array([at.get((int(city.xy[i, 0] // CELL) + dx, int(city.xy[i, 1] // CELL) + dy), -1) for i in src])
    src, dst = src[dst >= 0], dst[dst >= 0]
    for s in range(24):
        if 0 <= s - slots < 24:
            out[s, dst] = np.nan_to_num(field[s - slots, src])
    return out


def nearest(city, event, venue, past):
    r = pick(event, past)
    if r is None:
        return None
    return _pack(city, venue, move(city, r["field"], r["venue"], venue, round(start_hour(event) - start_hour(r["event"]))))


def venue_mean(city, event, venue, past, alike=lambda e, f: family(e) == family(f)):
    same = [r for r in past if r["event"]["venue"] == event["venue"] and alike(r["event"], event)]
    if not same:
        return None
    f = [move(city, r["field"], venue, venue, round(start_hour(event) - start_hour(r["event"]))) for r in same]
    return _pack(city, venue, np.mean(f, 0))


def kind_mean(city, event, venue, past):
    """Average of the earlier events of exactly this kind here (a league match with league matches, a national one with those)."""
    return venue_mean(city, event, venue, past, lambda e, f: e["kind"] == f["kind"]) or venue_mean(city, event, venue, past)


def patch_past(city, event, venue, past):
    """When and where from the patch, how many from the nearest earlier event."""
    r = pick(event, past)
    return None if r is None else patch(city, event, venue, max(r["size"], 0.0))


ARMS = {"no change": no_change, "announced number": announced, "nearest past event": nearest,
        "venue average": venue_mean, "same kind average": kind_mean, "city patch, size from the past": patch_past}
