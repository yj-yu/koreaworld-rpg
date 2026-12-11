"""Step 5 follow ups (minds_bridge.py): the npc-sim name in the profile the bridge sends, the optional state file
(restore on the same game day only, stale entries dropped, a grace for reconnecting players), congestion on
override trips, one agent_info per ask."""
import asyncio
import json

import numpy as np
import pytest

from nationsim import minds_bridge as mb
from nationsim import names, population, regions, talk, tiles
from nationsim.backend import Backend
from nationsim.engine import Engine
from nationsim.plans import DAY, TRANSIT, trip_duration
from nationsim.traffic import Traffic, TrafficParams

T0 = 3 * DAY + 15 * 3600.0


def _world(t=T0, n=4000, traffic=None):
    R = regions.synthetic(4, 3)
    pop = population.build(R, n, seed=3)
    B = Backend("numpy")
    tr = Traffic(B, TrafficParams(capacity=traffic), agent_scale=50.0) if traffic else None
    return R, pop, Engine(pop, B, t_start=t, traffic=tr)


def _out(e):
    return [int(i) for i in np.flatnonzero(np.isin(e.B.to_numpy(e.s["act"]), mb.VISIBLE))]


class Fake:
    def __init__(self, thought="저녁 뭐 먹지"):
        self.thought, self.profiles, self.observed = thought, {}, []

    def tick(self, t, ids, profiles):
        self.profiles.update(profiles)
        return {m: {"thought": self.thought, "mood": 0.0, "memories": 1, "reflections": 0} for m in ids}

    def observe(self, mid, t, text, kind="obs", who=(), importance=3, profile=None):
        self.observed.append((mid, profile))
        return {"ok": True}


def _bridge(e, R, **kw):
    hub = mb.MindsTileHub(e, e.clock, regions=R)
    return hub, mb.MindsBridge(hub, Fake(), nudge=1.0, **kw)


def test_profile_carries_the_npc_sim_name_and_one_info_per_ask(monkeypatch):
    pytest.importorskip("websockets")
    R, pop, e = _world()
    hub, br = _bridge(e, R, state_path="")
    srv = mb.MindsLiveServer(hub, br, log=lambda m: None)
    calls = []
    real = talk.agent_info
    monkeypatch.setattr(talk, "agent_info", lambda *a, **k: calls.append(a[2]) or real(*a, **k))
    i = _out(e)[0]
    out = asyncio.run(srv._ask({"agent": i}))["agent"]
    # one before the mind call (profile) and one after it (fresh answer with the new override); no third
    assert calls == [i, i] and out["mind"]["override"]["kind"] == "shop"
    p = br.client.profiles[mb.mind_id(i)]
    assert p["name"] == names.display_name(i) and p["nsim"] == i
    assert br.client.observed[0][1]["name"] == p["name"]
    assert asyncio.run(srv._ask({"agent": "x"}))["error"] == "bad id"
    assert asyncio.run(srv._ask({"agent": 10 ** 9}))["error"] == "unknown id"
    assert br.stats["l3_asks"] == 1
    # the L1 round sends names too
    x, z = e.positions()
    tx, tz = int(np.floor(x[i] / 1000)), int(np.floor(z[i] / 1000))
    keys = [tiles.tile_key(tx + a, tz + b) for a in (-1, 0, 1) for b in (-1, 0, 1)]
    br.every_s = 0.0
    br.client.profiles = {}
    br.l1_step(keys, 1.0)
    br._l1.result()
    assert br.client.profiles
    assert all(p["name"] == names.display_name(mb.agent_of(m)) for m, p in br.client.profiles.items())
    srv.pool.shutdown()
    br.net.shutdown()


