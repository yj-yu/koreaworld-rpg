"""Regional cities: the combined rail network (regional metro, light rail, Donghae line, KTX and SRT) in the travel
table and the path block, gu level regions (regions.load_korea(detail="metro")) and their names, defaults unchanged,
determinism, and the reproducible Busan demo bake (public/nationsim/tiles-busan)."""
import hashlib
import json
import math
import sys
from pathlib import Path

import numpy as np
import pytest

from nationsim import plans, population, regional, regions, travel
from nationsim.backend import Backend

ROOT = Path(__file__).resolve().parents[3]
TABLE = travel.load()
needs_rg = pytest.mark.skipif(TABLE is None or not TABLE.has_regional, reason="travel table without the regional set")


def ll(lat, lon):
    x, z = regions.to_xz(lat, lon)
    return float(x), float(z)


def without_regional(t):
    """The same table without the rg_* arrays (the file before the regional set)."""
    arrays = {k: v for k, v in t.a.items() if not k.startswith("rg_") and k not in ("kdec", "node_x", "node_z")}
    meta = {k: v for k, v in t.meta.items() if k != "regional"}
    return travel.TravelTable(arrays, meta)


def trips(B, t, pts, speed=1.0):
    f = lambda i: B.asarray(np.array([p[i] for p in pts], np.float64))  # noqa: E731
    fx, fz, tx, tz = f(0), f(1), f(2), f(3)
    sp = B.asarray(np.full(len(pts), speed))
    dur, flag = t.trip_duration(B, fx, fz, tx, tz, sp)
    net, code = t.road_seconds(B, fx, fz, tx, tz)
    rg = t.regional_seconds(B, fx, fz, tx, tz, sp)
    return (B.to_numpy(dur), B.to_numpy(flag), B.to_numpy(net) + plans.VEH_OVERHEAD_S, B.to_numpy(code),
            B.to_numpy(rg))


NOPO, NAMPO = ll(35.2836, 129.0951), ll(35.0981, 129.0346)          # Busan line 1, both ends
SANGMU, ACC = ll(35.1467, 126.8486), ll(35.1460, 126.9200)          # Gwangju line 1
CITY_HALL, BUSAN_STN = ll(37.5663, 126.9779), ll(35.1149, 129.0391)
GANGNAM = ll(37.4979, 127.0276)


def test_regional_rail_json_reproducible():
    sys.path.insert(0, str(ROOT / "research" / "nationsim"))
    import build_regional_rail as brr
    d = brr.build()
    assert brr.dumps(d) == (ROOT / "research/nationsim/data/regional_rail.json").read_text("utf8")
    assert d["summary"]["stations"] > 300 and d["summary"]["measured"] > 100
    for s in d["stations"]:
        assert s["src"] in ("bus stops", "approx") and (s["src"] == "approx") == (s["stops"] == 0)
        assert s["moved_m"] <= brr.MATCH_M


def test_network_merges_and_is_deterministic():
    a, b = regional.network(), regional.network()
    for k in ("x", "z", "ei", "ej", "ew", "owner"):
        assert np.array_equal(a[k], b[k])
    assert a["seoul_S"] == 307 and a["names"][:307] == [s["name"] for s in json.loads(
        (ROOT / "public/data/subway-stations.json").read_text("utf8"))["stations"]]
    # KTX 서울역 / 용산 / 수서 / 청량리 merge into the Seoul station; 서면 is one station of Busan lines 1 and 2
    rr = regional.load()
    idx = {s["name"]: a["regional_index"][i] for i, s in enumerate(rr["stations"])}
    for nm in ("서울역", "용산", "수서", "청량리"):
        assert idx[nm] < 307 and a["names"][idx[nm]] == nm
    seo = [s for s in rr["stations"] if s["name"] == "서면"]
    assert len(seo) == 1 and set(seo[0]["lines"]) == {"busan-1", "busan-2"}


