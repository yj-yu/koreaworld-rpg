"""Regional day contexts (schedule.py): per sido overrides of weather and events."""
import json
from pathlib import Path

import numpy as np
import pytest

from nationsim import plans, population, regions, tiles
from nationsim.archetypes import Context, LLMArchetypeBrain, USED, weather_for_day
from nationsim.backend import Backend
from nationsim.engine import Engine
from nationsim.schedule import DaySchedule

from test_engine import assert_same, brute_matches, host_state

N = 6000
KEYS = ["서울/a", "서울/b", "부산/a", "부산/b", "강원/a", "경기/a", "경기/b", "제주/a"]


@pytest.fixture(scope="module")
def R():
    r = regions.synthetic(8, 3)
    r.keys = list(KEYS)
    return r


@pytest.fixture(scope="module")
def pop(R):
    return population.build(R, N, seed=5)


def group_ids(pop, sched, name):
    return np.flatnonzero(sched.agent_groups(pop.region) == sched.index[name])


def day_plans(e, day, ids):
    B = e.B
    tb = e.table(day)
    ids_b = B.asarray(ids.astype(np.int64))
    tidx = B.cast(e.pop.rgroup[ids_b], "i64") if tb.ndim == 3 else None
    p = plans.make_plan(B, e.pop, ids_b, day, tb, tidx)
    return {k: B.to_numpy(v) for k, v in p.items()}


def test_schedule_groups_and_contexts(R):
    s = DaySchedule.for_regions(R)
    assert s.groups == ["서울", "부산", "강원", "경기", "제주"]
    assert s.region_group.tolist() == [0, 0, 1, 1, 2, 3, 3, 4]
    base = Context(4, "clear")
    assert s.contexts(0, base) == [base] * 5 and not s.has_regional()
    s.set_day(1, event="holiday").set_region(1, "부산", event="festival", event_name="fireworks")
    s.set_region(1, "강원", weather="rain")
    c = s.contexts(1, base)
    assert c[0] == Context(4, "clear", "holiday")                       # national override
    assert c[1] == Context(4, "clear", "festival", "fireworks", "부산")  # regional event names the region
    assert c[2] == Context(4, "rain", "holiday")                        # weather only: no region in the key
    assert c[2].key == Context(4, "rain", "holiday").key
    with pytest.raises(KeyError):
        s.set_region(1, "nowhere", weather="rain")


def test_no_overrides_is_byte_identical(B, R, pop):
    """A schedule without regional overrides (G = 5 tables, all national) gives the same states and tile bytes as
    the national engine (G = 1)."""
    a = Engine(pop, B, t_start=3 * 3600.0)
    b = Engine(pop, B, t_start=3 * 3600.0, schedule=DaySchedule.for_regions(R))
    assert a.G == 1 and b.G == 5 and b.table(0).shape[0] == 5
    for t in (8 * 3600.0, 19.5 * 3600.0, 26 * 3600.0):
        a.run_until(t, tick=60.0)
        b.run_until(t, tick=60.0)
        assert_same(host_state(a), host_state(b))
        assert a.stats["events"] == b.stats["events"]
    brute_matches(b, b.now)
    ia, ib = tiles.TileIndex(a), tiles.TileIndex(b)
    occ = [(tx, tz) for tx, tz, _ in ia.occupied()]
    assert occ == [(tx, tz) for tx, tz, _ in ib.occupied()]
    assert tiles.encode_tiles(ia, occ, include="all") == tiles.encode_tiles(ib, occ, include="all")


def test_busan_festival_changes_only_busan(B, R, pop):
    s = DaySchedule.for_regions(R).set_region(0, "부산", event="festival", event_name="Busan fireworks")
    base = Engine(pop, B, t_start=3 * 3600.0)
    fest = Engine(pop, B, t_start=3 * 3600.0, schedule=s)
    busan, rest = group_ids(pop, s, "부산"), np.flatnonzero(s.agent_groups(pop.region) != s.index["부산"])
    assert len(busan) > 200 and len(rest) > 200
    pb, pf = day_plans(base, 0, busan), day_plans(fest, 0, busan)
    # evening slot: more Busan residents go out in the evening (enabled stops grow), and plans differ
    assert pf["m"].sum() > pb["m"].sum()
    assert not np.array_equal(pf["dep"], pb["dep"])
    for k in ("act", "x", "z", "dep", "m", "speed"):
        assert np.array_equal(day_plans(base, 0, rest)[k], day_plans(fest, 0, rest)[k]), k
        assert np.array_equal(day_plans(base, 1, busan)[k], day_plans(fest, 1, busan)[k]), k  # other day: same
    for t in (17 * 3600.0, 21 * 3600.0, 23.5 * 3600.0):
        base.run_until(t, tick=120.0)
        fest.run_until(t, tick=120.0)
        hb, hf = host_state(base), host_state(fest)
        for k in hb:
            assert np.array_equal(hb[k][rest], hf[k][rest]), k   # Seoul and the others: bit identical
        brute_matches(fest, t)                                    # event driven == closed form
    assert any(not np.array_equal(hb[k][busan], hf[k][busan]) for k in hb)


