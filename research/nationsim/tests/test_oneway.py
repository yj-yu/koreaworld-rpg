"""One way streets for vehicle trips (OSM one way flags of the Seoul chunks): directed street routes in the cell graphs
and directed edges in the coarse node graph (roadpath.py, roadgraph.py), walks undirected, compiled A* equal to the
Python loop on directed graphs, determinism, the undirected graph still inside the version 2 file, rebuilds."""
import math
import os
import subprocess
import sys
from pathlib import Path

import numpy as np
import pytest

from nationsim import population, regions, roadgraph, roadpath, tiles, travel
from nationsim.backend import Backend
from nationsim.engine import Engine

HAVE_ROADS = roadpath.DEFAULT_PATH.exists() and (roadpath.REPO / "public/chunks").is_dir()
needs_roads = pytest.mark.skipif(not HAVE_ROADS, reason="data/roadpath_korea.npz or public/chunks missing")
needs_build = pytest.mark.skipif(not os.environ.get("NSIM_TEST_BUILD"), reason="set NSIM_TEST_BUILD=1 (scipy, 6 GB)")

# A one way street west of Seoul City Hall (class 4 in the chunks, OSM oneway, about 240 m between the two points,
# no parallel street the other way): from A (37.5669 N, 126.9736 E) to B (37.5690 N, 126.9742 E) along it.
OW_A, OW_B, OW_CELL = (-391.1, -48.2), (-331.0, -277.1), (-1, -1)


@pytest.fixture(scope="module")
def rp():
    return roadpath.RoadPaths()


def _length(R):
    return float(np.hypot(*np.diff(np.asarray(R), axis=0).T).sum())


@needs_roads
def test_shipped_graph_has_directions(rp):
    assert rp.meta["version"] == 2 and rp.meta.get("oneway")
    assert rp._dsearch is not rp._search
    assert rp.meta["one_way_records"] > 100 and 2 * rp.meta["pairs"] == rp._e.shape[0]


@needs_roads
def test_known_one_way_street_pair(rp):
    """A to B and B to A differ for vehicles (B to A goes around the block), not on foot."""
    g = rp.cell(*OW_CELL)
    assert g.dsearch is not None
    a, b = np.array(OW_A), np.array(OW_B)
    fwd = rp._leg(*OW_CELL, a, b, True)
    rev = rp._leg(*OW_CELL, b, a, True)
    walk_f, walk_r = rp._leg(*OW_CELL, a, b, False), rp._leg(*OW_CELL, b, a, False)
    d = float(np.hypot(*(b - a)))
    assert _length(fwd) < 1.3 * d                     # along the street
    assert _length(rev) > 3.0 * _length(fwd)          # around the block: measured 1459 m against 263 m
    assert _length(walk_r) < 1.4 * d and _length(walk_f) < 1.4 * d
    # the vehicle route back does not use the street: no point of it lies on the street's middle part
    u = (b - a) / d
    mid = [a + u * s for s in np.linspace(0.3 * d, 0.7 * d, 9)]
    near = min(min(float(np.hypot(*(p - q))) for q in rev) for p in mid)
    assert near > 15.0, near


def _oneway_segments(src, g):
    """Chunk segments (decimeters / 10) of one way roads and of two way roads in the box of cell graph g."""
    x0, z0 = g.cx * roadpath.CELL - roadpath.MARGIN_M, g.cz * roadpath.CELL - roadpath.MARGIN_M
    x1, z1 = x0 + roadpath.CELL + 2 * roadpath.MARGIN_M, z0 + roadpath.CELL + 2 * roadpath.MARGIN_M
    one, two = [], []
    for c, p, s, ow in src.box(x0, z0, x1, z1, oneway=True):
        q = p * 0.1
        (one if ow else two).append(np.concatenate([q[:-1], q[1:]], 1))
    cat = lambda v: np.concatenate(v) if v else np.zeros((0, 4))  # noqa: E731
    return cat(one), cat(two)


def _on(S, p, q, tol=0.06):
    """Mask of segments S [k, 4] that contain both points p and q."""
    A, B = S[:, :2], S[:, 2:]
    ab = B - A
    l2 = np.maximum((ab * ab).sum(1), 1e-12)

    def dist(x):
        t = np.clip(((x - A) * ab).sum(1) / l2, 0.0, 1.0)
        return np.hypot(*(A + t[:, None] * ab - x).T)
    return (dist(p) <= tol) & (dist(q) <= tol)


