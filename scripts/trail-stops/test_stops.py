"""Run python -B -m unittest discover -s scripts/trail-stops from the project root."""

import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from extract import inventory
from join import StopIndex, join
from stop_tags import classify, labels, LIMITS


def pin(fid, kind="shelter", lon=127.005, lat=36, name=""):
    return dict(id=fid, kind=kind, lon=lon, lat=lat, name=name, en="")


def route(*paths, kind="hiking", fid="r1"):
    return dict(id=fid, kind=kind, paths=list(paths) or [[[127, 36], [127.01, 36]]])


class StopTags(unittest.TestCase):
    def test_all_supported_types(self):
        values = [
            {"information": "guidepost"}, {"information": "map"},
            {"highway": "trailhead"}, {"tourism": "viewpoint"},
            {"tourism": "picnic_site"}, {"amenity": "bench"},
            {"amenity": "shelter", "shelter_type": "gazebo"},
            {"amenity": "toilets"}, {"amenity": "drinking_water"},
            {"amenity": "bicycle_parking"}, {"amenity": "bicycle_repair_station"},
        ]
        self.assertEqual(set(map(classify, values)), set(LIMITS))

    def test_not_every_shelter_is_for_walkers(self):
        for extra in [
            {"shelter_type": "public_transport"}, {"shelter_type": "bomb"},
            {"highway": "bus_stop"}, {"access": "customers"}, {"military": "yes"},
            {"access:conditional": "no @ (winter)"}, {"level": "-1"},
            {"indoor": "yes"}, {"disused": "yes"}, {"name": "폐쇄"},
        ]:
            with self.subTest(extra=extra):
                self.assertIsNone(classify({"amenity": "shelter", **extra}))

    def test_exclude_wash_basins_and_water_quality_claims(self):
        for extra in [
            {"name": "세족용 아리수"}, {"name": "약수터 - 적합"},
            {"name": "비상급수시설"}, {"drinking_water": "no"}, {"name": "간판"},
        ]:
            self.assertIsNone(classify({"amenity": "drinking_water", **extra}))
        self.assertIsNone(classify({"natural": "spring"}))

    def test_labels_prioritize_local_and_reject_contacts(self):
        self.assertEqual(labels({"name:ko": "솔밭;별칭", "name:en": "Pines"}, "shelter"),
                         ("솔밭", "Pines"))
        self.assertEqual(labels({"ref": "지리 01-02"}, "guidepost"), ("지리 01-02", ""))
        for value in ("쉼터<script>", "휴식 000-0000-0000", "쉼터\u202e", "문의@주소"):
            self.assertEqual(labels({"name": value}, "shelter"), ("", ""))

    def test_osm_points_and_areas(self):
        data = """<osm version="0.6">
          <node id="1" lat="36" lon="127">
            <tag k="amenity" v="bench"/><tag k="name" v="강변"/>
          </node>
          <node id="2" lat="36" lon="127.0001"/>
          <node id="3" lat="36.0001" lon="127.0001"/>
          <node id="4" lat="36.1" lon="127">
            <tag k="amenity" v="toilets"/><tag k="access" v="private"/>
          </node>
          <way id="1">
            <nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="1"/>
            <tag k="amenity" v="shelter"/>
          </way>
        </osm>"""
        with TemporaryDirectory() as folder:
            path = Path(folder) / "fixture.osm"
            path.write_text(data, encoding="utf8")
            rows = list(inventory(path))
        self.assertEqual([(r["id"], r["kind"]) for r in rows],
                         [("n1", "bench"), ("w1", "shelter")])
        self.assertEqual(rows[0]["name"], "강변")
        self.assertTrue(127 < rows[1]["lon"] < 127.0001)


class Projection(unittest.TestCase):
    def test_middle_of_segment_true_metres_and_class_limits(self):
        index = StopIndex([pin("n1", lat=36.0002), pin("n2", "bench", lat=36.0002)])
        rows = index.attach(route())
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["id"], "n1")
        self.assertEqual(rows[0]["distanceM"], 22)
        self.assertEqual(rows[0]["alongM"], 450)

    def test_no_invented_connection_or_carry_between_sections(self):
        index = StopIndex([pin("n1"), pin("n2", lon=127.0095)])
        rows = index.attach(route([[127, 36], [127.001, 36]],
                                  [[127.009, 36], [127.01, 36]]))
        self.assertEqual([(p["id"], p["pathIndex"], p["alongM"]) for p in rows],
                         [("n2", 1, 45)])

    def test_overlap_and_long_section(self):
        path = [[127 + i * 0.0001, 36] for i in range(130)]
        index = StopIndex([pin("n1", lon=127.0064), pin("n2", lon=127.0129)])
        rows = index.attach(route(path, path))
        self.assertEqual([row["pathIndex"] for row in rows], [0, 0])
        self.assertEqual([row["alongM"] for row in rows], [576, 1160])

    def test_closest_path_named_pin_and_stable_order(self):
        index = StopIndex([pin("n1"), pin("n2", name="솔밭", lat=36.0001),
                           pin("w3", "toilets", lon=127.001)])
        rows = index.attach(route([[127, 36.0002], [127.01, 36.0002]],
                                  [[127, 36.00003], [127.01, 36.00003]]))
        self.assertEqual([p["id"] for p in rows], ["w3", "n2"])
        self.assertTrue(all(p["pathIndex"] == 1 for p in rows))

    def test_reject_corrupt_input(self):
        for rows in [[pin("n1"), pin("n1")], [pin("n0")], [pin("w1", lon=float("nan"))]]:
            with self.assertRaises(ValueError):
                StopIndex(rows)
        index = StopIndex([pin("n1")])
        with self.assertRaises(ValueError):
            index.attach(route([[127, 36], [0, 0], [127.01, 36]]))

    def test_shared_trail_and_cycle_path(self):
        with TemporaryDirectory() as folder:
            base = Path(folder)
            for source, data in [
                ("stop-points", [pin("n1"), pin("n2", "bicycle_repair_station")]),
                ("trails", [route()]), ("cycle", [route(kind="bicycle", fid="r2")]),
            ]:
                (base / f"{source}.json").write_text(json.dumps(data), encoding="utf8")
            result = join(base)
        self.assertEqual([p["id"] for p in result["r1"]], ["n1"])
        self.assertEqual([p["id"] for p in result["r2"]], ["n1", "n2"])
