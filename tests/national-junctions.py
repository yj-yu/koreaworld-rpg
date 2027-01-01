"""Exercise the archive decoder with aligned synthetic DBF and point data."""
import importlib.util
from io import BytesIO
from pathlib import Path
from struct import pack, pack_into
import unittest
from zipfile import ZipFile

from pyproj import CRS

script = Path(__file__).resolve().parents[1] / 'scripts/junction-survey/import-nodes.py'
spec = importlib.util.spec_from_file_location('nodeplates', script)
nodes = importlib.util.module_from_spec(spec)
spec.loader.exec_module(nodes)


def archive(rows, sequence=1, width=64):
    fields = [('NODE_ID', 10), ('NODE_TYPE', 3), ('NODE_NAME', 50)]
    count = 110_000
    db = bytearray(32)
    pack_into('<IHH', db, 4, count, 33 + 32 * len(fields), width)
    for key, size in fields:
        column = bytearray(32)
        column[:len(key)] = key.encode('ascii')
        column[16] = size
        db.extend(column)
    db.append(13)
    shp = bytearray(100)
    pack_into('>I', shp, 24, 50 + count * 14)
    pack_into('<I', shp, 32, 1)
    for i, (flag, key, kind, name) in enumerate(rows):
        db.extend(flag.encode() + key.encode() + kind.encode() + name.encode('cp949').ljust(50))
        shp.extend(pack('>II', i + sequence, 10) + pack('<Idd', 1, 200000, 600000))
    # Only the first batch needs point coordinates. Read the first few rows
    # from the generator and end the test without allocating the full table.
    db.extend(b' ' * (nodes.BATCH - len(rows)) * 64)
    shp.extend(b'\x00' * (nodes.BATCH - len(rows)) * 28)
    out = BytesIO()
    with ZipFile(out, mode='w') as data:
        data.writestr('MOCT_NODE.dbf', db)
        data.writestr('MOCT_NODE.shp', shp)
        data.writestr('MOCT_NODE.prj', CRS.from_epsg(5186).to_wkt('WKT1_ESRI'))
    out.seek(0)
    return ZipFile(out)


class Reader(unittest.TestCase):
    one = (' ', '1234567890', '101', '시청사거리')

    def test_exact_name_and_projection(self):
        with archive([
            ('*', '1234567891', '101', '시청삼거리'),
            (' ', '1234567892', '101', '지역명 1-2'),
            (' ', '1234567893', '101', '마을앞사거리 방향'),
            (' ', '1234567894', '102', '삼봉삼거리'),
            self.one,
        ]) as data:
            points = nodes.read_nodes(data)
            self.assertEqual(next(points), ['1234567890', '시청사거리', 127.0, 38.0])
            with self.assertRaisesRegex(ValueError, 'Truncated'):
                next(points)

    def test_alignment(self):
        with archive([self.one], sequence=2) as data:
            with self.assertRaisesRegex(ValueError, 'Misaligned'):
                next(nodes.read_nodes(data))

    def test_row_size(self):
        with archive([self.one], width=63) as data:
            with self.assertRaisesRegex(ValueError, 'Unexpected'):
                next(nodes.read_nodes(data))


if __name__ == '__main__':
    unittest.main()
