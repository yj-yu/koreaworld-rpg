"""Persistence, privacy, attribution and sampling at the shared-world boundary."""
from contextlib import closing
import datetime as dt
from pathlib import Path
import sqlite3
import tempfile
import unittest
from unittest.mock import Mock, patch

from nationsim import backbone
from nationsim.macro_bridge import MacroCoupler
from nationsim.plans import ACT_NAMES
from nationsim.shared_world import DAY, HORIZON, MAX_PER_SLOT, SLOT_S, SharedWorld

MIDNIGHT = dt.datetime(2026, 1, 4, 15, tzinfo=dt.timezone.utc).timestamp() * 1000
HOME = {name: 100 if name == "home" else 0 for name in ACT_NAMES}


def idle_lunch(url):
    """Exercise the two actual HTTP paths against a test-owned mind service."""
    from nationsim import regions, population, minds_bridge as mb
    from nationsim.backend import Backend
    from nationsim.engine import Engine
    from nationsim.macro_bridge import MindSocialClient

    hour = 84.5
    area = regions.synthetic(4, 3)
    engine = Engine(population.build(area, 6000, seed=3), Backend("numpy"), t_start=hour * 3600 - 300)
    hub = mb.MindsTileHub(engine, engine.clock, regions=area)
    bridge = mb.MindsBridge(hub, mb.MindClient(url, timeout=15), nudge=1, state_path="", shared=True)
    try:
        bridge.l1_step([], 0)
        engine.advance_to(hour * 3600)
        bridge.l1_step([], 10)
        bridge._l1.result(timeout=20)
        bridge.l1_step([], 11)
        social = MindSocialClient(url, timeout=15)
        return {"candidates": bridge.stats["idle_candidate_pairs"], "overrides": len(bridge.view.overrides),
                "rounds": [social.post_social_tick(hour, {"seed": 41})["pairs"] for _ in range(2)]}
    finally:
        bridge.net.shutdown()


