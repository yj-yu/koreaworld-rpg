"""Facts about ONE agent for a conversation (integration step 4: talking to a nationwide NPC).

Computed only on request ({"agent": id} over the WebSocket, see fanout.py and server.py), never per tick: one
closed form plan evaluation for a single agent on the host (numpy), about a millisecond. The server runs it in
its engine thread, so it reads the same state as the tile encoder.

    agent_info(engine, regions, i) -> dict (JSON ready)

Fields: id, archetype {id, name, role, variant}, role, age_band {band, label}, home and work (meters, server frame
of regions.py), region and work_region {key, sido, sigungu} (home region from the population; work region =
nearest region centre, like the cell assignment; with regions.load_korea(detail=...) also dong, near_station and
label, see _place), day (calendar game day of engine time), context (the day context
of the agent's region group: weekday, weather, event ...), params (the archetype parameter row of that context)
and factors (that row relative to the archetype's weekday clear baseline, the FACTORS of archetypes.py), plan (the
closed form segments of that day: stays and trips with times in seconds of the day, uncongested as in
plans.state_at), now (the engine's current segment; its plan day is day, or day + 1 once today's last trip home
ended, which is the last plan entry, or day - 1 during yesterday's last trip home) and game_s (engine time).
Everything about behaviour is ESTIMATED (archetype assumptions), and the output says so.
"""
from __future__ import annotations

import dataclasses
from types import SimpleNamespace

import numpy as np

from .archetypes import COLS, C, N_VARIANTS, ROLES, VARIANTS, base_table, role_of_archetype
from .backend import Backend
from .plans import ACT_NAMES, DAY, TRANSIT, chain, make_plan, q
from .population import AGE_BANDS

_H = Backend("numpy")
_BASE = base_table()


class _Groups:
    """rgroup[ids] for the host plan evaluation, computed for the asked ids only (no per agent array)."""

    def __init__(self, schedule, region):
        self.schedule, self.region = schedule, region

    def __getitem__(self, ids):
        return self.schedule.agent_groups(self.region[ids])


def _pop_view(engine) -> SimpleNamespace:
    """The host population arrays without copies (make_plan only indexes them with the asked ids)."""
    p = engine.pop_host
    ns = SimpleNamespace(seed=p.seed, n=p.n, **{f: getattr(p, f) for f in p.STATIC_FIELDS})
    if getattr(engine, "G", 1) > 1:
        ns.rgroup = _Groups(engine.schedule, p.region)
    return ns


def _region(regions, r: int, x: float | None = None, z: float | None = None) -> dict | None:
    if regions is None or not 0 <= r < len(regions.keys):
        return None
    key = regions.keys[r]
    sido, _, sgg = key.partition("/")
    out = {"key": key, "sido": sido, "sigungu": sgg}
    if x is not None and regions.meta.get("detail"):
        out.update(_place(sido, sgg, x, z))
    return out


PLACE_STATION_M = 1500.0      # "near <station>" only within this distance of the point


def _place_tables():
    """Cached (Seoul dongs: names, gu, x, z) and (rail stations of the combined network: names, x, z)."""
    global _PLACES
    if _PLACES is None:
        import json
        from . import regional
        from .regions import REPO, to_xz
        dn = json.loads((REPO / "public/data/seoul-dongs.json").read_text("utf8"))
        dx, dz = to_xz(np.array([d["lat"] for d in dn]), np.array([d["lon"] for d in dn]))
        st = json.loads((REPO / "public/data/subway-stations.json").read_text("utf8"))["stations"]
        names = [s["name"] for s in st]
        la, lo = [s["lat"] for s in st], [s["lon"] for s in st]
        rr = regional.load()
        for s in (rr or {}).get("stations", []):
            names.append(s["name"])
            la.append(s["lat"])
            lo.append(s["lon"])
        sx, sz = to_xz(np.array(la, np.float64), np.array(lo, np.float64))
        _PLACES = ([d["name"] for d in dn], [d["gu"] for d in dn], np.asarray(dx), np.asarray(dz),
                   names, np.asarray(sx), np.asarray(sz))
    return _PLACES


