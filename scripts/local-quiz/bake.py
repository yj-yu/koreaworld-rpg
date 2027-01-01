"""Join portal rows to the reviewed bilingual outings, then rank new locations."""
import argparse
from collections import defaultdict
from datetime import date
import gzip
import json
from pathlib import Path
import re
import sys

from facts import FIELDS, RENDER, reference

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / 'raw/civic'
PUBLIC = ROOT / 'public/journey'
DATA = ROOT / 'data/journey'
QUIZ = PUBLIC / 'local-quiz'
EXTRA = QUIZ / 'extra'
AUDIT = DATA / 'local-quiz/extra/audit'


def read(path):
    return json.loads(path.read_text(encoding='utf8'))


def encode(rows):
    return '[\n' + ',\n'.join(json.dumps(row, ensure_ascii=False, separators=(',', ':')) for row in rows) + '\n]\n'


def district(address):
    region, town, *_ = address.split()
    province = region.replace('경상', '경').replace('충청', '충').replace('전라', '전')[:2]
    return province + ' ' + town


def normalized(name):
    return re.sub(r'[\W_]', '', name.lower())


def candidates():
    groups = defaultdict(dict)
    conflicts = set()
    for source, (kind, field) in FIELDS.items():
        for r in read(CACHE / (source + '.json')):
            try:
                address = r.get('RDNMADR') or r.get('LNMADR')
                city = district(address or '')
                year = date.fromisoformat(r['REFERENCE_DATE']).year
                lat = round(float(r['LATITUDE']), 6)
                lon = round(float(r['LONGITUDE']), 6)
                ref = reference(source, r)
                name = re.sub(r'\([^)]*\)', '', r[field]).strip()
                name = ' '.join(name.split()).replace('마 한 관', '마한관')
                if name.endswith(('도서관', '교육문화관', '교육문화회관', '분관')):
                    name = re.sub(r'^[가-힣]+(?:교육청|교육지원청)\s*', '', name)
                if name == '근린공원' or '대통령' in name:
                    continue
                if kind == 'park' and not name.endswith('공원'):
                    continue
                result = RENDER[kind](r, year)
            except (TypeError, ValueError, AttributeError):
                continue
            if not result or not ref or not 33 < lat < 39 or not 124 < lon < 132:
                continue
            if not re.fullmatch('[가-힣 ]{3,24}', name) or re.search('폐관|미개방|공사중|예정|폐쇄|휴관|소공원$|임시', name):
                continue
            ko, en, evidence = result
            key = source, ref
            value = [city, kind, name, '', ko, en, source, ref], [source, ref, *evidence], lat, lon
            if key in groups[city] and value != groups[city][key]:
                conflicts.add((city, key))
            groups[city][key] = value
    for city, key in conflicts:
        del groups[city][key]
    return groups


def outing_names(code):
    refs = {x[0]: x[1:] for x in read(DATA / 'outings' / code)}
    names = {}
    for route, _, _, stops, _ in read(PUBLIC / 'regional-pass/outings' / code):
        for (ko, en, lat, lon), key in zip(stops, refs[route], strict=True):
            names[tuple(key)] = (ko, en, lat, lon)
    return names


def select(groups, path, labels):
    base = read(path)
    translations = outing_names(path.name)
    used = {tuple(r[-2:]) for r in base}
    result = []
    occupied = {normalized(r[2]) for r in base}
    for city in sorted({r[0] for r in base}):
        kinds = {r[1] for r in base if r[0] == city}
        selected = []
        pool = []
        for key, item in groups[city].items():
            row, _, lat, lon = item
            name = row[2]
            if key in used or normalized(name) in occupied:
                continue
            weight = dict(forest=9, museum=8, market=7, library=6, park=5, attraction=2)[row[1]]
            if key in translations:
                ko, en, la, lo = translations[key]
                if abs(lat-la)+abs(lon-lo)<0.00001 and normalized(ko)==normalized(name):
                    row[3] = en
                    weight += 4
            if not row[3]:
                row[3] = labels.get(name, '')
            if row[3]:
                weight += 2
            if city.split()[1][:-1] in name:
                weight -= 1
            pool.append((weight, item))
        while pool and len(selected)<3:
            def score(pair):
                weight, (r, _, _, _) = pair
                return (r[1] not in {s[0][1] for s in selected}, weight+3*(r[1] not in kinds), r[7])
            best = max(pool, key=score)
            pool.remove(best)
            row, _, lat, lon = best[1]
            if normalized(row[2]) in occupied or any(abs(lat-a)+abs(lon-b)<0.002 for _,_,a,b in selected):
                continue
            selected.append(best[1])
            occupied.add(normalized(row[2]))
            used.add(tuple(row[-2:]))
        if len(selected)<3:
            print('short', city, len(selected))
        result.extend(selected)
    return result



