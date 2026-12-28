"""Offline regression tests for the trail index and its detail page format."""

from hashlib import sha256
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from shapely import box

from geometry import Leg, e5, encode
from pack import Pages, group_stops, pack
from regions import Regions


def bounds(code, name, west, east):
    return [code, name, box(west, 35, east, 36).wkb_hex]


def records():
    return [
        bounds("4", "West", 126, 127),
        bounds("4", "East", 127, 128),
        bounds("6", "West A", 126, 126.5),
        bounds("6", "West B", 126.5, 127),
    ]


class GeometryTests(unittest.TestCase):
    def test_signed_deltas_and_axis_order(self):
        # Known polyline example in encoder order, here always x then y.
        self.assertEqual(encode([(3850000, -12020000), (4070000, -12095000)]),
                         "_p~iF~ps|U_ulLnnqC")
        self.assertEqual(encode([(0, 0), (1, -1)]), "??A@")

    def test_distance_midpoint_not_vertex_index(self):
        leg = Leg([[126, 35], [126, 35.001], [126, 35.01]])
        self.assertAlmostEqual(leg.length, 1112, delta=1)
        self.assertAlmostEqual(leg.midpoint[1], 35.005)
        self.assertEqual(len(list(leg.samples())), 6)
        coords, tolerance = leg.simplified()
        self.assertEqual(tolerance, 2)
        self.assertEqual(coords, [(12600000, 3500000), (12600000, 3501000)])

    def test_long_serpentine_preserves_endpoints(self):
        path = [[127 + i * .00005, 35 + .00005 * (i % 2)] for i in range(2100)]
        coords, tolerance = Leg(path).simplified()
        self.assertLessEqual(len(coords), 2000)
        self.assertGreater(tolerance, 2)
        self.assertEqual(coords[0], tuple(map(e5, path[0])))
        self.assertEqual(coords[-1], tuple(map(e5, path[-1])))


class BoundaryTests(unittest.TestCase):
    def test_frequency_then_deterministic_names(self):
        regions = Regions(records())
        samples = [(126.1, 35.5), (126.8, 35.5), (126.9, 35.5), (127.3, 35.5)]
        self.assertEqual(regions.assign(samples), [0, 1, 2])
        self.assertEqual(regions.labels, [("West", "West B"), ("East", ""), ("West", "West A")])
        self.assertEqual(regions.assign(reversed(samples)), [0, 1, 2])
        self.assertEqual(regions.assign([(128.4, 35.6)]), [])

    def test_seoul_is_rejected(self):
        regions = Regions(records() + [bounds("4", "서울특별시", 128, 129)])
        with self.assertRaisesRegex(ValueError, "Seoul"):
            regions.assign([(128.5, 35.1)])


class PackTests(unittest.TestCase):
    def test_utf8_page_budget_and_leg_indices(self):
        with TemporaryDirectory() as folder:
            directory = Path(folder)
            pages = Pages(directory, 31)
            self.assertEqual(pages.add(0, "가나다"), 0)
            self.assertEqual(pages.add(1, "다라"), 0)
            self.assertEqual(pages.add(2, "하나"), 1)
            pages.flush()
            self.assertEqual(len(pages.keys), 2)
            for i, key in enumerate(pages.keys):
                data = (directory / f"{key}.json").read_bytes()
                self.assertLessEqual(len(data), 31)
                self.assertEqual(sha256(data).hexdigest()[:16], key)
                self.assertEqual(list(json.loads(data)), ["2"] if i else ["0", "1"])
            with self.assertRaisesRegex(ValueError, "byte budget"):
                pages.add(3, "가" * 10)

    def test_bad_pin_reference(self):
        with self.assertRaisesRegex(ValueError, "unknown leg"):
            group_stops([{"pathIndex": -1}], 1)

    def test_complete_pack_preserves_unconnected_paths(self):
        with TemporaryDirectory() as folder:
            cache = Path(folder)
            output = cache / "tiles"
            row = {
                "id": "r1", "name": "test", "en": "", "kind": "foot",
                "network": "", "from": "", "to": "", "partial": True,
                "paths": [[[126.1, 35], [126.1, 35.01]], [[127.2, 35], [127.2, 35.01]]],
                "pathStats": [{"pavedM": 0, "unpavedM": 400, "stepsM": 123}] * 2,
            }
            inputs = {
                "trails": [row], "cycle": [], "trail-admin": records(),
                "trail-relief": {"r1": [None, {"heights": [5, 10, 20], "gainM": 15, "lossM": 0}]},
                "trail-stops": {"r1": [{"pathIndex": 1, "id": "n1", "kind": "bench",
                                         "name": "", "en": "", "lon": 127.2, "lat": 35,
                                         "alongM": 0, "distanceM": 0}]},
            }
            for key, value in inputs.items():
                (cache / f"{key}.json").write_text(json.dumps(value), encoding="utf8")
            result = pack(cache, output)
            route = result["routes"][0]
            self.assertEqual([leg[4:] for leg in route["legs"]], [[0, 0, None, None], [1, 0, 15, 0]])
            page = json.loads((output / (route["pages"][0] + ".json")).read_bytes())
            self.assertNotIn("profile", page["0"])
            self.assertEqual(page["1"]["profile"], [5, 10, 20])
            self.assertEqual(page["1"]["pins"][0][-1], "n1")
            self.assertEqual(page["1"]["surface"], [0, 400, 123])
            self.assertEqual(pack(cache, output), result)
