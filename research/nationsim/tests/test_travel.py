import hashlib

import numpy as np
import pytest

from nationsim import plans, population, regions, travel
from nationsim.backend import Backend
from nationsim.engine import Engine
from nationsim.traffic import Traffic, TrafficParams

TABLE = travel.load()
needs_table = pytest.mark.skipif(TABLE is None, reason="data/travel_korea.npz not built")


def state_digest(e):
    h = hashlib.sha256()
    for k in sorted(e.s):
        h.update(k.encode())
        h.update(np.ascontiguousarray(e.B.to_numpy(e.s[k])).tobytes())
    return h.hexdigest()[:32]


@pytest.mark.parametrize("travel_arg", [None, "line"])
def test_default_line_model_byte_identical(travel_arg):
    """Digests recorded with the code before the travel table existed (origin/main 912e5b68c)."""
    pop = population.build(regions.synthetic(8, 3), 3000, seed=11)
    want = {False: "f554b458571020b09fd621016b6b09a8", True: "5471bc924cd06be9074981c40367d815"}
    for cong in (False, True):
        B = Backend("numpy")
        tr = Traffic(B, TrafficParams(capacity=20.0), agent_scale=50.0) if cong else None
        e = Engine(pop, B, t_start=5 * 3600.0, traffic=tr, travel=travel_arg)
        e.run_until(30 * 3600.0, tick=60.0)
        assert state_digest(e) == want[cong]
        assert e.stats["events"] == 17003


def ll(lat, lon):
    x, z = regions.to_xz(lat, lon)
    return float(x), float(z)


def trip(B, a, b, speed=1.0):
    f = lambda v: B.asarray(np.array([v], np.float64))  # noqa: E731
    dur, flag = plans.trip_duration(B, f(a[0]), f(a[1]), f(b[0]), f(b[1]), f(speed), TABLE)
    return float(B.to_numpy(dur)[0]), bool(B.to_numpy(flag)[0])


def road(B, a, b):
    f = lambda v: B.asarray(np.array([v], np.float64))  # noqa: E731
    sec, code = TABLE.road_seconds(B, f(a[0]), f(a[1]), f(b[0]), f(b[1]))
    return float(B.to_numpy(sec)[0]) + plans.VEH_OVERHEAD_S, int(B.to_numpy(code)[0])


CITY_HALL = ll(37.5663, 126.9779)
GANGNAM = ll(37.4979, 127.0276)
JAMSIL = ll(37.5133, 127.1001)
KONKUK = ll(37.5404, 127.0692)
YEOUIDO = ll(37.5252, 126.9255)


@needs_table
def test_city_hall_to_gangnam_plausible(B):
    t, _ = trip(B, CITY_HALL, GANGNAM)
    assert 20 * 60 < t < 55 * 60          # car about 25 to 40 min off peak, subway about 30 to 40 min
    r, code = road(B, CITY_HALL, GANGNAM)
    assert code == 0 and 20 * 60 < r < 60 * 60


@needs_table
@pytest.mark.parametrize("a,b", [(JAMSIL, KONKUK), (CITY_HALL, YEOUIDO), (GANGNAM, KONKUK)])
def test_cross_river_plausible(B, a, b):
    t, _ = trip(B, a, b)
    d = np.hypot(a[0] - b[0], a[1] - b[1])
    assert 12 * 60 < t < 60 * 60
    assert t > d / 15.0                   # never faster than 54 km/h door to door inside Seoul


# Han river estuary: Gimpo (Wolgot, south bank) to Paju (Gyoha / Munbal, north bank), about 4 km apart with no bridge
# (the nearest crossings are the Ilsan bridge upstream and nothing downstream; military area on both banks).
GIMPO_WOLGOT = ll(37.7150, 126.6550)
PAJU_GYOHA = ll(37.7450, 126.6800)


@needs_table
def test_water_without_bridge_is_not_a_shortcut(B):
    f = lambda v: B.asarray(np.array([v], np.float64))  # noqa: E731
    line, _ = plans.trip_duration(B, f(GIMPO_WOLGOT[0]), f(GIMPO_WOLGOT[1]), f(PAJU_GYOHA[0]), f(PAJU_GYOHA[1]),
                                  f(1.0))
    line = float(B.to_numpy(line)[0])
    r, code = road(B, GIMPO_WOLGOT, PAJU_GYOHA)
    assert code == 0
    # the road route goes around through the Ilsan bridge: at least 25 km of driving
    assert r > 2.0 * line and r > 25 * 60


