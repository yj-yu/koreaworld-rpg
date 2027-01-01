"""Verify the shared municipality extraction with a miniature OSM document."""

from pathlib import Path
import json
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

from shapely import from_wkb


class BoundaryExtraction(unittest.TestCase):
    def test_levels_language_and_hole(self):
        def ring(start, size):
            vertices = [(127-size, 36-size), (127+size, 36-size),
                        (127+size, 36+size), (127-size, 36+size)]
            nodes = "".join(f'<node id="{start+i}" lon="{x}" lat="{y}"/>'
                            for i, (x, y) in enumerate(vertices))
            refs = "".join(f'<nd ref="{start+i}"/>' for i in [0, 1, 2, 3, 0])
            return nodes, f'<way id="{start}">{refs}</way>'

        def relation(level):
            return f"""<relation id="{level}">
                <member type="way" role="outer" ref="1"/>
                <member type="way" role="inner" ref="5"/>
                <tag k="type" v="boundary"/>
                <tag k="boundary" v="administrative"/>
                <tag k="name" v="Label"/>
                <tag k="name:ko" v="지명{level}"/>
                <tag k="admin_level" v="{level}"/>
            </relation>"""

        outer, large = ring(1, 0.1)
        inner, small = ring(5, 0.05)
        relations = "".join(map(relation, [4, 6, 8]))
        script = Path(__file__).resolve().parents[1] / "nature" / "boundaries.py"
        with TemporaryDirectory() as folder:
            source = Path(folder) / "synthetic.osm"
            output = Path(folder) / "admin.json"
            source.write_text(f'<osm version="0.6">{outer}{inner}{large}{small}{relations}</osm>',
                              encoding="utf8")
            subprocess.run([sys.executable, "-B", str(script), str(source), str(output)], check=True)
            rows = json.loads(output.read_text(encoding="utf8"))
        self.assertEqual(sorted((r[0], r[1]) for r in rows), [("4", "지명4"), ("6", "지명6")])
        for _, _, wkb in rows:
            geometry = from_wkb(wkb)
            self.assertTrue(geometry.is_valid)
            self.assertAlmostEqual(geometry.area, 0.03)
