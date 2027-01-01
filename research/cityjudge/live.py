"""Forecasts written down before anyone can know the answer.

    python live.py lock  --data DIR data/live/2026-12-25.targets.json     # writes ....lock.json and prints its sha256
    python live.py patch --data DIR data/live/2026-12-25.patches.py       # runs the patches for that lock, writes ....patches.lock.json
    python live.py check --data DIR data/live/2026-12-25.lock.json        # after the headcounts are out

The targets file names the places, the days and one worded forecast each. ``lock`` adds what the past alone says
(the latest past event and the mean of all past events). ``patch`` adds forecasts by cell and hour, written as programs
(patches.py). A lock file must be in the git history, or its hash posted, before the day it speaks about is published.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

import numpy as np

import patches
from grid import within
from judge import HOLIDAYS, HOURS, City, day_add, excess, read, weekday


def sundays(city, day, skip):
    ref = [d for n in range(-35, 36) if (d := day_add(day, n)) in city.at and weekday(d) == 6
           and d not in HOLIDAYS and d not in skip]
    if len(ref) < 2:
        raise ValueError(f"{day}: only {len(ref)} Sundays to compare with")
    return ref


def change(city, t, day, skip):
    """[24 slots, cells] people above the ordinary day, compared as ``measure`` compares them."""
    if t.get("reference") != "sundays":
        return excess(city, day, *t["at"], skip)[0]
    return city.night(day) - np.nanmedian([city.night(d) for d in sundays(city, day, skip)], 0)


def scope(city, t):
    """Slots and cells in which a field is scored, the same as in score.py; a sunrise is over by ten."""
    a, b = t["span"]
    hours = range(0, 4) if t.get("reference") == "sundays" else range(max(0, a - 4), min(23, b + 3) + 1)
    return list(hours), np.where(within(city.xy, *t["at"], max(1500.0, t["core"] + 500)))[0]


def measure(city, t, day, skip):
    """Peak above an ordinary day inside the target's hours: (people, hour)."""
    if t.get("reference") != "sundays":
        r = read(city, {"day": day, "at": t["at"]}, skip, core=t["core"], span=t["span"])
        return r["size"], r["hour"]
    inside = within(city.xy, *t["at"], t["core"])                # a holiday morning is compared with Sundays
    base = np.nanmedian([city.night(d)[:, inside].sum(1) for d in sundays(city, day, skip)], 0)
    ex = city.night(day)[:, inside].sum(1) - base
    a, b = t["span"]
    s = a + int(np.nanargmax(ex[a:b + 1]))
    return float(ex[s]), HOURS[s]


