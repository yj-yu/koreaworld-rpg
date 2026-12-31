"""Check the selected public-library rows against both published registers.

No workbook, addresses, staff records or contact information are persisted.
"""
import argparse
from collections import Counter, defaultdict
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
from urllib.parse import urlencode, urlsplit
from urllib.request import urlopen
from xml.etree import ElementTree
from zipfile import ZipFile
from portal_source import get, ROOT, TABLES

BASE = Path(__file__).resolve().parents[2]
MCST = 'https://www.mcst.go.kr/site/s_policy/dept/deptView.jsp?pDataCD=0417000000&pSeq=2208&pType=02'
EDITION = 'fe43d868943edd327b1244e00169837b0568d200218d291d9084517c9629ed24'
FILE = 'DEPTDATA_20261203092512088798.xlsx'


def workbook():
    page = get(MCST)
    match = re.search(r"file_download\('([^']+?xlsx)', '([^']+)', '(\d+)'\)", page)
    if not match or match[2] != FILE or match[3] != '0417000000' or '공공누리 1유형(출처표시)' not in page:
        raise ValueError('Review ministry archive and attribution')
    url = ('https://www.mcst.go.kr/servlets/eduport/front/upload/UplDownloadFile?pFileName='
           + match[1] + '&pRealName=' + FILE + '&pPath=' + match[3] + '&pFlag=')
    with urlopen(url, timeout=30) as response:
        data = response.read(4_000_001)
    if sha256(data).hexdigest() != EDITION:
        raise ValueError('Recheck the worksheet row references for the new edition')
    with ZipFile(BytesIO(data)) as source:
        strings = [''.join(t.text or '' for t in item.iterfind('.//{*}t'))
                   for item in ElementTree.fromstring(source.read('xl/sharedStrings.xml'))]
        with source.open('xl/worksheets/sheet2.xml') as file:
            for _, row in ElementTree.iterparse(file):
                if not row.tag.endswith('}row'):
                    continue
                values = {}
                for cell in row.findall('{*}c'):
                    key = re.sub(r'\d', '', cell.get('r'))
                    if key not in ('A','B','C','E','F','H','L','M'):
                        continue
                    text = cell.findtext('{*}v')
                    if text:
                        values[key] = strings[int(text)] if cell.get('t') == 's' else text
                if values.get('A', '').isdigit() and values.get('C', '').strip().endswith('군'):
                    yield int(row.get('r')), values
                row.clear()


def portal():
    source = TABLES['library']
    if not re.search(r'이용허락범위\s*제한 없음', get(source.terms)):
        raise ValueError('Check public library reuse terms')
    head = json.loads(get(f'{ROOT}/download/columList.json?pk={source.pk}&ext=JSON'))
    fields = ['LBRRY_NM','CTPRVN_NM','SIGNGU_NM','LBRRY_SE','RDNMADR','LATITUDE','LONGITUDE',
              'REFERENCE_DATE','SEAT_CO','BOOK_CO','HOMEPAGE_URL']
    count = int(head['totalCount'])
    if not 3000 < count < 10000 or head['fileName'] != source.title:
        raise ValueError('Review public library columns or coverage')
    query = dict(publicDataPk=source.pk, colNmList=fields, totalCount=count,
                 svcTableNm=head['tableVO']['svcTableNm'], perPage=10000, page=1)
    data = json.loads(get(ROOT + '/download/standard.json?' + urlencode(query, doseq=True)))
    if len(data) != count:
        raise ValueError('Partial library export')
    return data


def province(s):
    return {'전라남도':'전남', '전라북도':'전북', '충청남도':'충남', '충청북도':'충북',
            '경상북도':'경북', '경상남도':'경남'}.get(s, s[:2])


def identity(region, district, address):
    parts = (address or '').split()
    if len(parts) < 3 or not district.endswith('군') or parts[1] != district or province(parts[0]) != region:
        return None
    road = re.match(r'^((?:[가-힣]+[읍면] )?[가-힣0-9. ]{1,24}(?:로|길))\s*(\d+(?:-\d+)?)(?=\s|,|\(|$)',
                    ' '.join(parts[2:]))
    return (region, district, road[1].replace(' ', ''), road[2]) if road else None


def homepage(value):
    text = (value or '').lower().strip()
    parts = urlsplit(text if '://' in text else 'https://' + text)
    return (parts.hostname or '').removeprefix('www.') + parts.path.rstrip('/')


def verify(data):
    records = dict(workbook())
    keys = {i:identity(province(row['B']), row['C'].strip(), row.get('F')) for i,row in records.items()}
    counts = Counter(keys.values())
    register = defaultdict(list)
    for row in portal():
        key = identity(province(row['CTPRVN_NM'] or ''), row['SIGNGU_NM'] or '', row.get('RDNMADR'))
        if key:
            register[key].append(row)
    pins = {}
    for file in (BASE / 'public/data/library-local').glob('*.json'):
        for name, district, x, z, stamp, seats, books in json.loads(file.read_bytes())['rows']:
            pins[x,z] = name, district, stamp, seats, books
    if data['edition'] != '2026-01-01':
        raise ValueError('Review edition date')
    for category in ['aliases','holdings']:
        for item in data[category]:
            line, region, district, name = item[:4]
            key = keys[line]
            venue = records[line]
            if not key or key[:2] != (province(region), district) or counts[key] != 1 or len(register[key]) != 1:
                raise ValueError(('Ambiguous address', line))
            row = register[key][0]
            site = homepage(venue.get('H'))
            if (row['LBRRY_SE'] != '공공도서관' or venue['E'].strip() != name
                    or not site or site != homepage(row['HOMEPAGE_URL'])):
                raise ValueError(('Verify name or site', line))
            pin = (round((float(row['LONGITUDE']) - 126.978) * 88237.38064104556),
                   round((37.5665 - float(row['LATITUDE'])) * 110950))
            if list(pin) != item[-2:]:
                raise ValueError(('Coordinate changed', line))
            title = row['LBRRY_NM'].strip()
            stamp = row['REFERENCE_DATE']
            if category == 'aliases':
                target = (title, district, stamp, int(row['SEAT_CO'] or 0), int(row['BOOK_CO'] or 0))
                if title != item[4] or pins.get(pin) != target:
                    raise ValueError(('Existing inventory changed', line))
            elif (pin in pins or ''.join(name.split()) != ''.join(title.split()) or stamp >= '2025-01-01'
                  or [stamp, int(venue['L']), int(venue['M'])] != item[4:7]):
                raise ValueError(('Verify library inventory and map date separately', line))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', required=True, action='store_true')
    parser.parse_args()
    verify(json.loads((BASE / 'data/places/library-yearbook.json').read_bytes()))
    print('Verified county library names and holdings against both registers')
