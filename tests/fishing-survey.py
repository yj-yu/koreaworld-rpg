from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/regional-services"))
from fishing_register import TYPES, aggregate, rows
from fishing_survey import EXAMPLES, export


def row(region, town, kind, species, year="2022"):
    area = region + " " + town
    return [area, region, area, region, year, kind, species]


class Survey(unittest.TestCase):
    def test_district_totals_and_mixed_examples(self):
        sample = [
            row("강원도", "고성군", "마을어업", "가리비"),
            row("경상남도", "고성군", "패류양식업", "굴"),
            row("경상남도", "고성군", "패류양식업", "굴, 가리비", "2020"),
            row("인천광역시", "연수구", "마을어업", "굴"),
            row("경상북도", "포항시", "패류양식업", "굴등"),
        ]
        data = export(aggregate(sample), {"counties": [
            "경남 고성군", "강원 고성군", "경북 포항시 북구", "경북 포항시 남구",
        ]})["districts"]
        self.assertEqual(set(data), {"경남 고성군", "강원 고성군", "경북 포항시"})
        kinds, years, examples = data["경남 고성군"]
        self.assertEqual(kinds[TYPES.index("패류양식업")], 2)
        self.assertEqual(years, [1, 0, 1, 0])
        self.assertEqual(examples, [(EXAMPLES.index("굴"), 1)])
        self.assertEqual(data["경북 포항시"][2], [])
        self.assertEqual(sum(data["경북 포항시"][0]), 1)

    def test_release_changes_require_review(self):
        with self.assertRaises(ValueError):
            list(rows(b"changed archive"))
        for index, value in [(2, "강원도 고성군"), (3, "강원도"), (4, "2024"), (5, "")]:
            record = row("경상남도", "고성군", "패류양식업", "굴")
            record[index] = value
            with self.assertRaises(ValueError):
                aggregate([record])


if __name__ == "__main__":
    unittest.main()
