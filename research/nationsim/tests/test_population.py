import numpy as np

from nationsim import population, regions
from nationsim.archetypes import CHILD, RETIREE, SELF_EMPLOYED, STUDENT, WORKER


def test_korea_regions_and_estimates():
    R = regions.load_korea()
    assert len(R) == 159  # 25 Seoul gu + 134 atlas regions
    assert R.any_estimated and not R.estimated[:25].any()
    assert 40e6 < R.residents.sum() < 60e6
    x, z = regions.to_xz(37.5665, 126.978)
    assert abs(x) < 1e-9 and abs(z) < 1e-9
    _, zb = regions.to_xz(35.1796, 129.0756)  # Busan is south: z positive
    assert zb > 200000


def test_population_reproducible_and_plausible():
    R = regions.load_korea()
    a = population.build(R, 50000, seed=9, chunk=20000)
    b = population.build(R, 50000, seed=9, chunk=20000)
    assert a.estimated and a.bytes_per_agent == 21
    assert np.array_equal(a.work_x, b.work_x)
    d = np.hypot(a.work_x - a.home_x, a.work_z - a.home_z)
    assert np.median(d[a.role == 0]) < 30000
    stu = a.role == STUDENT
    assert np.median(d[stu]) < 2500 and np.median(d[a.role == CHILD]) < 1000  # schools near home
    assert (d[a.role == RETIREE] == 0).all()
    seoul = (a.region < 25).mean()
    assert 0.12 < seoul < 0.25  # Seoul holds about a fifth of the population


def test_disc_placement_kept_for_synthetic_and_flag():
    R = regions.synthetic(4, 7)
    p = population.build(R, 5000, seed=3)
    assert p.meta["placement"] == "discs"
    stu = p.role == STUDENT
    assert np.allclose((p.work_x[stu] / 1000.0) % 2.0, 1.0, atol=1e-2)  # snapped school grid
    K = regions.load_korea()
    q = population.build(K, 5000, seed=3, use_cells=False)
    assert q.meta["placement"] == "discs"


def test_homes_and_work_in_capacity_cells():
    R = regions.load_korea()
    c = R.cells
    assert c is not None
    p = population.build(R, 200_000, seed=21, chunk=70_000)
    assert p.meta["placement"] == "cells"
    hi = c.lookup(np.floor(p.home_x / c.cell_m).astype(int), np.floor(p.home_z / c.cell_m).astype(int))
    assert (hi >= 0).all() and (c.res[hi] > 0).all()
    assert (c.region[hi] == p.region).all()  # home cell belongs to the agent's region
    wk = p.role == WORKER
    wi = c.lookup(np.floor(p.work_x[wk] / c.cell_m).astype(int), np.floor(p.work_z[wk] / c.cell_m).astype(int))
    assert (wi >= 0).all() and (c.jobs[wi] > 0).all()
    # children share their home cell's school point (within 300 m of the cell centre)
    ch = p.role == CHILD
    assert (np.abs(p.work_x[ch] - c.cx[hi[ch]]) <= 300.5).all() and (np.abs(p.work_z[ch] - c.cz[hi[ch]]) <= 300.5).all()
    se = p.role == SELF_EMPLOYED
    assert se.any()


def test_home_counts_follow_region_targets():
    R = regions.load_korea()
    n = 400_000
    p = population.build(R, n, seed=5)
    share = np.bincount(p.region, minlength=len(R)) / n
    target = R.residents / R.residents.sum()
    big = target > 0.01
    assert np.allclose(share[big], target[big], rtol=0.05)


def test_population_with_cells_deterministic():
    R = regions.load_korea()
    a = population.build(R, 30_000, seed=8, chunk=7_000)
    b = population.build(R, 30_000, seed=8, chunk=7_000)
    c = population.build(R, 30_000, seed=9, chunk=7_000)
    for f in population.Population.STATIC_FIELDS:
        assert np.array_equal(getattr(a, f), getattr(b, f))
    assert not np.array_equal(a.home_x, c.home_x)
