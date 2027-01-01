"""Join MOF survey names to the already verified coordinate release."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import re
import runpy

ROOT = Path(__file__).resolve().parents[2]
SHORES = runpy.run_path(str(ROOT / 'scripts/import_fishing_shores.py'))
DATA = ROOT / 'data/sea'
SNAPSHOT = DATA / 'fishing-shores.json'


def labels(path, parser, field, expected):
    result, anchors = [], []
    with path.open(encoding='cp949', newline='') as source:
        for row in csv.DictReader(source):
            anchor = parser(row)
            if anchor is None:
                continue
            name = ' '.join(row[field].split())
            year = row['지방어항조사년도'] if field == '어항명' else '2022'
            if year not in ('2017', '2020', '2022') or not re.fullmatch(r'[가-힣0-9 ()]{1,40}', name):
                raise ValueError((name, year))
            anchors.append(anchor)
            result.append([name, int(year)])
    if anchors != expected:
        raise ValueError('Columns or coordinates changed. Review the fishing shore release first.')
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('local', type=Path)
    parser.add_argument('small', type=Path)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    raw = SNAPSHOT.read_bytes().replace(b'\r\n', b'\n')
    anchors = json.loads(raw)
    catalog = {
        'sha256': hashlib.sha256(raw).hexdigest(),
        '15147449': labels(args.local, SHORES['local'], '어항명', anchors['15147449']),
        '15148635': labels(args.small, SHORES['small'], '소규모항명칭', anchors['15148635']),
    }
    path = DATA / 'fishing-port-names.json'
    text = json.dumps(catalog, ensure_ascii=False, separators=(',', ':')) + '\n'
    if args.check:
        if path.read_text(encoding='utf-8') != text:
            raise ValueError('Stale fishing port names')
    else:
        path.write_bytes(text.encode('utf-8'))


if __name__ == '__main__':
    main()
