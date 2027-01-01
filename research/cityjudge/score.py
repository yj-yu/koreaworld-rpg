"""Score every forecaster on every event whose headcounts are out.

    python score.py --data DIR [--people all] [--out results.json]

size    how many times too high or too low the peak is (1 is perfect)
hours   distance between the forecast peak hour and the real one
field   sum of cell errors over sum of real change, within 1.5 km, from 4 hours before the start to 3 hours after the end
        (no change scores 1; ``floor`` is what ordinary days score against each other, so no forecast can go below it)
away    change in the ring 0.7 to 3 km out before the crowd peaks, in percent of the people normally there
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np

from arms import ARMS, patch, start_hour
from grid import within
from judge import City, excess, read, suspect_days

HERE = Path(__file__).resolve().parent
RADIUS = 1500.0         # metres around the venue in which cells are scored; wider for the fireworks
KNOWN = "city patch, size known"


def load_events(path=HERE / "data" / "events.json"):
    d = json.loads(Path(path).read_text(encoding="utf-8"))
    return d["venues"], d["events"]


def window(event):
    s = start_hour(event) - 6
    return max(0, int(s) - 4), min(23, int(np.ceil(s + event["hours"])) + 3)


def core_span(event):
    s = start_hour(event) - 6
    return max(0, int(s) - 1), min(23, int(np.ceil(s + event["hours"])))


def outcome(city, event, venue, skip):
    r = read(city, {"day": event["day"], "at": venue["at"]}, skip, core=venue["core"], ring=max(3000.0, venue["core"] + 2300),
             span=core_span(event))
    return {**r, "event": event, "venue": venue}


def scored(city, venue):
    return within(city.xy, *venue["at"], max(RADIUS, venue["core"] + 500))


def field_error(city, event, venue, real, forecast):
    near = scored(city, venue)
    a, b = window(event)
    y, f = np.nan_to_num(real[a:b + 1][:, near]), forecast[a:b + 1][:, near]
    return float(np.abs(y - f).sum() / np.abs(y).sum())


def floor(city, event, venue, real, skip):
    """Same sum on ordinary days: the part of the change that is only day-to-day noise."""
    near = scored(city, venue)
    a, b = window(event)
    total = np.abs(np.nan_to_num(real["field"][a:b + 1][:, near])).sum()
    out = []
    for d in real["ref"][:6]:
        try:
            ex, _, _ = excess(city, d, *venue["at"], skip | {event["day"], d})
        except ValueError:
            continue
        out.append(np.abs(np.nan_to_num(ex[a:b + 1][:, near])).sum() / total)
    return float(np.median(out)) if out else None


def run(city, venues, events, arms=ARMS, with_floor=True):
    listed = {}
    for e in events:
        listed.setdefault(e["venue"], set()).add(e["day"])
    past, rows, suspect = [], [], suspect_days(city)
    for e in sorted(events, key=lambda e: (e["day"], e["start"])):
        v, skip = venues[e["venue"]], listed[e["venue"]]
        if not city.has(e["day"]):
            continue
        try:
            real = outcome(city, e, v, skip)
        except ValueError:
            continue
        row = {"id": e["id"], "kind": e["kind"], "size": real["size"], "slot": real["slot"], "away": real["ring_share"],
               "refs": len(real["ref"]), "official": e.get("official", {}).get("count"),
               "announced": e.get("announced", {}).get("count"), "arms": {}}
        if e["day"] in suspect:
            row["warning"] = f"the whole city was {suspect[e['day']]} times further from its ordinary days than usual"
        if with_floor:
            row["floor"] = floor(city, e, v, real, skip)
        before = [r for r in past if r["event"]["day"] < e["day"]]
        made = {name: arm(city, e, v, before) for name, arm in arms.items()}
        made[KNOWN] = patch(city, e, v, max(real["size"], 0.0))     # not a forecast: it is told how many came
        for name, f in made.items():
            if f is None:
                continue
            row["arms"][name] = {
                "size": f["size"], "slot": f["slot"],
                "factor": None if f["size"] <= 0 or real["size"] <= 0 else float(np.exp(abs(np.log(f["size"] / real["size"])))),
                "hours": None if f["slot"] is None else abs(f["slot"] - real["slot"]),
                "field": field_error(city, e, v, real["field"], f["field"])}
        rows.append(row)
        past.append(real)
    return rows


def table(rows, arms=(*ARMS, KNOWN)):
    """Medians per forecaster over the events that every listed forecaster could answer."""
    groups = {"matches": [r for r in rows if "match" in r["kind"] or r["kind"] == "cup final"],
              "city nights": [r for r in rows if not ("match" in r["kind"] or r["kind"] == "cup final")]}
    out = {}
    for g, rs in groups.items():
        for a in arms:
            x = [r["arms"][a] for r in rs if a in r["arms"]]
            if x:
                med = lambda k: (lambda v: float(np.median(v)) if v else None)([y[k] for y in x if y[k] is not None])
                out[f"{g} | {a}"] = {"n": len(x), "factor": med("factor"), "hours": med("hours"), "field": med("field")}
        fl = [r["floor"] for r in rs if r.get("floor") is not None]
        if fl:
            out[f"{g} | floor"] = {"n": len(fl), "factor": None, "hours": None, "field": float(np.median(fl))}
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--data", type=Path, required=True)
    ap.add_argument("--out", type=Path)
    ap.add_argument("--people", choices=["tot", "all"], default="tot", help="Korean nationals, or everybody (see build.py)")
    a = ap.parse_args()
    venues, events = load_events()
    rows = run(City(a.data, people=a.people), venues, events)
    for r in rows:
        print(f"{r['id']:44s} measured {r['size']:8.0f} official {r['official'] or 0:7d} away {100 * r['away']:+5.1f}%  "
              + "  ".join(f"{k.split()[0]} {v['size']:7.0f}/{v['field']:.2f}" for k, v in r["arms"].items()))
    for k, v in table(rows).items():
        print(f"{k:50s}", {a: (round(b, 2) if isinstance(b, float) else b) for a, b in v.items()})
    if a.out:
        a.out.write_text(json.dumps({"events": rows, "table": table(rows)}, ensure_ascii=False, indent=1), encoding="utf-8")