def test_rain_in_one_province(B, R, pop):
    seed = pop.seed
    day = next(d for d in range(30) if weather_for_day(seed, d) == "clear" and weather_for_day(seed, d - 1) == "clear")
    s = DaySchedule.for_regions(R).set_region(day, "강원", weather="rain")
    t0 = day * 86400.0 + 3 * 3600.0
    dry = Engine(pop, B, t_start=t0)
    wet = Engine(pop, B, t_start=t0, schedule=s)
    ctx = wet.contexts(day)
    assert [c.weather for c in ctx] == ["clear", "clear", "rain", "clear", "clear"]
    gw = group_ids(pop, s, "강원")
    rest = np.flatnonzero(s.agent_groups(pop.region) != s.index["강원"])
    pd, pw = day_plans(dry, day, gw), day_plans(wet, day, gw)
    assert pw["m"].sum() < pd["m"].sum()                      # fewer outings in the rain
    assert (pw["speed"] < pd["speed"]).all()                  # slower trips
    for t in (t0 + 6 * 3600.0, t0 + 15 * 3600.0):
        dry.run_until(t, tick=300.0)
        wet.run_until(t, tick=300.0)
        hd, hw = host_state(dry), host_state(wet)
        for k in hd:
            assert np.array_equal(hd[k][rest], hw[k][rest]), k
        assert any(not np.array_equal(hd[k][gw], hw[k][gw]) for k in hd)
        brute_matches(wet, t)


def test_schedule_edit_rebuilds_tables(R, pop):
    s = DaySchedule.for_regions(R)
    e = Engine(pop, Backend("numpy"), t_start=3 * 3600.0, schedule=s)
    before = np.array(e.table(2))
    s.set_region(2, "제주", event="festival")
    after = e.table(2)
    g = s.index["제주"]
    assert not np.array_equal(before[g], after[g])
    assert np.array_equal(np.delete(before, g, 0), np.delete(after, g, 0))
    assert e.state_bytes_per_agent == Engine(pop, Backend("numpy")).state_bytes_per_agent + 1 <= 64


def test_llm_cache_keys_use_region_and_keep_old_keys(R, pop, tmp_path):
    # old keys: unchanged (hard coded value from before regional contexts, and the committed example cache)
    assert LLMArchetypeBrain.cache_key(0, Context(2, "clear")) == OLD_KEY_0
    path = Path(__file__).resolve().parents[1] / "data" / "llm_archetypes_example.json"
    if path.exists():
        entries = json.loads(path.read_text())["entries"]
        for ctx in (Context(2, "clear"), Context(5, "rain"),
                    Context(5, "clear", "festival", "Busan International Fireworks Festival", "Busan")):
            assert LLMArchetypeBrain.cache_key(3, ctx) in entries

    prompts = []

    class Stub:
        name = "stub"

        def complete_many(self, batch):
            prompts.extend(json.loads(m[1]["content"])["context"] for m in batch)
            return ['{"reason": "r", "evening_factor": 2.0, "commute_factor": 1, "lunch_out_factor": 1, '
                    '"outing_factor": 1, "departure_shift_h": 0, "outing_shift_h": 0}'] * len(batch)

    brain = LLMArchetypeBrain(cache_dir=tmp_path, backend=Stub())
    s = DaySchedule.for_regions(R).set_region(0, "부산", event="festival", event_name="Busan fireworks")
    e = Engine(pop, Backend("numpy"), brain=brain, t_start=3 * 3600.0, schedule=s)
    e.table(0)
    nat, bus = e.contexts(0)[0], e.contexts(0)[s.index["부산"]]
    assert bus.region == "부산" and nat.region == ""
    entries = json.loads((tmp_path / "llm_cache.json").read_text())["entries"]
    assert LLMArchetypeBrain.cache_key(0, bus) in entries and LLMArchetypeBrain.cache_key(0, nat) in entries
    assert LLMArchetypeBrain.cache_key(0, bus) != LLMArchetypeBrain.cache_key(0, Context(nat.weekday, nat.weather,
                                                                                         "festival", "Busan fireworks"))
    assert any("부산" in p.get("event", "") for p in prompts)
    # one model call per archetype and distinct context of the window days, not per group
    distinct = {c.key for d in (-1, 0, 1) for c in e.contexts(d)}  # days planned by the initial state
    assert brain.calls == USED * len(distinct)


@pytest.mark.skipif(not __import__("os").environ.get("NSIM_TEST_CUDA"), reason="CUDA only (NSIM_TEST_CUDA=1)")
def test_compiled_equals_eager_regional_cuda(R, pop):
    from nationsim.backend import torch
    if torch is None or not torch.cuda.is_available():
        pytest.skip("no CUDA")
    B = Backend("torch", "cuda")
    s = DaySchedule.for_regions(R).set_region(0, "부산", event="festival").set_region(0, "강원", weather="rain")
    a = Engine(pop, B, t_start=3 * 3600.0, schedule=s, compile=True)
    b = Engine(pop, B, t_start=3 * 3600.0, schedule=s, compile=False)
    assert a._make_plan is not plans.make_plan
    for t in (9 * 3600.0, 21 * 3600.0):
        a.run_until(t, tick=60.0)
        b.run_until(t, tick=60.0)
        assert_same(host_state(a), host_state(b))
        brute_matches(a, t)


OLD_KEY_0 = "95df7ad9c517cbba574b4a2a"  # cache_key(0, Context(2, "clear")) before regional contexts
