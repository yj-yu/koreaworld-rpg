"""Served lunch destinations must not create trips or override other activities."""
import hashlib

import numpy as np
import pytest

from nationsim import archetypes as arch
from nationsim import meeting_places as places
from nationsim import plans, population, regions, talk
from nationsim.backend import Backend
from nationsim.bake_io import save_npz
from nationsim.engine import Engine


def test_load_checks_schema_bounds_and_replacements(tmp_path):
    path = tmp_path / "table.npz"
    arrays = dict(x=np.array([123], "<i4"), z=np.array([-110], "<i4"), w=np.array([2], "u1"))
    meta = dict(schema="meeting-places/1", coordinates="world_m", cell_m=160, points=1,
                estimated=True, source=["fixture"])
    save_npz(path, arrays, meta)
    before, old = places.load(path)
    save_npz(path, {**arrays, "x": np.array([456], "<i4")}, meta)
    after, new = places.load(path)
    assert before != after and old[-2][1] == 123 and new[-2][1] == 456
    assert after == places.ROUTE_VERSION + "-" + hashlib.sha256(path.read_bytes()).hexdigest()[:16]
    assert places.load(path)[1] is new
    for points in ([11, 10], [10, 11]):
        pair = {name: value.repeat(2) for name, value in arrays.items()}
        pair["x"] = np.array(points, "<i4")
        save_npz(path, pair, {**meta, "points": 2})
        with pytest.raises(ValueError, match="order|duplicate"):
            places.load(path)
    for fields, tags in [
        (dict(x=np.array([2**32 + 7], "<i8")), {}),
        (dict(x=np.array([0.25])), {}),
        (dict(x=np.array([600001], "<i4")), {}),
        (dict(w=np.array([0], "u1")), {}),
        (dict(w=np.array([6], "u1")), {}),
        (dict(z=np.array([[-110]], "<i4")), {}),
        (dict(z=np.zeros(places.MAX_POINTS + 1, "<i4")), {}),
        (dict(extra=np.array([1])), {}),
        ({}, dict(points=2)),
        ({}, dict(coordinates="degrees")),
        ({}, dict(schema="meeting-places/2")),
    ]:
        save_npz(path, {**arrays, **fields}, {**meta, **tags})
        with pytest.raises(ValueError):
            places.load(path)
    path.write_bytes(bytes(places.MAX_BYTES + 1))
    with pytest.raises(ValueError, match="too large"):
        places.load(path)
    for bad in [0.25, 2**32 + 7]:
        with pytest.raises(ValueError):
            places._index([bad], [0], [1])


def test_boundaries_and_actual_distance_order(B):
    # Two locations across a negative kilometre boundary. Right at the
    # boundary the cell centre favours #2 but the anchor is closer to #1.
    index = places.on(B, places._index([-1001, -830], [-1, -1], [1, 5]))
    x = B.asarray(np.array([-1000, -840, -1341, -1341.01, -490, -489.99]))
    i, j = places.nearby(B, index, x, x * 0 - 1)
    np.testing.assert_array_equal(B.to_numpy(i), [1, 2, 1, 0, 2, 0])
    np.testing.assert_array_equal(B.to_numpy(j), [2, 1, 0, 0, 0, 0])
    # Clamping a far-away anchor to the edge of the index must not let
    # signed 32-bit squared distance overflow bring that edge into reach.
    zero = places.on(B, places._index([0], [0], [1]))
    x = B.asarray(np.array([-65336, -65500, 241, 204], np.int32))
    z = B.asarray(np.array([0, 0, 241, 272], np.int32))
    i, j = places.nearby(B, zero, x, z)
    np.testing.assert_array_equal(B.to_numpy(i), [0, 0, 0, 1])
    assert not B.to_numpy(j).any()


def test_regular_keeps_land_pixel_and_exploration(B):
    index = places.on(B, places._index([-1, 160], [0, 0], [1, 1]))
    day = B.asarray(np.array([0.0, .699, .7, .899, .9, 1.0]))
    x, z = places.regular(B, index, day * 0, day * 0, day, day * 0 + 1, day * 0 - 1,
                          day + 900, day - 800)
    np.testing.assert_array_equal(B.to_numpy(x), [-.25, -.25, 166, 166, 900.9, 901.0])
    np.testing.assert_array_equal(B.to_numpy(z), [.25, .25, .25, .25, -799.1, -799.0])


@pytest.fixture(scope="module")
def national():
    _, index = places.load()
    assert sum(a.nbytes for a in index[2:]) < 16 * 1024**2
    return index