@needs_table
def test_symmetric_and_same_cell_short(B):
    a, b = CITY_HALL, GANGNAM
    assert abs(road(B, a, b)[0] - road(B, b, a)[0]) < 1e-6
    t, flag = trip(B, CITY_HALL, (CITY_HALL[0] + 400.0, CITY_HALL[1]))
    assert flag and t < 15 * 60           # a walk


@needs_table
def test_backends_agree():
    rng = np.random.default_rng(3)
    n = 20000
    fx, fz = rng.uniform(-30000, 40000, n), rng.uniform(-25000, 35000, n)
    ang = rng.uniform(0, 2 * np.pi, n)
    dist = np.exp(rng.uniform(np.log(300.0), np.log(60000.0), n))
    tx, tz = fx + np.cos(ang) * dist, fz + np.sin(ang) * dist
    sp = rng.uniform(0.6, 1.4, n)
    out = []
    for B in [Backend(*p) for p in _backends()]:
        A = lambda v: B.asarray(v)  # noqa: E731
        d, fl = plans.trip_duration(B, A(fx), A(fz), A(tx), A(tz), A(sp), TABLE)
        out.append((B.to_numpy(d), B.to_numpy(fl)))
    # all table indices come from floors of the positions, so modes and table entries agree exactly; durations may
    # differ in the last bit because torch's float64 sqrt on the CPU is not correctly rounded (the same holds for
    # the default line model); each backend is still deterministic and engine == closed form on every backend
    for d, fl in out[1:]:
        assert np.array_equal(fl, out[0][1])
        assert np.allclose(d, out[0][0], rtol=1e-12, atol=0.0)
    d = out[0][0]
    assert np.all(np.isfinite(d)) and np.all(d >= 60.0)


def _backends():
    from conftest import backends
    return backends()


@needs_table
def test_engine_with_table_equals_closed_form(B):
    pop = population.build(regions.load_korea(), 4000, seed=21)
    e = Engine(pop, B, t_start=3 * 3600.0, travel=TABLE)
    for t in (8 * 3600.0, 13.0 * 3600, 26 * 3600.0):
        e.run_until(t, tick=60.0)
        st = plans.state_at(B, e.pop, B.arange(e.n), t, e.table, TABLE)
        sg = e.segments()
        for k in ("fx", "fz", "tx", "tz"):
            assert np.array_equal(B.to_numpy(B.cast(st[k], "f32")), B.to_numpy(B.cast(sg[k], "f32"))), k
        for k in ("seg", "day", "act", "dest"):
            assert np.array_equal(B.to_numpy(st[k]), B.to_numpy(sg[k])), k
        for k in ("t0", "t1"):
            assert np.array_equal(B.to_numpy(st[k] + B.cast(st["day"], "f64") * 86400.0), B.to_numpy(sg[k])), k
    # tick size independence with the table
    a = Engine(pop, B, t_start=5 * 3600.0, travel=TABLE)
    b = Engine(pop, B, t_start=5 * 3600.0, travel=TABLE)
    a.run_until(19 * 3600.0, tick=60.0)
    b.run_until(19 * 3600.0, tick=900.0)
    assert state_digest(a) == state_digest(b)


@needs_table
def test_table_changes_commute_times():
    pop = population.build(regions.load_korea(), 4000, seed=21)
    B = Backend("numpy")
    ids = B.arange(pop.n)
    wk = pop.role == 0
    A = lambda v: np.asarray(v, np.float64)  # noqa: E731
    one = np.ones(pop.n)
    line, _ = plans.trip_duration(B, A(pop.home_x), A(pop.home_z), A(pop.work_x), A(pop.work_z), one)
    tab, _ = plans.trip_duration(B, A(pop.home_x), A(pop.home_z), A(pop.work_x), A(pop.work_z), one, TABLE)
    assert ids.shape[0] == pop.n
    ratio = tab[wk] / line[wk]
    assert 0.5 < np.median(ratio) < 2.0 and np.std(ratio) > 0.05
    assert np.median(tab[wk]) < 90 * 60


@pytest.mark.skipif(not __import__("os").environ.get("NSIM_TEST_BUILD"), reason="set NSIM_TEST_BUILD=1 (5 min, scipy)")
def test_rebuild_reproduces_shipped_file(tmp_path):
    import subprocess
    import sys
    out = tmp_path / "t.npz"
    subprocess.run([sys.executable, str(travel.Path(__file__).resolve().parents[1] / "build_travel.py"), "--out",
                    str(out)], check=True)
    assert out.read_bytes() == travel.DEFAULT_PATH.read_bytes()