def test_state_file_restores_on_the_same_day_only(tmp_path, monkeypatch):
    path = tmp_path / "minds.json"
    R, pop, e = _world()
    hub, br = _bridge(e, R, state_path=str(path))
    ids = _out(e)[:12]
    made = br.apply({i: br.info(i) for i in ids}, {mb.mind_id(i): {"thought": "저녁 뭐 먹지"} for i in ids})
    assert len(made) >= 3 and br.save() and not br.save(), "written once, then only on change"
    st = json.loads(path.read_text())
    assert st["day"] == 3 and st["seed"] == pop.seed and len(st["overrides"]) == len(made)
    # restart at the same moment (environment variable route): same overrides, same tiles, nudge once per day kept
    monkeypatch.setenv("NSIM_MINDS_STATE", str(path))
    R2, _, e2 = _world()
    hub2, br2 = _bridge(e2, R2)
    assert br2.stats["restored"] == len(made) and set(hub2.engine.overrides) == set(hub.engine.overrides)
    for k in ("fx", "fz", "tx", "tz", "t0", "t1", "act", "dest", "day"):
        assert np.array_equal(hub.engine.segments()[k], hub2.engine.segments()[k]), k
    assert br2.apply({i: br2.info(i) for i in ids}, {mb.mind_id(i): {"thought": "저녁 뭐 먹지"} for i in ids}) == []
    # grace: unseen restored overrides survive the first restore_grace_s real seconds, then are demoted
    br2.l1_step([], 100.0)
    assert len(hub2.engine.overrides) == len(made)
    br2.l1_step([], 100.0 + br2.restore_grace_s + 1.0)
    assert not hub2.engine.overrides and br2.stats["demoted"] == len(made)
    assert json.loads(path.read_text())["overrides"] == [], "the drop is saved"
    # stale entries: restarting after the first override ended brings back only the ones still running
    path.write_text(json.dumps(st))
    t_mid = sorted(o["t1"] for o in made)[0] + 1.0
    _, _, e3 = _world(t=t_mid)
    hub3, br3 = _bridge(e3, R, state_path=str(path))
    left = {o["agent"] for o in made if o["t1"] > t_mid}
    assert 0 < len(left) < len(made)
    assert set(hub3.engine.overrides) == left and br3.stats["restored"] == len(left)
    assert {(o["agent"], 3) for o in made} <= br3._used
    # another game day or another agent count: nothing is restored
    for t, n in ((T0 + DAY, 4000), (T0, 4001)):
        path.write_text(json.dumps(st))
        _, _, e4 = _world(t=t, n=n)
        hub4, br4 = _bridge(e4, R, state_path=str(path))
        assert not hub4.engine.overrides and not br4._used and br4.stats["restored"] == 0
    path.write_text("{broken")
    assert mb.MindsBridge(mb.MindsTileHub(_world()[2], e.clock, regions=R), Fake(), state_path=str(path)).stats["restored"] == 0
    # no file configured: nothing is written
    monkeypatch.delenv("NSIM_MINDS_STATE")
    _, br5 = _bridge(_world()[2], R)
    assert br5.state_path == "" and not br5.save()


def _check_trips(e, R, pop, n=40):
    """Every override built now is contiguous, rejoins as a stay, keeps the answer's plan contiguous, and its trips
    last the base duration times the engine's current multiplier (1 without traffic). Returns the slowed trips."""
    v = mb.OverlayEngine(e)
    a = lambda x: np.array([float(x)])  # noqa: E731
    n_slow = n_ov = 0
    for i in _out(e)[:n]:
        info = talk.agent_info(v, R, i)
        for kind in ("shop", "leisure", "home"):
            ov = mb.build_override(v, info, kind, pop.seed)
            if ov is None:
                continue
            n_ov += 1
            S = ov["segments"]
            assert all(S[k]["t1"] == S[k + 1]["t0"] for k in range(len(S) - 1)), "contiguous"
            assert S[0]["t0"] == e.now and S[-1]["act"] == S[-1]["dest"]
            P = mb.decorate(info, ov, float(e.now))["plan"]
            assert all(P[k]["t1"] == P[k + 1]["t0"] for k in range(len(P) - 1)), "plan contiguous"
            for s in S:
                if s["act"] != TRANSIT:
                    continue
                base, walk = trip_duration(Backend("numpy"), a(s["fx"]), a(s["fz"]), a(s["tx"]), a(s["tz"]),
                                           a(info["params"]["speed_scale"]), e.travel)
                m = 1.0
                if e.traffic is not None and not walk[0]:
                    m = float(e.traffic.multiplier(a(s["fx"]), a(s["fz"]), a(s["tx"]), a(s["tz"]))[0])
                assert s["t1"] - s["t0"] == pytest.approx(float(base[0]) * m, abs=0.01)
                n_slow += m > 1.0
    assert n_ov > 10
    return n_slow


def test_override_trips_follow_congestion():
    R, pop, e = _world(t=3 * DAY + 8.5 * 3600.0, n=6000, traffic=2.0)
    assert float(e.traffic.mult.max()) > 1.0, "congestion on"
    assert _check_trips(e, R, pop) > 0, "some override trip was slowed by congestion"
    R0, pop0, e0 = _world(t=3 * DAY + 8.5 * 3600.0, n=6000)
    assert _check_trips(e0, R0, pop0) == 0, "no traffic: base durations (step 5 behaviour)"
