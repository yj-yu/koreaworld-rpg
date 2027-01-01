#!/usr/bin/env python3
"""Litter bins on the streets of Seoul -> public/data/seoul-street-bins.json

Sources (Seoul Open Data Plaza, KOGL type 1, no key needed; saved in raw/seoul/bins, git-ignored):
  OA-15069  서울시 가로휴지통 설치정보, November 2025: 6,851 bins with an address, a note and the kind of place, without coordinates
  OA-15067  서울시 버스정류소 위치정보: stop number and coordinates
  OA-16094, OA-16095  licensed restaurants and cafes: used only to learn where an address is (median of its rows). No name is kept.
Usage (needs openpyxl and pyproj):
  python3 scripts/build-seoul-street-bins.py --fetch    download, then build
  python3 scripts/build-seoul-street-bins.py            build from what is there

How a bin finds its place: by the number of its bus stop, else by its address, a neighbour in the same street (up to 60 m) or its
lot. From there it goes to the kerb of the nearest street on that side, so along the street it can be some 20 m off: an estimate.
Bins without a usable address are left out rather than guessed. A general and a recycling bin at one place are one pair, which is
what the model shows. Boxes for cigarette ends are left out, there is no model of them.
Output: tiles of 500 m, each a flat list x, z (0.1 m from the tile's corner), yaw (degrees, the openings face the walkers).
"""
import csv, json, math, os, re, statistics, struct, subprocess, sys
from collections import Counter, defaultdict

RAW, OUT = 'raw/seoul/bins', 'public/data/seoul-street-bins.json'
O = dict(lat=37.5665, lon=126.978, kx=88237.38064104556, kz=110950)  # game origin
FILES = {'OA-15069': 'bins.xlsx', 'OA-15067': 'stops.csv', 'OA-16094': 'restaurants.csv', 'OA-16095': 'cafes.csv'}
to_game = lambda lon, lat: ((lon - O['lon']) * O['kx'], -(lat - O['lat']) * O['kz'])
near = lambda a, b: math.hypot(a[0] - b[0], a[1] - b[1])


def fetch():
    os.makedirs(RAW, exist_ok=True)
    for key, name in FILES.items():
        if key == 'OA-15069':
            url, body = 'https://datafile.seoul.go.kr/bigfile/iot/inf/nio_download.do?&useCache=false', f'infId={key}&seqNo=&seq=6&infSeq=1'
        else:
            url, body = 'https://datafile.seoul.go.kr/bigfile/iot/sheet/csv/download.do', f'srvType=S&infId={key}&serviceKind=1&pageNo=1&ssUserId=SAMPLE_VIEW&strWhere=&strOrderby=&filterCol=필터선택&txtFilter='
        subprocess.run(['curl', '-fsS', '-m', '900', '-X', 'POST', url, '-d', body, '-o', f'{RAW}/{name}'], check=True)


def addresses():
    """Where a street address (gu, street, number, sub number) and a lot (gu, dong, number) lie, in game metres."""
    import pyproj
    turn = pyproj.Transformer.from_crs(5174, 4326, always_xy=True)
    street, lot = re.compile(r'([가-힣]+구) (.*?(?:로|길))\s*(?:지하\s*)?(\d+)(?:-(\d+))?'), re.compile(r'([가-힣]+구) ([가-힣0-9]+(?:동|가)) (?:산)?(\d+(?:-\d+)?)')
    A, L = defaultdict(list), defaultdict(list)
    for name in ('restaurants.csv', 'cafes.csv'):
        rows = csv.reader(open(f'{RAW}/{name}', encoding='euc-kr', errors='ignore'))
        head = next(rows)
        ia, il, ix, iy = (head.index(k) for k in ('도로명주소', '지번주소', '좌표정보(X)', '좌표정보(Y)'))
        for r in rows:
            try:
                p = float(r[ix]), float(r[iy])
            except (ValueError, IndexError):
                continue
            if m := street.search(r[ia]):
                A[m[1], m[2].replace(' ', ''), int(m[3]), int(m[4] or 0)].append(p)
            if m := lot.search(r[il]):
                L[m.groups()].append(p)
    middle = lambda D: {k: to_game(*turn.transform(statistics.median(p[0] for p in v), statistics.median(p[1] for p in v))) for k, v in D.items()}
    return middle(A), middle(L)


def places():
    import openpyxl
    A, L = addresses()
    streets, stops = defaultdict(list), {}
    for (gu, street, n, _), p in A.items():
        streets[gu, street].append((n, p))
    rows = csv.reader(open(f'{RAW}/stops.csv', encoding='euc-kr', errors='ignore'))
    next(rows)
    for r in rows:
        stops[r[0]] = to_game(float(r[3]), float(r[4]))
    address = re.compile(r'([가-힣A-Za-z0-9.]*(?:로|길)(?:\s*\d+[가-힣]?길)?)\s*(?:지하\s*)?(\d+)(?:-(\d+))?(?!길)')
    how, out = Counter(), []
    for r in list(openpyxl.load_workbook(f'{RAW}/bins.xlsx', data_only=True).worksheets[0].iter_rows(values_only=True))[5:]:
        if not r[0]:
            continue
        _, gu, where, note, _, kind = (str(x or '').strip() for x in r[:6])
        if '꽁초 수거함' in kind:
            how['cigarettes'] += 1
            continue
        p, by, both = None, 'left out', f'{where} {note}'
        stop = next((a + b for a, b in re.findall(r'(?<!\d)(\d\d)-?(\d{3})(?!\d)', both) if a + b in stops), None)
        m = address.search(where) or address.search(both) or address.search(note)
        if stop:
            p, by = stops[stop], 'stop'
        elif m:
            key, n, sub = (gu, m[1].replace(' ', '')), int(m[2]), int(m[3] or 0)
            p, by = A.get((*key, n, sub)), 'address'
            if not p:
                # numbers grow by one every 10 m, odd ones on the left
                row = sorted(streets.get(key, []), key=lambda e: abs(e[0] - n) + (0 if (e[0] - n) % 2 == 0 else 3))
                if row and abs(row[0][0] - n) <= 6:
                    p, by = row[0][1], 'neighbour'
                elif row:
                    lo, hi = max((e for e in row if e[0] < n), default=None), min((e for e in row if e[0] > n), default=None)
                    if lo and hi and hi[0] - lo[0] <= 50 and near(lo[1], hi[1]) <= 18 * (hi[0] - lo[0]):
                        t = (n - lo[0]) / (hi[0] - lo[0])
                        p, by = tuple(a + (b - a) * t for a, b in zip(lo[1], hi[1])), 'between'
        if not p and (m := re.search(r'([가-힣0-9]+(?:동|가)) ?(?:산)?(\d+(?:-\d+)?)', both)):
            p, by = L.get((gu, *m.groups())), 'lot'
        how[by if p else 'left out'] += 1
        if p:
            out.append((*p, by == 'stop'))
    return out, how


