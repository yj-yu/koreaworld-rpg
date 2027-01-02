"""Real calendar (clock.origin_date, calendar_kr.Calendar) and multi event day contexts."""
import datetime as dt
import json
import warnings

import numpy as np
import pytest

from nationsim import calendar_kr, plans, population, regions, tiles
from nationsim.archetypes import C, Context, ArchetypeBrain, LLMArchetypeBrain, USED, archetype_name
from nationsim.backend import Backend
from nationsim.calendar_kr import Calendar, holidays_of_year, new_moon_kst, sun_times
from nationsim.clock import WorldClock
from nationsim.engine import Engine
from nationsim.schedule import DaySchedule

from test_engine import assert_same, brute_matches, host_state
from test_regional import KEYS, OLD_KEY_0, day_plans, group_ids

N = 6000


@pytest.fixture(scope="module")
def R():
    r = regions.synthetic(8, 3)
    r.keys = list(KEYS)
    return r


@pytest.fixture(scope="module")
def pop(R):
    return population.build(R, N, seed=5)


def commuters(p):
    a = p["act"]
    used = np.arange(a.shape[1])[None, :] < p["m"][:, None]   # stops after m are padding
    return (((a == plans.WORK) | (a == plans.SCHOOL)) & used).any(axis=1)


# --- date mapping ------------------------------------------------------------------------------------------------

def test_default_clock_unchanged():
    c = WorldClock(origin_utc_ms=1_700_000_000_000, origin_weekday=3)
    assert c.date0 is None and c.date_of_day(5) is None
    for d in range(-20, 20):
        assert c.weekday_of_day(d) == (3 + d) % 7
    g = c.at(1_700_000_000_000 + 90_000 * 30)
    assert (g.day, g.weekday, g.date) == (1, 4, None)
    with pytest.raises(ValueError):
        c.day_of_date("2026-01-01")


def test_date_mapping_round_trips():
    c = WorldClock(origin_utc_ms=1_800_000_000_000, origin_weekday=0, origin_date="2026-09-21")
    cal = Calendar("2026-09-21")
    d0 = dt.date(2026, 9, 21)
    for d in range(-900, 1200, 7):
        date = c.date_of_day(d)
        assert date == d0 + dt.timedelta(days=d) == cal.date_of_day(d)
        assert c.day_of_date(date) == d == cal.day_of_date(date.isoformat())
        assert c.weekday_of_day(d) == date.weekday()
    assert c.day_of_date("2028-02-29") - c.day_of_date("2028-02-28") == 1   # leap day
    # origin_weekday is ignored with a date: 2026-12-11 is a Friday
    f = WorldClock(origin_weekday=0, origin_date="2026-12-11")
    assert f.weekday_of_day(0) == 4 and f.at(0).weekday == 4 and f.at(0).date == dt.date(2026, 12, 11)
    g = c.at(c.utc_ms(3 * 86400.0 + 7 * 3600.0))
    assert g.day == 3 and g.date == dt.date(2026, 9, 24) and g.weekday == 3 and abs(g.hour - 7.0) < 1e-9
    g = c.at(c.origin_utc_ms - 1)
    assert g.day == -1 and g.date == dt.date(2026, 9, 20) and g.weekday == 6


# --- calendar data -----------------------------------------------------------------------------------------------

SUBSTITUTES = {
    2026: ["2026-03-02", "2026-05-25", "2026-08-17", "2026-10-05"],
    2027: ["2027-02-09", "2027-08-16", "2027-10-04", "2027-10-11", "2027-12-27"],
    2028: ["2028-10-05"],
}


def test_public_holidays_and_substitutes():
    for y, subs in SUBSTITUTES.items():
        h = holidays_of_year(y)
        got = [d.isoformat() for d, v in h.items() if v[0][0].startswith("대체공휴일")]
        assert got == subs, y
        lun = calendar_kr.LUNAR[y]
        for key in ("seollal", "chuseok"):
            c = dt.date.fromisoformat(lun[key])
            assert all(c + dt.timedelta(days=o) in h for o in (-1, 0, 1)), (y, key)
        for m, d, ko, *_ in calendar_kr.FIXED_SOLAR:
            assert any(ko == x[0] for x in h[dt.date(y, m, d)])
    assert len(holidays_of_year(2026)) == 20 and dt.date(2026, 6, 3) in holidays_of_year(2026)


