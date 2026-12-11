"""Integration step 4 (talking to an NPC): talk.agent_info, the {"agent": id} request in fanout.py, server.py and the
relay routing of replies by request id."""
import asyncio
import json

import numpy as np
import pytest

from nationsim import population, regions, talk
from nationsim.backend import Backend
from nationsim.clock import WorldClock
from nationsim.engine import Engine
from nationsim.fanout import Fanout
from nationsim.plans import DAY, state_at
from nationsim.schedule import DaySchedule

T0 = 3 * DAY + 12 * 3600.0   # Thursday noon of game day 3


def _world(n=4000, schedule=None, R=None):
    R = R or regions.synthetic(4, 3)
    pop = population.build(R, n, seed=3)
    return R, pop, Engine(pop, Backend("numpy"), t_start=T0, schedule=schedule)


def test_agent_info_matches_population_engine_and_closed_form():
    R, pop, e = _world()
    e.step(1800.0)
    t = e.now
    for i in (0, 7, 123, 2500, 3999):
        a = talk.agent_info(e, R, i)
        json.dumps(a)                                     # JSON ready (no numpy scalars, no inf)
        assert a["id"] == i and a["archetype"]["id"] == int(pop.arch[i]) and a["age_band"]["band"] == int(pop.age[i])
        assert a["home"] == [float(pop.home_x[i]), float(pop.home_z[i])]
        assert a["work"] == [float(pop.work_x[i]), float(pop.work_z[i])]
        assert a["region"]["key"] == R.keys[int(pop.region[i])] and a["day"] == int(t // DAY)
        assert a["context"]["weekday"] == 3 and a["context"]["weekend"] is False and a["estimated"] is True
        assert set(a["params"]) == set(talk.COLS) and set(a["factors"]) >= {"commute_factor", "speed_factor"}
        # current segment = engine state = closed form state_at
        st = state_at(Backend("numpy"), e.pop, np.array([i]), t, e.table)
        n = a["now"]
        f32 = lambda k: float(np.float32(st[k][0]))  # noqa: E731
        assert (n["day"], n["seg"], n["t0"], n["t1"]) == (int(st["day"][0]), int(st["seg"][0]), f32("t0"), f32("t1"))
        # the plan of the day: contiguous segments, and each one is what state_at gives in its middle
        P = a["plan"]
        assert P and all(P[k]["t1"] == P[k + 1]["t0"] for k in range(len(P) - 1))
        d = a["day"]
        for k, sg in enumerate(P):
            mid = d * DAY + 0.5 * (max(sg["t0"], -DAY + 1) + min(sg["t1"], 2 * DAY - 1))
            s2 = state_at(Backend("numpy"), e.pop, np.array([i]), mid, e.table)
            if int(s2["day"][0]) == d:
                assert int(s2["seg"][0]) == k and float(s2["t0"][0]) == sg["t0"] and float(s2["t1"][0]) == sg["t1"]
        if n["day"] == d:
            assert P[n["seg"]]["t0"] == n["t0"] and P[n["seg"]]["act"] == n["act"]
        elif n["day"] == d + 1:                           # today's last trip home is over: the final home stay
            assert abs(P[-1]["t0"] - DAY - n["t0"]) < 0.01 and n["seg"] == 0
    assert talk.agent_info(e, R, -1) is None and talk.agent_info(e, R, pop.n) is None


def test_agent_info_regional_context_and_weekend_factors():
    R = regions.synthetic(4, 3)
    R.keys = ["a/x", "a/y", "b/z", "b/w"]
    sched = DaySchedule.for_regions(R)
    sched.set_region(3, "b", weather="rain")
    _, pop, e = _world(schedule=sched, R=R)
    seen = set()
    for i in range(0, pop.n, 97):
        a = talk.agent_info(e, R, i)
        sido = a["region"]["sido"]
        assert a["context"]["weather"] == ("rain" if sido == "b" else e.context(3).weather)
        seen.add(sido)
    assert seen == {"a", "b"}
    # a weekend day: workers commute far less than on their weekday baseline
    _, pop, e2 = _world()
    e2.step(2 * DAY)                                      # Saturday noon
    w = next(i for i in range(pop.n) if pop.arch[i] == 0)
    a = talk.agent_info(e2, None, w)
    assert a["context"]["weekend"] and a["factors"]["commute_factor"] < 0.5 and a["region"] is None


# ---------------------------------------------------------------------------------------------- fan-out
class FakeWS:
    def __init__(self, peer="10.0.0.5"):
        self.remote_address = (peer, 1234)
        self.sent, self.inbox = [], asyncio.Queue()

    async def send(self, m):
        self.sent.append(m)

    async def close(self, code=1000, reason=""):
        await self.inbox.put(None)

    def __aiter__(self):
        return self

    async def __anext__(self):
        m = await self.inbox.get()
        if m is None:
            raise StopAsyncIteration
        return m


def test_fanout_ask_replies_to_the_asker_with_its_rid_and_rate_limits():
    async def run():
        async def on_ask(req):
            await asyncio.sleep(0.01)
            return {"agent": {"id": int(req["agent"])}}
        fan = Fanout(on_ask=on_ask, ask_per_s=0.0, ask_burst=3.0, relay_max_sub=100, relay_hosts=("127.0.0.1",))
        a, b, relay = FakeWS(), FakeWS(), FakeWS("127.0.0.1")
        tasks = [asyncio.ensure_future(fan.handler(w)) for w in (a, b, relay)]
        for k in range(5):
            await a.inbox.put(json.dumps({"agent": 10 + k, "rid": k}))
        await b.inbox.put(json.dumps({"agent": 99, "rid": 0}))
        for k in range(20):                               # a trusted relay forwards many players' asks
            await relay.inbox.put(json.dumps({"agent": k, "rid": 100 + k, "relay": True}))
        await asyncio.sleep(0.2)
        ra = sorted((json.loads(m) for m in a.sent), key=lambda r: r["rid"])
        assert [r["rid"] for r in ra] == [0, 1, 2, 3, 4]
        assert [r["agent"]["id"] for r in ra[:3]] == [10, 11, 12]
        assert all(r["agent"] is None and r["error"] == "rate" for r in ra[3:])
        assert [json.loads(m) for m in b.sent] == [{"agent": {"id": 99}, "rid": 0}]   # b sees only its own answer
        assert sorted(json.loads(m)["rid"] for m in relay.sent) == list(range(100, 120))
        assert all(json.loads(m)["agent"] for m in relay.sent)
        assert fan.stats["ask_msgs"] == 26 and fan.stats["ask_rejected"] == 2
        for w in (a, b, relay):
            await w.inbox.put(None)
        await asyncio.gather(*tasks)
        # no handler: refused, not hung
        fan2 = Fanout()
        c = FakeWS()
        t = asyncio.ensure_future(fan2.handler(c))
        await c.inbox.put('{"agent": 1, "rid": 7}')
        await asyncio.sleep(0.05)
        assert json.loads(c.sent[0]) == {"agent": None, "rid": 7, "error": "unsupported"}
        await c.inbox.put(None)
        await t

    asyncio.run(run())


def test_relay_routes_answers_by_request_id():
    websockets = pytest.importorskip("websockets")
    from nationsim.relay import Relay
    from nationsim.server import LiveServer, TileHub

    async def run():
        R, pop, e = _world(3000)
        clock = WorldClock(origin_utc_ms=0)
        hub = TileHub(e, clock, regions=R)
        hub.advance = lambda game_s: None                 # keep engine time fixed: answers are comparable
        srv = LiveServer(hub, tick_real_s=0.2, heartbeat_s=60, relay_max_sub=4096, log=lambda m: None)
        ports = {}
        st = asyncio.ensure_future(srv.run("127.0.0.1", 0, ready=lambda p: ports.setdefault("srv", p)))
        while "srv" not in ports:
            await asyncio.sleep(0.01)
        rel = Relay(f"ws://127.0.0.1:{ports['srv']}", heartbeat_s=60, log=lambda m: None, ask_timeout=5.0)
        rt = asyncio.ensure_future(rel.run("127.0.0.1", 0, ready=lambda p: ports.setdefault("rel", p)))
        while "rel" not in ports or rel.up_ws is None:
            await asyncio.sleep(0.01)
        url = f"ws://127.0.0.1:{ports['rel']}"

        async def ask(ids):
            async with websockets.connect(url, max_size=1 << 22) as ws:
                for k, i in enumerate(ids):
                    await ws.send(json.dumps({"agent": i, "rid": k}))
                got = {}
                while len(got) < len(ids):
                    m = await asyncio.wait_for(ws.recv(), 10)
                    if isinstance(m, str) and m.startswith('{"agent"'):
                        r = json.loads(m)
                        got[r["rid"]] = r
                return got

        # two clients, same rids, different agents, concurrently: each gets its own answers
        g1, g2 = await asyncio.gather(ask([5, 6, 7]), ask([2000, 2001, -4]))
        assert [g1[k]["agent"]["id"] for k in range(3)] == [5, 6, 7]
        assert [g2[k]["agent"]["id"] for k in range(2)] == [2000, 2001]
        assert g2[2]["agent"] is None and g2[2]["error"] == "unknown id"
        direct = talk.agent_info(e, R, 6)
        assert g1[1]["agent"] == json.loads(json.dumps(direct))
        assert rel.up["asks_forwarded"] == 6 and not rel.asks
        srv.stop()
        rel.stop()
        await asyncio.gather(st, rt)

    asyncio.run(run())
