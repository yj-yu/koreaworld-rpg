"""Only current observations of an unoccupied visitor can occasion a shared encounter."""
import json
from types import SimpleNamespace

import numpy as np
import pytest

from nationsim import archetypes as arch, meeting_places, minds_bridge as mb, population, regions, talk
from nationsim.backend import Backend
from nationsim.engine import Engine
from nationsim.plans import DAY


def test_large_panel_refills_one_half_across_months_without_an_extra_pass(monkeypatch):
    # Every sampled anchor qualifies. Nobody has yet made a visit or chosen
    # a friend. Panel continuity should not depend on the mind service.
    pop = population.build(regions.synthetic(2, 2), 8192, seed=21)
    pop.lunch = meeting_places._index([2], [3], [1])
    pop.work_x[:] = pop.work_z[:] = 12
    pop.role[:] = arch.WORKER
    read = []
    original = meeting_places.nearby

    def measured(B, index, x, z):
        read.append(len(x))
        return original(B, index, x, z)

    monkeypatch.setattr(meeting_places, "nearby", measured)
    first = mb._regulars(pop, 64, 0)
    assert sum(read) <= 8 * 64
    read.clear()
    second = mb._regulars(pop, 64, 1)
    assert sum(read) <= 8 * 64
    third = mb._regulars(pop, 64, 2)
    for sample in (first, second, third):
        assert len(sample) == len(np.unique(sample)) == 32
    assert 16 <= len(set(first) & set(second)) < 32
    assert 16 <= len(set(second) & set(third)) < 32
    # Neither half is pinned forever. A restart recomputes the same people.
    assert len(set(first) & set(third)) < 16
    np.testing.assert_array_equal(second, mb._regulars(pop, 64, 1))


def test_continuing_visitors_keep_their_free_time_across_renewal(monkeypatch):
    r = regions.synthetic(2, 2)
    pop = population.build(r, 96, seed=3)
    pop.lunch = meeting_places._index([2], [3], [1])
    e = Engine(pop, Backend("numpy"), t_start=28 * DAY + 18 * 3600)
    b = mb.MindsBridge(mb.MindsTileHub(e, e.clock, regions=r), None, state_path="", shared=True)
    try:
        # Only the first of these regulars has a recent visit and remains
        # on the panel. A missed month or a rewind must not revive it.
        monkeypatch.setattr(mb, "_regulars", lambda p, n, period: np.array([1, 3, 4]))
        e.s["act"][:] = mb.TRANSIT
        e.s["act"][1] = mb.LEISURE
        for k in ("fx", "tx", "fz", "tz"):
            e.s[k][1] = 12
        e.s["day"][1] = 28
        e.s["t0"][1], e.s["t1"][1] = 17.5 * 3600, 18.5 * 3600
        for period in (0, -1, 2):
            b._panel_period, b._panel = period, np.array([1, 2, 3])
            b._observed = {1: (27, 2, 26), 2: (26, 3, -1), 3: (-1, 2, -1)}
            result = b._idle_profiles()
            if period == 0:
                assert list(result) == [1] and result[1]["stopKind"] == "leisure"
                assert b._observed == {1: (27, 2, 26)}
            else:
                assert not result and not b._observed
        assert "_observed" not in b._state()
    finally:
        b.net.shutdown()


