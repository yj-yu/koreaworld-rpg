"""Import pedestrian protection point coordinates, districts and dates only.

The national standard gives facility points, not legal road boundaries.
Both facility categories receive the same pedestrian reminder. Do not
publish institutions, addresses, police contacts, cameras or speed limits.
"""
import argparse
from datetime import date
import json
from math import isfinite
from pathlib import Path
import re

from portal_source import Table, download

# Use the district as the name field. Facility names never leave the parser.
SOURCE = Table(15034532, '전국노인장애인보호구역표준데이터', '시군구명', 3500)
TARGET = Path(__file__).resolve().parents[2] / 'data' / 'road-furniture' / 'care.json'
PROVINCE = {
    '경기도': '경기', '강원특별자치도': '강원', '강원도': '강원',
    '경상북도': '경북', '경상남도': '경남', '충청북도': '충북', '충청남도': '충남',
    '전라북도': '전북', '전북특별자치도': '전북', '전라남도': '전남',
    '제주특별자치도': '제주', '세종특별자치시': '세종', '부산광역시': '부산',
    '울산광역시': '울산', '인천광역시': '인천', '대전광역시': '대전',
    '대구광역시': '대구', '광주광역시': '광주',
}


def point(row):
    district = (row.get('name') or '').strip().split()
    if not district:
        return
    district = district[0]
    province = PROVINCE.get(row['province'])
    if row['province'] == '전남광주통합특별시':
        province = '광주' if district.endswith('구') else '전남'
    if province == '세종':
        district = '세종시'
    if not province or not re.fullmatch(r'[가-힣]{1,8}[시군구]', district):
        return
    try:
        day = date.fromisoformat(row['date'])
        x, y = float(row['lon']), float(row['lat'])
    except (ValueError, TypeError):
        return
    if day.year < 2025 or not isfinite(x) or not isfinite(y):
        return
    if 124.5 <= x <= 132 and 33 <= y <= 38.7:
        return round(x, 6), round(y, 6), province + '|' + district, day.isoformat()


def release(rows):
    points = {}
    for row in rows:
        p = point(row)
        if p:
            points[p[:3]] = max(points.get(p[:3], ''), p[3])
    if not points:
        raise ValueError('Empty release')
    return dict(source=SOURCE.url, rows=len(rows), points=[[*key, points[key]] for key in sorted(points)])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    data = release(download(SOURCE))
    print('Published / selected locations:', data['rows'], len(data['points']))
    text = json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n'
    if args.check:
        if TARGET.read_text(encoding='utf8') != text:
            raise ValueError('Review changes to the pedestrian protection release')
    else:
        TARGET.write_bytes(text.encode('utf-8'))
