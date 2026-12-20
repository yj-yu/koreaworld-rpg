import numpy as np
import pytest

from nationsim import plans, population, regions
from nationsim.backend import Backend, torch
from nationsim.engine import Engine
from nationsim.traffic import Traffic, TrafficParams

N = 6000


@pytest.fixture(scope="module")
def pop():
    return population.build(regions.synthetic(8, 3), N, seed=5)


def host_state(e):
    return {k: e.B.to_numpy(v).copy() for k, v in e.s.items()}


def assert_same(a, b):
    for k in a:
        assert np.array_equal(a[k], b[k]), k


def brute_matches(e, t):
    B = e.B
    st = plans.state_at(B, e.pop, B.arange(e.n), t, e.table)
    sg = e.segments()
    for k in ("fx", "fz", "tx", "tz"):
        assert np.array_equal(B.to_numpy(B.cast(st[k], "f32")), B.to_numpy(B.cast(sg[k], "f32"))), k
    for k in ("seg", "day", "act", "dest"):
        assert np.array_equal(B.to_numpy(st[k]), B.to_numpy(sg[k])), k
    for k in ("t0", "t1"):
        assert np.array_equal(B.to_numpy(st[k] + B.cast(st["day"], "f64") * 86400.0), B.to_numpy(sg[k])), k
    bx, bz = plans.lerp_position(B, st["fx"], st["fz"], st["tx"], st["tz"], st["t0"] + st["day"] * 86400.0,
                                 st["t1"] + st["day"] * 86400.0, t)
    ex, ez = e.positions(t)
    assert np.max(np.abs(B.to_numpy(bx) - B.to_numpy(ex))) < 0.01
    assert np.max(np.abs(B.to_numpy(bz) - B.to_numpy(ez))) < 0.01


def test_event_driven_equals_brute_force(B, pop):
    e = Engine(pop, B, t_start=3 * 3600.0)
    for t in (8 * 3600.0, 12.5 * 3600, 23.9 * 3600, 26 * 3600.0, 2 * 86400 + 9 * 3600.0):
        e.run_until(t, tick=60.0)
        brute_matches(e, t)
    assert e.stats["events"] > N  # agents actually moved


def test_events_processed_only_when_due(pop):
    e = Engine(pop, Backend("numpy"), t_start=3 * 3600.0)
    e.run_until(4 * 3600.0)
    night = e.stats["events"]
    e.run_until(9 * 3600.0)
    assert night < 0.05 * N < e.stats["events"]  # almost nothing happens at night


@pytest.mark.parametrize("congestion", [False, True])
def test_determinism_independent_of_tick(B, pop, congestion):
    def run(tick):
        tr = Traffic(B, TrafficParams(capacity=20.0), agent_scale=50.0) if congestion else None
        e = Engine(pop, B, t_start=5 * 3600.0, traffic=tr)
        e.run_until(19.5 * 3600.0, tick=tick)
        return host_state(e), e
    a, ea = run(60.0)
    b, _ = run(37.0)
    c, _ = run(900.0)
    assert_same(a, b)
    assert_same(a, c)
    if congestion:
        assert float(B.to_numpy(ea.traffic.mult).max()) > 1.0  # coupling active


def test_congestion_slows_trips(pop):
    B = Backend("numpy")
    free = Engine(pop, B, t_start=5 * 3600.0)
    jam = Engine(pop, B, t_start=5 * 3600.0, traffic=Traffic(B, TrafficParams(capacity=5.0), agent_scale=50.0))
    free.run_until(9 * 3600.0)
    jam.run_until(9 * 3600.0)
    assert (B.to_numpy(jam.s["act"]) == plans.TRANSIT).sum() > (B.to_numpy(free.s["act"]) == plans.TRANSIT).sum()


def test_same_seed_same_state_new_seed_differs():
    R = regions.synthetic(5, 1)
    a = population.build(R, 3000, seed=11)
    b = population.build(R, 3000, seed=11)
    c = population.build(R, 3000, seed=12)
    assert np.array_equal(a.home_x, b.home_x) and np.array_equal(a.arch, b.arch)
    assert not np.array_equal(a.home_x, c.home_x)
    ea = Engine(a, Backend("numpy"), t_start=7 * 3600.0)
    eb = Engine(b, Backend("numpy"), t_start=7 * 3600.0)
    ea.run_until(10 * 3600.0)
    eb.run_until(10 * 3600.0, tick=300.0)
    assert_same(host_state(ea), host_state(eb))


@pytest.mark.skipif(torch is None, reason="torch not installed")
def test_numpy_and_torch_agree(pop):
    a = Engine(pop, Backend("numpy"), t_start=6 * 3600.0)
    b = Engine(pop, Backend("torch", "cpu"), t_start=6 * 3600.0)
    a.run_until(20 * 3600.0)
    b.run_until(20 * 3600.0)
    assert_same(host_state(a), host_state(b))


def test_query_tables_across_backends(B, pop):
    # Exercise both directions without changing the engine's cached tables.
    host = Backend("numpy")
    engine = Engine(pop, B, t_start=8 * 3600.0)
    day = int(engine.now // plans.DAY)
    cached = engine.table(day)
    ids = np.array([0, 8, pop.n - 1, 8], np.int64)
    tables = {d: B.to_numpy(engine.table(d)) for d in (day - 1, day, day + 1)}
    expected = plans.state_at(host, pop.to(host), ids, engine.now, tables.__getitem__)
    from_engine = plans.state_at(host, pop.to(host), ids, engine.now, engine.table)
    from_host = plans.state_at(B, engine.pop, B.asarray(ids), engine.now, tables.__getitem__)
    for name, values in expected.items():
        assert np.array_equal(values, from_engine[name]), name
        assert np.array_equal(values, B.to_numpy(from_host[name])), name
    assert engine.table(day) is cached


def test_memory_budget(pop):
    e = Engine(pop, Backend("numpy"))
    assert e.state_bytes_per_agent <= 64


def test_events_count_and_long_steps(B, pop):
    a = Engine(pop, B, t_start=6 * 3600.0, batch=1000)   # small batches: several plan calls per iteration
    b = Engine(pop, B, t_start=6 * 3600.0)
    for t in (7.6 * 3600.0, 9 * 3600.0, 13.25 * 3600.0):
        a.run_until(t, tick=45.0)
        b.advance_to(t)
        assert_same(host_state(a), host_state(b))
        assert a.stats["events"] == b.stats["events"]


def test_advance_to_jumps_to_closed_form(B, pop):
    e = Engine(pop, B, t_start=1 * 3600.0)
    e.advance_to(30.5 * 3600.0)
    assert e.now == 30.5 * 3600.0
    brute_matches(e, 30.5 * 3600.0)
