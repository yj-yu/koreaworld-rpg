"""Build the Seoul bus file from three public releases, without an API key.

python scripts/import-seoul-bus.py --fetch
python scripts/import-seoul-bus.py --raw raw/seoul/bus-202611 --out public/data

서울 열린데이터광장 자료 세 건을 기존 대중교통 빌더 입력으로 바꾼다.
--fetch로 한 번 받으면 이후에는 같은 원본으로 오프라인에서 다시 만들 수 있다.
"""
import argparse
import csv
import hashlib
import json
from collections import defaultdict
from pathlib import Path
import re
import subprocess
import tempfile
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from xml.etree import ElementTree
from zipfile import ZipFile


# Seoul Open Data Plaza file download form (unrestricted use on all three).
# OA-15066 서울시 버스운행노선 정보, OA-1095 서울시 버스 노선 정보 조회,
# OA-12913 서울시 버스노선별 정류장별 시간대별 승하차 인원 정보
FILES = {
    'bus.xlsx': ('OA-15066', 1, 75, '6e995f2ff2e58642971be655d948476fcc678db27db6b356cd38198dec0f16ab'),
    'seq.xlsx': ('OA-1095', 2, 61, 'f69a815276cc8208138f53e28f5a6b6a1de86d7cf3c604eec8bdcb2478d4c039'),
    'hour.csv': ('OA-12913', 3, 116, '0b688a4ffcbdec60a1b95365c52771905e29ab73f41407da0941404e38c61e2e'),
}
SOURCE = '서울특별시 열린데이터광장 OA-15066, OA-1095 (2026-11-02), OA-12913 (2026-11 일평균). 이용허락범위 제한 없음'
TYPES = {'공항': 1, '마을': 2, '간선': 3, '지선': 4, '순환': 5, '광역': 6}


def acquire(raw, fetch):
    raw.mkdir(parents=True, exist_ok=True)
    for name, (code, section, seq, digest) in FILES.items():
        path = raw / name
        if fetch and not path.exists():
            form = urlencode(dict(infId=code, seqNo='', seq=seq, infSeq=section)).encode()
            req = Request('https://datafile.seoul.go.kr/bigfile/iot/inf/nio_download.do?&useCache=false', form)
            with urlopen(req, timeout=90) as resp:
                data = resp.read()
        else:
            data = path.read_bytes()
        if hashlib.sha256(data).hexdigest() != digest:
            raise ValueError(f'{code} file differs from the November 2026 release')
        if not path.exists():
            path.write_bytes(data)


def rows(path):
    """Read the first worksheet. Blank cells must not shift later columns."""
    ns = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
    with ZipFile(path) as z:
        strings = [''.join(s.itertext()) for s in ElementTree.fromstring(z.read('xl/sharedStrings.xml'))]
        with z.open('xl/worksheets/sheet1.xml') as sheet:
            for _, row in ElementTree.iterparse(sheet):
                if row.tag != ns + 'row':
                    continue
                fields = {}
                for cell in row.findall(ns + 'c'):
                    value = cell.findtext(ns + 'v') or ''
                    if cell.get('t') == 's':
                        value = strings[int(value)]
                    fields[cell.get('r').rstrip('0123456789')] = re.sub('[\u00b7\u2013\u2014]', ',', value.strip())
                if row.get('r') != '1':
                    yield fields
                row.clear()


def dump(path, obj):
    path.write_text(json.dumps(obj, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')


def convert(raw, dest):
    # Joint operators repeat a route. Neither vehicle counts nor company names
    # identify separate services in the published stop sequence.
    lines = {}
    for row in rows(raw / 'bus.xlsx'):
        number = row['B']
        if row['C'] in ('관광', '한강'):
            continue  # no stop sequence for tour buses, river ferries do not use roads
        night = not row['C'] and re.fullmatch(r'N\d{2}|심야A21', number)
        line = dict(busRouteNm=number, routeType=10 if night else TYPES[row['C']], term=int(row['G']),
                    firstBusTm=row['L'], lastBusTm=row['M'], stStationNm=row['D'],
                    edStationNm=row['E'], duration=int(row.get('I') or 0))
        if line != lines.setdefault(number, line):
            raise ValueError(f'Conflicting schedules for {number}')

    seq = defaultdict(list)
    numbers = {}
    for row in rows(raw / 'seq.xlsx'):
        if '(가상)' in row['F'] or row['B'].startswith('한강버스('):
            continue  # virtual motorway nodes are not passenger stops
        key = row['A']
        if not key.isdecimal() or numbers.setdefault(key, row['B']) != row['B']:
            raise ValueError(f'Invalid route ID {key}')
        seq[key].append(dict(seq=int(row['C']), station=row['D'], arsId=row['E'].zfill(5),
                             stationNm=row['F'], gpsX=float(row['G']), gpsY=float(row['H'])))
    routes = []
    (dest / 'bus-route').mkdir()
    for key in sorted(seq):
        routes.append(dict(busRouteId=key, **lines[numbers[key]]))
        dump(dest / 'bus-route' / (key + '.json'), seq[key])
    dump(dest / 'bus-routes.json', dict(routes=routes, source=SOURCE, fullSequence=True))

    # Aggregate by national stop ID. ARS codes recur outside Seoul, and some
    # night routes have more than one row for the same stop.
    totals = defaultdict(lambda: [0] * 48)
    with (raw / 'hour.csv').open(encoding='cp949', newline='') as source:
        table = csv.reader(source)
        header = next(table)
        if header[3] != '표준버스정류장ID' or header[6] != '00시승차총승객수' or header[53] != '23시하차총승객수':
            raise ValueError('Unexpected OA-12913 layout')
        for row in table:
            if row[0] != '202611':
                raise ValueError('Unexpected ridership month')
            counts = totals[row[3]]
            for i, n in enumerate(row[6:54]):
                counts[i] += int(n)
    entries = [dict(station=node, on=counts[::2], off=counts[1::2]) for node, counts in totals.items()]
    dump(dest / 'bus-hourly.json', dict(ym='202611', rows=entries))


def main():
    root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fetch', action='store_true', help='download missing source files')
    parser.add_argument('--raw', type=Path, default=root / 'raw/seoul/bus-202611')
    parser.add_argument('--out', type=Path, default=root / 'public/data')
    args = parser.parse_args()
    acquire(args.raw, args.fetch)
    with tempfile.TemporaryDirectory() as tmp:
        convert(args.raw, Path(tmp))
        subprocess.run(['node', root / 'scripts/build-seoul-transit-real.mjs',
                        '--in=' + tmp, '--out=' + str(args.out)], check=True)


if __name__ == '__main__':
    main()