@needs_rg
def test_regional_metro_used_where_faster(B):
    dur, flag, road, code, rg = trips(B, TABLE, [NOPO + NAMPO, SANGMU + ACC, CITY_HALL + BUSAN_STN])
    assert (code == 0).all()
    # Busan line 1, 21 km end to end: metro faster than the road, the trip takes it (not slowed by congestion)
    assert rg[0] < road[0] and dur[0] == rg[0] and flag[0]
    assert 45 * 60 < dur[0] < 90 * 60
    assert rg[1] < road[1] and dur[1] == rg[1] and flag[1]                  # Gwangju line 1
    # Seoul City Hall to Busan station: subway to 서울역, KTX, about 3.5 h door to door against about 6 h by road
    assert dur[2] == rg[2] and flag[2] and 2.5 * 3600 < dur[2] < 4.5 * 3600 and road[2] > 5 * 3600
    # numpy and torch agree on the mode
    _d, f2, _r, _c, _g = trips(Backend("numpy"), TABLE, [NOPO + NAMPO, SANGMU + ACC, CITY_HALL + BUSAN_STN])
    assert np.array_equal(np.asarray(flag, bool), np.asarray(f2, bool))


@needs_rg
def test_never_slower_and_seoul_unchanged():
    B = Backend("numpy")
    old = without_regional(TABLE)
    assert not old.has_regional
    rng = np.random.default_rng(5)
    R = regions.load_korea()
    p = population.build(R, 60000, 11)
    fx, fz, tx, tz = (np.asarray(v, np.float64) for v in (p.home_x, p.home_z, p.work_x, p.work_z))
    sp = rng.uniform(0.8, 1.2, fx.shape[0])
    dn, fn = TABLE.trip_duration(B, fx, fz, tx, tz, sp)
    do, fo = old.trip_duration(B, fx, fz, tx, tz, sp)
    assert (dn <= do).all()                                     # a rail option is only added
    seoul = np.array([k.startswith("서울/") for k in R.keys])[p.region]
    sx = (tx > -20000) & (tx < 18000) & (tz > -15000) & (tz < 17000)
    m = seoul & sx
    assert m.sum() > 5000 and np.array_equal(dn[m], do[m]) and np.array_equal(fn[m], fo[m])
    busan = np.array([k.startswith("부산/") for k in R.keys])[p.region]
    assert (dn[busan] < do[busan]).sum() > 0                    # some Busan commutes now ride the metro


def _rp():
    from nationsim import roadpath
    return roadpath.RoadPaths.load()


@needs_rg
def test_path_block_rides_the_regional_metro():
    from nationsim import roadpath
    rp = _rp()
    if rp is None:
        pytest.skip("no road path graph")
    S0 = rp._subway()["S"]
    sub = rp.subway_pairs(TABLE, [NOPO[0]], [NOPO[1]], [NAMPO[0]], [NAMPO[1]], [1.0])
    s, e = int(sub[0, 0]), int(sub[0, 1])
    assert s >= S0 and e >= S0, sub
    g = rp._regional()
    chain, ride, h0, h1 = rp.regional_chain(s - S0, e - S0)
    names = [regional.network()["names"][c] for c in chain]
    assert names[0] == "노포" and names[-1] == "남포" and len(chain) >= 20
    assert abs(ride - float(TABLE.a["rg_r"][s - S0, e - S0])) <= 1.0
    assert h0 == 240.0 + 60.0 and h1 == 60.0                     # metro kind: wait + vertical, vertical
    tr = rp._trip(7, 100.0, NOPO[0], NOPO[1], NAMPO[0], NAMPO[1], sub=sub[0], speed=1.0)
    Q, F, legs, keys, kind = tr[0]
    under = kind == roadpath.LEG_UNDER
    assert under.sum() > 20 and np.all(np.diff(F) >= 0) and F[0] == 0.0 and F[-1] == 1.0
    # underground points lie on the straight pieces between the chain's stations
    U = Q[1:][under]
    st = np.stack([g["x"][list(chain)], g["z"][list(chain)]], 1)
    d = np.min(np.hypot(U[:, None, 0] - st[None, :, 0], U[:, None, 1] - st[None, :, 1]), 1)
    assert d.max() < 2600.0
    # waypoints of a record in the tile of the entry station carry underground flags; deterministic
    t0, t1 = 0.0, 3600.0
    tile = (math.floor(g["x"][s - S0] / 1000), math.floor(g["z"][s - S0] / 1000))
    w1 = rp.waypoints(tile, [7], [NOPO[0]], [NOPO[1]], [NAMPO[0]], [NAMPO[1]], [t0], [t1], 300.0, sub=sub, speed=[1.0])
    w2 = _rp().waypoints(tile, [7], [NOPO[0]], [NOPO[1]], [NAMPO[0]], [NAMPO[1]], [t0], [t1], 300.0, sub=sub,
                         speed=[1.0])
    assert len(w1) == 1 and w1[0] is not None and len(w1[0]) == 3 and w1[0][2].any()
    assert all(np.array_equal(a, b) for a, b in zip(w1[0], w2[0]))


