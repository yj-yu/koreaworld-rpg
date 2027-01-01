import unittest
from associate import associate, point
from portal import source, download


class CycleTests(unittest.TestCase):
    def setUp(self):
        self.routes = {1: '금강자전거길', 2: '오천자전거길'}
        self.path = [('1', '1', '36', '127'), ('2', '1', '37', '127'),
                     ('3', '2', '36.0001', '127')]

    def test_no_synthetic_connection_across_bad_vertices(self):
        self.assertIsNone(point('5, latit', '128.902086'))
        self.assertIsNone(point('nan', '127'))
        self.assertEqual([], associate(self.routes, self.path, [('화장실', '금강길', '127', '36.5')]))

    def test_recorded_road_has_priority_and_duplicates_collapse(self):
        row = ('급수대', '오천길', '127', '36')
        result = associate(self.routes, self.path, [row, row])
        self.assertEqual(result, [[36000000, 127000000, 2, '', 2, 3, 11]])

    def test_unlabelled_records_are_not_classified_by_guessing(self):
        for label in ['', '미상', '영산강길']:
            self.assertEqual([], associate(self.routes, self.path, [('공기주입기', label, '127', '36')]))

    def test_nearest_point_for_centres_and_conflicting_names(self):
        first = ('인증센터', '첫 인증센터', '127', '36')
        second = ('인증센터', '둘째 인증센터', '127', '36')
        self.assertEqual(associate(self.routes, self.path, [first])[0][4:], [1, 1, 0])
        self.assertEqual([], associate(self.routes, self.path, [first, second]))

    def test_unknown_release_or_license(self):
        with self.assertRaises(ValueError):
            source(b'')
        with self.assertRaises(ValueError):
            download(lambda url: b'no terms')


if __name__ == '__main__':
    unittest.main()
