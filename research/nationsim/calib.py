"""Calibration of the synthetic population to measured Korean statistics (regions.load_korea(calib="kosis")).

Input: research/nationsim/data/kosis_calib.json (built by build_kosis.py from files already in the repo; sources,
years and licence inside). What it changes, after the capacity cells are attached:

- Region residents (MEASURED totals, partly estimated split; with regions.load_korea(detail="metro") a sigungu goes
  to its own region "sido/<name>" or to the regions "sido/<name> <gu>" instead of the stored atlas targets): every sigungu of the 2026-11 resident registration
  keeps its share of its sido, applied to the 2024-12 sido total (KOSIS DT_1B04005N), so the 17 sido totals equal the
  2024 registration exactly. A sigungu that maps to several atlas regions (수원시 -> 4 entries) is split by the
  regions' residential building capacity (estimated); without cells equally. Seoul gu get their own sigungu counts
  (replacing the living population weights). Regions fed only by their own sigungu get estimated = False.
- Region jobs: each sido's job weights are rescaled to the 2023 Census on Establishments workers of that sido
  (measured total; the split inside a sido stays by building capacity, Seoul gu by living population at 14:00).
- Age per region (regions.age_w, R x 14 shares, population.AGE_BANDS): the 2024 sido age table, with each region's
  65+ share tilted to its sigungu's measured 65+ share (2026-11) by iterative proportional fitting inside the sido, so
  the sido band totals stay exact. population.build draws the age band from the home region's row. Roles follow
  from age through population.ROLE_BY_AGE (still the national ESTIMATED table).
- Commuting (regions.od, used by population.build when od is not given): the gravity model's decay is fitted so the
  share of Seoul, Incheon and Gyeonggi resident commuters working in another of these three sido matches the 2020
  census flows (measured numerators; the denominator, employed residents = jobs + out - in commuters, is derived);
  then a factor per ordered sido pair of the three makes each of the six flows match. Outside the capital region
  only the fitted decay applies (no measured flows in the repo).
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np

DEFAULT_PATH = Path(__file__).resolve().parent / "data" / "kosis_calib.json"
CAPITAL = ("서울", "인천", "경기")
DECAY_GRID_M = tuple(float(v) for v in np.round(np.geomspace(2000.0, 80000.0, 81), -1))
SE_COMMUTE = 0.3  # share of self employed using the gravity destination (population.build: 70 percent stay local)


def load(path: str | Path = DEFAULT_PATH) -> dict:
    return json.loads(Path(path).read_text("utf8"))


def _sido_idx(regions, sido_names):
    from .regions import sido_of
    pos = {s: i for i, s in enumerate(sido_names)}
    return np.array([pos[s] for s in sido_of(regions)], np.int64)


def region_people(regions, data: dict):
    """Residents, 65+ and the measured flag per region from the sigungu table (see module doc)."""
    R = len(regions)
    idx = {k: i for i, k in enumerate(regions.keys)}
    sido = data["sido"]
    spop = dict(zip(sido, data["sido_pop"]))
    tot = {}
    for sd, _n, p, _o, _h, _t in data["sgg"]:
        tot[sd] = tot.get(sd, 0) + p
    cap = None
    if regions.cells is not None and regions.cells.region is not None:
        cap = np.bincount(regions.cells.region, weights=regions.cells.res, minlength=R)
    res, o65 = np.zeros(R), np.zeros(R)
    feeders = np.zeros(R, np.int64)
    own = np.zeros(R, bool)
    detail = bool(regions.meta.get("detail"))
    for sd, nm, p, o, how, targets in data["sgg"]:
        k = spop[sd] / tot[sd]
        if detail:  # regions.load_korea(detail=...): a sigungu feeds its own region(s) "sd/nm" or "sd/nm <gu>"
            own_keys = [key for key in regions.keys if key == f"{sd}/{nm}" or key.startswith(f"{sd}/{nm} ")]
            if own_keys:
                targets, how = own_keys, ("gu" if len(own_keys) == 1 else "name")
        ti = np.array([idx[t] for t in targets if t in idx], np.int64)
        if not len(ti):
            continue
        w = cap[ti] if cap is not None else np.ones(len(ti))
        w = w / w.sum() if w.sum() > 0 else np.full(len(ti), 1.0 / len(ti))
        res[ti] += p * k * w
        o65[ti] += o * k * w
        feeders[ti] += 1
        if how in ("gu", "name") and len(ti) == 1:
            own[ti] = True
    measured = own & (feeders == 1)
    return res, o65, measured


def age_table(regions, data: dict, res: np.ndarray, o65: np.ndarray) -> np.ndarray:
    """R x 14 age shares: sido band counts split over the sido's regions, with region 65+ totals from the sigungu
    table (rescaled to the sido 65+ total) and the remaining bands proportional; IPF inside each sido."""
    sid = _sido_idx(regions, data["sido"])
    A = np.asarray(data["sido_age"], np.float64)       # 17 x 14 people
    old = np.zeros(A.shape[1], bool); old[-2:] = True  # 65-69, 70+
    out = np.zeros((len(regions), A.shape[1]))
    for s in range(A.shape[0]):
        m = np.flatnonzero(sid == s)
        if not len(m):
            continue
        r = res[m]
        if r.sum() <= 0:
            out[m] = A[s] / A[s].sum()
            continue
        r = r * A[s].sum() / r.sum()
        ro = o65[m] * A[s, old].sum() / max(o65[m].sum(), 1e-300)
        ro = np.minimum(ro, r)
        for sel, rows in ((old, ro), (~old, r - ro)):
            cols = A[s, sel]
            M = np.outer(np.maximum(rows, 0), cols / cols.sum())
            for _ in range(50):
                M *= (cols / np.maximum(M.sum(0), 1e-300))[None, :]
                M *= (rows / np.maximum(M.sum(1), 1e-300))[:, None]
            out[np.ix_(m, np.flatnonzero(sel))] = M
        rs = out[m].sum(1, keepdims=True)
        out[m] = np.where(rs > 0, out[m] / np.maximum(rs, 1e-300), A[s] / A[s].sum())
    return out


def commuters(regions, age_w: np.ndarray) -> np.ndarray:
    """Expected commuters (workers plus self employed who use the gravity destination) per region, in people."""
    from .archetypes import SELF_EMPLOYED, WORKER
    from .population import ROLE_BY_AGE
    rate = ROLE_BY_AGE[:, WORKER] + SE_COMMUTE * ROLE_BY_AGE[:, SELF_EMPLOYED]
    return regions.residents * (age_w @ rate)


def measured_commute(data: dict):
    """3 x 3 measured shares (origin row, destination column, CAPITAL order, diagonal = stay inside) of employed
    residents, the flows and the derived employed residents per sido."""
    sido = data["sido"]
    jobs = {s: data["sido_jobs"][sido.index(s)] for s in CAPITAL}
    F = np.zeros((3, 3))
    for a, b, v in data["commute"]:
        F[CAPITAL.index(a), CAPITAL.index(b)] = v
    emp = np.array([jobs[s] + F[i].sum() - F[:, i].sum() for i, s in enumerate(CAPITAL)])
    S = F / emp[:, None]
    np.fill_diagonal(S, 1 - S.sum(1))
    return S, F, emp


def sido_flows(regions, od: np.ndarray, weight: np.ndarray, sido_names) -> np.ndarray:
    """17 x 17 expected commuter flows (people) between sido from a region OD weight matrix."""
    sid = _sido_idx(regions, sido_names)
    P = od / np.maximum(od.sum(1, keepdims=True), 1e-300)
    G = np.zeros((len(regions), len(sido_names)))
    for s in range(len(sido_names)):
        G[:, s] = P[:, sid == s].sum(1)
    out = np.zeros((len(sido_names), len(sido_names)))
    np.add.at(out, sid, G * weight[:, None])
    return out


def capital_shares(regions, od, weight, sido_names) -> np.ndarray:
    F = sido_flows(regions, od, weight, sido_names)
    ci = [sido_names.index(s) for s in CAPITAL]
    return F[np.ix_(ci, ci)] / F[ci].sum(1, keepdims=True)


def fit_od(regions, data: dict, weight: np.ndarray, cap_m: float = 60000.0):
    """Fitted gravity decay and capital region pair factors; returns (od, info)."""
    from .population import gravity
    sido = data["sido"]
    S, F, emp = measured_commute(data)
    t_cross = F.sum() / emp.sum()  # all six flows over the employed residents of the three sido
    best = None
    for dm in DECAY_GRID_M:
        g = gravity(regions, dm, cap_m)
        M = sido_flows(regions, g, weight, sido)
        ci = [sido.index(s) for s in CAPITAL]
        sub = M[np.ix_(ci, ci)]
        cross = (sub.sum() - np.trace(sub)) / M[ci].sum()
        err = abs(cross - t_cross)
        if best is None or err < best[0] - 1e-12:
            best = (err, dm, cross)
    _e, decay, cross0 = best
    od = gravity(regions, decay, cap_m)
    sid = _sido_idx(regions, sido)
    ci = [sido.index(s) for s in CAPITAL]
    K = np.ones((3, 3))
    for _ in range(200):
        cur = capital_shares(regions, od, weight, sido)
        step = np.ones((3, 3))
        for i in range(3):
            for j in range(3):
                if i != j and cur[i, j] > 0:
                    step[i, j] = S[i, j] / cur[i, j]
        if np.abs(step - 1).max() < 1e-9:
            break
        K *= step
        for i in range(3):
            for j in range(3):
                if i != j:
                    od[np.ix_(sid == ci[i], sid == ci[j])] *= step[i, j]
    info = {"decay_m": decay, "cap_m": cap_m, "decay_grid_m": [DECAY_GRID_M[0], DECAY_GRID_M[-1], len(DECAY_GRID_M)],
            "capital_cross_target": round(float(t_cross), 6), "capital_cross_fitted_decay": round(float(cross0), 6),
            "pair_factor": {f"{CAPITAL[i]}->{CAPITAL[j]}": round(float(K[i, j]), 6)
                            for i in range(3) for j in range(3) if i != j}}
    return od, info


def apply(regions, data: dict | None = None, path: str | Path = DEFAULT_PATH, fit_commute: bool = True):
    """Calibrate regions in place (see module doc) and return them."""
    data = data if data is not None else load(path)
    res, o65, measured = region_people(regions, data)
    sid = _sido_idx(regions, data["sido"])
    job = regions.jobs.astype(np.float64).copy()
    for s, tot in enumerate(data["sido_jobs"]):
        m = sid == s
        base = job[m] if job[m].sum() > 0 else res[m]
        job[m] = tot * base / max(base.sum(), 1e-300)
    regions.residents, regions.jobs, regions.estimated = res, job, ~measured
    regions.age_w = age_table(regions, data, res, o65)
    meta = dict(regions.meta)
    meta["sources"] = list(meta.get("sources", [])) + ["research/nationsim/data/kosis_calib.json"]
    meta["note"] = ("kosis calibration: region residents from sigungu resident registration shares on 2024 sido "
                    "totals, sido job totals from the 2023 establishment census, age by region, gravity fitted to "
                    "2020 capital region commuting; split of multi region sigungu and placement inside a region by "
                    "building capacity (estimated)")
    meta["calib"] = {"name": "kosis", "file": "research/nationsim/data/kosis_calib.json",
                     "sido_pop_year": "2024-12", "sgg_share_period": "2026-11", "jobs_year": 2023,
                     "commute_year": 2020, "measured_regions": int(measured.sum())}
    regions.meta = meta
    if fit_commute:
        od, info = fit_od(regions, data, commuters(regions, regions.age_w))
        regions.od = od
        regions.meta["gravity"] = info
    return regions


# ---------------------------------------------------------------------------------------------- validation


def validate(n: int = 400_000, seed: int = 2026, data: dict | None = None) -> dict:
    """Before (default load_korea) and after (calib="kosis") against the measured numbers, from built populations
    (sido population and age shares) and from the OD weights (commuter shares, expected values)."""
    from . import population, regions as rg
    from .archetypes import SELF_EMPLOYED, WORKER
    data = data if data is not None else load()
    sido = data["sido"]
    meas_pop = np.asarray(data["sido_pop"], np.float64)
    meas_age = np.asarray(data["sido_age"], np.float64)
    out = {"sido": sido, "measured_pop": meas_pop.tolist(),
           "measured_age_share": (meas_age / meas_age.sum(1, keepdims=True)).tolist()}
    S, F, emp = measured_commute(data)
    out["measured_capital"] = S.tolist()
    for tag, kw in (("before", {}), ("after", {"calib": "kosis"})):
        R = rg.load_korea(**kw)
        p = population.build(R, n, seed)
        sid = _sido_idx(R, sido)[p.region]
        scale = p.meta["agent_scale"]
        pop = np.bincount(sid, minlength=17) * scale
        age = np.zeros((17, 14))
        np.add.at(age, (sid, p.age), 1.0)
        aw = R.age_w if getattr(R, "age_w", None) is not None else np.tile(population.AGE_W, (len(R), 1))
        od = R.od if getattr(R, "od", None) is not None else population.gravity(R)
        w = commuters(R, aw)
        Fm = sido_flows(R, od, w, sido)
        cross_all = 1 - np.trace(Fm) / Fm.sum()
        # agent level: workers whose work cell lies in another sido (cells carry the region)
        c = R.cells
        wk = p.role == WORKER
        wi = c.lookup(np.floor(p.work_x[wk] / c.cell_m).astype(int), np.floor(p.work_z[wk] / c.cell_m).astype(int))
        ok = wi >= 0
        wsid = _sido_idx(R, sido)[c.region[wi[ok]]]
        hsid = sid[wk][ok]
        cap = np.isin(hsid, [sido.index(s) for s in CAPITAL])
        out[tag] = {
            "pop": pop.tolist(), "age_share": (age / np.maximum(age.sum(1, keepdims=True), 1)).tolist(),
            "capital": capital_shares(R, od, w, sido).tolist(), "cross_sido_all": float(cross_all),
            "agent_cross_sido_workers": float((wsid != hsid).mean()),
            "agent_cross_capital_workers": float((wsid[cap] != hsid[cap]).mean()),
            "roles": np.bincount(p.role, minlength=6).tolist(), "se_role": SELF_EMPLOYED,
            "worker_km_median": float(np.median(np.hypot(p.work_x[wk] - p.home_x[wk], p.work_z[wk] - p.home_z[wk]))
                                      / 1000.0),
            "gravity": R.meta.get("gravity", {"decay_m": 15000.0, "cap_m": 60000.0}),
        }
    return out


def table(v: dict) -> str:
    """Markdown tables for the README from validate()."""
    from .population import AGE_BANDS
    sido = v["sido"]
    mp = np.array(v["measured_pop"])
    b, a = np.array(v["before"]["pop"]), np.array(v["after"]["pop"])
    lines = ["| sido | measured 2024-12 | before | err | after | err |", "|---|---:|---:|---:|---:|---:|"]
    for i, s in enumerate(sido):
        lines.append(f"| {s} | {mp[i]:,.0f} | {b[i]:,.0f} | {100 * (b[i] / mp[i] - 1):+.1f}% | {a[i]:,.0f} | "
                     f"{100 * (a[i] / mp[i] - 1):+.1f}% |")
    mae_b = np.mean(np.abs(b / mp - 1)) * 100
    mae_a = np.mean(np.abs(a / mp - 1)) * 100
    lines.append(f"| mean abs error | | | {mae_b:.1f}% | | {mae_a:.1f}% |")
    lines.append("")
    ma = np.array(v["measured_age_share"]); ba = np.array(v["before"]["age_share"]); aa = np.array(v["after"]["age_share"])
    groups = (("0-9", [0]), ("10-19", [1, 2]), ("20-39", [3, 4, 5, 6]), ("40-64", [7, 8, 9, 10, 11]), ("65+", [12, 13]))
    assert len(AGE_BANDS) == 14
    nat_w = mp / mp.sum()
    lines += ["| age group | measured national | before | after | sido max abs diff before | after |",
              "|---|---:|---:|---:|---:|---:|"]
    for name, cols in groups:
        m_, b_, a_ = ma[:, cols].sum(1), ba[:, cols].sum(1), aa[:, cols].sum(1)
        lines.append(f"| {name} | {100 * (m_ @ nat_w):.1f}% | {100 * (b_ @ (b / b.sum())):.1f}% | "
                     f"{100 * (a_ @ (a / a.sum())):.1f}% | {100 * np.abs(b_ - m_).max():.1f} pt | "
                     f"{100 * np.abs(a_ - m_).max():.1f} pt |")
    lines.append("")
    ms, bs, as_ = np.array(v["measured_capital"]), np.array(v["before"]["capital"]), np.array(v["after"]["capital"])
    lines += ["| commuters (share of employed residents of the origin) | measured 2020 | before | after |",
              "|---|---:|---:|---:|"]
    for i, o in enumerate(CAPITAL):
        for j, d in enumerate(CAPITAL):
            if i != j:
                lines.append(f"| {o} -> {d} | {100 * ms[i, j]:.1f}% | {100 * bs[i, j]:.1f}% | {100 * as_[i, j]:.1f}% |")
    g = [f"{v[t]['gravity']['decay_m'] / 1000:.1f} km" for t in ("before", "after")]
    lines.append(f"| gravity decay | | {g[0]} | {g[1]} |")
    lines.append(f"| all commuters crossing a sido border (no national measurement) | | "
                 f"{100 * v['before']['cross_sido_all']:.1f}% | {100 * v['after']['cross_sido_all']:.1f}% |")
    lines.append(f"| sampled workers crossing a sido border, capital region | | "
                 f"{100 * v['before']['agent_cross_capital_workers']:.1f}% | "
                 f"{100 * v['after']['agent_cross_capital_workers']:.1f}% |")
    lines.append(f"| median home to work distance, workers | | {v['before']['worker_km_median']:.1f} km | "
                 f"{v['after']['worker_km_median']:.1f} km |")
    return "\n".join(lines)


if __name__ == "__main__":
    import argparse
    ap = argparse.ArgumentParser(description="print the before / after validation tables (markdown)")
    ap.add_argument("--agents", type=int, default=400_000)
    ap.add_argument("--seed", type=int, default=2026)
    a = ap.parse_args()
    print(table(validate(a.agents, a.seed)))