class TestSharedWorld(unittest.TestCase):
    def setUp(self):
        self.root = tempfile.TemporaryDirectory()
        self.addCleanup(self.root.cleanup)
        self.path = Path(self.root.name)
        self.world = SharedWorld(self.path, {"seed": 42}, now_ms=MIDNIGHT)
        self.addCleanup(self.world.close)
        self.event = dict(id="b" * 32, kind="meal", area="대전", base=0)

    def message(self, *events):
        return {"v": 1, "instance": self.world.instance, "events": list(events)}

    def test_jobs_survive_restart_just_before_cutoff(self):
        w = self.world
        cutoff = (7 * DAY + 72) * SLOT_S
        next_cutoff = cutoff + DAY * SLOT_S

        def jobs(slot, pct):
            return {"week": 1, "served": {"v": 1, "instance": w.instance, "rev": slot},
                    "nation": {"week": 1, "sido": [{"short": "서울", "jobsChangePct": pct}]}}

        # The first valid result arrives in the same slot just after the
        # cutoff. It must not backfill day 9.
        w.advance(cutoff)
        slot = cutoff // SLOT_S
        w.advance(cutoff + 1, macro=jobs(slot, -0.12))
        self.assertEqual(w.plans, {})
        changes = w._db.total_changes
        w.advance(cutoff + 16, macro=jobs(slot, -0.12))
        self.assertEqual(w._db.total_changes - changes, 1, "only update the clock on a repeated poll")
        latest = next_cutoff // SLOT_S - 1
        w.advance(next_cutoff - 16, macro=jobs(latest, -0.33))
        w.advance(next_cutoff - 1, macro=jobs(slot, 2))
        w.close()
        with closing(SharedWorld(self.path, {"seed": 42})) as same:
            same.advance(next_cutoff)
            sealed = {10: {"서울": {"jobsChangePct": -0.33}}}
            self.assertEqual(same.plans, sealed)
            same.advance(next_cutoff + 1, macro=jobs(latest + 1, 0.2))
            self.assertEqual(same.plans, sealed)
            # A report stamped exactly at the next cutoff belongs to the
            # following decision, even when both arrive on the same tick.
            same.advance(next_cutoff + DAY * SLOT_S, macro=jobs(latest + 1 + DAY, 0.5))
            self.assertEqual(same.plans[11], {"서울": {"jobsChangePct": 0.2}})
            same.advance(next_cutoff + 2 * DAY * SLOT_S)
            self.assertEqual(same.plans[12], {"서울": {"jobsChangePct": 0.5}})
            self.assertEqual(same._db.execute("SELECT COUNT(*) FROM latest_jobs").fetchone()[0], 1)

    def test_jobs_reject_foreign_and_future_results_without_a_cache(self):
        w = self.world
        slot = 7 * DAY + 72
        frame = {"v": 1, "instance": "foreign", "rev": slot - 1}
        state = {"week": 1, "served": frame,
                 "nation": {"week": 1, "sido": [{"short": "서울", "jobsChangePct": 1}]}}
        w.advance(slot * SLOT_S, macro=state)
        frame.update(instance=w.instance, rev=slot + DAY + 1)
        w.advance((slot + DAY) * SLOT_S, macro=state)
        w.advance((slot + 2 * DAY) * SLOT_S)
        self.assertEqual(w.plans, {})

    def test_clock_and_committed_inbox_survive_shutdown(self):
        w = self.world
        self.assertEqual(w.clock.now().hour, 0)
        self.assertEqual(w.clock.weekday0, 0)
        self.assertEqual(w.snapshot()["date0"], "2026-01-05")
        with patch("time.monotonic", side_effect=[50, 52]), patch("time.time", return_value=0):
            self.assertEqual(w.start_clock().now().game_s, 2)
        msg = self.message(self.event)
        w.advance(123.456)
        self.assertEqual(w.receive(msg)["ack"], [self.event["id"]])
        self.assertEqual(w.snapshot()["areas"], {})
        w.close()
        with closing(SharedWorld(self.path, {"seed": 42}, now_ms=MIDNIGHT + 90 * 86400000)) as same:
            self.assertEqual(same.clock.now().game_s, 123.456)
            self.assertEqual(same.instance, w.instance)
            self.assertEqual(same.receive(msg)["ack"], [self.event["id"]])
            self.assertTrue(same.advance(SLOT_S, HOME))
            self.assertEqual(same.snapshot()["areas"], {"대전": {"meal": 4}})
            self.assertFalse(same.advance(0))
            self.assertEqual(same.snapshot()["rev"], 1)
            self.assertTrue(same.advance((1 + 7 * DAY) * SLOT_S, HOME))
            self.assertEqual(same.snapshot()["areas"], {})
            self.assertEqual(same.window["samples"], 1, "a missing tick never fills the gap")
            same.advance((HORIZON + 2) * SLOT_S)
            self.assertEqual(same.receive(msg)["refused"], {self.event["id"]: "expired"})
            self.assertEqual(same.snapshot()["areas"], {})

    def test_no_other_world_and_no_unknown_fields(self):
        w = self.world
        for bad in ({"base": True}, {"kind": "money"}, {"area": "not-a-region"}, {"kind": []},
                    {"id": 1}, {"note": "private"}, {"actor": "private"}, {"base": -1}):
            self.assertFalse(w.receive(self.message(self.event, dict(self.event, **bad)))["ok"])
        self.assertFalse(w.receive(self.message(self.event, self.event))["ok"])
        self.assertFalse(w.receive(self.message(*[dict(self.event, id=f"{i:032x}") for i in range(9)]))["ok"])
        for override in ({"v": 2}, {"v": True}, {"instance": "a" * 32}, {"actor": "private"}):
            self.assertFalse(w.receive({**self.message(self.event), **override})["ok"])
        future = dict(self.event, base=1)
        self.assertEqual(w.receive(self.message(future))["refused"], {future["id"]: "future"})
        w.advance(SLOT_S)
        self.assertEqual(w.snapshot()["areas"], {})
        with self.assertRaises(sqlite3.OperationalError):
            SharedWorld(self.path, {"seed": 42})
        w.close()
        with self.assertRaises(ValueError):
            SharedWorld(self.path, {"seed": 43})
        with self.assertRaises(ValueError):
            backbone.resolve_config(backbone.build_args(["--state-dir", str(self.path)]))
        with sqlite3.connect(self.path / "community.sqlite3") as db:
            db.execute("PRAGMA user_version=99")
        db.close()
        with self.assertRaises(ValueError):
            SharedWorld(self.path, {"seed": 42})
        with closing(sqlite3.connect(self.path / "community.sqlite3")) as db:
            self.assertEqual(db.execute("PRAGMA user_version").fetchone()[0], 99)

    def test_capacity_defers_instead_of_dropping_and_retry_is_free(self):
        w = self.world
        for i in range(0, MAX_PER_SLOT, 8):
            batch = [dict(self.event, id=f"{j:032x}") for j in range(i, i + 8)]
            self.assertEqual(len(w.receive(self.message(*batch))["ack"]), len(batch))
        res = w.receive(self.message(batch[0], self.event))
        self.assertEqual(res["ack"], [batch[0]["id"]])
        self.assertEqual(res["refused"], {})
        w.advance(SLOT_S)
        self.assertEqual(w.receive(self.message(self.event))["ack"], [self.event["id"]])

    def test_served_week_recovery_sends_only_closed_samples_in_order(self):
        # The economy missed the first week but the population kept living.
        w = self.world
        week = 7 * DAY
        home = dict(HOME, home=100)
        leisure = dict(HOME, home=30, leisure=70)
        w.advance(SLOT_S, home)
        w.advance(week * SLOT_S, home, sentiment={"meanMood": -0.3, "note": "private"})
        w.advance((week + 1) * SLOT_S, home)
        w.advance(2 * week * SLOT_S, leisure, sentiment={"meanMood": 0.2})
        w.advance((2 * week + 1) * SLOT_S, leisure)
        w.close()
        with closing(SharedWorld(self.path, {"seed": 42})) as resumed:
            self.assertEqual(len(resumed.weeks), 2)
            self.assertNotIn("note", resumed.weeks[week]["sentiment"])
            client = Mock()
            client.get_directives.return_value = {}
            client.get_news.return_value = []
            cursor = {"v": 1, "instance": resumed.instance, "rev": 0}
            client.get_state.side_effect = lambda: {"served": dict(cursor)}
            sync = MacroCoupler(client)
            snapshot = {"clock": {"day": 14, "hour": 0.25}, "activities": leisure,
                        "community": resumed.snapshot(), "activityWindow": resumed.window,
                        "_closed_weeks": resumed.weeks}
            deliveries = []

            def acknowledge(data):
                deliveries.append(data)
                cursor.update(data["served"])
                # Lose the first response after the macro service actually applied it.
                if len(deliveries) > 1:
                    return {"ok": True, "served": dict(cursor)}

            client.post_micro.side_effect = acknowledge
            self.assertFalse(sync.sync_step(snapshot, force=True)["ok"])
            self.assertTrue(sync.sync_step(snapshot, force=True)["ok"])
            self.assertEqual([d["served"]["rev"] for d in deliveries], [week, 2 * week, 2 * week + 1])
            self.assertEqual([d["activities"]["leisure"] for d in deliveries], [0, 0.35, 0.7])
            self.assertEqual([d["sentiment"]["meanMood"] for d in deliveries[:2]], [-0.3, 0.2])
            self.assertEqual([d["gameDay"] for d in deliveries], [7, 14, 14])
            # Incomplete history cannot be backfilled with today's demand.
            cursor["rev"] = 0
            snapshot["_closed_weeks"] = {2 * week: resumed.weeks[2 * week]}
            self.assertEqual(MacroCoupler(client).sync_step(snapshot, force=True)["error"], "missing_week")
            self.assertEqual(len(deliveries), 3)

    def test_missing_mind_sample_cannot_become_a_new_week_of_sentiment(self):
        minds = Mock()
        minds.get_sentiment.side_effect = [{"meanMood": 0.8, "sampleCount": 10}, None]
        sync = MacroCoupler(None, mind_social_client=minds)
        snap = {"community": self.world.snapshot()}
        sync.sync_step(snap, force=True)
        self.assertEqual(sync.sentiment["meanMood"], 0.8)
        sync.sync_step(snap, force=True)
        self.assertIsNone(sync.sentiment)

    def test_macro_restores_pre_boundary_checkpoint_after_ack(self):
        # Only the macro process is restored. The backbone remembers a later ACK.
        week = 7 * DAY
        cursor = {"v": 1, "instance": self.world.instance, "rev": week - 1}
        frame = dict(cursor, rev=week)
        shares = dict(HOME, home=0.65, leisure=0.35)
        closed = {"activities": shares, "sentiment": {"meanMood": -0.3}}
        snapshot = {"clock": {"day": 7, "hour": 0}, "activities": shares, "community": frame,
                    "_closed_weeks": {week: closed}}
        client = Mock()
        client.get_state.side_effect = lambda: {"served": dict(cursor)}
        client.get_directives.return_value = {}
        client.get_news.return_value = []

        def accept(body):
            cursor.update(body["served"])
            return {"ok": True, "served": dict(cursor)}

        client.post_micro.side_effect = accept
        sync = MacroCoupler(client)
        self.assertTrue(sync.sync_step(snapshot, force=True)["ok"])
        sync.sentiment = {"meanMood": 0.2}
        cursor["rev"] = week - 1
        self.assertTrue(sync.sync_step(snapshot, force=True)["ok"])  # still in the same 15 minutes
        cursor["rev"] = week - 1
        snapshot["community"] = dict(frame, rev=week + 1)
        self.assertTrue(sync.sync_step(snapshot, force=True)["ok"])
        sent = [call.args[0] for call in client.post_micro.call_args_list]
        self.assertEqual([body["served"]["rev"] for body in sent], [week, week, week, week + 1])
        self.assertEqual(sent[:3], [sent[0]] * 3)
        self.assertEqual([body["sentiment"]["meanMood"] for body in sent], [-0.3, -0.3, -0.3, 0.2])

    def test_policy_receives_served_window_instead_of_midnight(self):
        w = self.world
        # One 15 minute slot of activity and one home slot. Excess polls
        # during the latter cannot change the weight of either.
        w.advance(SLOT_S, dict(HOME, home=25, transit=10, leisure=65))
        w.advance(SLOT_S + 1, HOME)
        w.advance(2 * SLOT_S, HOME)
        expected = w.window
        self.assertEqual(expected["samples"], 2)
        w.close()
        with closing(SharedWorld(self.path, {"seed": 42})) as resumed:
            self.assertEqual(resumed.window, expected)
            client = Mock()
            client.get_directives.return_value = {}
            client.get_state.return_value = {}
            client.get_news.return_value = []
            sync = MacroCoupler(client)
            frame = {"v": 1, "instance": resumed.instance, "rev": 7 * DAY}
            snapshot = {"clock": {"day": 7, "hour": 0}, "activities": HOME,
                        "community": {**frame, "areas": {"서울": {"walk": 50}}}, "activityWindow": resumed.window}
            client.post_micro.return_value = {"ok": True, "served": frame}
            self.assertTrue(sync.sync_step(snapshot, force=True)["ok"])
            sent = client.post_micro.call_args.args[0]
            self.assertEqual(sent["activities"]["leisure"], 0.325)
            self.assertEqual(sent["avgCongestion"], 0.15)
            self.assertEqual(sent["served"], frame)
            self.assertNotIn("areas", sent)
            client.post_micro.return_value = {"ok": False}
            self.assertFalse(sync.sync_step(snapshot, force=True)["ok"])
            self.assertEqual(client.get_directives.call_count, 1)
            del snapshot["community"]
            del snapshot["activityWindow"]
            sync.sync_step(snapshot, force=True)
            self.assertEqual(client.post_micro.call_args.args[0]["activities"]["leisure"], 0)


if __name__ == "__main__":
    unittest.main()