def _population(index):
    pop = population.build(regions.synthetic(4, 3), 96, seed=17)
    xs, zs = index[-2:]
    # Half a dozen anchors in both Seoul and the provinces, plus remote
    # controls outside the table. Separate the workplace from home.
    near = np.flatnonzero((np.abs(xs) < 5000) & (np.abs(zs) < 5000))[1:7]
    far = np.flatnonzero(zs > 150000)[::1000][:6]
    anchors = np.resize(np.concatenate((near, far)), pop.n)
    pop.work_x[:], pop.work_z[:] = xs[anchors] + 35, zs[anchors] - 20
    pop.home_x[:], pop.home_z[:] = xs[anchors] - 180, zs[anchors] + 75
    pop.home_x[-12:] = pop.work_x[-12:] = 560000
    pop.role[:] = np.repeat([arch.WORKER, arch.HOMEMAKER, arch.STUDENT, arch.CHILD,
                             arch.RETIREE, arch.HOMEMAKER, arch.WORKER, arch.WORKER], 12)
    pop.arch[:] = pop.role * arch.N_VARIANTS
    pop.arch[60:84] += 1
    return pop


def test_only_existing_eligible_stops_move(B, national):
    pop = _population(national)
    table = arch.base_table()
    for col, value in dict(commute_p=0, outing_p=1, outing_start_h=12, lunch_out_p=1,
                           evening_p=1, shop_radius_m=350).items():
        table[:, arch.C[col]] = value
    table[[arch.WORKER * arch.N_VARIANTS, arch.STUDENT * arch.N_VARIANTS], arch.C["commute_p"]] = 1
    table[arch.HOMEMAKER * arch.N_VARIANTS + 1, arch.C["shop_radius_m"]] = 349
    table[arch.WORKER * arch.N_VARIANTS + 1, arch.C["outing_p"]] = 0
    original = pop.to(B)
    pop.lunch = national
    served = pop.to(B)
    ids = B.arange(pop.n)
    moved = np.zeros(pop.n, bool)
    for day in range(4):
        def route(p):
            plan = plans.make_plan(B, p, ids, day, B.asarray(table))
            return {k: B.to_numpy(v) for k, v in plan.items()}
        baseline, current = route(original), route(served)
        for k in ("act", "m", "speed", "dep"):
            np.testing.assert_array_equal(current[k], baseline[k])
        changed = (baseline["x"] != current["x"]) | (baseline["z"] != current["z"])
        rows, stops = np.nonzero(changed)
        moved[rows] = True
        working = pop.role[rows] == arch.WORKER
        assert np.all(working | (pop.role[rows] == arch.HOMEMAKER))
        assert np.all(stops == np.where(working, 2, 1))
        assert np.all(current["act"][rows, stops] == plans.SHOP)
        dep_h = current["dep"][rows, stops - 1] / plans.H
        assert np.all((dep_h >= 10.5) & (dep_h < 14))
        dist = np.hypot(*(current[k][rows, stops] - current[k][rows, stops - 1] for k in ("x", "z")))
        assert np.all(dist < 350)
    # Short shopping radius, no outing, and remote anchors all preserve
    # every original coordinate, as do school and leisure-only trips.
    assert moved[:12].any() and moved[12:24].any() and not moved[24:].any()


def test_single_day_matches_live_vector_route(national):
    B = Backend("numpy")
    pop = _population(national)
    pop.lunch = national
    day = 2
    engine = Engine(pop, B, t_start=day * plans.DAY + 9 * plans.H, compile=False)
    ids = B.arange(pop.n)
    actual = plans.make_plan(B, engine.pop, ids, day, engine.table(day))
    pop.lunch = None
    original = plans.make_plan(B, pop.to(B), ids, day, engine.table(day))
    pop.lunch = national
    rows = np.flatnonzero((actual["x"][:, 2] != original["x"][:, 2]) & (actual["act"][:, 2] == plans.SHOP))
    assert len(rows) > 0
    i = int(rows[0])
    route = talk.day_plan(engine, i, day)
    spot = [actual[k][i, 2] for k in ("x", "z")]
    assert route[3]["to"] == route[5]["from"] == spot
    assert [route[4]["x"], route[4]["z"]] == spot
    for segment in route[3:6]:
        engine.advance_to(day * plans.DAY + (segment["t0"] + segment["t1"]) / 2)
        live = engine.segments()
        assert plans.ACT_NAMES[live["act"][i]] == segment["act"]
        assert plans.ACT_NAMES[live["dest"][i]] == segment["dest"]
        for k in ("t0", "t1"):
            assert live[k][i] == segment[k] + day * plans.DAY
        for keys, target in ((("fx", "fz"), "from"), (("tx", "tz"), "to")):
            np.testing.assert_array_equal([live[k][i] for k in keys],
                                          np.float32(segment.get(target, spot)))