@needs_rg
def test_seoul_subway_pairs_unchanged():
    rp = _rp()
    if rp is None:
        pytest.skip("no road path graph")
    old = without_regional(TABLE)
    rng = np.random.default_rng(3)
    n = 40000
    fx, tx = rng.uniform(-12000, 12000, n), rng.uniform(-12000, 12000, n)
    fz, tz = rng.uniform(-8000, 12000, n), rng.uniform(-8000, 12000, n)
    sp = np.ones(n)
    a = rp.subway_pairs(TABLE, fx, fz, tx, tz, sp)
    b = rp.subway_pairs(old, fx, fz, tx, tz, sp)
    assert (b[:, 0] >= 0).sum() > 20 and np.array_equal(a, b)


# ---------------------------------------------------------------------------------------------- regions

def _digest(R, p):
    h = hashlib.sha256()
    h.update("|".join(R.keys).encode())
    for a in (R.x, R.z, R.residents, R.jobs, R.estimated, R.cells.region):
        h.update(np.ascontiguousarray(a).tobytes())
    for a in (R.age_w, R.od):
        if a is not None:
            h.update(np.ascontiguousarray(a).tobytes())
    for f in ("home_x", "home_z", "work_x", "work_z", "region", "age", "role", "arch"):
        h.update(np.ascontiguousarray(getattr(p, f)).tobytes())
    return h.hexdigest()[:32]


@pytest.mark.parametrize("kw,want", [
    ({}, ("96f6cf3ea54e3c87440ea4d9535c2047",)),
    ({"calib": "kosis"}, (
        "a33a4e1114b3506d73c86f26902f331e",  # Linux, NumPy 1.26
        "66675f616d1524c6bdb25ed820bd22f6",  # Linux, NumPy 2.2 and 2.5
        "e3e3c4f06ed75b1921100e8c2cc39c1d",  # Windows, NumPy 1.26 and 2.2
    )),
])
def test_default_regions_unchanged(kw, want):
    """Reference from 1798e6f70 (before detail=) with the refreshed capacity and calibration inputs.
    Only the last bits of the commuting fit (R.od) differ across builds. All 20,000 agents match exactly."""
    R = regions.load_korea(**kw)
    assert len(R) == 159 and "detail" not in R.meta
    assert _digest(R, population.build(R, 20000, 7)) in want


def test_detail_regions_and_names():
    from nationsim import calib
    from nationsim.engine import Engine
    from nationsim.talk import agent_info
    data = calib.load()
    R = regions.load_korea(calib="kosis", detail="metro")
    R2 = regions.load_korea(calib="kosis", detail="metro")
    assert len(R) == 187 and R.meta["detail"] == "metro"
    want = {f"{sd}/{nm}" for sd, nm, *_ in data["sgg"] if sd in regions.DETAIL_SIDO}
    got = {k for k in R.keys if k.split("/")[0] in regions.DETAIL_SIDO}
    assert got == want and len(got) == 49
    assert {"경남/창원시 진해구", "충북/청주시 청원구", "경남/창원시 성산구"} <= set(R.keys)
    # each gu of the six cities is measured: its own sigungu share of the 2024 sido total
    spop = dict(zip(data["sido"], data["sido_pop"]))
    tot = {}
    for sd, _n, p, *_ in data["sgg"]:
        tot[sd] = tot.get(sd, 0) + p
    idx = {k: i for i, k in enumerate(R.keys)}
    for sd, nm, p, *_ in data["sgg"]:
        if sd in regions.DETAIL_SIDO:
            i = idx[f"{sd}/{nm}"]
            assert not R.estimated[i] and abs(R.residents[i] - p * spop[sd] / tot[sd]) < 1e-6 * p
    # 창원시 split over its five gu, total kept
    cw = [i for k, i in idx.items() if k.startswith("경남/창원시 ")]
    row = next(r for r in data["sgg"] if r[0] == "경남" and r[1] == "창원시")
    assert len(cw) == 5 and R.residents[cw].sum() >= row[2] * spop["경남"] / tot["경남"] - 1e-3   # plus neighbours
    assert (R.residents[cw] > 0).all()
    pop = population.build(R, 30000, 5)
    assert _digest(R, pop) == _digest(R2, population.build(R2, 30000, 5))       # deterministic
    # talk names the gu: an agent living in Haeundae
    hx, hz = ll(35.1631, 129.1636)
    i = int(np.argmin((pop.home_x - hx) ** 2 + (pop.home_z - hz) ** 2))
    eng = Engine(pop, Backend("numpy"), t_start=12 * 3600.0)
    info = agent_info(eng, R, i)
    assert info["region"]["sido"] == "부산" and info["region"]["sigungu"] in ("해운대구", "수영구", "기장군")
    names = {agent_info(eng, R, int(j))["region"]["sigungu"] for j in np.flatnonzero(
        np.array([R.keys[r].startswith("부산/") for r in pop.region]))[:400]}
    assert len(names) >= 12 and all(" " not in n for n in names)              # gu names, no landmark suffix


