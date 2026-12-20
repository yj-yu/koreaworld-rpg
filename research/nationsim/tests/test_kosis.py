"""KOSIS calibration (calib.py, build_kosis.py, regions.load_korea(calib="kosis"))."""
import json

import numpy as np
import pytest

from nationsim import build_kosis, calib, population, regions
from nationsim.archetypes import WORKER

N_AGENTS = 1_000_000


@pytest.fixture(scope="module")
def data():
    return calib.load()


@pytest.fixture(scope="module")
def K():
    return regions.load_korea(calib="kosis")


@pytest.fixture(scope="module")
def pop(K):
    return population.build(K, N_AGENTS, seed=2026, chunk=400_000)


def _old_rows_pick(m, rows, u):  # the square only version before calib (reference)
    R = m.shape[0]
    c = np.cumsum(m, axis=1)
    c = c / np.maximum(c[:, -1:], 1e-300)
    flat = (c + np.arange(R)[:, None]).ravel()
    col = np.searchsorted(flat, rows + u, side="right") - rows * R
    return np.clip(col, 0, R - 1)


def test_default_unchanged():
    R = regions.load_korea()
    assert R.age_w is None and R.od is None and "calib" not in R.meta and "gravity" not in R.meta
    E = regions.load_korea(calib=None)
    assert np.array_equal(R.residents, E.residents) and np.array_equal(R.jobs, E.jobs)
    # non Seoul sido totals are still the rounded estimates
    sid = np.array(regions.sido_of(R))
    for s, m in regions.SIDO_POP_M.items():
        if s != "서울":
            assert R.residents[sid == s].sum() == pytest.approx(m * 1e6, rel=1e-9)
    a = population.build(R, 30000, seed=5)
    b = population.build(R, 30000, seed=5, od=population.gravity(R))
    for f in population.Population.STATIC_FIELDS:
        assert np.array_equal(getattr(a, f), getattr(b, f))
    assert "calib" not in a.meta
    # the generalised row picker gives the old result on square matrices
    rng = np.random.default_rng(1)
    od = population.gravity(R)
    rows = rng.integers(0, len(R), 5000)
    u = rng.random(5000)
    assert np.array_equal(population._rows_pick(od, rows, u), _old_rows_pick(od, rows, u))
    with pytest.raises(ValueError):
        regions.load_korea(calib="census")


def test_derived_file_deterministic(data):
    b = build_kosis.dumps(build_kosis.build())
    assert b == build_kosis.dumps(build_kosis.build())
    assert b == build_kosis.OUT.read_bytes(), "run python research/nationsim/build_kosis.py"
    assert sum(data["sido_pop"]) == 51_217_221 and len(data["sgg"]) == 228
    assert data["sources"]["sido_age"]["period"] == "2024-12" and "licence" in data
    keys = set(regions.load_korea(use_capacity=False).keys)
    assert all(t in keys for r in data["sgg"] for t in r[5])  # every sigungu maps onto existing regions
    assert keys == {t for r in data["sgg"] for t in r[5]}      # and every region receives a sigungu


def test_region_hashes_follow_the_mapping_inputs(tmp_path):
    files = {}
    for key, relative in build_kosis.SRC.items():
        path = tmp_path / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes((build_kosis.ROOT / relative).read_bytes())
        files[key] = path

    def write(key, obj):
        files[key].write_bytes(build_kosis.dumps(obj))

    base = build_kosis.build(tmp_path)
    before = base["sources"]["inputs_sha256_16"]
    world = json.loads(files["world"].read_bytes())
    atlas = json.loads(files["atlas"].read_bytes())
    world["heroLandmarks"] = []
    atlas["mTiles"] = []
    write("world", world)
    write("atlas", atlas)
    assert build_kosis.build(tmp_path) == base

    atlas["regions"][0][2] += 0.01
    write("atlas", atlas)
    changed = build_kosis.build(tmp_path)["sources"]["inputs_sha256_16"]
    assert changed["atlas"] != before["atlas"]
    assert changed["world"] == before["world"]
    world["districts"].append({"name": "test district"})
    write("world", world)
    assert build_kosis.build(tmp_path)["sources"]["inputs_sha256_16"]["world"] != before["world"]
    # Statistical inputs retain whole-file provenance, including their metadata.
    files["targets"].write_bytes(files["targets"].read_bytes() + b"\n")
    assert build_kosis.build(tmp_path)["sources"]["inputs_sha256_16"]["targets"] != before["targets"]


