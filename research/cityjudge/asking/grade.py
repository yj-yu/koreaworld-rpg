"""Compare what the model and the residents said with what the city did. Needs NumPy, no download and no model.

python3 grade.py                                 prints the tables from data/answers.json
python3 grade.py keep answers.npz [more.npz]     writes data/answers.json from the raw answers of ask.py
"""
import json
import sys
from pathlib import Path

import numpy as np

import residents
import words

HERE = Path(__file__).parent / "data"
CENTER, OUTSIDE = slice(0, words.CENTER), slice(words.CENTER, None)
TRAINED_UNTIL = "20250131"                                       # Gemma 4's model card: training data end in January 2025


def quantile(v, q):
    return int(np.searchsorted(np.cumsum(v) / v.sum(), q))


def keep(paths):
    """The raw answers are whole distributions. This keeps their quantiles and the chance of a yes."""
    a = {}
    for p in paths:
        d = np.load(p)
        for k in d.files:
            if not k.startswith("keys_"):
                a.update({tuple(json.loads(j)): v for j, v in zip(d["keys_" + k], d[k])})
    out = {"words": [], "places": {}, "plans": {}, "turned": {}}
    for i in range(len(words.EVENTS)):
        row = {}
        for b in ("plan", "past"):
            v = a.get(("words", i, b, "size"))
            if v is None:
                continue
            v = v.copy()
            for n in range(1, 10):                               # "1,000,000" begins like "1,000"; 999 stands for a million or more
                more = v[n] * a[("million", i, b, n)][0]
                v[n] -= more
                v[999] += more
            row[b] = {"size": [1000 * quantile(v, q) for q in (0.1, 0.5, 0.9)], "hour": int(np.argmax(a[("words", i, b, "hour")][:24])),
                      "ring": quantile(a[("words", i, b, "ring")], 0.5) - 100}
        out["words"].append(row)
    spots = range(len(words.PLACES))
    for n in words.NEWS:
        out["places"][n] = [quantile(a[("places", n, j)], 0.5) for j in spots]
        for kind in residents.ASK:
            who = sorted({k[1] for k in a if k[0] == kind and k[2] == n})
            out[kind][n] = {i: [round(float(a[kind, i, n, j][0] / a[kind, i, n, j][:2].sum()), 4) for j in spots] for i in who}
    return out


def factor(said, real):
    return float(np.exp(abs(np.log(max(said, 500) / real))))


def sizes(answers, events=words.EVENTS):
    """Every event after the end of the training data: by which factor the model misses its size, and whether its own range holds it."""
    rows = []
    for r, a in zip(events, answers["words"]):
        if r["event"]["day"] <= TRAINED_UNTIL:
            continue
        for b, x in a.items():
            low, middle, high = x["size"]
            rows.append({"family": words.family(r), "arm": b, "factor": factor(middle, r["size"]), "inside": low <= r["size"] <= high,
                         "ring": x["ring"], "ring_real": 100 * r["away"]})
    return rows


def change(yes, weigh=residents.weights):
    """Percent change of the visits to each neighborhood against the same residents on the plain Saturday, and pooled over the center and the rest."""
    out = {}
    for n, p in yes.items():
        if n == "none":
            continue
        w = np.asarray(weigh([int(i) for i in p]))
        now, plain = w @ np.array(list(p.values())), w @ np.array([yes["none"][i] for i in p])
        pooled = lambda k: 100 * (now[k].sum() / plain[k].sum() - 1)
        out[n] = {"each": 100 * (now / plain - 1), "center": pooled(CENTER), "outside": pooled(OUTSIDE)}
    return out


def main():
    answers = json.loads((HERE / "answers.json").read_text(encoding="utf-8"))
    city = json.loads((HERE / "facts.json").read_text(encoding="utf-8"))["saturdays"]
    rows = sizes(answers)
    for g in ("match", "night"):
        for b in ("plan", "past"):
            x = [r for r in rows if (r["family"], r["arm"]) == (g, b)]
            print(f"{g:6s} {b:5s} {len(x):2d} events, size missed by a factor of {np.median([r['factor'] for r in x]):.2f}, inside its own 80 % range "
                  f"{sum(r['inside'] for r in x)}, streets around off by {np.mean([abs(r['ring'] - r['ring_real']) for r in x]):.0f} points")
    said = {"model": {n: {"each": np.array(answers["places"][n]) - 100.0} for n in words.NEWS}}
    for kind, name in (("plans", "residents, first wording"), ("turned", "residents")):
        yes = answers[kind]
        who = [int(i) for i in yes["none"]]
        if kind == "turned":
            yes = {n: {i: [1 - q for q in v] for i, v in p.items()} for n, p in yes.items()}
        plain = float((np.array(residents.weights(who)) @ np.array(list(yes["none"].values()))).mean())
        print(f"{len(who)} {name}: {100 * plain:.0f} % keep the plan on a plain Saturday")
        said[name] = change(yes)
    for n in (n for n in words.NEWS if n != "none"):
        real = np.array(city.get(n, [0.0] * len(words.PLACES)))
        print(f"{n}: nothing announced for Seoul" if n not in city else f"{n}: the city {real[CENTER].mean():+.0f} % in the center, {real[OUTSIDE].mean():+.0f} % elsewhere; a forecast of no change misses by {abs(real).mean():.0f}")
        for name, v in said.items():
            v = v[n]
            print(f"   {name:24s} {v.get('center', v['each'][CENTER].mean()):+.0f} % in the center, {v.get('outside', v['each'][OUTSIDE].mean()):+.0f} % elsewhere, "
                  f"misses by {abs(v['each'] - real).mean():.0f}")


if __name__ == "__main__":
    if sys.argv[1:2] == ["keep"]:
        out = keep(sys.argv[2:])
        (HERE / "answers.json").write_text(json.dumps(out, separators=(",", ":")) + "\n", encoding="utf-8")
    else:
        main()