def test_lunar_dates_match_new_moons_in_kst():
    """Seollal is a new moon day (KST), Buddha's Birthday the 8th and Chuseok the 15th day of a lunar month."""
    moons = [new_moon_kst(k).date() for k in range(300, 380)]
    for y, lun in calendar_kr.LUNAR.items():
        for key, off in (("seollal", 0), ("buddha", 7), ("chuseok", 14)):
            d = dt.date.fromisoformat(lun[key]) - dt.timedelta(days=off)
            assert d in moons, (y, key)
        # Seollal: second new moon after the winter solstice (no leap 11th or 12th month in these years)
        sol = dt.date(y - 1, 12, 21)
        after = [m for m in moons if m > sol]
        assert dt.date.fromisoformat(lun["seollal"]) == after[1], y


def test_vacations_festivals_daylight():
    assert calendar_kr.school_vacation("2026-08-03") and not calendar_kr.school_vacation("2026-10-03")
    assert calendar_kr.school_vacation("2026-12-26") and not calendar_kr.school_vacation("2026-12-20")
    assert calendar_kr.school_vacation("2027-02-15")
    # 2026 TourAPI/DataLab verified dates override the recurring rule; other years keep the fallback rule
    assert [x[0] for x in calendar_kr.festivals_on("2026-11-07")] == ["부산"]
    assert calendar_kr.festivals_on("2026-11-14") == []
    assert [x[0] for x in calendar_kr.festivals_on("2028-11-11")] == ["부산"]  # 2nd Saturday of November fallback
    assert [x[0] for x in calendar_kr.festivals_on("2026-11-21")] == ["경북"]  # 2026 Pohang International Fireworks
    assert any(x[0] == "경북" and "탈춤" in x[1] for x in calendar_kr.festivals_on("2026-09-24"))
    assert any(x[0] == "강원" and "해맞이" in x[1] for x in calendar_kr.festivals_on("2026-12-31"))
    assert {x[0] for x in calendar_kr.festivals_on("2026-03-30")} == {"경남"}
    # Seoul: sunrise about 05:11 and sunset 19:57 at the June solstice, 07:43 and 17:17 in December (KASI)
    r, s = sun_times("2026-06-21", 37.566, 126.978)
    assert abs(r - (5 + 11 / 60)) < 5 / 60 and abs(s - (19 + 57 / 60)) < 5 / 60
    r, s = sun_times("2026-12-21", 37.566, 126.978)
    assert abs(r - (7 + 43 / 60)) < 5 / 60 and abs(s - (17 + 17 / 60)) < 5 / 60
    info = Calendar("2026-09-21").day_info(4, "부산")
    assert info["date"] == "2026-09-25" and info["season"] == "autumn" and info["holidays"][0][0] == "추석"
    assert 6.0 < info["sunrise_h"] < 6.4 and 18.0 < info["sunset_h"] < 18.5
    with warnings.catch_warnings(record=True) as w:
        warnings.simplefilter("always")
        Calendar("2030-01-01").holidays_on("2030-03-01")
    assert any("no lunar holiday data" in str(x.message) for x in w)


# --- multi event contexts ----------------------------------------------------------------------------------------

def test_multi_event_context_keys_and_merge():
    base = Context(4, "clear")
    # one event: same object and key as before, whichever path built it
    one = base.with_events([("festival", "Busan fireworks")], "부산")
    assert one == Context(4, "clear", "festival", "Busan fireworks", "부산")
    assert one.key == "4|clear|festival|Busan fireworks|부산"
    assert LLMArchetypeBrain.cache_key(0, Context(2, "clear")) == OLD_KEY_0
    assert Context(2, "clear").with_events([]) == Context(2, "clear")
    # two events: holiday primary, festival in extra; order of added extras does not matter
    hol = Context(4, "clear", "holiday", "Chuseok")
    a = hol.with_events([("festival", "A")], "부산").with_events([("festival", "B")], "부산")
    b = hol.with_events([("festival", "B"), ("festival", "A")], "부산")
    assert a == b and a.extra == (("festival", "A", "부산"), ("festival", "B", "부산"))
    assert a.key == "4|clear|holiday|Chuseok||+festival/A/부산+festival/B/부산" and a.kinds == {"holiday", "festival"}
    assert hol.with_events([("holiday", "Chuseok")]) == hol                # duplicate dropped
    # schedule: merge=False keeps the old replace behaviour, merge=True stacks
    s = DaySchedule(["서울", "부산"], [0, 1]).set_day(0, event="holiday", event_name="Chuseok")
    s.set_region(0, "부산", event="festival", event_name="F", merge=True)
    s.set_day(1, event="holiday", event_name="Chuseok").set_region(1, "부산", event="festival", event_name="F")
    s.set_region(2, "부산", event="festival", event_name="F", merge=True)
    s.set_region(3, "부산", event="festival", event_name="F")
    c0, c1, c2, c3 = (s.contexts(d, base) for d in range(4))
    assert c0[0] == Context(4, "clear", "holiday", "Chuseok") and c0[1].extra == (("festival", "F", "부산"),)
    assert c1[1] == Context(4, "clear", "festival", "F", "부산")          # replace, as before
    assert c2 == c3                                                       # merge onto no event == old result
    # rule brain: both effects, each applied once; single event rows unchanged
    br = ArchetypeBrain()
    th, tf, tb = br.table(c0[0]), br.table(Context(4, "clear", "festival")), br.table(c0[1])
    w = 0  # worker/standard
    assert tb[w, C["commute_p"]] == th[w, C["commute_p"]] < br.table(base)[w, C["commute_p"]]
    assert tb[w, C["leisure_radius_m"]] == pytest.approx(th[w, C["leisure_radius_m"]] * 2.0)
    assert tb[w, C["leisure_radius_m"]] > tf[w, C["leisure_radius_m"]] * 0.99
    assert np.array_equal(br.table(c3[1]), br.table(Context(4, "clear", "festival", "F", "부산")))