def test_region_totals_exact(K, data):
    sid = calib._sido_idx(K, data["sido"])
    tot = np.bincount(sid, weights=K.residents, minlength=17)
    assert np.allclose(tot, data["sido_pop"], rtol=1e-9)
    jobs = np.bincount(sid, weights=K.jobs, minlength=17)
    assert np.allclose(jobs, data["sido_jobs"], rtol=1e-9)
    assert not K.estimated[:25].any()  # Seoul gu: own sigungu counts
    assert K.estimated.any() and (K.residents > 0).all()
    A = np.zeros((17, 14))
    np.add.at(A, sid, K.age_w * K.residents[:, None])
    assert np.allclose(A, data["sido_age"], rtol=1e-6)
    assert np.allclose(K.age_w.sum(1), 1.0)
    # without cells: multi region sigungu split equally, totals still exact
    N = regions.load_korea(use_capacity=False, calib="kosis")
    assert np.allclose(np.bincount(calib._sido_idx(N, data["sido"]), weights=N.residents, minlength=17),
                       data["sido_pop"], rtol=1e-9)


def test_sido_totals_after_agent_scale(K, pop, data):
    assert pop.meta["calib"] == "kosis"
    assert pop.meta["people_represented"] == pytest.approx(51_217_221)
    sid = calib._sido_idx(K, data["sido"])[pop.region]
    got = np.bincount(sid, minlength=17) * pop.meta["agent_scale"]
    meas = np.asarray(data["sido_pop"], float)
    p = meas / meas.sum()
    sigma = np.sqrt(p * (1 - p) / pop.n)  # binomial sampling noise of a share
    tol = np.maximum(0.01, 4 * sigma / p)
    assert (np.abs(got / meas - 1) <= tol).all()
    big = meas > 1.0e6  # 15 of 17 sido: strictly inside 1 percent
    assert big.sum() >= 14 and (np.abs(got[big] / meas[big] - 1) < 0.01).all()


def test_age_shares(K, pop, data):
    sid = calib._sido_idx(K, data["sido"])[pop.region]
    A = np.zeros((17, 14))
    np.add.at(A, (sid, pop.age), 1.0)
    share = A / A.sum(1, keepdims=True)
    M = np.asarray(data["sido_age"], float)
    meas = M / M.sum(1, keepdims=True)
    groups = ([0], [1, 2], [3, 4, 5, 6], [7, 8, 9, 10, 11], [12, 13])
    for g in groups:
        assert np.abs(share[:, g].sum(1) - meas[:, g].sum(1)).max() < 0.02
    nat = A.sum(0) / A.sum()
    assert np.abs(nat - M.sum(0) / M.sum()).max() < 0.002
    # the default flat table gives every sido 19 percent 65+; Jeonnam measured and calibrated are above 25 percent
    assert population.AGE_W[12:].sum() < 0.2
    jn = data["sido"].index("전남")
    assert meas[jn, 12:].sum() > 0.25 and share[jn, 12:].sum() > 0.25


def test_commuting_fit(K, data):
    g = K.meta["gravity"]
    assert 2000 <= g["decay_m"] <= 80000 and set(g["pair_factor"]) == {
        f"{a}->{b}" for a in calib.CAPITAL for b in calib.CAPITAL if a != b}
    S, _F, _e = calib.measured_commute(data)
    got = calib.capital_shares(K, K.od, calib.commuters(K, K.age_w), data["sido"])
    off = ~np.eye(3, dtype=bool)  # diagonal: measured = rest, model also counts flows to the other 14 sido
    assert np.abs(got - S)[off].max() < 1e-4
    D = regions.load_korea()
    before = calib.capital_shares(D, population.gravity(D), calib.commuters(D, np.tile(population.AGE_W, (len(D), 1))),
                                  data["sido"])
    assert np.abs(got - S)[off].sum() < np.abs(before - S)[off].sum()


def test_workers_cross_borders_less(K, pop, data):
    c = K.cells
    wk = pop.role == WORKER
    wi = c.lookup(np.floor(pop.work_x[wk] / c.cell_m).astype(int), np.floor(pop.work_z[wk] / c.cell_m).astype(int))
    assert (wi >= 0).all()
    sido = calib._sido_idx(K, data["sido"])
    cross = (sido[c.region[wi]] != sido[pop.region[wk]])
    cap = np.isin(sido[pop.region[wk]], [data["sido"].index(s) for s in calib.CAPITAL])
    S, F, emp = calib.measured_commute(data)
    assert abs(cross[cap].mean() - F.sum() / emp.sum()) < 0.03  # measured 15.9 percent


def test_deterministic(K, pop):
    K2 = regions.load_korea(calib="kosis")
    for f in ("residents", "jobs", "age_w", "od", "estimated"):
        assert np.array_equal(getattr(K, f), getattr(K2, f))
    assert json.dumps(K.meta, sort_keys=True, ensure_ascii=False) == json.dumps(K2.meta, sort_keys=True,
                                                                                 ensure_ascii=False)
    p2 = population.build(K2, N_AGENTS, seed=2026, chunk=400_000)
    for f in population.Population.STATIC_FIELDS:
        assert np.array_equal(getattr(pop, f), getattr(p2, f))