def roads():
    """Road pieces of the city's chunks by 50 m cell: (ax, az, bx, bz, half width)."""
    grid = defaultdict(list)
    for name in os.listdir('public/chunks'):
        if not re.fullmatch(r'c_-?\d+_-?\d+\.bin', name):
            continue
        b = open(f'public/chunks/{name}', 'rb').read()
        tx, tz, nb, nr = struct.unpack_from('<hhHH', b, 6)
        o, ox, oz = 20, tx * 500 + 250, tz * 500 + 250
        for i in range(nb + nr):
            _, flags, w0, w1, n = struct.unpack_from('<BBBBH', b, o)
            o += 6
            q = struct.unpack_from(f'<{n * 2}h', b, o)
            o += n * 4
            if i < nb:
                continue
            half = (w0 | w1 << 8) * .05
            P = [(ox + q[j] / 10, oz + q[j + 1] / 10) for j in range(0, n * 2, 2)]
            for a, c in zip(P, P[1:]):
                if a == c:
                    continue
                for cx in range(int(min(a[0], c[0]) // 50), int(max(a[0], c[0]) // 50) + 1):
                    for cz in range(int(min(a[1], c[1]) // 50), int(max(a[1], c[1]) // 50) + 1):
                        grid[cx, cz].append((*a, *c, half))
    return grid


def to_kerb(p, stop, grid):
    """The spot at the kerb on p's side of its street, clear of every other street, and the way to the walkers."""
    around = {s for i in range(-2, 3) for j in range(-2, 3) for s in grid.get((int(p[0] // 50) + i, int(p[1] // 50) + j), ())}
    foot = lambda s, q: max(0, min(1, ((q[0] - s[0]) * (s[2] - s[0]) + (q[1] - s[1]) * (s[3] - s[1])) / ((s[2] - s[0]) ** 2 + (s[3] - s[1]) ** 2)))
    at = lambda s, t: (s[0] + (s[2] - s[0]) * t, s[1] + (s[3] - s[1]) * t)
    gap = lambda s, q: near(at(s, foot(s, q)), q) - s[4]
    wide = [s for s in around if s[4] >= (4 if stop else 2.7)]
    for s in sorted(wide, key=lambda s: gap(s, p))[:40]:
        if gap(s, p) > (25 if stop else 45):
            break
        long = math.hypot(s[2] - s[0], s[3] - s[1])
        u = (s[2] - s[0]) / long, (s[3] - s[1]) / long
        side = 1 if (p[0] - s[0]) * -u[1] + (p[1] - s[1]) * u[0] > 0 else -1
        n, t0 = (-u[1] * side, u[0] * side), foot(s, p) * long
        for step in ([5, -5, 7, -7, 9, -9, 12, -12] if stop else [0, 3, -3, 6, -6, 9, -9, 13, -13, 18, -18]):
            c = at(s, (t0 + step) / long)
            q = c[0] + n[0] * (s[4] + .65), c[1] + n[1] * (s[4] + .65)
            if -2 < t0 + step < long + 2 and all(gap(o, q) > .55 for o in around):
                return q, math.atan2(n[0], n[1])
    return None


if __name__ == '__main__':
    if '--fetch' in sys.argv:
        fetch()
    found, how = places()
    grid, done, tiles = roads(), defaultdict(list), defaultdict(list)
    for x, z, stop in sorted(found):
        if not (r := to_kerb((x, z), stop, grid)):
            how['no kerb'] += 1
            continue
        (x, z), yaw = r
        cell = int(x // 4), int(z // 4)
        if any(near((x, z), q) < 4 for i in (-1, 0, 1) for j in (-1, 0, 1) for q in done[cell[0] + i, cell[1] + j]):
            how['pair'] += 1
            continue
        done[cell].append((x, z))
        tx, tz = int(x // 500), int(z // 500)
        tiles[f'{tx},{tz}'] += [round((x - tx * 500) * 10), round((z - tz * 500) * 10), round(math.degrees(yaw)) % 360]
    n = sum(len(v) for v in tiles.values()) // 3
    json.dump({'src': 'Seoul Open Data Plaza OA-15069, November 2025 (KOGL type 1); place along the street estimated', 'n': n, 'tiles': dict(sorted(tiles.items()))}, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(dict(how), n, 'places', os.path.getsize(OUT), 'bytes')
