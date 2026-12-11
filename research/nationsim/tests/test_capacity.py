import csv

import numpy as np
import pytest

from nationsim import capacity, population, regions


@pytest.fixture(scope="module")
def K():
    return regions.load_korea()


def test_capacity_file_loads_and_is_flagged():
    c = capacity.load()
    assert c is not None, "run python research/nationsim/build_capacity.py"
    assert c.meta["estimated"] is True and c.cell_m == 1000.0
    assert 50_000 < len(c) < 150_000
    assert (c.res >= 0).all() and (c.jobs >= 0).all() and (c.res + c.jobs > 0).sum() > 0.9 * len(c)
    assert 550 < int(((c.flags & capacity.F_SEOUL) > 0).sum()) < 800
    assert not capacity.foreign_mask(c.cx, c.cz).any()
    assert c.meta["foreign_dropped"]["signed_chunks_inside_mask"] == 0
    i = c.lookup(np.array([0, 10_000]), np.array([0, 10_000]))
    assert i[0] >= 0 and c.res[i[0]] + c.jobs[i[0]] > 0 and i[1] == -1


def test_foreign_mask_places():
    pts = {  # (lat, lon) -> foreign
        (37.5665, 126.978): False, (35.1796, 129.0756): False, (33.4996, 126.5312): False,  # Seoul, Busan, Jeju
        (37.4845, 130.9057): False, (37.9700, 124.7100): False, (37.6700, 125.7000): False,  # Ulleung, Baengnyeong, Yeonpyeong
        (37.7000, 126.4500): False, (38.2000, 128.5900): False, (34.8800, 128.6200): False,  # Ganghwa, Sokcho, Geoje
        (39.0392, 125.7625): True, (37.9700, 126.5500): True, (34.4000, 129.3300): True,    # Pyongyang, Kaesong, Tsushima
        (33.5900, 130.4000): True, (34.6900, 135.5000): True,                               # Fukuoka, Osaka
    }
    lat = np.array([k[0] for k in pts]); lon = np.array([k[1] for k in pts])
    x, z = regions.to_xz(lat, lon)
    assert capacity.foreign_mask(x, z).tolist() == list(pts.values())


def test_building_capacity_units():
    kind = np.array([1, 2, 3, 4, 6], np.uint8)
    h = np.array([29.5, 6.1, 36.5, 36.5, 9.6])
    fp = np.full(5, 100.0)
    res, jobs, stu, net = capacity.building_capacity(kind, h, fp)
    assert np.allclose(net, [800, 160, 800, 800, 160])
    assert np.allclose(res, [25, 5, 0, 0, 0])
    assert np.allclose(stu, [0, 0, 0, 400 / 12, 0])
    assert np.allclose(jobs, [0, 0, 32, 400 / 12 / 15 + 400 / 30, 3.2])


def test_decode_macro_tile():
    p = capacity.REPO / "public/korea/m_0_0.bin"
    if not p.exists():
        pytest.skip("macro tiles not in this checkout")
    cx, cz, kind, h, a, trunc, signed = capacity.decode_macro(p, 0, 0)
    assert len(cx) > 1000 and set(np.unique(kind).tolist()) <= {1, 2, 3, 4, 5, 6, 7}
    assert (cx > -300).all() and (cx < 16_300).all() and (cz > -300).all() and (cz < 16_300).all()
    assert (h >= 3.5).all() and (a >= 0).all()


def test_grouped_picker_never_picks_zero_weight():
    w = np.array([0, 3, 0, 1, 0, 0, 5, 0], float)
    g = np.array([0, 0, 0, 0, 1, 1, 2, 2])
    gp = population._GroupedPicker(w, g, 4)
    rng = np.random.default_rng(0)
    for grp, allowed, frac in ((0, {1, 3}, 0.75), (2, {6}, 1.0)):
        k, ok = gp.pick(np.full(20000, grp), rng.random(20000))
        assert ok.all() and set(np.unique(k).tolist()) <= allowed
        assert abs((k == min(allowed)).mean() - frac) < 0.02
    _, ok = gp.pick(np.array([1, 3]), np.array([0.5, 0.999999]))
    assert not ok.any()
    k, _ = gp.pick(np.zeros(3, int), np.array([0.0, 1.0 - 1e-16, 1.0]))  # edges stay on positive cells
    assert set(k.tolist()) <= {1, 3}


