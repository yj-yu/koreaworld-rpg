"""Bake the regional planner from the public station, route and timetable files.

Run python scripts/build-regional-transit.py --source raw/regional-transit [--check].
Required originals and the scope of the estimates are in docs/REGIONAL-TRANSIT.md.
The importer is offline. Only public geography and aggregate times are published.
"""
from __future__ import annotations

import argparse
import csv
import json
import math
import re
import xml.etree.ElementTree as ET
import zipfile
from collections import defaultdict
from pathlib import Path
from statistics import median

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/data/regional-transit.json'
BUS = ROOT / 'data/transit/regional-bus.json'

# KRIC line codes, planner IDs, display labels, colours. The last three continue
# existing Seoul services and reference the same station IDs at the boundary.
RAIL = {
    'S2601': ('부산1', '부산 1호선', '#f06a00'),
    'S2602': ('부산2', '부산 2호선', '#81bf48'),
    'S2603': ('부산3', '부산 3호선', '#bb8c00'),
    'L2604': ('부산4', '부산 4호선', '#217dcb'),
    'L48B1': ('부산김해', '부산김해경전철', '#8652a1'),
    'I26K6': ('동해', '동해선', '#0054a6'),
    'S2701': ('대구1', '대구 1호선', '#d93f5c'),
    'S2702': ('대구2', '대구 2호선', '#00aa80'),
    'S2703': ('대구3', '대구 3호선', '#ffb100'),
    'I27K7': ('대경', '대경선', '#0054a6'),
    'S3001': ('대전1', '대전 1호선', '#007448'),
    'S2901': ('광주1', '광주 1호선', '#009088'),
    'S2801': ('인천1', '인천 1호선', '#7ca8d5'),
    'S2802': ('인천2', '인천 2호선', '#ed8b00'),
    'I1101': ('1', '1호선', '#0052A4'),
    'S1107': ('7', '7호선', '#747F00'),
    'I28A1': ('공항', '공항철도', '#0090D2'),
}
REGIONS = {'부산': 'busan', '대구': 'daegu', '대전': 'daejeon', '광주': 'gwangju',
           '인천': 'incheon', '울산': 'ulsan', '제주': 'jeju'}
BOUNDARY = {'I1101': ('1821', 'ov-010'), 'S1107': ('750', 'ov-010'), 'I28A1': ('A05', 'gimpo-airport')}
# Only known interchanges. The similarly named Bujeon, Dongnae and Jwacheon
# pairs on the Donghae line are separate stations. Coordinates alone can mislead.
TRANSFERS = {
    'busan': {'서면', '연산', '동래', '미남', '덕천', '수영', '사상', '대저', '벡스코', '교대', '거제'},
    'daegu': {'반월당', '명덕', '청라언덕', '대구역', '동대구역'},
    'incheon': {'인천시청', '부평구청', '석남', '부평', '주안', '계양', '검암'},
}


def xlsx(path, width):
    """Stream the first KRIC worksheet. Keep the original zero-padded IDs."""
    with zipfile.ZipFile(path) as book:
        strings = [''.join(node.itertext()) for node in ET.fromstring(book.read('xl/sharedStrings.xml'))]
        with book.open('xl/worksheets/sheet1.xml') as sheet:
            for _, row in ET.iterparse(sheet, events=('end',)):
                if not row.tag.endswith('}row'):
                    continue
                cells = [''] * width
                for cell in row.iterfind('{*}c'):
                    col = ord(cell.get('r')[0]) - ord('A')
                    if col >= width:
                        continue
                    value = cell.findtext('{*}v') or ''
                    cells[col] = (strings[int(value)] if cell.get('t') == 's' else value).strip()
                row.clear()
                if any(cells):
                    yield cells


def station_key(name):
    return re.sub(r'[^가-힣0-9A-Za-z]', '', name.split('(')[0]).removesuffix('역')


def short_name(name, line):
    name = name.split('(')[0].strip().replace('\u00b7', ',')
    if line in ('I26K6', 'I1101', 'I27K7') and name not in ('대구역', '동대구역'):
        return name.removesuffix('역')
    return name


def distance(a, b):
    return math.hypot((a['lat'] - b['lat']) * 111000, (a['lon'] - b['lon']) * 90000)


