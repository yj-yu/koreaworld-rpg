"""Run from any checkout with python scripts/north/test_rail_clearance.py."""
import struct
import unittest

import shapely as geom

from rail_clearance import centreline, clear_cell, records, tracks


class RailClearance(unittest.TestCase):
    def test_absolute_decimetres(self):
        p = [-1212372, -2258065, 0, -42, 33, 0, 81, 96, 0]
        self.assertEqual(centreline(p).tolist(), [
            [-121237.2, -225806.5], [-121241.4, -225803.2], [-121233.3, -225793.6]])
        viaduct = [*p[:2], 1, *p[3:]]
        tile = {'t': [(0, p), (0, viaduct), (1, p), (0, [])]}
        self.assertEqual(len(list(tracks(tile))), 1)

    def test_crossing(self):
        # A railway can be indexed on the other side of a page boundary.
        # The west edge of slot zero is 250 m west of the cell origin.
        rail = geom.LineString([(-16249, -32270), (-16249, -32180)])
        tree = geom.STRtree([rail])

        def house(u, guessed=1):
            corners = (u, 20, u + 9, 20, u + 9, 30, u, 30)
            return struct.pack('<HBB8H', 0x9004, 10, guessed, *(round(x * 64) for x in corners))

        mapped = house(0, 0)
        compact = bytes([0, 0, 0, 1, 12, 0, 44, 0, 9, 0])
        near, outside = house(3.75), house(3.8125)
        raw = struct.pack('<H', 5) + house(0) + mapped + near + outside + compact
        data = struct.pack('<4s1025I', b'SKRB', 4104, *([4104 + len(raw)] * 1024)) + raw
        result, n = clear_cell(tree, -1, -2, data)
        self.assertEqual(n, 2)
        self.assertEqual(list(records(result)), [[mapped, outside, compact]] + [[]] * 1023)
        self.assertEqual(clear_cell(tree, -1, -2, result), (result, 0))


if __name__ == '__main__':
    unittest.main()
