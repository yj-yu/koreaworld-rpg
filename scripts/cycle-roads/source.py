"""Fetch municipal cycle route registers without retaining addresses or contacts."""
from datetime import date
import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

ROOT = 'https://www.data.go.kr'
KEY = 15100063
LICENSE = '이용허락범위 제한 없음'
TITLE = '전국자전거도로표준데이터'


def read(path):
    with urlopen(ROOT + path, timeout=60) as response:
        raw = response.read(16777217)
    if len(raw) > 16777216:
        raise ValueError('Unexpected table response size')
    return json.loads(raw)


def routes(get=read):
    license_info = get(f'/catalog/{KEY}/fileData.json')['license']
    if license_info.get('name') != LICENSE:
        raise ValueError('Recheck license terms')
    meta = get(f'/download/columList.json?pk={KEY}&ext=JSON')
    count = int(meta['totalCount'])
    if meta['fileName'] != TITLE or not 10000 <= count <= 50000:
        raise ValueError('Unexpected route table')
    fields = {column['columCode'] for column in meta['columList']}
    if not {'RTE_NM', 'TOTAL_LENGTH', 'CRTR_YMD', 'CTPV_NM', 'SGG_NM',
            'ROAD_ST_POINT_LAT', 'ROAD_ST_POINT_LON', 'ROAD_ED_POINT_LAT',
            'ROAD_ED_POINT_LON', 'BIKE_ROAD_TYPE'} <= fields:
        raise ValueError('Unexpected route schema')
    for start in range(0, count, 5000):
        query = dict(publicDataPk=KEY, totalCount=count, page=start // 5000 + 1,
                     perPage=5000, colNmList=meta['tableVO']['colNmList'],
                     svcTableNm=meta['tableVO']['svcTableNm'])
        page = get('/download/standard.json?' + urlencode(query, doseq=True))
        if not isinstance(page, list) or len(page) != min(5000, count - start):
            raise ValueError('Incomplete route export')
        yield from page

def parse(row):
    """Return published endpoints only. Do not infer the path between them."""
    route = ' '.join((row.get('RTE_NM') or '').split())
    province = (row.get('CTPV_NM') or '').strip()
    district = (row.get('SGG_NM') or '').strip()
    if not province or province.startswith('서울') or not district or not route or len(route) > 60:
        return
    if any(c in route for c in '<>\u00b7\u2013\u2014') or any(
            tag in route for tag in ('공사중', '예정', '미개통', '폐지', '미정')):
        return
    try:
        day = date.fromisoformat(row['CRTR_YMD'])
        points = [round(float(row[f'ROAD_{point}_POINT_{axis}']) * 1e6)
                  for point in ('ST', 'ED') for axis in ('LAT', 'LON')]
        length = round(float(row['TOTAL_LENGTH']) * 1000)
    except (KeyError, TypeError, ValueError, OverflowError):
        return
    if day.year < 2023 or not 250 <= length <= 100000:
        return
    for lat, lon in (points[:2], points[2:]):
        if not 33020000 <= lat <= 38680000 or not 124480000 <= lon <= 131970000:
            return
    if points[:2] == points[2:]:
        return
    kind = row.get('BIKE_ROAD_TYPE') or ''
    if kind not in ('', '자전거전용도로', '자전거보행자겸용도로', '자전거우선도로', '자전거전용차로'):
        return
    return [province, district, route, *points, length, kind, day.isoformat()]


def write(records, target):
    candidates = [item for row in records if (item := parse(row))]
    if not 1000 <= len(candidates) <= 25000:
        raise ValueError('Recheck the coverage and origin of route coordinates')
    result = dict(source=KEY, title=TITLE, license=LICENSE, version=1,
                  fields=['province', 'district', 'name', 'startLatE6', 'startLonE6',
                          'endLatE6', 'endLonE6', 'lengthMetres', 'type', 'day'],
                  rows=sorted(candidates))
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes((json.dumps(result, ensure_ascii=False, separators=(',', ':')) + '\n').encode())
    print(len(candidates), 'candidate routes')


if __name__ == '__main__':
    write(routes(), Path(__file__).resolve().parents[2] / 'data/amenities/cycle-endpoints.json')
