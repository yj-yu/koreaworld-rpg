"""Integration step 5: L1 promotion and L3 dialogue memory through the mind service (no second mind layer here).

The mind layer already exists: research/seoulsim/society/mind-service.mjs (another team's, used here read only)
keeps memories, reflections, thoughts and dialogue memory for the people near players and batches the model calls.
This module is only the adapter between that service and the NationSim engine:

- ids: NationSim agent i <-> mind id "nsim:<i>:0", the uuid npc-sim.js already gives replica 0 of agent i, so the
  game's own ?minds poll and this bridge address the same mind. Replicas k > 0 (the extra people one agent stands
  for on screen) are client side only and have no server mind.
- profiles: talk.agent_info(i) (identity, today's plan, day context, current activity, region) -> the mind service
  profile {name, age, job, activity, place, home, work, plan, day, archetype, region, estimated}. The name is the one
  npc-sim shows for replica 0 (names.py, the same deterministic rule and tables), so a mind the bridge touches first
  has the shown name, not one the service invents; npc-sim's own ?minds poll sends the same name.
- time: the mind service counts hours; t = engine game seconds / 3600 (game hours since the world clock origin), the
  same value the game sends when both flags are on.
- L3: on {"agent": id} the bridge records the talk as a memory (POST /observe), asks for a thought (POST /tick) and
  returns {"mind": {...}} inside the agent answer (so the relay and the feed pass it through unchanged).
- L1: every `every_s` real seconds the visible agents (transit, shop, leisure) in the tiles players stand on (a
  subscribed tile whose 8 neighbours are subscribed too, i.e. the centre of a client's 3 x 3 subscription; all
  subscribed tiles when there is none) are promoted in one POST /tick (at most `l1_max`).
- In a shared world without subscriptions, sample a few actual public stops instead. The same mind service
  chooses whether neighbours meet. Idle replies never change an agent's journey.
- nudge: a thought or mood can change that one agent's day (intent()): an extra stop (shop or leisure near where it
  is) or going home now, then it rejoins its closed form plan at the first stay it can still reach. The engine is
  never changed: overrides live in OverlayEngine, a read view in front of the engine used for tile encoding and
  answers. Everyone else is the engine's closed form bit for bit, and dropping an override (demotion: the agent is
  in no subscribed tile any more, or the override ended) gives the closed form back at once. With the engine's
  traffic on, override trips are scaled by the current congestion multiplier, like the engine's own new trips.
- persistence (optional): with a state file (MindsBridge(state_path=...) or the environment variable
  NSIM_MINDS_STATE) the active overrides and the once per day bookkeeping are written there when they change and read
  back at start if the game day, seed and agent count match (stale entries are dropped).
All behaviour rules here are ESTIMATED assumptions, deterministic per (seed, agent, day). No model is called here.
"""
from __future__ import annotations

import concurrent.futures
import json
import math
import os
import re
import time
import urllib.request
import zlib

import numpy as np

from . import names, talk, tiles
from .archetypes import CHILD, RETIREE, STUDENT
from .backend import Backend, hmix
from .plans import ACT_NAMES, DAY, HOME, LEISURE, MIN_STAY, SHOP, TRANSIT, lerp_position, trip_duration
from .server import LiveServer, TileHub

_H = Backend("numpy")
JOB = {"worker": "회사원", "student": "학생", "child": "어린이", "retiree": "은퇴", "homemaker": "가사",
       "self_employed": "자영업"}   # the same words npc-sim.js shows for these roles
ACT_MIND = {"home": "home", "work": "work", "school": "school", "transit": "transit", "shop": "out", "leisure": "out"}
WDN = "월화수목금토일"
WX = {"rain": "비", "snow": "눈", "heat": "폭염"}
VISIBLE = (SHOP, LEISURE, TRANSIT)
ACT_ID = {n: k for k, n in enumerate(ACT_NAMES)}
IDLE_INTERVAL = 300  # game seconds
SIGHTING_TTL = 600  # same freshness window as shared-plans.mjs
HOUR_EPS = 1e-10  # sub-microsecond rounding at an exact minute
IDLE_PROBE = 4096
CELL_M = 20  # shared with shared-plans.mjs

# thought -> intent (ESTIMATED, deterministic). Words of the mind service's rule thoughts and of usual LLM thoughts.
HOME_RE = re.compile("쉬어야|피곤|힘들|집에 가|들어가야")
FOOD_RE = re.compile("먹|메뉴|점심|저녁|배고|커피|카페")
SHOP_RE = re.compile("가게|장보|장을|사야")
WALK_RE = re.compile("걷|산책|날씨|바람")


def mind_id(i: int) -> str:
    return f"nsim:{int(i)}:0"


def agent_of(mid: str) -> int | None:
    m = re.fullmatch(r"nsim:(\d+):0", str(mid))
    return int(m.group(1)) if m else None


def _hhmm(s: float) -> str:
    m = min(1440, max(0, int(round(s / 60.0))))
    return f"{m // 60:02d}:{m % 60:02d}"


def _place(r) -> str:
    if r and r.get("label"):           # talk._place, only with regions.load_korea(detail=...)
        return r["label"]
    return f"{r['sido']} {r['sigungu']}".strip() if r else ""


def plan_text(plan: list[dict]) -> str:
    """Today's plan as short text for the mind profile: "07:40-09:00 transit>work, 09:00-18:10 work, ..."."""
    out = []
    for s in plan:
        t0, t1 = max(0.0, s["t0"]), min(DAY, s["t1"])
        if t1 <= t0:
            continue
        out.append(f"{_hhmm(t0)}-{_hhmm(t1)} " + (f"transit>{s['dest']}" if s["act"] == "transit" else s["act"]))
    return ", ".join(out)


def day_text(ctx: dict) -> str:
    ev = "공휴일" if ctx.get("event") == "holiday" else (ctx.get("event_name") or ("축제" if ctx.get("event") else ""))
    return ", ".join(v for v in (f"{WDN[int(ctx.get('weekday', 0)) % 7]}요일", WX.get(ctx.get("weather"), ""), ev) if v)


def age_of(label: str) -> int:
    """Age band label -> a representative age (band middle; "70+" -> 75)."""
    if label.endswith("+"):
        return int(label[:-1]) + 5
    a, b = (int(v) for v in label.split("-"))
    return (a + b + 1) // 2


