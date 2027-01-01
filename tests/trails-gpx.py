"""Synthetic import regressions. Does not request live tracks or terrain."""
import hashlib
import json
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts/trails'))
from durunubi import SOURCE, append_reviewed, reviewed_courses, tracks


def segment(y):
    points = ''.join(f'<trkpt lat="{y + i / 1000}" lon="129.2"/>' for i in range(10))
    return '<trkseg>' + points + '</trkseg>'


GPX = ('<gpx xmlns="http://www.topografix.com/GPX/1/1"><trk>'
       + segment(35.0) + segment(36.0) + '</trk></gpx>').encode()


class ImportTest(unittest.TestCase):
    def setUp(self):
        cache = tempfile.TemporaryDirectory()
        self.addCleanup(cache.cleanup)
        self.manifest = Path(cache.name) / 'review.json'
        (self.manifest.parent / 'course.gpx').write_bytes(GPX)
        self.record = dict(crsKorNm='남파랑길 1코스', publicAccessReviewed=True,
                           file='course.gpx', sha256=hashlib.sha256(GPX).hexdigest())

    def write(self, *records):
        self.manifest.write_text(json.dumps(dict(source=SOURCE, courses=records)), encoding='utf8')

    def test_separate_legs(self):
        self.write(self.record)
        rows, paths = [], {}
        def pack(key, leg, dem, markers, out):
            out[key] = leg
            return dict(key=key)
        append_reviewed(self.manifest, rows, paths, None, pack, lambda *_: None)
        self.assertEqual([r['run'] for r in rows], [1, 2])
        self.assertEqual(len(paths), 2)
        for row in rows:
            self.assertEqual(row['source'], 'durunubi')
            self.assertEqual(row['group'], 'coast')
            self.assertRegex(row['key'], r'^\d+-\d+-1$')
            leg = paths[row['key']]
            self.assertLess(leg[-1][0] - leg[0][0], .01)

    def test_invalid_tracks(self):
        for raw in [b'<gpx/>', b'<!DOCTYPE gpx><gpx/>',
                    GPX.replace(b'35.001', b'nan'), GPX.replace(b'35.001', b'35.2'),
                    GPX.replace(b'129.2', b'116.0')]:
            with self.assertRaises(ValueError):
                list(tracks(raw))

    def test_review_boundary(self):
        for changes in [dict(sha256=''), dict(publicAccessReviewed=False),
                        dict(file='../outside.gpx'), dict(crsKorNm='unknown')]:
            self.write({**self.record, **changes})
            with self.assertRaises(ValueError):
                list(reviewed_courses(self.manifest))
        self.write(self.record, self.record)
        with self.assertRaises(ValueError):
            list(reviewed_courses(self.manifest))


if __name__ == '__main__':
    unittest.main()