_PLACES = None


def _place(sido: str, sgg: str, x: float, z: float) -> dict:
    """Finer place names of a point, only with regions.load_korea(detail=...): dong (Seoul: the nearest of the 184
    named dong centres of public/data/seoul-dongs.json in the same gu), near_station (nearest station of the
    combined rail network within PLACE_STATION_M: Seoul subway plus data/regional_rail.json) and label ("부산
    해운대구 해운대역 근처", "서울 강남구 역삼동"). The repo has no dong names outside Seoul, so regional points get
    the gu and the nearest station. Positions approximate (ESTIMATED)."""
    dn, dg, dx, dz, sn, sx, sz = _place_tables()
    out = {}
    if sido == "서울":
        m = np.array([g == sgg for g in dg])
        if m.any():
            d2 = np.where(m, (dx - x) ** 2 + (dz - z) ** 2, np.inf)
            out["dong"] = dn[int(np.argmin(d2))]
    d2 = (sx - x) ** 2 + (sz - z) ** 2
    k = int(np.argmin(d2))
    if d2[k] <= PLACE_STATION_M ** 2:
        nm = sn[k]
        out["near_station"] = nm if nm.endswith("역") else nm + "역"
    parts = [sido, sgg]
    if "dong" in out:
        parts.append(out["dong"])
    elif "near_station" in out:
        parts.append(out["near_station"] + " 근처")
    out["label"] = " ".join(p for p in parts if p)
    return out


def _nearest_region(regions, x: float, z: float) -> int:
    return int(np.argmin((regions.x - x) ** 2 + (regions.z - z) ** 2))


def factors(row: np.ndarray, base: np.ndarray) -> dict:
    """Day row relative to the archetype's weekday clear baseline, in the terms of archetypes.FACTORS."""
    ratio = lambda k: round(float(row[C[k]] / base[C[k]]), 3) if base[C[k]] > 0 else None  # noqa: E731
    shift = lambda k: round(float(row[C[k]] - base[C[k]]), 3)  # noqa: E731
    dur = [float(row[C[k]] / base[C[k]]) for k in ("outing_dur_h", "evening_dur_h") if base[C[k]] > 0]
    return {"commute_factor": ratio("commute_p"), "lunch_out_factor": ratio("lunch_out_p"),
            "outing_factor": ratio("outing_p"), "evening_factor": ratio("evening_p"),
            "departure_shift_h": shift("dep_mean_h"), "outing_shift_h": shift("outing_start_h"),
            "evening_shift_h": shift("evening_start_h"),
            "duration_factor": round(sum(dur) / len(dur), 3) if dur else None,
            "leisure_radius_factor": ratio("leisure_radius_m"), "speed_factor": ratio("speed_scale")}


def day_plan(engine, i: int, d: int, pv: SimpleNamespace | None = None) -> list[dict]:
    """Closed form segments of agent i on plan day d (same rules as plans.state_at; trips uncongested).

    Each entry: act (activity name, "transit" for trips), dest (activity at the end), t0, t1 (seconds of plan day
    d, float32 exact like the engine), x, z (stay place) or from, to (trip). The last entry is the stay at the
    final home stop; its t1 is the next day's first departure (> 86400), or 86400 + 86400 when it has none."""
    pv = pv or _pop_view(engine)
    ids = np.array([i], np.int64)

    def plan(dd):
        t = np.asarray(engine.B.to_numpy(engine.table(dd)))
        return make_plan(_H, pv, ids, dd, t, _H.cast(np.asarray(pv.rgroup[ids]), "i64") if t.ndim == 3 else None)

    pp, pd, pn = plan(d - 1), plan(d), plan(d + 1)
    zero = np.zeros(1)
    a_prev = chain(_H, pp, zero)[3]
    start = np.where(pp["m"] > 1, q(_H, a_prev - DAY), zero)
    T0, T1, nseg, a_last = chain(_H, pd, start)
    m = int(pd["m"][0])
    out = []
    for k in range(int(nseg[0])):
        j = k // 2
        t0, t1 = float(T0[0, k]), float(T1[0, k])
        if k % 2 == 0:
            a = int(pd["act"][0, j])
            out.append({"act": ACT_NAMES[a], "dest": ACT_NAMES[a], "t0": t0, "t1": t1,
                        "x": float(pd["x"][0, j]), "z": float(pd["z"][0, j])})
        else:
            a = int(pd["act"][0, j + 1])
            out.append({"act": ACT_NAMES[TRANSIT], "dest": ACT_NAMES[a], "t0": t0, "t1": t1,
                        "from": [float(pd["x"][0, j]), float(pd["z"][0, j])],
                        "to": [float(pd["x"][0, j + 1]), float(pd["z"][0, j + 1])]})
    if m > 1:  # stay at the final home stop, until the next day's first departure
        start_n = q(_H, a_last - DAY)
        n0 = chain(_H, pn, start_n)[1][0, 0]
        a = int(pd["act"][0, m - 1])
        out.append({"act": ACT_NAMES[a], "dest": ACT_NAMES[a], "t0": float(a_last[0]), "t1": float(n0) + DAY,
                    "x": float(pd["x"][0, m - 1]), "z": float(pd["z"][0, m - 1])})
    return out