def route_rows(stations, lines):
    # Use the route sheet, not lexical station order. Wondong (8015), for
    # example, runs between Allak (8006) and Jaesong (8007).
    by_id, order = {}, defaultdict(list)
    for code, name, k, *rest in stations:
        if k not in RAIL:
            continue
        key = (k, code.lstrip('0'))
        row = (short_name(name, k), float(rest[6]), float(rest[7]))
        if key in by_id and by_id[key] != row and not (k == 'S1107' and code == '0736'):
            raise ValueError(f'{k}: conflicting station {code}')
        by_id[key] = row
    for k, _, _, _, seq in lines:
        if k in RAIL:
            order[k].extend(token.strip().split('-')[0].lstrip('0') for token in seq.strip('"').split(','))
    # The Incheon 1 route sheet predates the Geomdan extension. The station
    # sheet, timetable and Incheon Transit all include I107 through I109.
    if order['S2801'][0] == '3110':
        order['S2801'][:0] = ['3107', '3108', '3109']
    for k, (start, _) in BOUNDARY.items():
        order[k] = order[k][order[k].index(start):]
    # The station sheet lists Sosa by its Seohae interchange ID.
    if ('I1101', '1814') not in by_id:
        by_id['I1101', '1814'] = by_id['I1101', '4804']
    for k in RAIL:
        if len(order[k]) < 2 or len(set(order[k])) != len(order[k]):
            raise ValueError(f'{k}: incomplete route or duplicate station')
        yield k, [(code, *by_id[k, code]) for code in order[k]]


def build_rail(data, stations, lines):
    interchanges, names = {}, {}
    for k, seq in route_rows(stations, lines):
        line, title, color = RAIL[k]
        city = {'동해': '부산', '대경': '대구'}.get(line, '인천' if k in BOUNDARY else line[:2])
        region = REGIONS[city]
        names[k] = [station_key(s[1]) for s in seq]
        ids = []
        for code, name, lat, lon in seq:
            if k in BOUNDARY and code == BOUNDARY[k][0]:
                ids.append(BOUNDARY[k][1])
                continue
            gu = city
            if k == 'I26K6' and int(code) >= 8018:
                gu = '울산'
            elif (k == 'I1101' and name in {'역곡', '소사', '부천', '중동', '송내'}) or (k == 'S1107' and int(code) <= 3758):
                gu = '부천'
            elif k == 'S2602' and int(code) >= 239:
                gu = '양산'
            elif k == 'L48B1' and int(code) >= 10:
                gu = '김해'
            elif (k == 'S2701' and int(code) >= 148) or (k == 'S2702' and int(code) >= 242) or (k == 'I27K7' and code == '7008'):
                gu = '경산'
            elif k == 'I27K7' and int(code) <= 7004:
                gu = '구미' if int(code) <= 7002 else '칠곡'
            station = dict(id=f'kr-{k.lower()}-{code}', name=name, gu=gu, region=region,
                           lat=round(lat, 6), lon=round(lon, 6), lines=[line], est=0)
            if k == 'I26K6' and code == '8005':
                # The source point overlaps Busan 4, in a different neighbourhood.
                station.update(lat=35.1976, lon=129.09, est=1, source='Wikidata Q1234185')
            if name in TRANSFERS.get(region, ()) and (k, code) != ('I26K6', '8005'):
                other = interchanges.setdefault((region, name), station)
                if other is not station:
                    if distance(station, other) > 500:
                        raise ValueError(f'{line}: unexpected transfer distance at {name}')
                    other['lines'].append(line)
                    ids.append(other['id'])
                    continue
            ids.append(station['id'])
            data['stations'].append(station)
        data['lines'][line] = dict(id=line, name=title, color=color, region=region, mode='metro', code=k)
        data['links'][line] = list(zip(ids, ids[1:]))
    return names


# The operating sheet uses some shorter names than the station sheet.
ALIASES = {
    '국제금융부산은행': '국제금융센터부산은행', '청라언덕3': '청라언덕', '명덕3': '명덕',
    '거제해': '거제해맞이', '부교대': '교대', '부산원': '부산원동', '신해운': '신해운대',
    '오시리': '오시리아', '금남4가': '금남로4가', '금남5가': '금남로5가',
    '양동': '양동시장', '컨벤션': '김대중컨벤션센터', '학동증심사': '학동증심사입구',
    '센럴파크': '센트럴파크',
}


def clock(s):
    """Seconds since service day start at 00:00, rolling the early hours forward."""
    s = s.strip()
    if re.fullmatch(r'\d+(\.\d+)?', s) and float(s) < 1.125:
        seconds = round(float(s) * 86400)
    elif re.fullmatch(r'\d{1,2}:[0-5]\d(:[0-5]\d)?', s):
        seconds = sum(x * int(y) for x, y in zip((3600, 60, 1), s.split(':')))
    else:
        return None
    if seconds < 10800:
        seconds += 86400
    return seconds if seconds < 97200 else None