def test_idle_panel_observes_a_third_person_without_spending_another_budget(monkeypatch):
    r = regions.synthetic(2, 2)
    pop = population.build(r, 96, seed=3)
    pop.lunch = meeting_places._index([2], [3], [1])
    pop.work_x[:] = pop.work_z[:] = 12
    pop.role[:] = np.resize([arch.WORKER, arch.STUDENT, arch.CHILD, arch.RETIREE], pop.n)
    pop.arch[:] = pop.role * arch.N_VARIANTS
    regular = mb._regulars(pop, 48, 0)
    assert len(regular) == 24 and (pop.role[regular] == arch.WORKER).all()
    assert len(mb._regulars(pop, 24, 0)) <= 12
    # Arrange one occupied place. Panel membership alone is insufficient.
    pop.meta["ko_personas"] = {"occupation": np.arange(pop.n) % 2, "ksco7": ["3_사무", "서비스"]}
    e = Engine(pop, Backend("numpy"), t_start=DAY + 12 * 3600)
    hub = mb.MindsTileHub(e, e.clock, regions=r)
    b = mb.MindsBridge(hub, None, state_path="", shared=True, l1_max=3)
    try:
        def forbidden(*args):
            raise AssertionError("idle observation reconstructed a full profile")

        monkeypatch.setattr(b, "info", forbidden)
        e.s["act"][:] = mb.TRANSIT
        assert not b._idle_profiles()
        first = b._panel
        three = first[:3]
        for k in ("fx", "tx", "fz", "tz"):
            e.s[k][three] = 12
        e.s["act"][three] = mb.SHOP
        e.s["day"][three] = 1
        e.s["t0"][three] = 11.5 * 3600
        e.s["t1"][three] = 12.5 * 3600
        seen = b._idle_profiles()
        assert b._panel is first
        assert set(seen) == set(three)
        for i, row in seen.items():
            assert row["stopKind"] == "shop"
            assert row["workSample"]["serverCard"] and row["workSample"]["ksco"] == "사무"
            assert "ksco7" not in row and "occupation" not in row
        assert set(b._idle_profiles()) == set(seen), "a lost reply must not consume a visit"
        for i, row in seen.items():
            b._acknowledge(i, row)
        assert not b._idle_profiles(), "observing a stop twice wastes the next slots"
        assert set(b._visits) == set(three)
        assert "_visits" not in b._state()

        # Restart the same sample, changing only the third visitor.
        guest = int(three[-1])

        def without_guest():
            b._visits.clear()
            assert set(b._idle_profiles()) == set(three[:2])

        e.s["tx"][guest] += 1
        without_guest()
        e.s["tx"][guest] -= 1
        e.s["t0"][guest] = 12 * 3600 - 120
        without_guest()
        e.s["t0"][guest] -= 360
        b.view.overrides[guest] = {}
        without_guest()
        b.view.overrides.clear()
        b._visits.clear()
        b.l1_max = 2
        assert len(b._idle_profiles()) == 2
        assert not b._used and not b.view.overrides

        # A returning worker may spend a later break alone. Never look at
        # their friendships or claims about a job to decide whom to sample.
        b._visits.clear()
        e.s["act"][:] = mb.TRANSIT
        i = int(three[0])
        e.s["act"][i] = mb.LEISURE
        assert not b._idle_profiles()
        b._observed[i] = (1, 2, -1)
        alone = b._idle_profiles()
        assert list(alone) == [i] and alone[i]["stopKind"] == "leisure"
        e.s["t1"][i] = 12 * 3600 + 470
        assert not b._idle_profiles(), "no time left"
        e.s["t1"][i] += 60
        b._acknowledge(i, alone[i])
        b._visits.clear()
        assert not b._idle_profiles(), "one free-time sample per day is enough"
        assert "_observed" not in b._state()
    finally:
        b.net.shutdown()


def test_a_pair_can_wait_one_probe_for_a_third_diner_without_holding_up_another_block(monkeypatch):
    r = regions.synthetic(2, 2)
    pop = population.build(r, 96, seed=3)
    pop.lunch = meeting_places._index([2], [3], [1])
    monkeypatch.setattr(mb, "_regulars", lambda *args: np.arange(1, 7))
    now = 12 * 3600
    e = Engine(pop, Backend("numpy"), t_start=3 * DAY + now)
    b = mb.MindsBridge(mb.MindsTileHub(e, e.clock, regions=r), None, state_path="", shared=True, l1_max=5)
    try:
        e.s["act"][:] = mb.TRANSIT
        assert not b._idle_profiles()
        e.s["act"][1:6] = mb.SHOP
        for k in ("fx", "fz", "tx", "tz"):
            e.s[k][1:4] = 2
            e.s[k][4:6] = 1442
        e.s["fx"][3] = e.s["tx"][3] = -2
        e.s["day"][:] = 3
        e.s["t0"][:] = now - 420
        e.s["t0"][3] = now - 240
        e.s["t1"][:] = now + 1200
        # An imminent departure, a move, a private override or only two
        # available places rules out waiting. Do not lose the original pair.
        for key, i, value in [("t1", 1, now + 240), ("t1", 3, now + 400),
                              ("tx", 3, -5), ("t0", 3, now - 30), ("act", 3, mb.LEISURE)]:
            before = e.s[key][i]
            e.s[key][i] = value
            assert set(b._idle_profiles()) == {1, 2, 4, 5}
            e.s[key][i] = before
        b.view.overrides[3] = {}
        assert set(b._idle_profiles()) == {1, 2, 4, 5}
        b.view.overrides.clear()
        b.l1_max = 2
        assert len(b._idle_profiles()) == 2
        b.l1_max = 5
        # Ten real seconds span twelve game minutes on a fast server. The
        # diners will have left before the next probe. Keep this chance.
        b.hub.clock = SimpleNamespace(real_seconds_per_game_hour=50)
        b.client = SimpleNamespace(tick=lambda *args: {})
        b._idle_at -= 720
        e.s["t1"][1:4] = now + 680
        b.l1_step([], 50)
        assert set(b._l1.result()[0]) == {1, 2, 4, 5}
        e.s["t1"][1:4] = now + 1200
        first = b._idle_profiles()
        assert set(first) == {4, 5}
        for i, row in first.items():
            b._acknowledge(i, row)
        assert not b._idle_profiles()
        e.now += mb.IDLE_INTERVAL
        assert set(b._idle_profiles()) == {1, 2, 3}
        # Even if someone else is still arriving, the pair cannot be delayed again.
        e.s["t0"][3] = now + mb.IDLE_INTERVAL - 240
        assert set(b._idle_profiles()) == {1, 2}
    finally:
        b.net.shutdown()