# --- calendar schedules in the engine ----------------------------------------------------------------------------

def test_empty_calendar_is_byte_identical(B, R, pop):
    """A calendar without events on a Monday origin gives the default engine's states and tile bytes."""
    cal = Calendar("2026-09-21", holidays=False, vacations=False, festivals=())   # a Monday, like origin_weekday 0
    a = Engine(pop, B, t_start=3 * 3600.0)
    b = Engine(pop, B, t_start=3 * 3600.0, schedule=cal.schedule(R, range(0, 3)))
    assert b.clock.origin_date == "2026-09-21" and not b.schedule.national and not b.schedule.has_regional()
    for t in (8 * 3600.0, 26 * 3600.0):
        a.run_until(t, tick=120.0)
        b.run_until(t, tick=120.0)
        assert_same(host_state(a), host_state(b))
    ia, ib = tiles.TileIndex(a), tiles.TileIndex(b)
    occ = [(tx, tz) for tx, tz, _ in ia.occupied()]
    assert tiles.encode_tiles(ia, occ, include="all") == tiles.encode_tiles(ib, occ, include="all")


def test_chuseok_week_changes_commuting_nationally(R, pop):
    B = Backend("numpy")
    cal = Calendar("2026-09-21")                     # Mon 21 .. Sun 27 September 2026, Chuseok Thu 24 to Sat 26
    sched = cal.schedule(R, range(-1, 8))
    e = Engine(pop, B, t_start=3 * 3600.0, schedule=sched)
    plain = Engine(pop, B, t_start=3 * 3600.0, clock=cal.clock())   # same dates, no calendar events
    assert [e.contexts(d)[0].event for d in range(7)] == ["", "", "", "holiday", "holiday", "holiday", ""]
    allids = np.arange(N)
    for g in sched.groups:
        ids = group_ids(pop, sched, g)
        for day in (3, 4):                            # Thursday and Friday: holiday everywhere
            n_hol, n_work = commuters(day_plans(e, day, ids)).sum(), commuters(day_plans(plain, day, ids)).sum()
            assert n_hol < 0.3 * n_work, (g, day)
    for day in (0, 1, 2, 6):                          # the other days: identical plans
        pa, pb = day_plans(e, day, allids), day_plans(plain, day, allids)
        for k in ("act", "dep", "m"):
            assert np.array_equal(pa[k], pb[k]), (day, k)
    e.run_until(4 * 86400.0 + 10 * 3600.0, tick=600.0)
    brute_matches(e, e.now)


def test_holiday_plus_busan_festival(R, pop):
    B = Backend("numpy")
    fest = (("부산", "테스트축제", "Busan test festival", ("fixed", 9, 25), 1),)
    both = Calendar("2026-09-21", festivals=fest)
    hol = Calendar("2026-09-21", festivals=())
    eb = Engine(pop, B, t_start=3 * 3600.0, schedule=both.schedule(R, range(-1, 8)))
    eh = Engine(pop, B, t_start=3 * 3600.0, schedule=hol.schedule(R, range(-1, 8)))
    e0 = Engine(pop, B, t_start=3 * 3600.0, clock=both.clock())
    s = eb.schedule
    ctx = eb.contexts(4)
    bus, seo = ctx[s.index["부산"]], ctx[s.index["서울"]]
    assert bus.event == "holiday" and bus.kinds == {"holiday", "festival"} and seo.kinds == {"holiday"}
    assert seo == eh.contexts(4)[s.index["서울"]]
    ib, iseo = group_ids(pop, s, "부산"), group_ids(pop, s, "서울")

    def leisure(e, ids, day=4):   # mean number of leisure and shopping stops per resident
        p = day_plans(e, day, ids)
        used = np.arange(8)[None, :] < p["m"][:, None]
        return float((((p["act"] == plans.LEISURE) | (p["act"] == plans.SHOP)) & used).sum(1).mean())

    for k in ("act", "dep", "m"):                     # Seoul: holiday only, same as the holiday only calendar
        assert np.array_equal(day_plans(eb, 4, iseo)[k], day_plans(eh, 4, iseo)[k])
    assert day_plans(eb, 4, ib)["m"].sum() > day_plans(eh, 4, ib)["m"].sum()   # festival evenings on top
    # leisure outings against the same day without events: up in both (holiday), clearly more in Busan (festival)
    cb, cs = leisure(eb, ib) - leisure(e0, ib), leisure(eb, iseo) - leisure(e0, iseo)
    assert cb > 1.3 * cs and cs > 0.1, (cb, cs)
    eb.run_until(4 * 86400.0 + 21 * 3600.0, tick=900.0)
    brute_matches(eb, eb.now)