def parse_trips(rows):
    """KRIC uses both one row per station and one packed row per train."""
    trips = defaultdict(list)
    for number, k, _, origin, end, service, day, seq, arrivals, departures in rows:
        if k == 'I4101':
            k = 'I27K7'  # Daegyeong trains are filed under the Gyeongbu line.
            if origin not in {'동대구', '경산', '대구', '구미', '왜관'}:
                continue
        if k not in RAIL or k == 'S2802' or service != '일반' or day == '명절':
            continue
        if '+' in seq or ',' in seq:
            stops = dict(re.findall(r'(\d+)-([^+,]+)', seq))
            values = [dict(re.findall(r'(\d+)[-+](\d+:\d\d(?::\d\d)?)', times))
                      for times in (arrivals, departures)]
            trip = []
            for i, (idx, name) in enumerate(stops.items()):
                arr, dep = (clock(times.get(idx, '')) for times in values)
                sec = arr if i == len(stops) - 1 and arr is not None else dep
                trip.append((name, sec))
            yield k, day, trip
        else:
            trips[k, day, number, origin, end].append((seq, clock(departures or arrivals)))
    for (k, day, *_), trip in trips.items():
        yield k, day, trip


def frequency(groups):
    # Keep directions and stops separate. Combining them halves the headway.
    normal, peak = [], []
    for calls in groups.values():
        calls = sorted(calls)
        for a, b in zip(calls, calls[1:]):
            if 60 <= b - a <= 3 * 3600:
                rush = 7.5 <= a / 3600 < 9 or 18 <= a / 3600 < 20
                (peak if rush else normal).append((b - a) / 60)
    times = [t for calls in groups.values() for t in calls]
    if not normal:
        raise ValueError('Insufficient departure times')
    return [min(times) // 60, max(times) // 60, round(median(normal), 1), round(median(peak or normal), 1)]


def build_times(data, names, rows):
    runs = {k: [[] for _ in seq[1:]] for k, seq in names.items()}
    calls = defaultdict(lambda: defaultdict(set))
    for k, day, trip in parse_trips(rows):
        route = names[k]
        stops = []
        for name, sec in trip:
            key = station_key(name)
            key = ALIASES.get(key, key)
            if key in route:
                stops.append((route.index(key), sec))
        for (i, a), (j, b) in zip(stops, stops[1:]):
            if abs(i - j) != 1 or a is None:
                continue
            calls[k, day][i, j].add(a)
            if b is not None and 30 <= b - a <= 1800:
                runs[k][min(i, j)].append(b - a)
    for k, (line, *_) in RAIL.items():
        if k == 'S2802':
            # The KRIC operating sheet has free text for Incheon 2. Use the
            # operator's published running times and representative intervals.
            travel = [90, 127, 103, 76, 72, 116, 75, 120, 67, 136, 96, 83, 72,
                      89, 119, 109, 75, 98, 76, 64, 77, 67, 77, 131, 120, 126]
            # Distribute the remaining time in the published 53.8 minute run
            # as estimated dwell at the 25 intermediate stops.
            dwell = round((53.8 * 60 - sum(travel)) / (len(travel) - 1))
            data['seconds'][line] = [t + dwell for t in travel[:-1]] + travel[-1:]
            hours = [[330, 1503, 6.2, 3], [330, 1503, 5.5, 5.5], [330, 1503, 5.5, 5.5]]
        else:
            data['seconds'][line] = [round(median(v)) if v else 0 for v in runs[k]]
            days = {day: frequency(group) for (code, day), group in calls.items() if code == k}
            if len(days) == 1:
                if '평일+토요일+공휴일' not in days:
                    raise ValueError(f'{k}: incomplete timetable')
                hours = [days['평일+토요일+공휴일']] * 3
            else:
                holiday = next(days[d] for d in ['휴일', '일요일', '공휴일', '토요일+공휴일'] if d in days)
                hours = [days['평일'], days.get('토요일', days.get('토요일+공휴일', holiday)), holiday]
        data['lines'][line]['hours'] = hours


def bus_times(points, ids, anchors):
    """Split time between public timing points by chord length, conserving seconds."""
    sections = [0] * (len(ids) - 1)
    if not anchors:
        return sections
    if anchors[0] != [0, 0] or anchors[-1][0] != len(ids) - 1:
        raise ValueError('Missing terminal timing point')
    for (a, t), (b, u) in zip(anchors, anchors[1:]):
        if not (a < b and t < u):
            raise ValueError('Invalid timing point order')
        lengths = [distance(points[ids[i]], points[ids[i + 1]]) for i in range(a, b)]
        total = sum(lengths)
        end = walked = 0
        for i, length in enumerate(lengths, a):
            walked += length
            next_end = round((u - t) * 60 * walked / total)
            sections[i] = next_end - end
            end = next_end
    if min(sections) <= 0:
        raise ValueError('Overlapping stop coordinates')
    return sections


def build_bus(data, stops, source):
    wanted = {i for route in source['routes'] for i in route['stops']}
    points = {}
    for row in stops:
        if row[0] not in wanted:
            continue
        code, name, lat, lon = row[:4]
        if code in points:
            raise ValueError(f'Duplicate TAGO code {code}')
        city = {'USB': '울산', 'JEB': '제주'}[code[:3]]
        # Short neutral labels for the two factory stops.
        if code in ('USB195030623', 'USB195030624'):
            name = '자동차공장 정문'
        elif code in ('USB195030615', 'USB195030616'):
            name = '출고 사무소앞'
        name = re.sub('[\u00b7\u2013\u2014]', ',', name)
        points[code] = dict(id=code, name=name, gu=city, region=REGIONS[city], lat=round(float(lat), 6),
                            lon=round(float(lon), 6), lines=[], est=0)
    if set(points) != wanted:
        raise ValueError(f'TAGO stop IDs not found: {sorted(wanted - set(points))}')
    for route in source['routes']:
        ids = route['stops']
        city = points[ids[0]]['gu']
        region = REGIONS[city]
        line = f"{region}-{route['id']}"
        if len(set(ids)) != len(ids) or len(ids) < 2 or line in data['lines']:
            raise ValueError(f'{line}: duplicate route or ambiguous stop sequence')
        hours = route['hours']
        if len(hours) not in (1, 3) or not all(0 < a < b < 1620 and c > 0 and d > 0 for a, b, c, d in hours):
            raise ValueError(f'{line}: inconsistent day types')
        data['lines'][line] = dict(id=line, name=f"{city} {route['number']}", region=region, mode='bus',
                                   color='#c84433' if city == '제주' else '#006ba1', code=str(route['id']),
                                   hours=hours * 3 if len(hours) == 1 else hours, towards=ids[-1],
                                   estimatedSeconds=True, stops=ids)
        data['links'][line] = data['oneWay'][line] = list(zip(ids, ids[1:]))
        data['seconds'][line] = bus_times(points, ids, route.get('timepoints'))
        for code in ids:
            if not points[code]['lines']:
                data['stations'].append(points[code])
            points[code]['lines'].append(line)
    by_id = {s['id']: s for s in data['stations']}

    def patterns(stop):
        return [data['lines'][line] for line in stop['lines']]

    # Keep explicit IDs. A common name alone does not establish a transfer.
    for a, b in source['oppositeStops']:
        x, y = points[a], points[b]
        names = {re.sub(r'\[[동서남북]\]$', '', p['name']) for p in (x, y)}
        opposing = any(i['name'] == j['name'] and i['towards'] != j['towards']
                       for i in patterns(x) for j in patterns(y))
        if (len(names) != 1 or distance(x, y) > 100 or x['region'] != y['region']
                or not opposing or set(x['lines']).intersection(y['lines'])):
            raise ValueError(f'Check opposite platforms: {a}, {b}')
    seen = set()
    for a, b in source['walks'] + source['oppositeStops']:
        key = frozenset((a, b))
        if a == b or key in seen or distance(by_id[a], by_id[b]) > 700:
            raise ValueError(f'Check walking transfer: {a}, {b}')
        seen.add(key)
        data['walks'].append([a, b])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, default=ROOT / 'raw/regional-transit')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    src = args.source
    data = dict(version=1, source='KRIC 20260630, Incheon Transit, TAGO 20261109, Ulsan ITS, Jeju BIS, Wikidata',
                license='Public data portal, unrestricted. Wikidata CC0. See docs/REGIONAL-TRANSIT.md',
                lines={}, stations=[], links={}, seconds={}, oneWay={}, walks=[])
    names = build_rail(data, xlsx(src / 'kric.xlsx', 11), xlsx(src / 'lines.xlsx', 5))
    build_times(data, names, xlsx(src / 'trains.xlsx', 10))
    with (src / 'stops.csv').open(encoding='cp949', newline='') as f:
        build_bus(data, csv.reader(f), json.loads(BUS.read_text(encoding='utf-8')))
    output = (json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n').encode('utf-8')
    if args.check:
        if OUT.read_bytes() != output:
            raise SystemExit('Stale regional-transit.json. Rebuild against the same source files.')
    else:
        OUT.write_bytes(output)
    print(f"{len(data['stations'])} stops, {len(data['lines'])} services, {len(output)} bytes")


if __name__ == '__main__':
    main()