def _stop(x, z, day, t0, t1):
    day_start = int(day) * DAY
    return {"stopX": math.floor(float(x) / CELL_M), "stopZ": math.floor(float(z) / CELL_M),
            "stopStart": (day_start + float(t0)) / 3600, "stopEnd": (day_start + float(t1)) / 3600}


def _work_sample(i, home, work, region, card=None, *, server_card=False, population=None):
    """For an observed public exchange only. Same broad job as replica zero.

    No pay or exact coordinates go to the mind service. When running the
    optional card population the idle probe never opens Parquet to fill gaps.
    """
    sample = {"homeX": math.floor(float(home[0]) / 1000), "homeZ": math.floor(float(home[1]) / 1000),
              "workX": math.floor(float(work[0]) / 1000), "workZ": math.floor(float(work[1]) / 1000)}
    kp = population.meta.get("ko_personas") if population is not None else None
    if kp is not None:
        # The compact column uses the simulation row, not the source Parquet
        # ID. Prefer the same host data for idle, visible and dialogue visits,
        # including when the optional full card cannot be read by DuckDB.
        sample["serverCard"] = True
        if (type(i) is not int or not 0 <= i < population.n or
                tuple(home) != (population.home_x[i], population.home_z[i]) or
                tuple(work) != (population.work_x[i], population.work_z[i])):
            return {**sample, "ksco": ""}
        jobs = kp.get("occupation")
        if jobs is not None:
            valid = isinstance(jobs, np.ndarray) and jobs.shape == (population.n,) and jobs.dtype.kind in "iu"
            label = talk.occupation_label(kp.get("ksco7"), jobs[i]) if valid else ""
            return {**sample, "ksco": label}
        # Outside a shared world the compact column may not exist. Only
        # accept the full card for this same person, never a generated job.
        ids = kp.get("agent_ids")
        source = int(ids[i]) if ids is not None else i
        if not isinstance(card, dict) or card.get("agent_id") != source:
            return {**sample, "ksco": ""}
    if card is not None or server_card:
        label = card.get("ksco7") if isinstance(card, dict) else None
        return {**sample, "serverCard": True, "ksco": label if isinstance(label, str) else ""}
    return {**sample, "sido": (region or {}).get("sido", ""), "seed": names.mix(int(i) * 64, 2026)}


def to_profile(info: dict, regions=None, *, population=None) -> dict:
    """talk.agent_info answer -> mind service profile (its own format: name, age, job, activity, place; the other
    keys are kept by the service and are there for model prompts). No name (see module notes)."""
    now = info["now"]
    act = now["act"]
    if act == "home":
        place = _place(info.get("region"))
    elif act in ("work", "school"):
        place = _place(info.get("work_region"))
    elif regions is not None:
        place = _place(talk._region(regions, talk._nearest_region(regions, now["x"], now["z"]), now["x"], now["z"]))
    else:
        place = ""
    # Only the private L1/L3 profile carries this observation. Use 20 m cells,
    # never route points. A segment can start the previous game day.
    observation = {"seenAt": float(info["game_s"]) / 3600}
    if act in ("shop", "leisure") and now["from"] == now["to"]:
        observation.update(_stop(now["x"], now["z"], now["day"], now["t0"], now["t1"]), stopKind=act)
        if info["role"] in ("worker", "self_employed") and info.get("home") and info.get("work"):
            observation["workSample"] = _work_sample(
                info["id"], info["home"], info["work"], info.get("region"),
                info.get("ko_persona"), server_card="ko_persona" in info, population=population)
    return {**observation, "age": age_of(info["age_band"]["label"]), "job": JOB.get(info["role"], info["role"]),
            "activity": ACT_MIND.get(act, "out"), "place": place, "home": _place(info.get("region")),
            "work": _place(info.get("work_region")), "plan": plan_text(info.get("plan") or []),
            "day": day_text(info.get("context") or {}), "archetype": info["archetype"]["name"],
            "region": (info.get("region") or {}).get("key", ""), "nsim": int(info["id"]), "estimated": True}


def mind_profile(info: dict, regions=None, *, population=None) -> dict:
    """to_profile plus the name npc-sim shows for replica 0 of the agent (names.py; no name if npc-sim.js is not
    readable). This is what the bridge sends."""
    p = to_profile(info, regions, population=population)
    nm = names.display_name(int(info["id"]))
    return {"name": nm, **p} if nm else p


def _h(seed: int, i: int, d: int, salt: str = "") -> int:
    return zlib.crc32(f"{seed}:{i}:{d}:{salt}".encode())


def intent(snap: dict | None, info: dict, seed: int, nudge: float = 0.35) -> str | None:
    """What the mind's state asks of the agent's next hours: "home", "shop", "leisure" or None. ESTIMATED rules:
    low mood or a tired thought -> home; food or shop words -> an extra shop stop; walk or weather words -> an extra
    leisure stop. Only for agents out of home, shop and leisure only between 07:00 and 21:30, and only for the
    share `nudge` of agents (deterministic per seed, agent, day)."""
    if not snap or info["now"]["act"] == "home":
        return None
    i, d = int(info["id"]), int(info["day"])
    if (_h(seed, i, d, "nudge") % 10000) / 10000.0 >= nudge:
        return None
    th, mood = str(snap.get("thought") or ""), float(snap.get("mood") or 0.0)
    # Let people finish the break they chose. They may still leave early
    # when worn out. A remembered group alone does not block a detour.
    if info["now"]["act"] in ("shop", "leisure") and mood > -0.3:
        job = snap.get("career")
        if snap.get("circle") == "together" or (isinstance(job, dict) and job.get("focus") == "compare"):
            return None
    if mood <= -0.3 or HOME_RE.search(th):
        return "home"
    hour = (float(info["game_s"]) % DAY) / 3600.0
    if not 7.0 <= hour < 21.5:
        return None
    if FOOD_RE.search(th) or SHOP_RE.search(th):
        return "shop"
    if WALK_RE.search(th):
        return "leisure"
    return None


def _f32(x: float) -> float:
    return float(np.float32(x))


def _dur(engine, fx, fz, tx, tz, speed) -> float:
    """Trip duration like the engine's: base duration, times the current congestion multiplier of the engine's
    traffic (mean of origin and destination cells, last update) for motorised trips when traffic is on."""
    a = lambda v: np.array([float(v)], np.float64)  # noqa: E731
    d, walk = trip_duration(_H, a(fx), a(fz), a(tx), a(tz), a(speed), engine.travel)
    d = float(d[0])
    tr = getattr(engine, "traffic", None)
    if tr is not None and not bool(np.asarray(walk)[0]):
        B = tr.B
        m = tr.multiplier(*(B.asarray(a(v)) for v in (fx, fz, tx, tz)))
        d *= float(np.asarray(B.to_numpy(m))[0])
    return d


