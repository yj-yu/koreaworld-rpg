"""Offline tests with generated pixel values, no external requests."""

import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from PIL import Image

from profile_estimate import changes, profile, smooth, terrain_height
from sampling import footprint, plan, samples
from terrain_cache import cache_tiles, key


class SamplingTests(unittest.TestCase):
    def test_short_path_has_no_profile(self):
        self.assertEqual(samples([(127, 35), (127, 35.001)]), [])
        self.assertIsNone(profile([], None))

    def test_follow_bend_and_keep_endpoints(self):
        path = [[127, 35], [127, 35.005], [127.005, 35.005]]
        points = samples(path)
        self.assertEqual(points[0], path[0])
        self.assertEqual(points[-1], path[-1])
        self.assertTrue(all(lon == 127 or lat == 35.005 for lon, lat in points))
        self.assertGreaterEqual(len(points), 12)

    def test_long_path_is_bounded_and_duplicate_points_are_safe(self):
        path = [(127, 35), (127, 35), (127, 36)]
        self.assertEqual(len(samples(path)), 200)
        with self.assertRaisesRegex(ValueError, "Korean"):
            samples([(35, 127), (35, 128)])

    def test_duplicate_ids_across_modes(self):
        with TemporaryDirectory() as folder:
            file = Path(folder) / "routes.json"
            file.write_text(json.dumps([{"id": "r1", "paths": []}]), encoding="utf8")
            with self.assertRaisesRegex(ValueError, "Duplicate"):
                plan([file, file])


class HeightTests(unittest.TestCase):
    def test_pixel_centres_cross_tile_seams(self):
        # At zero lon/lat four adjacent tiles each supply a quarter.
        weights = list(footprint((0, 0)))
        self.assertEqual(len({tile for tile, _, _ in weights}), 4)
        self.assertTrue(all(w == .25 for _, _, w in weights))

        def read(tile):
            height = 100 if tile[0] == 2048 else 0
            return Image.new("RGBA", (256, 256), (128, height, 128, 255))
        self.assertEqual(terrain_height((0, 0), read), 50.5)

    def test_nodata_and_invalid_samples_do_not_turn_into_flat_terrain(self):
        for color in [(128, 3, 0, 0), (0, 0, 0, 255), (255, 255, 255, 255)]:
            image = Image.new("RGBA", (256, 256), color)
            self.assertIsNone(profile([[127, 35]] * 5, lambda tile: image))

    def test_noise_and_gradual_climb(self):
        self.assertEqual(smooth([0, 0, 92, 0, 0]), [0] * 5)
        self.assertEqual(changes([0, 2, 0, 4, 1, 3]), (0, 0))
        self.assertEqual(changes([0, 2, 4, 6, 8, 10, 8, 9, 5, 0]), (10, 10))
        self.assertEqual(changes([100, 110, 112, 108, 120]), (20, 0))
        self.assertEqual(changes([100, 95, 90, 80]), (0, 20))


class OfflineTests(unittest.TestCase):
    def test_missing_and_changed_tiles_are_not_silently_used(self):
        tile = (3480, 1630)
        with TemporaryDirectory() as folder:
            base = Path(folder)
            with self.assertRaises(FileNotFoundError):
                cache_tiles([tile], base, offline=True)
            path = base / key(tile)
            path.parent.mkdir(parents=True)
            Image.new("RGB", (256, 256), (128, 50, 0)).save(path)
            a = cache_tiles([tile], base, offline=True)
            self.assertEqual(cache_tiles([tile], base, offline=True), a)
            Image.new("RGB", (256, 256), (128, 100, 0)).save(path)
            with self.assertRaisesRegex(ValueError, "Changed"):
                cache_tiles([tile], base, offline=True)