def agent_info(engine, regions, i: int) -> dict | None:
    """JSON ready facts about agent i (None if the id is out of range). Call in the engine's thread."""
    i = int(i)
    if not 0 <= i < engine.n:
        return None
    B, p, pv = engine.B, engine.pop_host, _pop_view(engine)
    ids = np.array([i], np.int64)
    s = {k: B.to_numpy(engine.s[k][B.asarray(ids)])[0] for k in ("fx", "fz", "tx", "tz", "t0", "t1", "act", "dest",
                                                                  "seg", "day")}
    t_now = float(engine.now)
    d, sd = int(np.floor(t_now / DAY)), int(s["day"])   # calendar day; plan day of the current segment
    arch, age = int(p.arch[i]), int(p.age[i])
    G = getattr(engine, "G", 1)
    g = int(np.asarray(pv.rgroup[ids])[0]) if G > 1 else 0
    ctx = engine.contexts(d)[g] if G > 1 else engine.context(d)
    tab = np.asarray(B.to_numpy(engine.table(d)))
    row = tab[g, arch] if tab.ndim == 3 else tab[arch]
    t0a, t1a = sd * DAY + float(s["t0"]), sd * DAY + float(s["t1"])
    f = min(1.0, max(0.0, (t_now - t0a) / max(t1a - t0a, 1e-6)))
    hx, hz, wx, wz = (float(v[i]) for v in (p.home_x, p.home_z, p.work_x, p.work_z))
    reg = int(p.region[i])
    return {
        "id": i, "archetype": {"id": arch, "name": f"{ROLES[role_of_archetype(arch)]}/{VARIANTS[arch % N_VARIANTS]}",
                               "role": ROLES[role_of_archetype(arch)], "variant": VARIANTS[arch % N_VARIANTS]},
        "role": ROLES[int(p.role[i])], "age_band": {"band": age, "label": AGE_BANDS[age]},
        "home": [hx, hz], "work": [wx, wz],
        "region": _region(regions, reg, hx, hz),
        "work_region": _region(regions, _nearest_region(regions, wx, wz), wx, wz) if regions is not None else None,
        "day": d, "context": dataclasses.asdict(ctx) | {"weekend": ctx.weekday >= 5},
        "params": {k: round(float(row[C[k]]), 4) for k in COLS},
        "factors": factors(row, _BASE[arch]),
        "plan": day_plan(engine, i, d, pv),
        "now": {"act": ACT_NAMES[int(s["act"])], "dest": ACT_NAMES[int(s["dest"])], "seg": int(s["seg"]),
                "day": sd, "t0": float(s["t0"]), "t1": float(s["t1"]),
                "from": [float(s["fx"]), float(s["fz"])], "to": [float(s["tx"]), float(s["tz"])],
                "x": float(s["fx"]) + (float(s["tx"]) - float(s["fx"])) * f,
                "z": float(s["fz"]) + (float(s["tz"]) - float(s["fz"])) * f},
        "game_s": t_now, "estimated": True,
    }
