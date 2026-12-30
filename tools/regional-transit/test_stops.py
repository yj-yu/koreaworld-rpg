import unittest

from osm_stops import directional_calls, direction, ordered_stops


def point(index, east, north=0, name=None):
    return dict(id=f"n{index}", name=name or str(index), lon=127 + east / 88237,
                lat=36 + north / 110950)


class Stops(unittest.TestCase):
    def test_opposite_kerbs(self):
        south, north = point(2, 500, -8, "X"), point(3, 500, 8, "X")
        calls = [point(1, 0), north, south, point(4, 1000)]
        self.assertEqual(directional_calls({}, calls), [calls[0], south, calls[3]])
        self.assertEqual(directional_calls({}, calls[::-1]), [calls[3], north, calls[0]])

    def test_repeated_visit(self):
        a, b, c = [point(i, i * 100) for i in range(3)]
        path = [a, b, c, a]
        self.assertEqual(directional_calls({}, path), path)
        self.assertEqual(direction({}, path), "loop")
        self.assertEqual(direction({}, [a, b, c]), "unknown")

    def test_platform_does_not_duplicate_call(self):
        nodes = {i: (point(i, i * 100), False) for i in range(3)}
        nodes[3] = (point(3, 100, -6), True)
        members = [(0, "platform"), (3, "stop"), (1, "platform"), (2, "platform")]
        self.assertEqual(ordered_stops(members, nodes), [nodes[i][0] for i in range(3)])
        members[2] = (1, "platform_exit_only")
        self.assertEqual(ordered_stops(members, nodes), [])

    def test_large_gaps(self):
        nodes = {i: (point(i, i * 9000), False) for i in range(3)}
        self.assertEqual(ordered_stops([(i, "platform") for i in nodes], nodes), [])


if __name__ == "__main__":
    unittest.main()