def test_calendar_schedule_deterministic(R, pop):
    days = range(0, 400, 3)
    s1 = Calendar("2026-01-01").schedule(R, days)
    s2 = Calendar("2026-01-01").schedule(R, reversed(list(days)))
    assert s1.national == s2.national and s1.regional == s2.regional and s1.origin_date == s2.origin_date
    base = Context(0, "clear")
    for d in days:
        assert s1.contexts(d, base) == s2.contexts(d, base)
    # August: national vacation; a holiday in it carries both (Liberation Day substitute, Mon 17 Aug 2026)
    d = Calendar("2026-01-01").day_of_date("2026-08-17")
    s3 = Calendar("2026-01-01").schedule(R, [d])
    c = s3.contexts(d, base)[0]
    assert c.event == "holiday" and c.kinds == {"holiday", "vacation"} and "Liberation" in c.event_name
    br = ArchetypeBrain()
    vac = Context(1, "clear").with_events([("vacation", "summer")])
    t0, tv = br.table(Context(1, "clear")), br.table(vac)
    for a in range(USED):
        role = archetype_name(a).split("/")[0]
        if role in ("student", "child"):
            assert tv[a, C["commute_p"]] < t0[a, C["commute_p"]]
        elif role == "worker":
            assert tv[a, C["commute_p"]] == t0[a, C["commute_p"]]
    a = Engine(pop, Backend("numpy"), t_start=3 * 3600.0, schedule=Calendar("2026-09-21").schedule(R, range(-1, 8)))
    b = Engine(pop, Backend("numpy"), t_start=3 * 3600.0, schedule=Calendar("2026-09-21").schedule(R, range(-1, 8)))
    a.run_until(5 * 86400.0, tick=1800.0)
    b.run_until(5 * 86400.0, tick=3600.0)
    assert_same(host_state(a), host_state(b))


def test_engine_rejects_mismatched_clock(R, pop):
    s = Calendar("2026-09-21").schedule(R, range(2))
    with pytest.raises(ValueError):
        Engine(pop, Backend("numpy"), schedule=s, clock=WorldClock(origin_date="2026-09-22"))
    with pytest.raises(ValueError):
        Calendar("2026-09-22").fill(s, range(2))


def test_llm_multi_event_cache_and_prompt(R, pop, tmp_path):
    prompts = []

    class Stub:
        name = "stub"

        def complete_many(self, batch):
            prompts.extend(json.loads(m[1]["content"])["context"] for m in batch)
            return ['{"reason": "r", "evening_factor": 2.0, "commute_factor": 0.2, "lunch_out_factor": 1, '
                    '"outing_factor": 1, "departure_shift_h": 0, "outing_shift_h": 0}'] * len(batch)

    fest = (("부산", "테스트축제", "Busan test festival", ("fixed", 9, 25), 1),)
    s = Calendar("2026-09-21", festivals=fest, vacations=False).schedule(R, range(-1, 8))
    brain = LLMArchetypeBrain(cache_dir=tmp_path, backend=Stub())
    e = Engine(pop, Backend("numpy"), brain=brain, t_start=4 * 86400.0 + 3 * 3600.0, schedule=s)
    e.table(4)
    bus = e.contexts(4)[s.index["부산"]]
    entries = json.loads((tmp_path / "llm_cache.json").read_text())["entries"]
    assert LLMArchetypeBrain.cache_key(0, bus) in entries
    assert any(p.get("also") and "Busan test festival" in p["also"][0] and "Chuseok" in p.get("event", "")
               for p in prompts)
    assert all(p["note"].startswith("weekend") for p in prompts if "Chuseok" in p.get("event", ""))