def build_override(engine, info: dict, kind: str, seed: int) -> dict | None:
    """Segments that replace agent info["id"]'s closed form from now until it rejoins its plan.

    kind "shop" or "leisure": a trip from where it is now to a stop 150 to 600 m away, a stay of 15 to 35 min
    (shop) or 30 to 70 min (leisure), a trip to the first later stay of its closed form plan that it can still
    reach before that stay ends, and that stay until its planned end. kind "home": a trip home and the stay there
    until the plan's next home stay ends. Places are float32 like the engine state; the override ends (t1) exactly
    where the closed form leaves that stay, so the agent continues with its own next trip."""
    i, d, now = int(info["id"]), int(info["day"]), float(engine.now)
    pos = (info["now"]["x"], info["now"]["z"])
    speed = float((info.get("params") or {}).get("speed_scale", 1.0))
    h = _h(seed, i, d, kind)
    if kind == "home":
        stop, dwell, sact = tuple(info["home"]), 0.0, HOME
    else:
        r, ang = 150.0 + h % 450, math.radians((h >> 9) % 360)
        stop = (pos[0] + r * math.cos(ang), pos[1] + r * math.sin(ang))
        dwell = (900.0 + (h >> 18) % 1200) if kind == "shop" else (1800.0 + (h >> 18) % 2400)
        sact = SHOP if kind == "shop" else LEISURE
    t_s = now
    t_a = round(t_s + _dur(engine, *pos, *stop, speed), 3)
    t_b = round(t_a + max(dwell, MIN_STAY if kind != "home" else 0.0), 3)
    stays = []
    for dd in (d, d + 1):
        for s in talk.day_plan(engine, i, dd):
            if s["act"] != "transit":
                stays.append((dd * DAY + s["t0"], dd * DAY + s["t1"], ACT_ID[s["act"]], s["x"], s["z"]))
    seen, segs = set(), None
    for t0, t1, act, x, z in sorted(stays):
        if round(t0, 1) in seen:
            continue
        seen.add(round(t0, 1))
        if t1 <= t_b + MIN_STAY or (kind == "home" and act != HOME):
            continue
        same = math.hypot(x - stop[0], z - stop[1]) < 1.0
        go = [_seg(pos, stop, t_s, t_a, TRANSIT, sact)]
        if same:
            segs = go + [_seg(stop, stop, t_a, t1, sact, sact)]
        else:
            t_c = round(t_b + _dur(engine, *stop, x, z, speed), 3)
            if t_c + MIN_STAY > t1:
                continue
            segs = go + [_seg(stop, stop, t_a, t_b, sact, sact), _seg(stop, (x, z), t_b, t_c, TRANSIT, act),
                         _seg((x, z), (x, z), t_c, t1, act, act)]
        break
    if not segs:
        return None
    return {"agent": i, "kind": kind, "day": d, "stop": [float(stop[0]), float(stop[1])], "t0": t_s,
            "t1": segs[-1]["t1"], "segments": segs, "estimated": True}


def _seg(a, b, t0, t1, act, dest) -> dict:
    return {"fx": _f32(a[0]), "fz": _f32(a[1]), "tx": _f32(b[0]), "tz": _f32(b[1]), "t0": float(t0), "t1": float(t1),
            "act": int(act), "dest": int(dest)}


def current_segment(ov: dict, t: float) -> dict | None:
    """The override segment at absolute game time t, or None (before its start or from its end on)."""
    if not ov["t0"] <= t < ov["t1"]:
        return None
    for s in ov["segments"]:
        if s["t0"] <= t < s["t1"]:
            return s
    return None


FIELDS = ("fx", "fz", "tx", "tz", "t0", "t1", "act", "dest")


class OverlayEngine:
    """Read view of an Engine with per agent overrides (the L1 table). Everything is delegated to the engine except
    segments() and positions(), where the rows of agents with an active override (one whose span holds engine.now)
    are replaced by the override's current segment. The engine itself is never written, so its closed form stays
    exact for every agent, and removing an override restores that agent at once."""

    def __init__(self, engine):
        object.__setattr__(self, "engine", engine)
        object.__setattr__(self, "overrides", {})

    def __getattr__(self, name):
        return getattr(self.engine, name)

    def __setattr__(self, name, value):
        setattr(self.engine, name, value)

    def set_override(self, ov: dict):
        self.overrides[int(ov["agent"])] = ov

    def drop(self, i: int) -> bool:
        return self.overrides.pop(int(i), None) is not None

    def active(self) -> dict[int, dict]:
        t = float(self.engine.now)
        out = {}
        for i, ov in self.overrides.items():
            s = current_segment(ov, t)
            if s is not None:
                out[i] = s
        return out

    def segments(self, ids=None) -> dict:
        sg = self.engine.segments(ids)
        act = self.active()
        if not act:
            return sg
        B = self.engine.B
        oid = np.fromiter(act.keys(), np.int64, len(act))
        if ids is None:
            pos, who = oid, oid
        else:
            ih = np.asarray(B.to_numpy(ids)).astype(np.int64)
            pos = np.flatnonzero(np.isin(ih, oid))
            if not len(pos):
                return sg
            who = ih[pos]
        sg = dict(sg)
        idx = B.asarray(pos)
        for k in FIELDS:
            vals = np.array([act[int(w)][k] for w in who], np.float64 if k not in ("act", "dest") else np.int64)
            col = B.copy(sg[k])
            col[idx] = B.asarray(vals)
            sg[k] = col
        day = B.copy(sg["day"])
        day[idx] = B.asarray(np.floor(np.array([act[int(w)]["t0"] for w in who]) / DAY).astype(np.int64))
        sg["day"] = day
        return sg

    def positions(self, t: float | None = None, ids=None):
        t = self.engine.now if t is None else t
        sg = self.segments(ids)
        return lerp_position(self.engine.B, sg["fx"], sg["fz"], sg["tx"], sg["tz"], sg["t0"], sg["t1"], t)


