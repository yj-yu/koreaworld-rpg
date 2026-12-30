"""Build dated district facts. Never generate map targets or opening hours."""
import argparse
from collections import defaultdict
from gzip import compress
import json
from pathlib import Path
import re
from register import cells, download, STAMP

HERE = Path(__file__).resolve().parent
OUTPUT = HERE.parents[2] / 'public/journey/culture-spaces'
PAGES = dict(zip('경기 강원 충북 충남 경북 경남 전북 전남 제주 부산 대구 광주 대전 울산 세종 인천'.split(),
                 'gg gw cb cn gb gn jb jn jj bs dg gj dj us sj ic'.split()))
NAME = dict(zip('56789', 'DEDDJ'))
ROAD = dict(zip('56789', 'IFGEK'))
FACTS = {'5': ['X', 'Y', 'Z', 'AA'], '6': ['M', 'O', 'Q', 'S', 'U'],
         '7': ['U', 'V', 'W', 'X'], '8': ['V', 'W', 'X', 'AB'], '9': ['Q', 'U']}
COLUMNS = {key: {'A', 'B', 'C', NAME[key], ROAD[key], *FACTS[key]} for key in FACTS}


def province(value):
    names = {'충청북도': '충북', '충청남도': '충남', '전라북도': '전북', '전라남도': '전남',
             '경상북도': '경북', '경상남도': '경남'}
    return names.get(value, value[:2])


def measurement(sheet, key, text):
    # Areas imply presence only. Values of zero and missing entries mean unknown.
    if not re.fullmatch(r'\d+(?:\.\d+)?', text):
        return 0
    n = float(text)
    if not 0 < n <= 100000:
        return 0
    if sheet not in ('6', '9'):
        return 1
    limit = 10000 if sheet == '6' and key in ('M', 'O', 'Q') else 100
    return int(n) if n.is_integer() and n <= limit else 0


def generate(data):
    selected = json.loads((HERE / 'reviewed.json').read_bytes())
    if set(selected) != set(FACTS) or any(ids != sorted(set(ids)) for ids in selected.values()):
        raise ValueError('Review worksheet references')
    groups = defaultdict(list)
    names, roads = set(), set()
    for sheet, line, row in cells(data, selected, COLUMNS):
        region = province(row['B'].strip())
        area = ''.join(row.get('C', '').split())
        if region == '세종' and area in ('', '세종시', '세종특별자치시'):
            area = '세종시'
        name = ' '.join(row[NAME[sheet]].split())
        parts = row[ROAD[sheet]].strip().split()
        start = 1 if region == '세종' else 2
        road = re.match(r'^((?:[가-힣]+[읍면구] )?[가-힣0-9. ]{1,24}(?:로|길))\s*(\d+(?:-\d+)?)(?=\s|,|\(|$)',
                        ' '.join(parts[start:]))
        if not road or province(parts[0]) != region or start == 2 and parts[1] != area:
            raise ValueError(('Address mismatch', sheet, line))
        street = region, area, road[1].replace(' ', ''), road[2]
        key = name.replace(' ', '').lower()
        if not key or key in names or street in roads or not row['A'].isdigit() or region not in PAGES:
            raise ValueError(('Ambiguous facility', sheet, line))
        names.add(key)
        roads.add(street)
        facts = [measurement(sheet, col, row.get(col, '')) for col in FACTS[sheet]]
        if not any(facts):
            raise ValueError(('Missing positive measurements', sheet, line))
        groups[region].append([area, name, int(sheet), line, *facts])
    if set(groups) != set(PAGES) or len(names) != sum(map(len, selected.values())):
        raise ValueError('Missing facility records')
    for region, slug in PAGES.items():
        rows = sorted(groups[region], key=lambda row: (row[0], row[2], row[1]))
        page = dict(v=1, date=STAMP, region=region, rows=rows)
        raw = (json.dumps(page, ensure_ascii=False, separators=(',', ':')) + '\n').encode()
        if len(raw) > 5120 or len(compress(raw)) > 1536:
            raise ValueError('Recheck regional page budget')
        yield OUTPUT / (slug + '.json'), raw


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    mode = cli.add_mutually_exclusive_group(required=True)
    mode.add_argument('--download', action='store_true')
    mode.add_argument('--xlsx', type=Path)
    cli.add_argument('--check', action='store_true')
    args = cli.parse_args()
    pages = list(generate(download() if args.download else args.xlsx.read_bytes()))
    for path, raw in pages:
        if args.check:
            if path.read_bytes().replace(b'\r\n', b'\n') != raw:
                raise SystemExit('Refresh ' + path.name)
        else:
            path.write_bytes(raw)
    print('Checked', len(pages), 'MCST pages')
