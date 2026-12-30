"""python -m unittest discover -s scripts/cycle-source"""
import unittest

from cycle_tags import allow_way, metadata
from route_metrics import add_stats, clean_routes, length_m


class SourceTests(unittest.TestCase):
    def setUp(self):
        self.tags = {"route": "bicycle", "type": "route", "name": "국가 자전거길"}

    def test_multilingual_labels(self):
        row = metadata({**self.tags, "name:ko": "  남한강  자전거길  ",
                        "name:en": "Namhangang Bicycle Path", "network": "ncn",
                        "from": "팔당대교", "to": "충주 탄금대"})
        self.assertEqual(row["name"], "남한강 자전거길")
        self.assertEqual(row["en"], "Namhangang Bicycle Path")
        self.assertEqual(row["kind"], "bicycle")
        self.assertEqual(row["network"], "ncn")
        self.assertEqual(row["from"], "팔당대교")
        self.assertEqual(row["to"], "충주 탄금대")

    def test_only_route_labels(self):
        for name in ("종로", "자전거길", "구리시 자전거도로 노선", "한강 자전거도로3",
                     "임시 자전거길", "동해안 자전거길<test>", ""):
            with self.subTest(name=name):
                self.assertIsNone(metadata({**self.tags, "name": name}))
        for field, value in (("state", "proposed"), ("route", "foot"), ("type", "network")):
            self.assertIsNone(metadata({**self.tags, field: value}))

    def test_restrictions_override_membership(self):
        for field, value in (("highway", "motorway"), ("highway", "steps"),
                             ("motorroad", "yes"), ("bicycle", "dismount"),
                             ("route", "ferry"), ("bicycle", "no"), ("access", "permit"),
                             ("construction", "yes"), ("area", "yes"), ("access", "private"),
                             ("access:conditional", "no @ (winter)")):
            with self.subTest(field=field, value=value):
                self.assertFalse(allow_way({"highway": "cycleway", field: value}))

    def test_explicit_shared_path(self):
        self.assertTrue(allow_way({"highway": "cycleway"}))
        self.assertFalse(allow_way({"highway": "footway"}))
        self.assertTrue(allow_way({"highway": "footway", "bicycle": "designated"}))


def route(key, refs, name="동해안 자전거길"):
    return dict(id=key, kind="bicycle", name=name, ways=refs, groups=[refs],
                paths=[[[128, 36], [128, 36.01]]])


class MetricTests(unittest.TestCase):
    def test_distance(self):
        self.assertAlmostEqual(length_m([(126, 36), (126, 37)]), 111195, delta=1)
        self.assertAlmostEqual(length_m([(126, 36), (127, 36)]), 89958, delta=10)
        self.assertEqual(length_m([]), 0)

    def test_branches_and_same_name(self):
        rows = [route("r1", [2, 1]), route("r2", [1, 2, 3]), route("r3", [3, 4]),
                route("r4", [2], "동해안자전거길"), route("r5", [3], "바다 자전거길")]
        self.assertEqual([r["id"] for r in clean_routes(rows)], ["r2", "r3", "r5"])

    def test_keep_groups_in_sync(self):
        row = route("r1", [1, 2])
        row["groups"].extend([[3], [4], [5], [2, 1]])
        row["paths"].extend([[[127, 35], [127, 35.0001]],
                             [[127, 35], [127, float("nan")], [127, 36]],
                             [[127, 35], [127, 35], [127.1, 35]],
                             list(reversed(row["paths"][0]))])
        out, = clean_routes([row])
        self.assertEqual(out["groups"], [[1, 2], [5]])
        self.assertEqual(out["ways"], [1, 2, 5])
        self.assertTrue(out["partial"])
        self.assertEqual(len(out["paths"][1]), 2)
        self.assertEqual(len(row["paths"]), 5)

    def test_missing_provenance(self):
        row = route("r1", [1])
        row["groups"] = []
        with self.assertRaises(ValueError):
            clean_routes([row])

    def test_do_not_count_gaps(self):
        row = dict(route("r1", [1, 2]), groups=[[1], [2]],
                   paths=[[[128, 36], [128, 36.001]], [[127, 36], [127, 36.001]]])
        self.assertEqual(clean_routes([row]), [])

    def test_surface_summary(self):
        row = route("r1", [1, 2, 3, 4])
        ways = {k: [(1, 127, 35), (2, 127, 35.001)] for k in row["ways"]}
        tags = {1: {"surface": "asphalt"}, 2: {"surface": "dirt", "highway": "steps"},
                3: {"surface": "asphalt;dirt"}, 4: {"highway": "cycleway"}}
        add_stats(row, ways, tags)
        self.assertEqual(row["pathStats"], [dict(stepsM=111, pavedM=111, unpavedM=111, surfaceM=222)])