# ---------------------------------------------------------------------------------------------- Busan demo

BUSAN = ROOT / "public" / "nationsim" / "tiles-busan"


@needs_rg
@pytest.mark.skipif(not (BUSAN / "manifest.json").exists(), reason="Busan demo not baked")
def test_busan_demo_reproducible(tmp_path):
    """Re-bake two hours of the committed Busan demo with its settings: the packs are byte identical."""
    from nationsim import roadpath
    from nationsim.bake_static import bake
    from nationsim.engine import Engine
    m = json.loads((BUSAN / "manifest.json").read_text("utf8"))
    assert m["area"] == "busan" and m["calib"] == "kosis" and m["detail"] == "metro" and m["travel"] == "table"
    pop = population.build(regions.load_korea(calib="kosis", detail="metro"), m["agents"], m["seed"])
    eng = Engine(pop, Backend("numpy"), t_start=0.0, travel="table")
    paths = roadpath.RoadPaths.load()
    bake(eng, tmp_path, 0, hours=[8, 12], bbox=tuple(m["bbox"]), agent_scale=pop.meta["agent_scale"], layout="pack",
         ident=True, paths=paths, path_codec="delta")
    for h in (8, 12):
        assert (tmp_path / f"nsim_h{h}.bin").read_bytes() == (BUSAN / f"nsim_h{h}.bin").read_bytes(), h
    total = sum(f.stat().st_size for f in BUSAN.glob("nsim_h*.bin"))
    assert len(list(BUSAN.glob("nsim_h*.bin"))) == 24 and total < 4.2e6


def test_place_labels_only_with_detail():
    """talk._region adds dong / near_station / label only for regions.load_korea(detail=...)."""
    from nationsim import talk
    R0 = regions.load_korea(use_capacity=False)
    i0 = R0.keys.index(next(k for k in R0.keys if k.startswith("서울/")))
    assert set(talk._region(R0, i0, *ll(37.5, 127.03))) == {"key", "sido", "sigungu"}
    R = regions.load_korea(use_capacity=False, detail="metro")
    idx = {k: i for i, k in enumerate(R.keys)}
    # Haeundae beach, 300 m from Haeundae station: Busan gu plus the station
    r = talk._region(R, idx["부산/해운대구"], *ll(35.1620, 129.1610))
    assert r["near_station"] == "해운대역" and r["label"] == "부산 해운대구 해운대역 근처" and "dong" not in r
    # Seomyeon
    r = talk._region(R, idx["부산/부산진구"], *ll(35.1575, 129.0595))
    assert r["label"] == "부산 부산진구 서면역 근처"
    # Seoul: nearest named dong of the gu (public/data/seoul-dongs.json)
    r = talk._region(R, idx["서울/강남구"], *ll(37.5007, 127.0365))
    assert r["dong"] == "역삼동" and r["label"] == "서울 강남구 역삼동"
    # far from any station: gu only
    x, z = ll(35.3300, 129.2100)
    r = talk._region(R, idx["부산/기장군"], x, z)
    assert "near_station" not in r and r["label"] == "부산 기장군"