@needs_roads
def test_vehicle_routes_never_against_one_way(rp):
    """Every step of every vehicle street route that has a legal route lies on a one way chunk segment only in its
    direction (checked against the raw chunk polylines, not the graph); legs without a legal route are rare."""
    rng = np.random.default_rng(17)
    steps = checked = legs = fallback = 0
    seg_cache = {}
    for k in range(60):
        fx, fz = rng.uniform(-9000, 9000), rng.uniform(-6000, 8000)
        L, ang = rng.uniform(1500, 6000), rng.uniform(0, 2 * math.pi)
        tr = rp._trip(10_000 + k, 0.0, fx, fz, fx + L * math.cos(ang), fz + L * math.sin(ang))
        if not tr:
            continue
        Q, F, lg, keys, kind = tr[0]
        assert (kind == roadpath.LEG_DRIVE).all()
        for i in range(lg.shape[0]):
            g = rp.cell(int(lg[i, 0]), int(lg[i, 1]))
            if g.dsearch is None:
                continue
            s, t, s0, t0 = g.ends_drive(Q[i], Q[i + 1])
            if s < 0:
                continue
            legs += 1
            r = g.route(s, t, True) or g.route(s0, t0, True)
            if r is None:
                fallback += 1
                continue
            key = (g.cx, g.cz)
            if key not in seg_cache:
                seg_cache[key] = _oneway_segments(rp.src, g)
            one, two = seg_cache[key]
            for p, q in zip(g.xy[r[:-1]], g.xy[r[1:]]):
                steps += 1
                m = _on(one, p, q)
                if not m.any() or _on(two, p, q).any():
                    continue
                checked += 1
                d = one[m][:, 2:] - one[m][:, :2]
                assert ((d @ (q - p)) > 0).all(), (key, p, q)
    assert legs > 60 and checked > 300, (legs, checked, steps)
    assert fallback <= 0.15 * legs, (fallback, legs)


@needs_roads
def test_walks_ignore_direction(rp):
    """Walks (straight line route under plans.WALK_MAX_M) and the oneway=False graph give the routes of before."""
    old = roadpath.RoadPaths(oneway=False)
    rng = np.random.default_rng(23)
    n = 0
    for k in range(40):
        fx, fz = rng.uniform(-3000, 3000), rng.uniform(-3000, 3000)
        ang = rng.uniform(0, 2 * math.pi)
        tx, tz = fx + 900 * math.cos(ang), fz + 900 * math.sin(ang)           # 900 m x 1.3 < 1500 m: a walk
        args = ((math.floor(fx / 1000), math.floor(fz / 1000)), [k], [fx], [fz], [tx], [tz], [0.0], [900.0], 60.0)
        a, b = rp.waypoints(*args)[0], old.waypoints(*args)[0]
        assert (a is None) == (b is None)
        if a is not None:
            n += 1
            assert np.array_equal(a[0], b[0]) and np.array_equal(a[1], b[1])
    assert n >= 20
    tr = rp._trip(1, 0.0, 0.0, 0.0, 900.0, 0.0)
    assert (tr[0][4] == roadpath.LEG_STREET).all()


@needs_roads
def test_coarse_graph_directed(rp):
    """The directed coarse graph keeps every pair reachable both ways (one way traps repaired at build time) and
    gives different routes A to B and B to A somewhere in central Seoul."""
    rng = np.random.default_rng(29)
    differ = 0
    for _ in range(80):
        a = rp.node_of(rng.uniform(-8000, 8000), rng.uniform(-6000, 8000))
        b = rp.node_of(rng.uniform(-8000, 8000), rng.uniform(-6000, 8000))
        if a < 0 or b < 0 or a == b:
            continue
        f, r = rp.coarse(a, b, True), rp.coarse(b, a, True)
        assert f is not None and r is not None
        differ += list(f[0]) != list(r[0])[::-1]
    assert differ >= 5, differ


def _directed_graph(rng, n):
    x, z = rng.uniform(0, 5000, n), rng.uniform(0, 5000, n)
    u = np.repeat(np.arange(n), 4)
    v = np.concatenate([np.argsort(np.hypot(x - x[i], z - z[i]))[1:5] for i in range(n)])
    w = np.hypot(x[u] - x[v], z[u] - z[v]) * rng.uniform(1.0, 1.6, u.shape[0])
    both = rng.random(u.shape[0]) < 0.6                # 40 percent of the edges one way
    a, b = np.concatenate([u, v[both]]), np.concatenate([v, u[both]])
    ww = np.concatenate([w, w[both]])
    o = np.lexsort((b, a))
    return np.searchsorted(a[o], np.arange(n + 1)), b[o], a[o], ww[o], x, z


def test_compiled_astar_matches_python_directed():
    if roadpath._native() is None:
        pytest.skip("no C compiler: Python loop only")
    rng = np.random.default_rng(31)
    g = _directed_graph(rng, 3000)
    fast, slow = roadpath._Search(*g), roadpath._Search(*g)
    slow.f = None
    none = 0
    for k in range(400):
        s, t = (int(q) for q in rng.integers(0, 3000, 2))
        inv = (1.0, 1.25, 2.0)[k % 3]
        a, b = fast.run(s, t, inv), slow.run(s, t, inv)
        assert a == b, (s, t, inv)
        none += a[0] is None
    assert none < 400