def checked_pack(groups, path, approved):
    base = read(path)
    towns = {r[0] for r in base}
    existing = {tuple(row[-2:]) for row in base}
    seen = {(r[0], normalized(name)) for r in base for name in r[2:4]}
    points = defaultdict(list)
    # Base packs may also contain heritage outside these six portal tables.
    # Use the coordinate guard where the same snapshot identifies a base place.
    for city, *_, source, ref in base:
        candidate = groups[city].get((source, ref))
        if candidate:
            points[city].append(candidate[2:])
    counts = defaultdict(int)
    result, evidence = [], []
    for city, _, ko, en, _, _, source, ref in approved:
        if city not in towns:
            raise ValueError(f'Unexpected district: {city}')
        key = (source, ref)
        original = groups[city].get(key)
        if not original or key in existing:
            raise ValueError(f'Check source ID for {city} {ko} {key}')
        row, audit, lat, lon = original
        if ko != row[2] or not en.strip() or re.search('[가-힣]', en):
            raise ValueError(f'Check name for {city} {ko} {row[2]} {en}')
        for name in (ko, en):
            alias = (city, normalized(name))
            if alias in seen:
                raise ValueError(f'Repeated name: {name}')
            seen.add(alias)
        if any(abs(lat-a)+abs(lon-b)<0.001 for a,b in points[city]):
            raise ValueError(f'Nearby duplicate: {city} {ko}')
        points[city].append((lat, lon))
        counts[city] += 1
        row[3] = en
        existing.add(key)
        evidence.append(audit)
        result.append(row)
    for city in towns:
        if counts[city] != 3:
            raise ValueError(f'Expected three places for {city}')
    if len(gzip.compress(encode(result).encode())) >= 16384:
        raise ValueError(f'Oversized pack: {path.name}')
    return result, evidence


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_mutually_exclusive_group()
    actions.add_argument('--fetch', action='store_true', help='Refresh raw portal snapshots')
    actions.add_argument('--suggest', action='store_true', help='Write a shortlist to raw/civic/preview.json for editorial review')
    actions.add_argument('--approved', type=Path, help='Bake an approved shortlist with reviewed English names')
    args = parser.parse_args()
    paths = sorted((QUIZ/'packs').glob('*.json'))
    if args.fetch:
        sys.path.insert(0, str(ROOT / 'scripts/tour-sources'))
        from civic import download
        CACHE.mkdir(exist_ok=True, parents=True)
        for source, (_, field) in FIELDS.items():
            rows = download(source, field)
            (CACHE / f'{source}.json').write_text(json.dumps(rows, ensure_ascii=False), encoding='utf8')
        return
    groups = candidates()
    if args.suggest:
        labels = read(ROOT / 'public/i18n/en.json')
        rows = [row for path in paths for row, *_ in select(groups, path, labels)]
        (CACHE/'preview.json').write_text(encode(rows), encoding='utf8')
        return
    approved = read(args.approved) if args.approved else []
    output = {}
    for path in paths:
        cities = {r[0] for r in read(path)}
        rows = [r for r in approved if r[0] in cities] if args.approved else read(EXTRA/path.name)
        pack, evidence = checked_pack(groups, path, rows)
        output[EXTRA/path.name] = pack
        output[AUDIT/path.name] = evidence
        print(path.name, len(pack), len(gzip.compress(encode(pack).encode())))
    keys = [(r[6], r[7]) for path, rows in output.items() if path.parent == EXTRA for r in rows]
    if len(set(keys)) != len(keys):
        raise ValueError('Repeated source IDs across provinces')
    if args.approved and len(approved) != len(keys):
        raise ValueError('Unexpected district in approved list')
    for path, rows in output.items():
        if args.approved:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(encode(rows).encode())
        elif rows != read(path):
            raise ValueError(f'Drift from portal evidence: {path.name}')


if __name__ == '__main__':
    main()
