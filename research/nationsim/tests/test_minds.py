"""Integration step 5 (minds_bridge.py): nationsim agent -> mind service profile, per agent L1 overrides in the
OverlayEngine (only that agent changes, the engine stays the closed form), demotion, and the L3 answer."""
import asyncio
import json

import numpy as np
import pytest

from nationsim import minds_bridge as mb
from nationsim import population, regions, talk, tiles
from nationsim.backend import Backend
from nationsim.engine import Engine
from nationsim.plans import DAY, HOME, state_at

T0 = 3 * DAY + 15 * 3600.0   # Thursday 15:00 of game day 3
AI_P = tuple(chr(c) for c in (0xB7, 0x2013, 0x2014))   # middle dot, en dash, em dash


def _world(B=None, n=4000, t=T0):
    R = regions.synthetic(4, 3)
    pop = population.build(R, n, seed=3)
    return R, pop, Engine(pop, B or Backend("numpy"), t_start=t)


def _out_agents(e):
    act = e.B.to_numpy(e.s["act"])
    return [int(i) for i in np.flatnonzero(np.isin(act, mb.VISIBLE))]


def _recs(enc):
    out = {}
    for blob in enc.values():
        d = tiles.decode_tile(blob)
        cols = ("act", "dest", "arch", "rflags", "fx", "fz", "tx_m", "tz_m", "t0_ms", "t1_ms", "home_x", "age_band")
        for k, j in enumerate(d["id"]):
            out[int(j)] = tuple(float(d[c][k]) for c in cols)
    return out


class FakeMinds:
    """Stands in for mind-service.mjs (no network): same calls, a fixed thought per id."""

    def __init__(self, thought="저녁 뭐 먹지", mood=0.0):
        self.thought, self.mood, self.calls, self.observed, self.profiles = thought, mood, 0, [], {}

    def tick(self, t, ids, profiles):
        self.calls += 1
        self.profiles.update(profiles)
        return {m: {"thought": self.thought, "mood": self.mood, "memories": 1, "reflections": 0} for m in ids}

    def observe(self, mid, t, text, kind="obs", who=(), importance=3, profile=None):
        self.observed.append((mid, t, text, kind, list(who)))
        return {"ok": True}


def test_ids_and_profile_in_the_mind_service_format():
    R, pop, e = _world()
    assert mb.mind_id(123) == "nsim:123:0" and mb.agent_of("nsim:123:0") == 123 and mb.agent_of("nsim:1:2") is None
    for i in (0, 7, 2500, 3999):
        info = talk.agent_info(e, R, i)
        p = mb.to_profile(info, R)
        s = json.dumps(p, ensure_ascii=False)
        assert not any(c in s for c in AI_P)
        # mind-service.mjs reads name, age, job, activity, place; activity must be one of its thought groups
        assert "name" not in p, "the client names people (npc-sim), the server does not"
        assert isinstance(p["age"], int) and 0 < p["age"] < 100
        assert p["job"] in mb.JOB.values() and p["activity"] in ("home", "work", "school", "transit", "out")
        assert isinstance(p["place"], str) and p["place"] and p["home"] == f"{info['region']['sido']} {info['region']['sigungu']}"
        assert p["nsim"] == i and p["archetype"] == info["archetype"]["name"] and p["estimated"] is True
        assert p["plan"].startswith("00:00-") and p["day"].startswith("목요일")
        lo, hi = (int(v) if v else 200 for v in info["age_band"]["label"].replace("+", "-").split("-"))
        assert lo <= p["age"] <= hi + 5
    assert mb.age_of("0-9") == 5 and mb.age_of("70+") == 75