def decorate(info: dict, ov: dict | None, t: float) -> dict:
    """The agent answer with an active override applied: now = the override segment, plan = closed form plan with
    the override span replaced (still contiguous). Without an override the answer is returned unchanged."""
    s = current_segment(ov, t) if ov else None
    if s is None:
        return info
    d = int(info["day"])
    base = d * DAY
    f = min(1.0, max(0.0, (t - s["t0"]) / max(s["t1"] - s["t0"], 1e-6)))
    info = dict(info)
    info["now"] = {"act": ACT_NAMES[s["act"]], "dest": ACT_NAMES[s["dest"]], "seg": info["now"]["seg"],
                   "day": int(s["t0"] // DAY), "t0": s["t0"] - math.floor(s["t0"] / DAY) * DAY,
                   "t1": s["t1"] - math.floor(s["t0"] / DAY) * DAY, "from": [s["fx"], s["fz"]],
                   "to": [s["tx"], s["tz"]], "x": s["fx"] + (s["tx"] - s["fx"]) * f,
                   "z": s["fz"] + (s["tz"] - s["fz"]) * f, "override": ov["kind"]}
    a, b = ov["t0"] - base, ov["t1"] - base
    plan = []
    for e in info.get("plan") or []:
        if e["t1"] <= a:
            plan.append(e)
        elif e["t0"] < a:
            plan.append(dict(e, t1=a, cut=True))
    for g in ov["segments"]:
        e = {"act": ACT_NAMES[g["act"]], "dest": ACT_NAMES[g["dest"]], "t0": g["t0"] - base, "t1": g["t1"] - base,
             "override": ov["kind"]}
        e |= {"from": [g["fx"], g["fz"]], "to": [g["tx"], g["tz"]]} if g["act"] == TRANSIT else {"x": g["fx"], "z": g["fz"]}
        plan.append(e)
    for e in info.get("plan") or []:
        if e["t0"] >= b:
            plan.append(e)
    info["plan"] = plan
    return info


class MindClient:
    """POST JSON to the mind service (mind-service.mjs HTTP API). Never raises: None on any failure."""

    def __init__(self, url: str, timeout: float = 2.0):
        self.url, self.timeout = url.rstrip("/"), timeout
        self.errors = 0

    def _post(self, path: str, body: dict):
        try:
            req = urllib.request.Request(self.url + path, data=json.dumps(body).encode(),
                                         headers={"content-type": "application/json"}, method="POST")
            with urllib.request.urlopen(req, timeout=self.timeout) as r:
                return json.loads(r.read().decode() or "{}")
        except Exception:
            self.errors += 1
            return None

    def tick(self, t: float, ids: list[str], profiles: dict) -> dict | None:
        return self._post("/tick", {"t": t, "ids": ids, "profiles": profiles})

    def observe(self, mid: str, t: float, text: str, kind: str = "obs", who=(), importance: int = 3,
                profile: dict | None = None):
        return self._post("/observe", {"id": mid, "t": t, "text": text, "kind": kind, "who": list(who),
                                       "importance": importance, "profile": profile})


def _strata(n, count, salt, *, offset=0, stride=1):
    """One ID per disjoint stratum without enumerating the population."""
    bins = np.arange(offset, count, stride, dtype=np.int64)
    lo = bins * n // count
    return lo + hmix(np.int64(salt), bins) % (((bins + 1) * n // count) - lo)


def _same_square(x, z, a, b, k):
    """Some alignment of the four sampling grids covers all three stops."""
    return all(math.floor(float(max(axis[k], axis[a], axis[b])) / CELL_M) -
               math.floor(float(min(axis[k], axis[a], axis[b])) / CELL_M) <= 1 for axis in (x, z))


def _regulars(pop, count, period):
    """A longitudinal sample for neighbourhood life, not a population estimate.

    Read static, host-side anchors of at most 32,768 people per 28 days.
    Retain at most half of the observation budget for neighbours, including
    people who will never actually go out together. Never infer a contact
    from an address. The remaining positions still rotate every five minutes.
    """
    size, slots = min(count * 8, pop.n), count // 2
    if size == pop.n or slots < 4:
        # All anchors already recur, or the panel is too small for two pairs.
        salt = _h(pop.seed, 0, period, "neighbours")
        return _cohort(pop, _strata(pop.n, size, salt), salt, slots)

    # Renew alternate strata every four weeks. Refreshing both at once
    # would lose most ongoing encounters in a large country. Each wave
    # includes whole opportunities to meet and survives a restart without
    # saving names, social ties or an extra copy of the previous panel.
    cohorts = []
    for wave in (0, 1):
        salt = _h(pop.seed, wave, (period + wave) // 2, "neighbours")
        ids = _strata(pop.n, size, salt, offset=wave, stride=2)
        cohorts.append(_cohort(pop, ids, salt, (slots + wave) // 2))
    return np.concatenate(cohorts)


def _cohort(pop, ids, salt, limit):
    # Only people whose existing plans can use these places belong to
    # the regular lunch panel. Everyone remains in the rotating sample.
    ids = ids[~np.isin(pop.role[ids], (STUDENT, CHILD, RETIREE))]
    if len(ids) < 2:
        return ids[:0]
    from .meeting_places import nearby
    # Use the same nearby public places as the plan, including options
    # across a chunk boundary. A candidate does not imply an actual trip.
    first, _ = nearby(_H, pop.lunch, pop.work_x[ids].astype(np.float64), pop.work_z[ids].astype(np.float64))
    ids = ids[first > 0]
    blocks = hmix(np.int64(salt), first[first > 0].astype(np.int64))
    order = np.argsort(blocks, kind="stable")
    shared = np.flatnonzero(np.diff(blocks[order]) == 0)
    take = np.unique(np.concatenate((shared, shared + 1)))
    return ids[order[take[:limit]]]


class MindsBridge:
    """Promotion, override and demotion bookkeeping. Methods marked "engine thread" must run in the server's engine
    thread (they read the view); the others only talk to the mind service."""

    def __init__(self, hub: "MindsTileHub", client, every_s: float = 10.0, l1_max: int = 64, l1_per_tile: int = 32,
                 nudge: float = 0.35, state_path: str | None = None, restore_grace_s: float = 60.0, *, shared: bool = False):
        """state_path: JSON file for the active overrides and the once per day bookkeeping (None: the environment
        variable NSIM_MINDS_STATE, unset or "" = no file). restore_grace_s: real seconds after the first tick in which
        restored overrides are not demoted for being unseen (players reconnecting after a restart)."""
        self.hub, self.client = hub, client
        self.every_s, self.l1_max, self.l1_per_tile, self.nudge = every_s, l1_max, l1_per_tile, nudge
        self.net = concurrent.futures.ThreadPoolExecutor(2, thread_name_prefix="nsim-minds")
        self._l1 = None            # pending L1 future
        self._l1_t = -1e18
        self._used: set[tuple[int, int]] = set()   # (agent, day): at most one override per agent per game day
        self.stats = {"l1_ticks": 0, "l1_promoted": 0, "l3_asks": 0, "overrides": 0, "demoted": 0, "expired": 0,
                      "mind_errors": 0, "restored": 0, "saves": 0}
        self.shared = shared
        self._panel_period, self._panel = None, None
        self._observed = {}  # panel ID -> (latest lunch day, distinct days, last leisure day)
        self._visits = {}  # until the end of the stop, never on disk
        self._recent = {}  # coarse cells for a single recheck while the server is idle
        if shared:
            self._idle_at = float(self.view.now)
            self.stats.update(idle_samples=0, idle_observed=0, idle_candidate_pairs=0)
        self.state_path = os.environ.get("NSIM_MINDS_STATE", "") if state_path is None else state_path
        self.restore_grace_s = restore_grace_s
        self._restored: set[int] = set()   # restored overrides under the grace period
        self._grace_until: float | None = None
        self._saved: str | None = None     # last written content (write only on change)
        if self.state_path:
            self.restore()

    @property
    def view(self) -> OverlayEngine:
        return self.hub.engine

    @property
    def seed(self) -> int:
        return int(self.view.pop_host.seed)

    # engine thread --------------------------------------------------------------------------------
    def info(self, i: int) -> dict | None:
        a = talk.agent_info(self.view, self.hub.regions, i)
        return decorate(a, self.view.overrides.get(i), float(self.view.now)) if a else None

    def candidates(self, keys: list[str]) -> list[int]:
        """L1: visible agents in the tiles players stand on (see module notes), deterministic order, capped."""
        if not keys:
            return []
        kset = set(keys)
        tl = [tiles.parse_key(k) for k in keys]
        core = [(x, z) for x, z in tl if all(tiles.tile_key(x + a, z + b) in kset for a in (-1, 0, 1) for b in (-1, 0, 1))]
        target = sorted(core or tl)
        idx = tiles.TileIndex.for_tiles(self.view, target)
        B = self.view.B
        out = []
        for tx, tz in target:
            ids = idx.slice(tx, tz)
            if not int(ids.shape[0]):
                continue
            act = np.asarray(B.to_numpy(self.view.segments(ids)["act"]))
            ih = np.asarray(B.to_numpy(ids)).astype(np.int64)[np.isin(act, VISIBLE)]
            ih = ih[np.argsort(hmix(np.int64(0x3D5), ih), kind="stable")][:self.l1_per_tile]
            out.extend(int(v) for v in ih)
            if len(out) >= self.l1_max:
                break
        return out[:self.l1_max]

    def _acknowledge(self, i: int, row: dict):
        """Only a successful observation uses up a stop. A timeout can be retried."""
        if self._panel is None:
            return
        # A second sighting consumes the chance to recheck this stop. Do
        # not count another lunch, carry a location on disk or copy a profile.
        if i in self._visits:
            self._recent.pop(i, None)
            return
        self._visits[i] = row["stopEnd"] * 3600
        self._recent[i] = (row["seenAt"], row["stopStart"], row["stopKind"], row["stopX"], row["stopZ"])
        today, hour = divmod(row["seenAt"], 24)
        if int(today) // 28 != self._panel_period or i not in self._panel:
            return
        last, n, rest = self._observed.get(i, (-1, 0, -1))
        if row["stopKind"] == "shop" and 10.5 <= hour < 14 and last < today:
            self._observed[i] = (int(today), n + 1, rest)
        elif row["stopKind"] == "leisure" and n:
            self._observed[i] = (last, n, int(today))

    def _idle_profiles(self, *, can_wait: bool = True) -> dict[int, dict]:
        """Probe a rotating sample of existing stops, without constructing a tile index or a full mask."""
        v = self.view
        count = min(IDLE_PROBE, v.n // 2)
        budget = min(8, self.l1_max, self.l1_per_tile)
        if count < 2 or budget < 2:
            return {}
        # One ID from each disjoint stratum, even on the largest populations.
        salt = _h(self.seed, 0, int(v.now // IDLE_INTERVAL), "street")
        ids = _strata(v.n, count, salt)
        local_panel = self.shared and getattr(v.pop_host, "lunch", None) is not None
        if local_panel:
            period = int(v.now // (28 * DAY))
            if period != self._panel_period:
                self._panel = _regulars(v.pop_host, count, period)
                # Preserve eligibility for an unaccompanied break only for
                # returning visitors seen in the previous four weeks.
                if self._panel_period == period - 1 and self._observed:
                    retained = set(self._panel.tolist())
                    self._observed = {i: counts for i, counts in self._observed.items()
                                      if i in retained and (period - 1) * 28 <= counts[0] < period * 28}
                else:
                    self._observed.clear()
                self._panel_period = period
            ids = np.concatenate((self._panel, np.roll(ids, salt)))
            # Retain first occurrences in panel order and refill from the rotating sample.
            ids = ids[np.sort(np.unique(ids, return_index=True)[1])[:count]]
        B, ix = v.B, v.B.asarray(ids)
        fields = ("act", "fx", "fz", "tx", "tz", "day", "t0", "t1")
        rows = B.stack0([B.cast(v.s[k][ix], "f32") for k in fields])
        act, x, z, tx, tz, day, t0, t1 = B.to_numpy(rows)
        local = float(v.now) - day.astype(np.float64) * DAY
        # Allow time for a short conversation and a walk back. Skip a
        # departing visitor and any row whose base segment is overridden.
        ready = (((act == SHOP) | (act == LEISURE)) & (x == tx) & (z == tz)
                 & (t0 + 360 <= local) & (local < t1 - 30) & (t1 - t0 <= DAY))
        hits = np.flatnonzero(ready)
        held = ()
        if local_panel and self._visits:
            now = float(v.now) / 3600
            self._visits = {i: end for i, end in self._visits.items() if end > v.now}
            self._recent = {i: first for i, first in self._recent.items() if i in self._visits
                            and 0 <= now - first[0] <= SIGHTING_TTL / 3600 + HOUR_EPS}
            if self._visits:
                known = np.isin(ids[hits], np.fromiter(self._visits, dtype=np.int64))
                held, hits = hits[known], hits[~known]
        if not len(hits) or (len(hits) < 2 and not self._observed):
            return {}
        # Shift a 40 m grid so a street on a cell edge is not excluded.
        # Even diagonally opposite stops in one square are under 57 m apart.
        cx, cz = np.floor(x[hits] / CELL_M), np.floor(z[hits] / CELL_M)
        chosen, guest = {}, None
        for dx, dz in ((0, 0), (1, 1), (0, 1), (1, 0)):
            gx, gz = (cx + dx) // 2, (cz + dz) // 2
            order = np.lexsort((gx, gz))
            same = np.flatnonzero((np.diff(gx[order]) == 0) & (np.diff(gz[order]) == 0))
            candidates = np.roll(same, salt)
            if local_panel and not chosen and same.size:
                # Revisit one occupied square across days rather than
                # repeatedly sampling the same two people during a single
                # lunch. Include a third actual visitor when possible. The
                # remaining slots still rotate. No knowledge of relationships.
                starts = same[:-1][np.diff(same) == 1] if budget >= 3 else ()
                pool = starts if len(starts) else same
                cells = (gx[order[pool]].astype(np.int64) * 65536 + gz[order[pool]].astype(np.int64)) & 0xFFFFFFFF
                rank = hmix(np.int64(_h(self.seed, 0, period, "square")), cells)
                candidates = np.concatenate(([pool[rank.argmin()]], candidates))
            for k in candidates:
                a, b = hits[order[k:k + 2]]
                i, j = int(ids[a]), int(ids[b])
                if i in chosen or j in chosen or i in v.overrides or j in v.overrides:
                    continue
                if guest and guest[0] in (i, j):
                    continue
                chosen[i], chosen[j] = a, b
                # A disjoint-pairs-only sample erases the third member of
                # every trio. Keep one actual nearby visitor in the same
                # budget. No friendship test or credit at sampling time.
                if local_panel and not guest and len(chosen) < budget:
                    for at in (k - 1, k + 2):
                        if not 0 <= at < len(order):
                            continue
                        pos = order[at]
                        c = int(ids[hits[pos]])
                        if (gx[pos] == gx[order[k]] and gz[pos] == gz[order[k]]
                                and c not in chosen and c not in v.overrides):
                            guest = c, hits[pos]
                            break
                if len(chosen) + bool(guest) + 2 > budget:
                    break
            if len(chosen) + bool(guest) + 2 > budget:
                break
        if local_panel and not guest and 2 <= len(chosen) < min(budget, len(hits)):
            # A pair claimed in the first grid is skipped in every later
            # one. Let a third regular across the seam use an empty seat.
            # Compare the same half-cells, only for up to three chosen pairs.
            pairs = list(chosen.values())
            for a, b in zip(pairs[::2], pairs[1::2]):
                if max(a, b) >= len(self._panel) or act[a] != SHOP or act[b] != SHOP:
                    continue
                ax, bx = np.floor(x[[a, b]] / CELL_M)
                az, bz = np.floor(z[[a, b]] / CELL_M)
                close = ((hits < len(self._panel)) & (act[hits] == SHOP) &
                         (abs(cx - ax) <= 1) & (abs(cx - bx) <= 1) &
                         (abs(cz - az) <= 1) & (abs(cz - bz) <= 1))
                for k in hits[close]:
                    i = int(ids[k])
                    if i not in chosen and i not in v.overrides:
                        guest = i, k
                        break
                if guest:
                    break
        if guest:
            chosen[guest[0]] = guest[1]  # keep the guest after the complete candidate pairs
        elif self._observed and len(chosen) < budget:
            # A private decision on a later break need not wait for a second
            # person to be nearby. Use one otherwise idle slot for a returning
            # visitor. Prefer regulars whose free time we have seen least
            # recently. No access to their plans, ties or job preferences.
            free = hits[(hits < len(self._panel)) & (act[hits] == LEISURE) & (t1[hits] - local[hits] >= 480)]
            today = int(v.now // DAY)
            best = follow = None
            for k in np.roll(free, salt):
                i = int(ids[k])
                seen = self._observed.get(i)
                if not seen or seen[1] < 2 or seen[2] >= today or i in chosen or i in v.overrides:
                    continue
                priority = (-seen[2], min(4, seen[1]))
                if best is None or best < priority:
                    best, follow = priority, (i, k)
            if follow is not None:
                chosen[follow[0]] = follow[1]
        # A third visitor may already have been here when the other two
        # arrived. Only recheck the same stop in a spare trailing slot.
        # The mind service decides whether anyone actually wants to join.
        if len(held) and 2 <= len(chosen) < budget:
            pairs = list(chosen.values())
            for k in held:
                i = int(ids[k])
                first = self._recent.get(i)
                if not first or i in v.overrides or t1[k] - local[k] < 300:
                    continue
                point = _stop(x[k], z[k], day[k], t0[k], t1[k])
                if (now - first[0] < IDLE_INTERVAL / 3600 - HOUR_EPS or
                        self._visits[i] != point["stopEnd"] * 3600 or
                        first[1:] != (point["stopStart"], ACT_NAMES[int(act[k])], point["stopX"], point["stopZ"])):
                    continue
                for a, b in zip(pairs[::2], pairs[1::2]):
                    if min(t1[a] - local[a], t1[b] - local[b]) < 300:
                        continue
                    # Some shift of our 40 m grid must cover all three.
                    if _same_square(x, z, a, b, k):
                        chosen[i] = k
                        break
                if i in chosen:
                    break
        # The two earliest arrivals can use their only conversation before
        # a third neighbour in the same square has been there for six minutes.
        # Shift at most one new pair by one probe. Use the current rows only,
        # never reserve the next slot or make an appointment on their behalf.
        if (can_wait and local_panel and budget >= 3 and len(chosen) >= 2 and not guest
                and not any(i in self._visits for i in chosen)):
            n = len(self._panel)
            room = 360 + IDLE_INTERVAL
            diners = list(chosen.items())
            early = None
            for (i, a), (j, b) in zip(diners[::2], diners[1::2]):
                if (max(a, b) >= n or act[a] != SHOP or act[b] != SHOP or
                        min(local[a] - t0[a], local[b] - t0[b]) >= room or
                        min(t1[a] - local[a], t1[b] - local[b]) < room):
                    continue
                if early is None:
                    elapsed = local[:n] - t0[:n]
                    early = np.flatnonzero(
                        (act[:n] == SHOP) & (elapsed >= 360 - IDLE_INTERVAL) & (elapsed < 360)
                        & (t1[:n] - local[:n] >= room) & (t1[:n] - t0[:n] <= DAY)
                        & (x[:n] == tx[:n]) & (z[:n] == tz[:n]))
                for k in early:
                    c = int(ids[k])
                    if c in self._visits or c in v.overrides:
                        continue
                    if _same_square(x, z, a, b, k):
                        del chosen[i], chosen[j]
                        break
                if i not in chosen:
                    break
        # Reuse the gathered rows. A regular agent_info would reconstruct
        # eight full day plans and read individual fields back from the GPU.
        pop, regions, profiles = v.pop_host, self.hub.regions, {}
        for i, k in chosen.items():
            role = talk.ROLES[int(pop.role[i])]
            region = talk._region(regions, int(pop.region[i]))
            place = talk._region(regions, talk._nearest_region(regions, x[k], z[k])) if regions is not None else None
            profile = {"nsim": i, "age": age_of(talk.AGE_BANDS[int(pop.age[i])]), "job": JOB.get(role, role),
                       "region": (region or {}).get("key", ""), "place": _place(place), "activity": "out",
                       "stopKind": ACT_NAMES[int(act[k])], "seenAt": float(v.now) / 3600, "estimated": True,
                       **_stop(x[k], z[k], day[k], t0[k], t1[k])}
            if role in ("worker", "self_employed"):
                profile["workSample"] = _work_sample(i, (pop.home_x[i], pop.home_z[i]), (pop.work_x[i], pop.work_z[i]),
                                                     region, population=pop)
            name = names.display_name(i)
            if name:
                profile["name"] = name
            profiles[i] = profile
        return profiles

    def apply(self, infos: dict[int, dict], snaps: dict) -> list[dict]:
        """Turn mind snapshots into overrides (at most one per agent and day); returns the new overrides."""
        made = []
        for i, info in infos.items():
            snap = (snaps or {}).get(mind_id(i))
            if i in self.view.overrides or (i, int(info["day"])) in self._used:
                continue
            k = intent(snap, info, self.seed, self.nudge)
            if k is None:
                continue
            ov = build_override(self.view, info, k, self.seed)
            if ov is None:
                continue
            ov["thought"] = str(snap.get("thought") or "")
            self.view.set_override(ov)
            self._used.add((i, int(info["day"])))
            self.stats["overrides"] += 1
            made.append(ov)
        return made

    def demote(self, keys: list[str], now_real: float | None = None):
        """Drop overrides that ended, and those of agents no player can see (in no subscribed tile): the agent is
        back on its closed form at once, unseen."""
        v = self.view
        if not v.overrides:
            return
        t = float(v.now)
        for i in [i for i, ov in v.overrides.items() if t >= ov["t1"]]:
            v.drop(i)
            self.stats["expired"] += 1
        if not v.overrides:
            return
        kset = set(keys)
        ids = sorted(v.overrides)
        x, z = v.positions(ids=v.B.asarray(np.array(ids, np.int64)))
        x, z = np.asarray(v.B.to_numpy(x)), np.asarray(v.B.to_numpy(z))
        grace = self._grace_until is not None and now_real is not None and now_real < self._grace_until
        if not grace:
            self._restored.clear()
        for i, xx, zz in zip(ids, x, z):
            if tiles.tile_key(int(math.floor(xx / tiles.TILE_M)), int(math.floor(zz / tiles.TILE_M))) not in kset:
                if grace and i in self._restored:
                    continue
                v.drop(i)
                self._restored.discard(i)
                self.stats["demoted"] += 1

    def l1_step(self, keys: list[str], now_real: float):
        """Engine thread, once per server tick: apply a finished L1 round, demote, start the next round when due."""
        if self._l1 is not None and self._l1.done():
            infos, res, idle = self._l1.result()
            self._l1 = None
            if not isinstance(res, dict):
                self.stats["mind_errors"] += 1
            elif idle:
                # Even if a player has since connected, an idle reply is
                # observational. An acknowledged pair need not have met.
                seen = [isinstance(res.get(mind_id(i)), dict) for i in infos]
                # A private break followed by a repeat sighting may fill
                # two trailing slots. Neither row forms a candidate pair.
                fresh = [ok and i not in self._visits for i, ok in zip(infos, seen)]
                for (i, row), ok in zip(infos.items(), seen):
                    if ok:
                        self._acknowledge(i, row)
                self.stats["idle_observed"] += sum(seen)
                self.stats["idle_candidate_pairs"] += sum(a and b for a, b in zip(fresh[::2], fresh[1::2]))
            else:
                self.apply(infos, res)
        if self._grace_until is None:
            self._grace_until = now_real + self.restore_grace_s
        self.demote(keys, now_real)
        idle = self.shared and not keys
        if not idle and self._recent:
            self._recent.clear()
        if (self._l1 is None and now_real - self._l1_t >= self.every_s
                and (not idle or self.view.now - self._idle_at >= IDLE_INTERVAL)):
            self._l1_t = now_real
            if idle:
                self._idle_at = float(self.view.now)
                self.stats["idle_samples"] += 1
                # An accelerated clock can put the next server tick more
                # than six game minutes away. Do not pass up this pair if
                # that would leave less than five minutes to talk.
                can_wait = self.every_s * 3600 <= self.hub.clock.real_seconds_per_game_hour * 360
                infos = self._idle_profiles(can_wait=can_wait)
            else:
                infos = {i: self.info(i) for i in self.candidates(keys)}
            if infos:
                profiles = {mind_id(i): a if idle else mind_profile(a, self.hub.regions, population=self.view.pop_host)
                            for i, a in infos.items()}
                t = float(self.view.now) / 3600.0
                self.stats["l1_ticks"] += 1
                self.stats["l1_promoted"] += len(profiles)
                self._l1 = self.net.submit(lambda: (infos, self.client.tick(t, list(profiles), profiles), idle))
        self.save()

    def l3_finish(self, info: dict, snap: dict | None) -> dict:
        """Engine thread: the answer with the mind ({"mind": {...}}, None when the service did not answer)."""
        i = int(info["id"])
        if snap is not None:
            self.apply({i: info}, {mind_id(i): snap})
        info = self.info(i) or info
        self.save()
        ov = self.view.overrides.get(i)
        info["mind"] = None if snap is None else {
            "id": mind_id(i), "thought": snap.get("thought", ""), "mood": snap.get("mood", 0),
            "memories": snap.get("memories", 0), "reflections": snap.get("reflections", 0), "level": "L3",
            "override": None if ov is None else {k: ov[k] for k in ("kind", "t0", "t1", "stop", "thought")},
            "estimated": True}
        if snap is not None:
            job = snap.get("career")
            if (isinstance(job, dict) and job.get("field") in ("사무", "판매", "서비스", "단순노무")
                    and job.get("stage") in ("ask", "seek") and job.get("reason") in ("pay", "commute", "fit")):
                info["mind"]["career"] = {k: job[k] for k in ("field", "stage", "reason")} | {"estimated": True}
                if job["stage"] == "seek" and job.get("focus") == "compare":
                    info["mind"]["career"]["focus"] = "compare"
                elif job["stage"] == "seek" and job.get("preference") in ("pursue", "stay"):
                    info["mind"]["career"]["preference"] = job["preference"]
            if snap.get("circle") in ("together", "known"):
                info["mind"]["circle"] = snap["circle"]
                event = "reunion" if snap["circle"] == "together" else "catchup"
                if snap.get("circleEvent") == event:
                    info["mind"]["circleEvent"] = event
            for key in ("companion", "apart"):
                if snap.get(key) is True:
                    info["mind"][key] = True
        return info

    # persistence (engine thread) -------------------------------------------------------------------
    def _state(self) -> dict:
        v = self.view
        d = int(math.floor(float(v.now) / DAY))
        return {"version": 1, "seed": self.seed, "n": int(v.n), "day": d,
                "lunch_revision": v.pop_host.meta.get("lunch_revision"),
                "overrides": [v.overrides[i] for i in sorted(v.overrides)],
                "used": sorted([i, dd] for i, dd in self._used if dd >= d), "estimated": True}

    def save(self) -> bool:
        """Write the state file if its content changed (atomic replace). No file configured: nothing."""
        if not self.state_path:
            return False
        txt = json.dumps(self._state(), ensure_ascii=False, sort_keys=True)
        if txt == self._saved:
            return False
        try:
            tmp = f"{self.state_path}.{os.getpid()}.tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                f.write(txt)
            os.replace(tmp, self.state_path)
        except OSError:
            self.stats["mind_errors"] += 1
            return False
        self._saved = txt
        self.stats["saves"] += 1
        return True

    def restore(self) -> int:
        """Read the state file: only for the same seed, agent count and game day as the engine now; overrides that
        already ended, belong to another day or to an agent out of range are dropped; returns how many overrides
        came back. They are kept for restore_grace_s real seconds even when unseen (players reconnect)."""
        try:
            with open(self.state_path, encoding="utf-8") as f:
                st = json.load(f)
        except (OSError, ValueError):
            return 0
        v = self.view
        t, d = float(v.now), int(math.floor(float(v.now) / DAY))
        if not isinstance(st, dict) or (st.get("seed"), st.get("n"), st.get("day")) != (self.seed, int(v.n), d):
            return 0
        self._used |= {(int(i), int(dd)) for i, dd in st.get("used") or [] if int(dd) == d and 0 <= int(i) < v.n}
        # Old route endpoints may no longer meet the regenerated base plan.
        # Keep the day's spent detours, the social history and the world clock.
        if st.get("lunch_revision") != v.pop_host.meta.get("lunch_revision"):
            return 0
        k = 0
        for ov in st.get("overrides") or []:
            try:
                i = int(ov["agent"])
                if int(ov["day"]) != d or not 0 <= i < v.n or float(ov["t1"]) <= t or i in v.overrides:
                    continue
                ov["segments"] = [{f: (int(g[f]) if f in ("act", "dest") else float(g[f])) for f in FIELDS}
                                  for g in ov["segments"]]
            except (KeyError, TypeError, ValueError):
                continue
            v.set_override(ov)
            self._used.add((i, d))
            self._restored.add(i)
            k += 1
        self.stats["restored"] += k
        return k

    # network thread -------------------------------------------------------------------------------
    def l3_call(self, i: int, game_s: float, profile: dict) -> dict | None:
        mid, t = mind_id(i), game_s / 3600.0
        self.client.observe(mid, t, "플레이어가 말을 걸어 왔다", "chat", ["player"], 5, profile)
        res = self.client.tick(t, [mid], {mid: profile})
        return (res or {}).get(mid)

    def snapshot(self) -> dict:
        return {"minds_" + k: v for k, v in self.stats.items()} | {"minds_active_overrides": len(self.view.overrides),
                                                                   "minds_override_ids": sorted(self.view.overrides)[:16]}


class MindsTileHub(TileHub):
    """TileHub whose engine is an OverlayEngine (tiles and answers read the overrides; the engine is unchanged)."""

    def __init__(self, engine, *a, **kw):
        super().__init__(OverlayEngine(engine), *a, **kw)

    def advance(self, game_s: float):
        super().advance(game_s)
        if not isinstance(self.engine, OverlayEngine):   # catch-up re-init made a fresh engine: overrides are void
            self.engine = OverlayEngine(self.engine)


class MindsLiveServer(LiveServer):
    """LiveServer with the bridge: L1 rounds in the engine thread's tick, L3 in the {"agent": id} answer."""

    def __init__(self, hub: MindsTileHub, bridge: MindsBridge, **kw):
        super().__init__(hub, **kw)
        self.bridge = bridge

    def _extra_stats(self) -> dict:
        return super()._extra_stats() | self.bridge.snapshot()

    def _work(self, game_s, keys, now_real):
        out, ms = super()._work(game_s, keys, now_real)
        t0 = time.perf_counter()
        self.bridge.l1_step(keys, now_real)
        return out, ms + (time.perf_counter() - t0) * 1000.0

    async def _ask(self, req: dict) -> dict:
        """Like LiveServer._ask, but the facts are computed once (decorated with the agent's override) instead of
        once by the base answer and again for the profile."""
        import asyncio
        try:
            i = int(req["agent"])
        except (KeyError, TypeError, ValueError):
            return {"agent": None, "error": "bad id"}
        loop = asyncio.get_running_loop()
        b = self.bridge
        info = await loop.run_in_executor(self.pool, b.info, i)
        if info is None:
            return {"agent": None, "error": "unknown id"}
        b.stats["l3_asks"] += 1
        profile = mind_profile(info, self.hub.regions, population=b.view.pop_host)
        snap = await loop.run_in_executor(b.net, b.l3_call, int(info["id"]), float(info["game_s"]), profile)
        if snap is None:
            b.stats["mind_errors"] += 1
        return {"agent": await loop.run_in_executor(self.pool, b.l3_finish, info, snap)}
