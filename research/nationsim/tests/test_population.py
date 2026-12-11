import numpy as np

from nationsim import population, regions
from nationsim.archetypes import STUDENT, RETIREE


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
    assert np.allclose((a.work_x[stu] / 1000.0) % 2.0, 1.0, atol=1e-2)  # snapped school points
    assert (d[a.role == RETIREE] == 0).all()
    seoul = (a.region < 25).mean()
    assert 0.12 < seoul < 0.25  # Seoul holds about a fifth of the population