def digest(d):
    return hashlib.sha256(json.dumps(d, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


def lock(city, sheet):
    busy = {d for t in sheet["targets"] for d in (*t["past"], t["day"])}
    out = {k: v for k, v in sheet.items() if k != "targets"}
    out["targets"] = []
    for t in sheet["targets"]:
        past = {d: measure(city, t, d, busy) for d in t["past"]}
        last = past[max(past)]
        out["targets"].append({**t, "past_measured": {d: [round(s), h] for d, (s, h) in past.items()}, "forecasts": {
            "no change": {"size": 0}, "nearest past event": {"size": round(last[0]), "hour": last[1]},
            "average of past events": {"size": round(float(np.mean([s for s, _ in past.values()]))), "hour": last[1]},
            "words": t["words"]}})
    return {"body": out, "sha256": digest(out)}


def busy_days(locked):
    return {d for t in locked["body"]["targets"] for d in (*t["past"], t["day"])}


def lock_patches(city, locked, path):
    """Run every patch of the file on the past the lock knew, and write down what it says for each cell and hour."""
    made, busy = patches.load(path), busy_days(locked)
    out = {"written": locked["body"]["written"], "note": made.__doc__.strip(), "for": locked["sha256"],
           "program": hashlib.sha256(Path(path).read_bytes()).hexdigest(), "targets": []}
    for t in locked["body"]["targets"]:
        place = patches.Place(city, t, {d: change(city, t, d, busy) for d in t["past"]})
        field = made.PATCHES[t["id"]](place)
        hours, cells = scope(city, t)
        core = field[:, within(city.xy, *t["at"], t["core"])].sum(1)
        a, b = t["span"]
        s = a + int(np.argmax(core[a:b + 1]))
        out["targets"].append({"id": t["id"], "size": round(float(core[s])), "hour": HOURS[s], "hours": [HOURS[h] for h in hours],
                               "cells": {str(city.cells[c]): [round(float(v)) for v in field[hours, c]] for c in cells}})
    return {"body": out, "sha256": digest(out)}


def field_errors(city, t, busy, patch):
    """Field error of a copy of the last event, of the mean of the past ones and of the patch; no change scores 1."""
    hours, cells = scope(city, t)
    pick = lambda f: np.nan_to_num(f)[np.ix_(hours, cells)]
    real = pick(change(city, t, t["day"], busy))
    past = {d: pick(change(city, t, d, busy)) for d in t["past"]}
    said = np.array([patch["cells"].get(str(city.cells[c]), [0] * len(hours)) for c in cells], np.float32).T
    err = lambda f: round(float(np.abs(real - f).sum() / np.abs(real).sum()), 2)
    return {"nearest past event": err(past[max(past)]), "average of past events": err(np.mean(list(past.values()), 0)),
            "city patch": err(said)}


def check(city, locked, coded=None):
    for d in (locked, coded):
        if d and digest(d["body"]) != d["sha256"]:
            raise SystemExit("the lock file was changed after it was written")
    busy = busy_days(locked)
    coded = {t["id"]: t for t in coded["body"]["targets"]} if coded else {}
    rows = []
    for t in locked["body"]["targets"]:
        try:
            size, hour = measure(city, t, t["day"], busy)
        except (ValueError, KeyError) as e:
            rows.append({"id": t["id"], "open": str(e)})
            continue
        said = {**t["forecasts"], **({"city patch": coded[t["id"]]} if t["id"] in coded else {})}
        rows.append({"id": t["id"], "measured": round(size), "hour": hour, "factor": {
            k: None if f["size"] <= 0 or size <= 0 else round(float(np.exp(abs(np.log(f["size"] / size)))), 2)
            for k, f in said.items()}, "in_range": t["words"]["low"] <= size <= t["words"]["high"]})
        if t["id"] in coded:
            rows[-1]["field"] = field_errors(city, t, busy, coded[t["id"]])
    return rows


def write_once(path, d, **how):
    if path.exists():
        raise SystemExit(f"{path} exists already; a lock is written once")
    path.write_text(json.dumps(d, ensure_ascii=False, **how) + "\n", encoding="utf-8")
    print("sha256", d["sha256"])


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("what", choices=["lock", "patch", "check"])
    ap.add_argument("file", type=Path)
    ap.add_argument("--data", type=Path, required=True)
    a = ap.parse_args()
    c = City(a.data)
    text = lambda p: json.loads(p.read_text(encoding="utf-8"))
    beside = lambda old, new: a.file.with_name(a.file.name.replace(old, new))
    if a.what == "lock":
        r = lock(c, text(a.file))
        for t in r["body"]["targets"]:
            print(t["id"], t["past_measured"], {k: v["size"] for k, v in t["forecasts"].items()})
        write_once(beside(".targets.json", ".lock.json"), r, indent=1)
    elif a.what == "patch":
        r = lock_patches(c, text(beside(".patches.py", ".lock.json")), a.file)
        for t in r["body"]["targets"]:
            print(t["id"], t["size"], t["hour"], len(t["cells"]), "cells")
        write_once(beside(".patches.py", ".patches.lock.json"), r)
    else:
        coded = beside(".lock.json", ".patches.lock.json")
        for r in check(c, text(a.file), text(coded) if coded.exists() else None):
            print(json.dumps(r, ensure_ascii=False))
