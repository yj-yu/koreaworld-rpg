"""Offline checks for municipal cycle endpoint imports."""
import importlib.util
from pathlib import Path
import unittest

file = Path(__file__).resolve().parents[1] / 'scripts/cycle-roads/source.py'
spec = importlib.util.spec_from_file_location('cycle_source', file)
source = importlib.util.module_from_spec(spec)
spec.loader.exec_module(source)


class CycleRoutes(unittest.TestCase):
    def setUp(self):
        self.row = dict(RTE_NM='Example   Road', CTPV_NM='충청북도', SGG_NM='진천군',
                        CRTR_YMD='2025-02-28', TOTAL_LENGTH='1.42',
                        ROAD_ST_POINT_LAT='36.81', ROAD_ST_POINT_LON='127.45',
                        ROAD_ED_POINT_LAT='36.82', ROAD_ED_POINT_LON='127.46',
                        BIKE_ROAD_TYPE='자전거전용도로', INST_TELNO='private')

    def test_units_and_minimization(self):
        self.assertEqual(source.parse(self.row), [
            '충청북도', '진천군', 'Example Road', 36810000, 127450000, 36820000,
            127460000, 1420, '자전거전용도로', '2025-02-28'])

    def test_skip_incomplete_rows(self):
        for field, value in [('ROAD_ED_POINT_LAT', ''), ('ROAD_ST_POINT_LON', 'inf'),
                             ('TOTAL_LENGTH', 'nan'), ('TOTAL_LENGTH', '0'),
                             ('CTPV_NM', '서울특별시'), ('SGG_NM', ''),
                             ('RTE_NM', '공사중'), ('CRTR_YMD', '2025-02-29'),
                             ('BIKE_ROAD_TYPE', 'unknown')]:
            with self.subTest(field=field):
                self.assertIsNone(source.parse({**self.row, field: value}))
        self.assertIsNone(source.parse(dict(self.row, ROAD_ED_POINT_LAT='36.81',
                                            ROAD_ED_POINT_LON='127.45')))

    def test_license_fails_closed(self):
        with self.assertRaisesRegex(ValueError, 'license'):
            list(source.routes(lambda _: {'license': {'name': 'unknown'}}))


if __name__ == '__main__':
    unittest.main()