def test_public_visits_observed_in_absolute_game_hours():
    R, _, e = _world(t=T0 + 1234.567)
    i = int(np.flatnonzero(np.isin(e.B.to_numpy(e.s["act"]), (mb.SHOP, mb.LEISURE)))[0])
    info = talk.agent_info(e, R, i)
    now = info["now"]
    p = mb.mind_profile(info, R)
    assert p["stopStart"] <= p["seenAt"] == (T0 + 1234.567) / 3600 < p["stopEnd"]
    assert p["stopX"] == int(now["x"] // 20) and p["stopZ"] == int(now["z"] // 20)
    assert not {"x", "z", "from", "to"}.intersection(p)
    for act in ("home", "school", "work", "transit"):
        skipped = mb.to_profile({**info, "now": {**now, "act": act}}, R)
        assert not any(k.startswith("stop") for k in skipped)
    moving = mb.to_profile({**info, "now": {**now, "to": [now["x"] + 1, now["z"]]}}, R)
    assert "stopX" not in moving
    late = {**now, "day": 2, "t0": DAY - 180, "t1": DAY + 360}
    p = mb.to_profile({**info, "now": late, "game_s": 3 * DAY + 90})
    assert p["stopStart"] == 72 - 180 / 3600 and p["stopEnd"] == 72 + 360 / 3600


def test_shared_idle_observes_neighbours_without_moving_them(monkeypatch):
    noon = 3 * DAY + 12.5 * 3600
    R, _, engine = _world(n=6000, t=noon - 300)
    hub = mb.MindsTileHub(engine, engine.clock, regions=R)
    client = FakeMinds()  # a shopping thought that would normally change the itinerary
    regular = mb.MindsBridge(hub, client, state_path="")
    br = mb.MindsBridge(hub, client, state_path="", shared=True, every_s=10, nudge=1)
    try:
        br.l1_step([], 0)
        br.l1_step([], 10)
        assert not br._l1 and br.stats["idle_samples"] == 0  # no elapsed game time
        engine.advance_to(noon)
        regular.l1_step([], 20)
        assert not regular._l1 and not client.calls
        with monkeypatch.context() as mp:
            def forbidden(*args, **kw):
                pytest.fail("idle sampling must not build a tile index or reconstruct daily plans")

            mp.setattr(tiles.TileIndex, "for_tiles", forbidden)
            mp.setattr(br, "info", forbidden)
            arrays = []
            transfer = engine.B.to_numpy

            def bounded(a):
                arrays.append(a.shape)
                return transfer(a)

            mp.setattr(engine.B, "to_numpy", bounded)
            br.l1_step([], 20)
            br._l1.result(timeout=5)
            assert len(arrays) == 1 and arrays[0][1] <= mb.IDLE_PROBE < engine.n

        assert client.calls == 1 and len(client.profiles) == 8
        rows = list(client.profiles.values())
        for p in rows:
            real = mb.mind_profile(br.info(p["nsim"]), R)
            assert all(p[k] == real[k] for k in p)
            assert p["activity"] == "out" and p["stopStart"] < p["seenAt"] < p["stopEnd"]
            assert "plan" not in p and "home" not in p
        for a, b in zip(rows[::2], rows[1::2]):
            assert abs(a["stopX"] - b["stopX"]) <= 1 and abs(a["stopZ"] - b["stopZ"]) <= 1

        # A player returns while the idle response is pending. Only the
        # original real-time L1 interval applies to the new subscription.
        first = rows[0]["nsim"]
        monkeypatch.setattr(br, "candidates", lambda keys: [first] if keys else [])
        subscription = [tiles.tile_key(0, 0)]
        br.l1_step(subscription, 21)
        assert not br.view.overrides and not br._used
        assert br.stats["overrides"] == 0 and br.stats["idle_observed"] == 8
        assert br.snapshot()["minds_idle_candidate_pairs"] == 4
        br.l1_step([], 30)
        assert client.calls == 1 and br.stats["idle_samples"] == 1
        br.l1_step(subscription, 30)
        br._l1.result(timeout=5)
        assert client.calls == 2 and "plan" in client.profiles[mb.mind_id(first)]
        br.l1_max = 3
        assert len(br._idle_profiles()) == 2
        monkeypatch.setitem(engine.s, "act", np.full(engine.n, mb.TRANSIT, np.uint8))
        assert not br._idle_profiles()
    finally:
        br.net.shutdown()
        regular.net.shutdown()


def test_override_changes_only_that_agent(B):
    R, pop, e = _world(B)
    v = mb.OverlayEngine(e)
    i = _out_agents(e)[0]
    info = talk.agent_info(v, R, i)
    ov = mb.build_override(v, info, "shop", pop.seed)
    assert ov and ov["t0"] == e.now and ov["segments"][0]["t0"] == ov["t0"] and ov["t1"] > ov["t0"]
    S = ov["segments"]
    assert all(S[k]["t1"] == S[k + 1]["t0"] for k in range(len(S) - 1)), "contiguous"
    assert (S[0]["fx"], S[0]["fz"]) == (np.float32(info["now"]["x"]), np.float32(info["now"]["z"]))
    raw = {k: B.to_numpy(a) for k, a in e.segments().items()}
    v.set_override(ov)
    got = {k: B.to_numpy(a) for k, a in v.segments().items()}
    for k in raw:
        assert np.array_equal(np.delete(got[k], i), np.delete(raw[k], i)), k
    assert (got["tx"][i], got["tz"][i]) != (raw["tx"][i], raw["tz"][i])
    # tiles: every record but agent i's is byte identical, and agent i is on its detour
    want = sorted({(int(np.floor(x / 1000)), int(np.floor(z / 1000))) for x, z in
                   [(info["now"]["x"], info["now"]["z"]), tuple(ov["stop"])]})
    a = tiles.encode_tiles(tiles.TileIndex(e), want, include="all", ident=True)
    b = tiles.encode_tiles(tiles.TileIndex(v), want, include="all", ident=True)
    da, db = _recs(a), _recs(b)
    assert set(da) == set(db)
    for j in da:
        if j != i:
            assert da[j] == db[j]
    assert da[i] != db[i]
    # the engine is untouched: after stepping, every agent (i included) is still the closed form
    v.step(1800.0)
    st = state_at(Backend("numpy"), pop.to(Backend("numpy")), np.arange(pop.n), e.now, e.table)
    sg = {k: B.to_numpy(x) for k, x in e.segments().items()}
    assert np.array_equal(sg["act"], st["act"]) and np.array_equal(sg["seg"], st["seg"])
    assert np.array_equal(sg["t1"], st["day"] * DAY + st["t1"].astype(np.float32).astype(np.float64))


def test_override_rejoins_the_closed_form_and_demotion_restores_it():
    R, pop, e = _world()
    v = mb.OverlayEngine(e)
    for i in _out_agents(e)[:20]:
        info = talk.agent_info(v, R, i)
        for kind in ("shop", "leisure", "home"):
            ov = mb.build_override(v, info, kind, pop.seed)
            if ov is None:
                continue
            last = ov["segments"][-1]
            assert last["act"] == last["dest"] and last["fx"] == last["tx"], "ends with a stay"
            if kind == "home":
                assert last["act"] == HOME and (last["fx"], last["fz"]) == (np.float32(info["home"][0]), np.float32(info["home"][1]))
            # at t1 the closed form leaves that same stay: it is at the override's last place at that moment
            st = state_at(Backend("numpy"), pop.to(Backend("numpy")), np.array([i]), ov["t1"] - 1.0, e.table)
            assert abs(float(st["fx"][0]) - last["fx"]) < 0.01 and abs(float(st["fz"][0]) - last["fz"]) < 0.01
            assert int(st["act"][0]) == last["act"]
    i = _out_agents(e)[0]
    ov = mb.build_override(v, talk.agent_info(v, R, i), "leisure", pop.seed)
    v.set_override(ov)
    raw = e.segments()
    assert not np.array_equal(v.segments()["tx"], raw["tx"])
    assert v.drop(i) and not v.drop(i)
    assert all(np.array_equal(v.segments()[k], raw[k]) for k in raw), "demoted: closed form for everyone"
    x0, z0 = e.positions()
    x1, z1 = v.positions()
    assert np.array_equal(x0, x1) and np.array_equal(z0, z1)


def test_bridge_demotes_unseen_and_expired_agents_and_nudges_once_per_day():
    R, pop, e = _world()
    hub = mb.MindsTileHub(e, e.clock, regions=R)
    br = mb.MindsBridge(hub, FakeMinds(), nudge=1.0)
    v = hub.engine
    ids = _out_agents(e)[:10]
    infos = {i: br.info(i) for i in ids}
    made = br.apply(infos, {mb.mind_id(i): {"thought": "저녁 뭐 먹지", "mood": 0.0} for i in ids})
    assert made and all(o["kind"] == "shop" for o in made) and set(v.overrides) == {o["agent"] for o in made}
    assert br.apply(infos, {mb.mind_id(i): {"thought": "저녁 뭐 먹지"} for i in ids}) == [], "once per agent and day"
    keep = made[0]["agent"]
    x, z = v.positions(ids=np.array([keep]))
    br.demote([tiles.tile_key(int(np.floor(x[0] / 1000)), int(np.floor(z[0] / 1000)))])
    assert set(v.overrides) == {keep} and br.stats["demoted"] == len(made) - 1
    v.step(made[0]["t1"] - e.now + 1.0)
    br.demote([])
    assert not v.overrides and br.stats["expired"] == 1
    # nudge share 0, a home agent, or a thought without a wish: no override
    br0 = mb.MindsBridge(mb.MindsTileHub(_world()[2], e.clock, regions=R), FakeMinds(), nudge=0.0)
    assert br0.apply({ids[1]: br0.info(ids[1])}, {mb.mind_id(ids[1]): {"thought": "저녁 뭐 먹지"}}) == []
    info = dict(infos[ids[2]], now=dict(infos[ids[2]]["now"], act="home"))
    assert mb.intent({"thought": "저녁 뭐 먹지"}, info, 3, 1.0) is None
    assert mb.intent({"thought": "차가 오늘따라 막히네"}, infos[ids[2]], 3, 1.0) is None
    assert mb.intent({"thought": "x", "mood": -0.5}, infos[ids[2]], 3, 1.0) == "home"
    assert mb.intent({"thought": "날씨가 괜찮아서 걷기 좋다"}, infos[ids[2]], 3, 1.0) == "leisure"


def test_decorated_answer_and_l1_candidates():
    R, pop, e = _world(t=T0 + 1234.567)   # a time float32 cannot hold as an absolute value
    hub = mb.MindsTileHub(e, e.clock, regions=R)
    br = mb.MindsBridge(hub, FakeMinds(), nudge=1.0, l1_max=12, l1_per_tile=4)
    i = _out_agents(e)[0]
    plain = br.info(i)
    br.apply({i: plain}, {mb.mind_id(i): {"thought": "이 근처에 새 가게가 생겼네"}})
    rich = br.info(i)
    P = rich["plan"]
    assert all(P[k]["t1"] == P[k + 1]["t0"] for k in range(len(P) - 1)), "plan stays contiguous"
    assert any(p.get("override") == "shop" for p in P) and rich["now"]["override"] == "shop"
    assert rich["now"]["dest"] == "shop" and rich["now"]["act"] == "transit"
    json.dumps(rich)
    # L1: core tile (all 8 neighbours subscribed) first, visible agents only, capped, deterministic
    x, z = e.positions()
    tx, tz = int(np.floor(x[i] / 1000)), int(np.floor(z[i] / 1000))
    keys = [tiles.tile_key(tx + a, tz + b) for a in (-1, 0, 1) for b in (-1, 0, 1)]
    c1, c2 = br.candidates(keys), br.candidates(list(reversed(keys)))
    assert c1 == c2 and 0 < len(c1) <= 4
    pos = hub.engine.positions(ids=np.array(c1))
    assert all(tiles.tile_key(int(np.floor(a / 1000)), int(np.floor(b / 1000))) == tiles.tile_key(tx, tz) for a, b in zip(*pos))
    act = e.B.to_numpy(hub.engine.segments(np.array(c1))["act"])
    assert np.isin(act, mb.VISIBLE).all()


def test_live_server_l3_answer_and_l1_round():
    pytest.importorskip("websockets")
    R, pop, e = _world()
    hub = mb.MindsTileHub(e, e.clock, regions=R)
    fake = FakeMinds()
    br = mb.MindsBridge(hub, fake, every_s=0.0, nudge=1.0)
    srv = mb.MindsLiveServer(hub, br, log=lambda m: None)
    i = _out_agents(e)[0]
    out = asyncio.run(srv._ask({"agent": i}))["agent"]
    m = out["mind"]
    assert m["id"] == mb.mind_id(i) and m["thought"] == "저녁 뭐 먹지" and m["level"] == "L3"
    assert m["override"]["kind"] == "shop" and out["now"]["override"] == "shop"
    assert fake.observed and fake.observed[0][0] == mb.mind_id(i) and fake.observed[0][4] == ["player"]
    assert fake.observed[0][1] == pytest.approx(e.now / 3600.0), "mind service time = game hours"
    assert asyncio.run(srv._ask({"agent": -1}))["agent"] is None
    # service down: the answer is still the agent, mind None
    br.client = type("Down", (), {"tick": lambda *a: None, "observe": lambda *a, **k: None})()
    j = _out_agents(e)[1]
    out = asyncio.run(srv._ask({"agent": j}))["agent"]
    assert out["id"] == j and out["mind"] is None
    br.client = fake
    # one L1 round through the engine thread hook
    x, z = e.positions()
    tx, tz = int(np.floor(x[j] / 1000)), int(np.floor(z[j] / 1000))
    keys = [tiles.tile_key(tx + a, tz + b) for a in (-1, 0, 1) for b in (-1, 0, 1)]
    srv._work(e.now + 10.0, keys, 1.0)
    br._l1.result()
    srv._work(e.now + 10.0, keys, 2.0)
    assert br.stats["l1_ticks"] >= 1 and br.stats["l1_promoted"] >= 1
    assert all(mb.agent_of(k) is not None for k in fake.profiles)
    st = srv._extra_stats()
    assert st["minds_l3_asks"] == 2 and "minds_active_overrides" in st
    srv.pool.shutdown()
    br.net.shutdown()