def test_regions_keep_sido_totals_and_seoul(K):
    O = regions.load_korea(use_capacity=False)
    assert K.cells is not None and O.cells is None
    assert np.array_equal(K.residents[:25], O.residents[:25]) and np.array_equal(K.jobs[:25], O.jobs[:25])
    sido = np.array(regions.sido_of(K))
    for s in np.unique(sido[25:]):
        m = sido == s
        assert np.isclose(K.residents[m].sum(), regions.SIDO_POP_M[s] * 1e6, rtol=1e-9)
        assert np.isclose(K.jobs[m].sum(), regions.SIDO_POP_M[s] * 1e6, rtol=1e-9)
    assert np.isclose(K.residents.sum(), O.residents.sum())
    assert K.meta["capacity"]["regions_without_cells"] == 0
    assert (np.bincount(K.cells.region, minlength=len(K))[:25] > 0).all()
    is_seoul = (K.cells.flags & capacity.F_SEOUL) > 0
    assert ((K.cells.region < 25) == is_seoul).all()
    res, jobs = regions.cell_people(K)
    assert np.isclose(res.sum(), K.residents.sum()) and np.isclose(jobs.sum(), K.jobs.sum())


def test_national_split_preserves_non_seoul_total():
    N = regions.load_korea(split="national")
    O = regions.load_korea(use_capacity=False)
    assert np.isclose(N.residents[25:].sum(), O.residents[25:].sum())
    with pytest.raises(ValueError):
        regions.load_korea(split="nope")


def test_csv_hooks_still_work_with_cells(tmp_path, K):
    R = regions.load_korea()
    key = R.keys[30]
    f = tmp_path / "res.csv"
    f.write_text(f"key,residents\n{key},123456\nunknown/x,9\n", encoding="utf8")
    regions.load_region_csv(R, f, "residents")
    assert R.residents[30] == 123456 and not R.estimated[30]
    od = tmp_path / "od.csv"
    with open(od, "w", newline="", encoding="utf8") as fh:
        w = csv.writer(fh)
        w.writerow(["home_key", "work_key", "flow"])
        for i in range(len(R)):
            w.writerow([R.keys[i], R.keys[i], 10])
        w.writerow([R.keys[0], R.keys[1], 5])
    m = regions.load_od_csv(R, od)
    assert m.shape == (len(R), len(R)) and m[0, 1] == 5
    p = population.build(R, 20000, seed=2, od=m)
    c = R.cells
    wk = p.role == 0
    wi = c.lookup(np.floor(p.work_x[wk] / 1000).astype(int), np.floor(p.work_z[wk] / 1000).astype(int))
    hi = c.lookup(np.floor(p.home_x[wk] / 1000).astype(int), np.floor(p.home_z[wk] / 1000).astype(int))
    same = c.region[wi] == c.region[hi]
    assert same.mean() > 0.9  # the OD matrix is almost diagonal


def test_bake_reproduces_shipped_file():
    if not (capacity.REPO / "public/korea").exists():
        pytest.skip("macro tiles not in this checkout")
    shipped = capacity.load()
    fresh = capacity.bake(workers=4, verbose=False)
    assert len(fresh) == len(shipped)
    assert np.array_equal(fresh.tx, shipped.tx) and np.array_equal(fresh.tz, shipped.tz)
    for f in ("res", "jobs", "students", "built_m2"):
        assert np.allclose(getattr(fresh, f).astype(np.float32), getattr(shipped, f), rtol=1e-6, atol=1e-3)
    assert np.array_equal(fresh.flags, shipped.flags)