@pytest.mark.parametrize("delay", [299, 300, 360, 600, 601])
def test_earlier_break_needs_a_later_sighting_in_the_same_square(monkeypatch, delay):
    r = regions.synthetic(2, 2)
    pop = population.build(r, 96, seed=3)
    pop.lunch = meeting_places._index([2], [3], [1])
    monkeypatch.setattr(mb, "_regulars", lambda *args: np.arange(1, 7))
    t = 3 * DAY + 19 * 3600
    e = Engine(pop, Backend("numpy"), t_start=t - delay)
    b = mb.MindsBridge(mb.MindsTileHub(e, e.clock, regions=r), None, state_path="", shared=True, l1_max=3)
    try:
        # C stops before A and B. A private break is all we
        # can see at first. Presence has to be checked again, not inferred.
        e.s["act"][:] = mb.TRANSIT
        assert not b._idle_profiles()
        for k in ("fx", "tx", "fz", "tz"):
            e.s[k][:] = 2
        e.s["fx"][3] = e.s["tx"][3] = -2  # across a grid boundary
        e.s["day"][:] = 3
        e.s["t0"][:] = 19 * 3600 - 420
        e.s["t0"][3] -= delay
        e.s["t1"][:] = 19 * 3600 + 1500
        e.s["act"][3] = mb.LEISURE
        b._observed[3] = (2, 2, 2)
        early = b._idle_profiles()
        assert list(early) == [3]
        b._acknowledge(3, early[3])
        e.now = t
        assert not b._idle_profiles()
        e.s["act"][1:3] = mb.SHOP

        def only_pair():
            assert set(b._idle_profiles()) == {1, 2}

        if delay < 300 or delay > 600:
            only_pair()
            return
        if delay != 360:
            assert set(b._idle_profiles()) == {1, 2, 3}
            return
        b.l1_max = 2
        only_pair()
        b.l1_max = 3
        b.view.overrides[3] = {}
        only_pair()
        b.view.overrides.clear()
        for key, new in (("t0", 18 * 3600), ("t1", 20 * 3600), ("act", mb.SHOP), ("tx", 1)):
            old = e.s[key][3]
            e.s[key][3] = new
            only_pair()
            e.s[key][3] = old
        for offset in (-42, 7):  # outside the square, or a different stop within it
            e.s["fx"][3] = e.s["tx"][3] = offset
            only_pair()
        e.s["fx"][3] = e.s["tx"][3] = -2
        e.s["t1"][2] = 19 * 3600 + 299
        only_pair()
        e.s["t1"][2] += 1
        # New arrivals and an unobserved quiet break elsewhere keep priority.
        e.s["act"][4] = mb.LEISURE
        assert set(b._idle_profiles()) == {1, 2, 4}
        e.s["fx"][4] = e.s["tx"][4] = 250
        b._observed[4] = (2, 3, -1)
        assert set(b._idle_profiles()) == {1, 2, 4}
        e.s["act"][4] = mb.TRANSIT
        assert list(b._idle_profiles())[-1] == 3
        retry = b._idle_profiles()
        assert set(retry) == {1, 2, 3} and retry[3]["seenAt"] == t / 3600
        assert retry[3]["stopStart"] == early[3]["stopStart"]
        # With a fourth slot we can do both. Neither a solo visitor
        # nor a returning guest creates a second candidate pair.
        e.s["act"][4] = mb.LEISURE
        b.l1_max = 4
        assert list(b._idle_profiles())[-2:] == [4, 3]
        b.client = SimpleNamespace(tick=lambda t, ids, profiles: {i: {} for i in ids})
        b.l1_step([], 50)
        b._l1.result(timeout=5)
        b.l1_step([], 51)
        assert b.stats["idle_observed"] == 4 and b.stats["idle_candidate_pairs"] == 1
        assert b._observed[3] == (2, 2, 3)
        # Even another pair six minutes later cannot reuse C's visit.
        e.now += 360
        e.s["act"][1:3] = mb.TRANSIT
        e.s["act"][5:7] = mb.SHOP
        e.s["fx"][5:7] = e.s["tx"][5:7] = -22
        assert set(b._idle_profiles()) == {5, 6}
        assert "_visits" not in b._state() and "_recent" not in b._state()
        assert b._recent
        b.l1_step(["0/0"], 52)
        assert not b._recent
    finally:
        b.net.shutdown()


