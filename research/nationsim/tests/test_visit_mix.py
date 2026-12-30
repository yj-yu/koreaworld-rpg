"""End-to-end, deterministic checks of the shared calendar and NationSim plans."""
from contextlib import closing
import tempfile
import unittest
from datetime import datetime, timezone

import numpy as np

from nationsim import population, regions
from nationsim.archetypes import ArchetypeBrain, C, Context
from nationsim.backend import Backend
from nationsim.engine import Engine
from nationsim.plans import DAY, HOME
from nationsim.schedule import DaySchedule
from nationsim.shared_world import SharedWorld, VERSION

H = 3600
SEAL = 18 * H
# Monday, 17:59:59 Korea time. Never depend on the test host's time zone.
START_MS = int(datetime(2024, 1, 1, 8, 59, 59, tzinfo=timezone.utc).timestamp() * 1000)


class TestVisitMix(unittest.TestCase):
    def test_seal_matches_restart_and_changes_only_later_local_departures(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        tmp_path = temp.name
        pop = population.build(regions.synthetic(4, 3), 6000, seed=3)

        def engine(clock, t, plans):
            schedule = DaySchedule(["서울", "부산"], [0, 0, 0, 1])
            schedule.set_visit_mix(plans)
            return Engine(pop, Backend("numpy"), clock=clock, schedule=schedule, t_start=t)

        config = {"seed": pop.seed, "people": pop.n}
        with closing(SharedWorld(tmp_path, config, now_ms=START_MS)) as world:
            live = engine(world.clock, SEAL - 1, world.plans)
            before = live.table(2).copy()
            base = world.snapshot()["rev"]
            for start in range(0, 24, 8):
                batch = [{"base": base, "id": f"{i:032x}", "area": "서울", "kind": "walk"}
                         for i in range(start, start + 8)]
                msg = {"v": VERSION, "instance": world.instance, "events": batch}
                assert world.receive(msg)["ack"] == [e["id"] for e in batch]
            # A retried response cannot double the change, or move it to a different area.
            assert len(world.receive(msg)["ack"]) == len(batch)
            conflict = {**batch[0], "area": "부산"}
            assert world.receive({**msg, "events": [conflict]})["refused"] == {conflict["id"]: "conflict"}
            assert world.plans == {}
            live.advance_to(SEAL)
            assert world.advance(SEAL)
            assert world.plans == {2: {"서울": {"walk": 50}}}
            live.schedule.set_visit_mix(world.plans)
            assert not np.array_equal(live.table(2), before)  # refresh even a prewarmed table
            assert np.any(live.s["day"] == 1)  # early returns have reserved tomorrow's departures

        with closing(SharedWorld(tmp_path, config, now_ms=START_MS + 9 * DAY * 1000)) as resumed:
            assert resumed.snapshot()["gameS"] == SEAL
            assert resumed.plans == live.schedule.visit_mix
            cold = engine(resumed.clock, SEAL, resumed.plans)
            np.testing.assert_array_equal(live.abs_t1(), cold.abs_t1())
            live.advance_to(DAY + 12 * H)
            untouched = engine(resumed.clock, live.now, {})
            np.testing.assert_array_equal(live.s["act"], untouched.s["act"])
            # Only reservations for the day after tomorrow may already differ.
            changed = live.abs_t1() != untouched.abs_t1()
            assert np.all(live.abs_t1()[changed] >= 2 * DAY)
            assert np.all(untouched.abs_t1()[changed] >= 2 * DAY)

            live.advance_to(DAY + SEAL)
            resumed.advance(live.now)
            live.schedule.set_visit_mix(resumed.plans)
            live.advance_to(2 * DAY + 3 * H)
            control = engine(resumed.clock, live.now, {})
            # A real change to the first home departure, not just a probability.
            new_departures = ((control.s["act"] == HOME) & (live.s["act"] == HOME)
                              & (control.abs_t1() >= 3 * DAY) & (live.abs_t1() < 3 * DAY))
            assert new_departures.any() and not new_departures[pop.region == 3].any()
            live.advance_to(2 * DAY + 12 * H)
            cold = engine(resumed.clock, live.now, resumed.plans)
            control = engine(resumed.clock, live.now, {})
            for key, column in live.s.items():
                np.testing.assert_array_equal(column, cold.s[key], err_msg=key)
                np.testing.assert_array_equal(column[pop.region == 3], control.s[key][pop.region == 3], err_msg=key)
            assert np.any(live.s["act"] != control.s["act"])
            assert np.any(live.abs_t1() != control.abs_t1())
            segments = live.segments()
            assert np.all((segments["t0"] <= live.now) & (live.now < segments["t1"]))


    def test_sealed_economy_only_changes_future_local_plans(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        cfg = {"seed": 3}
        cutoff = 7 * DAY + SEAL
        with closing(SharedWorld(temp.name, cfg, now_ms=START_MS)) as world:
            instance = world.instance
            frame = {"v": VERSION, "instance": instance, "rev": 7 * 96}
            record = {"short": "서울", "jobsChangePct": -2.5}
            state = {"week": 1, "served": frame, "nation": {"week": 1, "sido": [record,
                     {"short": "부산", "jobsChangePct": float("nan")}, {"short": "invalid", "jobsChangePct": 3}]}}
            world.advance(7 * DAY, {"home": 10, "work": 0, "school": 0, "shop": 0, "leisure": 0, "transit": 0})
            world.advance(cutoff - 1, macro=state)
            self.assertEqual(world.plans, {})
            world.advance(cutoff, macro=state)
            sealed = {9: {"서울": {"jobsChangePct": -2.5}}}
            self.assertEqual(world.plans, sealed)
            record["jobsChangePct"] = 2.5
            world.advance(cutoff + 900, macro=state)
            self.assertEqual(world.plans, sealed)

        with closing(SharedWorld(temp.name, cfg, now_ms=START_MS + 50 * DAY * 1000)) as world:
            self.assertEqual(world.plans, sealed)
            pop = population.build(regions.synthetic(4, 3), 6000, seed=3)

            def at_lunch(mix):
                d = DaySchedule(["서울", "부산"], [0, 0, 0, 1])
                d.set_visit_mix(mix)
                return Engine(pop, Backend("numpy"), clock=world.clock, schedule=d, t_start=9 * DAY + 12 * H)

            live, control = at_lunch(world.plans), at_lunch({})
            self.assertTrue(np.any(live.s["act"] != control.s["act"]))
            for key, column in live.s.items():
                np.testing.assert_array_equal(column[pop.region == 3], control.s[key][pop.region == 3])
            for day in (8, 10):
                np.testing.assert_array_equal(live.table(day), control.table(day))
            # Foreign and future observations cannot replace the last valid
            # input. Once its economic week expires, never carry it forward.
            frame["instance"] = "x"
            world.advance(cutoff + DAY, macro=state)
            frame.update(instance=instance, rev=9 * 96 + 73)
            world.advance(cutoff + 2 * DAY, macro=state)
            self.assertEqual(world.plans, {day: sealed[9] for day in (9, 10, 11)})
            frame.update(rev=7 * 96)
            world.advance(cutoff + 7 * DAY, macro=state)
            self.assertEqual(world.plans, {})

    def test_adjustment_preserves_weather_commutes_and_probability_mass(self):
        sched = DaySchedule(["서울", "부산", "제주"]).set_region(2, "부산", weather="rain")
        contexts = sched.contexts(2, Context(2, "clear"))
        brain = ArchetypeBrain()
        source = np.stack([brain.table(c) for c in contexts])
        original = source.copy()
        sched.set_visit_mix({2: {"서울": {"meal": 100}, "부산": {"meet": 100}}})
        adjusted = sched.adjust_visits(2, source)
        assert contexts[1].weather == "rain"
        np.testing.assert_array_equal(source, original)
        np.testing.assert_array_equal(sched.adjust_visits(1, source), original)
        np.testing.assert_array_equal(adjusted[2], original[2])
        cols = [C["lunch_out_p"], C["evening_p"], C["outing_p"]]
        fixed = [i for i in range(source.shape[-1]) if i not in cols]
        np.testing.assert_array_equal(adjusted[:, :, fixed], original[:, :, fixed])
        p, q = original[:, :, cols], adjusted[:, :, cols]
        np.testing.assert_allclose(p.sum(axis=-1), q.sum(axis=-1), atol=1e-7)
        assert np.all((0 <= q) & (q <= 1)) and np.max(np.abs(q - p)) <= 0.020001
        assert np.any(q[0, :, 0] > p[0, :, 0]) and np.any(q[1, :, 1] > p[1, :, 1])

        # Regional economic signals cannot add a second two-point allowance.
        sched.set_visit_mix({2: {"서울": {"meal": 100, "jobsChangePct": 90},
                                  "부산": {"walk": 100, "jobsChangePct": -90}}})
        combined = sched.adjust_visits(2, source)
        np.testing.assert_array_equal(combined[:, :, fixed], original[:, :, fixed])
        r = combined[:, :, cols]
        np.testing.assert_allclose(p.sum(axis=-1), r.sum(axis=-1), atol=1e-7)
        assert np.all((0 <= r) & (r <= 1)) and np.max(np.abs(r - p)) <= 0.020001
