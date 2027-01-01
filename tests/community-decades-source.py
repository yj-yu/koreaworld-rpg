"""Offline boundaries of the published township-only projection."""

import importlib
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/regional-services"))
history = importlib.import_module("community-decades")
key = ("경남", "거창군", "거창읍")
towns = {key}
record = {
    "시설명": "예시 경로당", "시설유형": "경로당", "영업상태명": "영업",
    "소재지도로명주소": "경상남도 거창군 거창읍 예시길 11", "소재지지번주소": "",
    "건립일자": "1980-05-01", "데이터기준일자": "2026-05-04",
}
fields = {k: k for k in record}
assert history.select(record, fields, towns)[0] == key
for change, problem in [
    ({"시설유형": "마을회관및경로당"}, "type_or_status"),
    ({"영업상태명": "폐업"}, "type_or_status"),
    ({"시설명": "경로당 겸 마을회관"}, "ambiguous"),
    ({"소재지도로명주소": "경상남도 산청군 거창읍 예시길"}, "unknown_town"),
    ({"소재지지번주소": "경상남도 거창군 고제면"}, "conflicting_town"),
    ({"건립일자": "2001-02-29"}, "missing_date"),
    ({"건립일자": "1900-01-01"}, "date_range"),
    ({"건립일자": "2026-05-05"}, "date_range"),
    ({"데이터기준일자": "2020-01-01"}, "date_range"),
]:
    assert history.select(record | change, fields, towns) == problem


# Keep city districts distinct, even where a township name repeats.
city_key = ("경북", "포항시 남구", "구룡포읍")
city = record | {
    "소재지도로명주소": "",
    "소재지지번주소": "경상북도 포항시 남구 구룡포읍 예시리 1",
}
assert history.select(city, fields, {city_key})[0] == city_key
assert history.select(city, fields, {("경북", "포항시 북구", "구룡포읍")}) == "unknown_town"
# Equal names in two townships must not be collapsed into one facility.
second_key = ("경남", "거창군", "고제면")
second = record | {"소재지도로명주소": "경상남도 거창군 고제면 예시길 1"}
assert history.select(second, fields, {key, second_key})[0] == second_key

def sample(visit):
    for i in range(6):
        visit(record | {"시설명": f"예시 {i}경로당"}, fields)
    visit(record | {"시설명": "예시0경로당"}, fields)
    visit(record | {"시설명": "예시1경로당", "건립일자": "1990-01-01"}, fields)
    visit(record | {"소재지도로명주소": "경상남도 거창군 고제면"}, fields)
    for i in range(3):
        visit(second | {"시설명": f"예시 {i}경로당"}, fields)
    return "2026-05-05", 12


groups, skipped, _ = history.aggregate(sample)
assert dict(skipped) == {"duplicate": 1, "conflicting_date": 2, "small_sample": 4}
assert dict(groups) == {"경남": [["거창군", "거창읍", 0, 0, 0, 5, 0, 0, 0, 0]]}
assert all("예시" not in data for _, data in history.files(groups))
print("Source scope, duplicate handling and township projection OK")