def test_present_activities_control_detours_and_only_public_fields_leave_the_server(tmp_path):
    r = regions.synthetic(4, 3)
    pop = population.build(r, 256, seed=3)
    e = Engine(pop, Backend("numpy"), t_start=DAY + 12 * 3600)
    hub = mb.MindsTileHub(e, e.clock, regions=r)
    path = tmp_path / "mind.json"
    b = mb.MindsBridge(hub, None, state_path=str(path), nudge=0, shared=True)
    snap = {"thought": "저녁 뭐 먹지", "circle": "known", "mood": 0, "companion": True, "apart": "PRIVATE"}
    actual = {"field": "사무", "stage": "seek", "reason": "pay", "focus": "compare"}
    info = {"id": 3, "day": 1, "game_s": e.now, "now": {"act": "leisure"}}
    assert mb.intent(snap, info, 2026, 1) == "shop"
    for decision in ({"circle": "together"}, {"career": actual}):
        assert mb.intent({**snap, **decision}, info, 2026, 1) is None
        assert mb.intent({**snap, **decision, "mood": -0.4}, info, 2026, 1) == "home"
    try:
        person = b.info(3)
        answer = b.l3_finish(person, {**snap, "career": {**actual, "peer": "PRIVATE", "workX": 22}})
        assert answer["mind"]["career"] == {**actual, "estimated": True}
        assert answer["mind"]["circle"] == "known"
        assert answer["mind"]["companion"] and "apart" not in answer["mind"]
        assert "PRIVATE" not in json.dumps(answer)
        for circle, event in (("known", "catchup"), ("together", "reunion")):
            for value in ("catchup", "reunion", {"peer": "PRIVATE", "at": 12}):
                reply = b.l3_finish(person, {**snap, "circle": circle, "circleEvent": value})
                assert reply["mind"].get("circleEvent") == (event if value == event else None)
                assert "PRIVATE" not in json.dumps(reply)
        for choice in ("pursue", "stay", "hired"):
            decision = {"stage": "seek", "field": "판매", "reason": "pay", "preference": choice}
            reply = b.l3_finish(person, {**snap, "career": decision})
            assert reply["mind"]["career"].get("preference") == (None if choice == "hired" else choice)
        bad = b.l3_finish(person, {**snap, "career": {**actual, "stage": "hired"},
                                   "circle": "PRIVATE", "circleEvent": "catchup"})
        assert not {"circle", "circleEvent", "career"}.intersection(bad["mind"])
        assert talk.occupation_label(["3_사무"], 255) == ""
        assert talk.occupation_label(["판매"], 0) == "판매"
        b._used.add((3, 1))
        assert b.save()
        disk = json.loads(path.read_text())
        disk["overrides"] = [{"agent": 3, "day": 1, "t1": e.now + 3600, "segments": []}]
        path.write_text(json.dumps(disk))
        pop.meta["lunch_revision"] = "new-map"
        b._used.clear()
        assert b.restore() == 0
        assert (3, 1) in b._used
        assert not b.view.overrides
    finally:
        b.net.shutdown()