@needs_roads
def test_compiled_astar_same_routes_on_directed_roads(rp):
    if rp._dsearch.f is None:
        pytest.skip("no C compiler")
    rng = np.random.default_rng(37)
    g = rp.cell(0, 0)
    assert g.dsearch is not None
    py_c, py_g, py_w = (roadpath._Search(*s.np) for s in (rp._dsearch, g.dsearch, g.wrong_way_search()))
    py_c.f = py_g.f = py_w.f = None
    for _ in range(60):
        fx, fz = rng.uniform(-9000, 9000), rng.uniform(-7000, 9000)
        o, d = rp.node_of(fx, fz), rp.node_of(fx + rng.uniform(-6000, 6000), fz + rng.uniform(-6000, 6000))
        if o >= 0 and d >= 0 and o != d:
            assert rp._dsearch.run(o, d, rp._hinv) == py_c.run(o, d, rp._hinv)
        s, t = (int(q) for q in rng.integers(0, g.n, 2))
        h = 1.0 / roadpath.H_SPEED
        assert g.dsearch.run(s, t, h) == py_g.run(s, t, h)
        assert g._psearch.run(s, t, h) == py_w.run(s, t, h)


@needs_roads
def test_determinism_with_one_way():
    pop = population.build(regions.load_korea(), 100_000, seed=7)
    eng = Engine(pop, Backend("numpy"), t_start=8 * 3600.0)
    idx = tiles.TileIndex(eng)
    nb = tiles.neighborhood(0, 0)
    a = tiles.encode_tiles(idx, nb, ident=True, paths=roadpath.RoadPaths(), path_tiles=True)
    b = tiles.encode_tiles(idx, nb, ident=True, paths=roadpath.RoadPaths(), path_tiles=True)
    c = tiles.encode_tiles(idx, nb, ident=True, paths=roadpath.RoadPaths(oneway=False), path_tiles=True)
    assert a == b
    assert a != c                                  # vehicle routes changed
    plain = tiles.encode_tiles(idx, nb, ident=True)
    assert plain == tiles.encode_tiles(idx, nb, ident=True, path_tiles=True)    # no paths: unchanged


def test_segments_dir_union_and_connectors():
    """Directions per segment: one way in point order, duplicates merge their directions, snap connectors follow the
    segment they join; without the fourth array everything is both ways (as before)."""
    pts = np.array([[0, 0], [100, 0], [200, 0], [100, 0], [0, 0], [100, 50], [100, 5]], np.int64)
    rid = np.array([0, 0, 0, 1, 1, 2, 2])
    cls = np.array([3, 3, 4], np.int8)
    P, u, v, c, s, m = roadgraph._segments_dir([(pts, rid, cls, np.array([True, True, False]))])
    seg = {(tuple(P[a]), tuple(P[b])): int(k) for a, b, k in zip(u, v, m)}
    assert seg[((0, 0), (100, 0))] == 3          # 0 -> 100 and 100 -> 0 (two one way roads): both
    assert seg[((100, 0), (200, 0))] == 1        # u -> v only
    assert set(seg.values()) >= {1, 3}
    assert (roadgraph._segments_dir([(pts, rid, cls)])[5] == 3).all()
    P2, u2, v2, c2, s2 = roadgraph._segments([(pts, rid, cls)])
    assert np.array_equal(P2, P) and np.array_equal(u2, u) and np.array_equal(v2, v)
    # connector of a dangling end onto a one way segment a -> b: d -> b and a -> d only
    P = np.array([[0, 0], [1000, 0], [500, 30], [500, 400]], np.int64)
    u, v, cls = np.array([0, 2]), np.array([1, 3]), np.array([3, 3], np.int8)
    cu, cv, cl, cc, cm = roadgraph._snap_to_segments(P, u, v, cls, np.zeros(4, np.int8), np.array([2]), 5.0,
                                                     np.array([1, 3], np.int8))
    got = {(int(a), int(b)): int(k) for a, b, k in zip(cu, cv, cm)}
    assert got == {(2, 0): 2, (2, 1): 1}         # bit 0: cu -> cv


@needs_roads
@needs_build
def test_rebuild_paths_reproduces_shipped_file_and_old_graph(tmp_path):
    """build_travel.py --paths-only gives the shipped file byte for byte; --no-oneway gives exactly the records with
    dir bit 2 of it (the version 1 graph)."""
    script = Path(roadgraph.__file__).resolve().parent / "build_travel.py"
    a, b = tmp_path / "a.npz", tmp_path / "b.npz"
    subprocess.run([sys.executable, str(script), "--paths-only", "--paths-out", str(a)], check=True)
    assert a.read_bytes() == roadpath.DEFAULT_PATH.read_bytes()
    subprocess.run([sys.executable, str(script), "--paths-only", "--no-oneway", "--paths-out", str(b)], check=True)
    new, old = np.load(a), np.load(b)
    m = (new["dir"] & 4) != 0
    for k in old.files:
        if k == "meta":
            continue
        x = new[k][m] if new[k].shape == m.shape else new[k]
        assert np.array_equal(old[k], x), k


@pytest.mark.skipif(not travel.DEFAULT_PATH.exists(), reason="no travel table")
def test_table_built_with_one_way():
    t = travel.load()
    assert t.meta["params"].get("oneway") is True and t.meta["stats"]["oneway_segments"] > 10_000
