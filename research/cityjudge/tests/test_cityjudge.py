"""Checks on a small made-up city, so no download is needed: python3 -m unittest discover -s research/cityjudge/tests"""
import io
import json
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import arms  # noqa: E402
import build  # noqa: E402
import grid  # noqa: E402
import judge  # noqa: E402
import live  # noqa: E402
import patches  # noqa: E402
import score  # noqa: E402

AT = (37.5700, 126.9769)


def cells_around(at, half=40):
    x, y = grid.to_metres(*at)
    gx, gy = int((x - 900000) // 250) * 25, int((y - 1900000) // 250) * 25
    return [f"다사{gx + i * 25:04d}{gy + j * 25:04d}" for i in range(-half, half + 1) for j in range(-half, half + 1)]


def make_city(folder, plant=None, days=70, first="20260201", rain=None, seed=0):
    """Ten weeks of one city: a daily curve, a weekend pattern, 3 % noise, and whatever ``plant`` adds."""
    rng = np.random.default_rng(seed)
    cells = cells_around(AT)
    size = rng.lognormal(6, 0.6, len(cells))
    curve = 1 + 0.4 * np.sin((np.arange(24) - 8) / 24 * 2 * np.pi)
    names = [judge.day_add(first, k) for k in range(days)]
    tot = np.stack([np.outer(curve, size) * (1.2 if judge.weekday(d) >= 5 else 1.0) for d in names])
    tot *= rng.normal(1, 0.03, tot.shape)
    if rain:
        tot[names.index(rain)] *= 0.85
    if plant:
        plant(tot, names, np.array(cells))
    np.savez(Path(folder) / "2602.npz", cells=np.array(cells), days=np.array(names), tot=tot.astype(np.float32))
    return names


class Grid(unittest.TestCase):
    def test_known_point_and_round_trip(self):
        x, y = grid.to_metres(37.5663, 126.9779)
        self.assertAlmostEqual(float(x), 953892.21, delta=0.1)
        self.assertAlmostEqual(float(y), 1952009.94, delta=0.1)
        lat, lon = grid.to_degrees(x, y)
        self.assertAlmostEqual(float(lat), 37.5663, places=7)
        self.assertAlmostEqual(float(lon), 126.9779, places=7)

    def test_centre_of_a_cell(self):
        np.testing.assert_allclose(grid.centres(["다사54505150"])[0], [954625, 1951625])


class Judge(unittest.TestCase):
    def test_names_the_days_when_the_whole_city_was_odd(self):
        def shuffle(tot, names, cells):
            k = names.index("20260318")
            tot[k, 9:12] = tot[k, 9:12][:, ::-1]                 # three hours of one day written to the wrong cells

        with tempfile.TemporaryDirectory() as t:
            make_city(t, shuffle)
            found = judge.suspect_days(judge.City(t))
        self.assertEqual(list(found), ["20260318"])
        self.assertGreater(found["20260318"], 5)

    def test_finds_a_planted_crowd_on_a_rainy_day(self):
        day = "20260321"

        def plant(tot, names, cells):
            near = np.where(grid.within(grid.centres(cells), *AT, 400))[0]
            for h, share in ((18, .3), (19, .7), (20, 1), (21, .8)):
                tot[names.index(day), h, near] += 30000 * share / len(near)
        with tempfile.TemporaryDirectory() as t:
            make_city(t, plant, rain=day)
            city = judge.City(t)
            r = judge.read(city, {"day": day, "at": AT})
            self.assertEqual(r["hour"], 20)
            self.assertAlmostEqual(r["size"], 30000, delta=2500)      # the 15 % city-wide drop is taken out
            self.assertLess(abs(r["ring_share"]), 0.02)
            self.assertNotIn(day, r["ref"])

    def test_sees_people_staying_away(self):
        day = "20260321"

        def plant(tot, names, cells):
            tot[names.index(day), 11:19, grid.within(grid.centres(cells), *AT, 3000, 700)] *= 0.8
            tot[names.index(day), 20, grid.within(grid.centres(cells), *AT, 400)] += 5000
        with tempfile.TemporaryDirectory() as t:
            make_city(t, plant)
            r = judge.read(judge.City(t), {"day": day, "at": AT}, span=(12, 16))
            self.assertAlmostEqual(r["ring_share"], -0.2, delta=0.03)

    def test_holidays_and_listed_days_are_not_ordinary(self):
        with tempfile.TemporaryDirectory() as t:
            make_city(t)
            city = judge.City(t)
            ref = city.reference_days("20260309", skip={"20260316"})
            self.assertNotIn("20260302", ref)                          # public holiday
            self.assertNotIn("20260316", ref)
            self.assertNotIn("20260309", ref)
            self.assertTrue(all(judge.weekday(d) == 0 for d in ref))
            sundays = city.reference_days("20260302")                  # a holiday Monday is compared with Sundays
            self.assertGreater(len(sundays), 3)
            self.assertTrue(all(judge.weekday(d) == 6 for d in sundays))
            self.assertNotIn("20260301", sundays)                      # the evening before that holiday


class Forecasters(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()

        def plant(tot, names, cells):
            ground = arms.footprint(self.stub(cells), VENUE)
            for d, n in (("20260307", 20000), ("20260321", 40000)):
                p = arms.presence({"start": "19:00", "hours": 2})
                for s in range(18):
                    tot[names.index(d), s + 6] += p[s] * n * ground
        self.names = make_city(self.dir.name, plant)
        self.city = judge.City(self.dir.name)
        self.events = [{"id": "a", "kind": "league match", "day": "20260307", "start": "19:00", "hours": 2, "venue": "v",
                        "official": {"count": 20000}},
                       {"id": "b", "kind": "league match", "day": "20260321", "start": "19:00", "hours": 2, "venue": "v",
                        "official": {"count": 40000}}]

    def tearDown(self):
        self.dir.cleanup()

    @staticmethod
    def stub(cells):
        class C:
            pass
        C.cells, C.xy = cells, grid.centres(cells)
        return C

    def test_scores(self):
        rows = score.run(self.city, {"v": VENUE}, self.events)
        self.assertEqual([r["id"] for r in rows], ["a", "b"])
        first, second = (r["arms"] for r in rows)
        self.assertNotIn("nearest past event", first)                  # nothing earlier to look at
        self.assertAlmostEqual(second["no change"]["field"], 1.0)
        self.assertAlmostEqual(second["nearest past event"]["factor"], 2.0, delta=0.15)
        self.assertEqual(second["nearest past event"]["hours"], 0)
        self.assertLess(second[score.KNOWN]["field"], 0.45)            # right size, place and time: only noise is left
        self.assertLess(second[score.KNOWN]["field"], second["announced number"]["field"])
        self.assertAlmostEqual(rows[1]["size"], 40000, delta=4000)

    def test_footprint_and_presence(self):
        w = arms.footprint(self.city, VENUE)
        self.assertAlmostEqual(w.sum(), 1.0)
        self.assertLess(np.hypot(*(self.city.xy[w > 0].mean(0) - np.array(grid.to_metres(*AT)))), 130)
        p = arms.presence({"start": "20:00", "hours": 2})
        self.assertEqual(p[14], 1.0)                                   # 20:00 to 21:00
        self.assertEqual(p[5], 0.0)

    def test_moving_a_field_keeps_people(self):
        f = np.zeros((24, len(self.city.cells)), np.float32)
        f[10, grid.within(self.city.xy, *AT, 300)] = 100
        lat, lon = grid.to_degrees(*(np.array(grid.to_metres(*AT)) + [2000, -1000]))
        g = arms.move(self.city, f, VENUE, {**VENUE, "at": [float(lat), float(lon)]}, 3)
        self.assertAlmostEqual(float(g.sum()), float(f.sum()))
        self.assertEqual(int(np.argmax(g.sum(1))), 13)


class Patches(unittest.TestCase):
    """Two nights with the same crowd on the same ground: a program that copies the first one must beat no change on the second."""

    def test_locks_programs_and_scores_them_by_cell(self):
        ground = lambda cells: arms.footprint(Forecasters.stub(cells), VENUE)

        def plant(tot, names, cells):
            for d in ("20260307", "20260321"):
                for h, share in ((18, .5), (19, 1), (20, 1)):
                    tot[names.index(d), h] += 30000 * share * ground(cells)

        program = '''"""One patch."""
def plaza(p):
    return p.like("20260307", 0.5) + p.crowd(15000, p.ground([%r, %r], width=400), {18: 0.5, 19: 1, 20: 1})
PATCHES = {"plaza": plaza}
''' % (list(AT), list(AT))
        target = {"id": "plaza", "day": "20260321", "at": list(AT), "core": 700, "span": [11, 15], "past": ["20260307"],
                  "words": {"size": 25000, "hour": 19, "low": 20000, "high": 35000}}
        with tempfile.TemporaryDirectory() as t:
            make_city(t, plant)
            (Path(t) / "x.patches.py").write_text(program, encoding="utf-8")
            city = judge.City(t)
            locked = live.lock(city, {"written": "2026-03-20", "targets": [target]})
            coded = live.lock_patches(city, locked, Path(t) / "x.patches.py")
            coded = json.loads(json.dumps(coded))                      # as read back from its file
            row = live.check(city, locked, coded)[0]
        self.assertEqual(coded["body"]["targets"][0]["hour"], 19)
        self.assertAlmostEqual(coded["body"]["targets"][0]["size"], 30000, delta=3000)
        self.assertLess(row["factor"]["city patch"], 1.15)
        self.assertLess(row["field"]["city patch"], 0.6)
        self.assertLess(row["field"]["city patch"], row["field"]["nearest past event"])
        coded["body"]["targets"][0]["size"] += 1
        with self.assertRaises(SystemExit):
            live.check(city, locked, coded)

    def test_clock_hours(self):
        self.assertEqual([patches.slot(h) for h in (6, 20, 23, 24, 25, 5)], [0, 14, 17, 18, 19, 23])


class Sheet(unittest.TestCase):
    def test_event_sheet_is_complete(self):
        venues, events = score.load_events()
        self.assertEqual(len({e["id"] for e in events}), len(events))
        for e in events:
            self.assertIn(e["venue"], venues)
            self.assertTrue(e["name"]["ko"] and e["name"]["en"])
            judge.weekday(e["day"])
            for k in ("official", "announced"):
                if k in e:
                    self.assertGreater(e[k]["count"], 0)
                    self.assertTrue(e[k]["source"].startswith("https://"), e["id"])

    def test_locks_are_untouched(self):
        for p in (Path(score.HERE) / "data" / "live").glob("*.lock.json"):
            d = json.loads(p.read_text(encoding="utf-8"))
            self.assertEqual(live.digest(d["body"]), d["sha256"], p.name)


class Portal(unittest.TestCase):
    def test_reads_a_portal_file(self):
        head = ",".join(f"c{i}" for i in range(33))
        row = lambda h, c, tot, rest: ",".join(["20260321", f"{h:02d}", "11110", c, tot] + rest)
        text = "\n".join([head, row(0, "다사54505150", "40", ["1"] * 28), row(1, "다사54505150", "*", ["*"] * 28)])
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w") as z:
            z.writestr("day.csv", text.encode("cp949"))
        with tempfile.TemporaryDirectory() as t:
            p = Path(t) / "d.zip"
            p.write_bytes(buf.getvalue())
            self.assertEqual(build.build([p], Path(t) / "o.npz", workers=1), (1, 1))
            z = np.load(Path(t) / "o.npz")
            self.assertEqual(float(z["tot"][0, 0, 0]), 40.0)
            self.assertEqual(float(z["tot"][0, 1, 0]), build.HIDDEN)
            self.assertEqual(float(z["kid"][0, 0, 0]), 6.0)
            self.assertEqual(float(z["f"][0, 0, 0]), 14.0)

    def test_adds_foreigners_and_passes_over_a_day_without_them(self):
        def pack(path, files):
            with zipfile.ZipFile(path, "w") as z:
                for name, lines in files.items():
                    z.writestr(name, "\n".join(lines).encode("cp949"))
            return path

        korean = lambda d: [",".join(f"c{i}" for i in range(33)), ",".join([d, "09", "11110", "다사54505150", "40"] + ["1"] * 28)]
        foreign = lambda d, n: ['"day","hour","dong","cell","total","Nepal"', f'"{d}","09","11110515     ","다사54505150","{n}","*"']
        with tempfile.TemporaryDirectory() as t:
            t = Path(t)
            zips = [pack(t / "k.zip", {f"{d}.csv": korean(d) for d in ("20251209", "20251211")}),
                    pack(t / "r.zip", {"250_FORN_LONG_20251209.csv": foreign("", 0)[:1],
                                       "250_FORN_LONG_20251211.csv": foreign("20251211", "7.25")}),
                    pack(t / "v.zip", {f"250_FORN_TEMP_{d}.csv": foreign(d, "*") for d in ("20251209", "20251211")})]
            self.assertEqual(build.build(zips, t / "2512.npz", workers=1), (2, 1))
            with np.load(t / "2512.npz") as z:
                self.assertEqual(float(z["tot"][0, 9, 0]), 40.0)
                self.assertTrue(np.isnan(z["all"][0]).all())
                self.assertEqual(float(z["all"][1, 9, 0]), 40 + 7.25 + build.HIDDEN)
            self.assertEqual(sorted(judge.City(t).at), ["20251209", "20251211"])
            city = judge.City(t, people="all")
            self.assertEqual(sorted(city.at), ["20251211"])
            self.assertEqual(float(city.data[0]["tot"][9, 0]), 40 + 7.25 + build.HIDDEN)


VENUE = {"at": list(AT), "core": 700, "capacity": 66000, "open": [[list(AT), list(AT)]], "width": 400}

if __name__ == "__main__":
    unittest.main()
