"""Normalize KORAIL's January 2026 grade crossing release without station labels."""
import argparse
import csv
from hashlib import sha256
import io
import json
from pathlib import Path

from tiles import ROOT

TABLE = ROOT / 'data' / 'roads' / 'korail-gates.json'
URL = 'https://www.data.go.kr/data/15167060/fileData.do'
HEADER = ['노선', '역구간(시점)', '역구간(종점)', '건널목 명칭', '위도', '경도']
DIGEST = '1619c710d0aca59e171781f4ecca249f8c4410d6eec98247549b983259434991'


def read_release(raw):
    if sha256(raw).hexdigest() != DIGEST:
        raise ValueError('Review the replacement KORAIL release, attribution and timestamp')
    items = csv.reader(io.StringIO(raw.decode('cp949')))
    if next(items) != HEADER:
        raise ValueError('Unexpected crossing fields')
    rows = []
    for line, _, _, name, latitude, longitude in items:
        y, x = float(latitude), float(longitude)
        if not 124 < x < 132 or not 33 < y < 39 or not line or not name:
            raise ValueError('Invalid crossing point')
        rows.append([line.strip(), name.strip(), x, y])
    if len(rows) != 537:
        raise ValueError('Incomplete KORAIL release')
    return {'source': URL, 'date': '2026-01-01', 'rows': sorted(rows)}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('csv', type=Path)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    source = read_release(args.csv.read_bytes())
    data = (json.dumps(source, ensure_ascii=False, separators=(',', ':')) + '\n').encode()
    if args.check:
        if TABLE.read_bytes() != data:
            raise ValueError('Crossing survey does not match the source')
    else:
        TABLE.write_bytes(data)
    print(len(source['rows']), 'grade crossing records')
