"""광장 지형 보정 (영역 일반형, flatten_seoul_plaza_dem.py에서 파생)\n\n원본 설명: 서울광장 지형 보정 (한 번 실행하는 데이터 단계, 런타임 JS 0 B).

문제: 서울광장, 서울도서관 앞, 신청사 앞 DEM에 DSM 잔재 구덩이(최저 35.1 m, 주변 39.5 m)와
      광장 동쪽 5 m 절벽(x 60 ~ 70, 39 → 44 m)이 남아 잔디광장이 언덕과 웅덩이로 보였다.
      실제 서울광장은 평평한 타원 잔디와 판석 광장이다 (서울시 미디어허브 2025.04.28 재개장 기사, S-Map 눈 대조).
규칙 (결정적, 멱등):
  - 자유 꼭짓점 R: OSM 서울광장 보행 면, 도서관 둘레 보행 면, 신청사 동쪽 보행 면과 그 사이 틈을 4 m 넓힌 범위의 10 m 격자 꼭짓점.
  - 고정: 서울도서관, 서울특별시청 footprint 안 꼭짓점은 시청 히어로 바닥 높이(landmarkDemY city-hall)로 둔다.
  - R 밖 꼭짓점은 원래 값을 경계로 쓰고, R 안은 라플라스(조화) 보간으로 채운다 (내부 극값 없음 = 구덩이, 언덕 없음).
  - 높이는 저장 단위(0.1 m 정수)로 쓰고, 같은 꼭짓점의 타일 halo 복사본과 terrain_overview 일치 꼭짓점도 함께 바꾼다
    (scripts/smooth-stream-banks.mjs와 같은 방식).
사용: python3 scripts/gwanghwamun/flatten_plaza_dem.py <area> [--check]
  area 의 streets.json base_class Overture 면(건물 2 m 밖)을 자유 꼭짓점으로 라플라스 채움.
"""
import json, os, struct, sys, glob
import numpy as np
from shapely.geometry import Polygon, Point, box as sbox
from shapely.ops import unary_union

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DIR = os.path.join(ROOT, 'public', 'chunks')
CHECK = '--check' in sys.argv
CELL = 10
man = json.load(open(os.path.join(DIR, 'manifest.json')))
O = man['origin']
toX = lambda lon: (lon - O['lon']) * O['kx']
toZ = lambda lat: (O['lat'] - lat) * O['kz']
ws = json.load(open(os.path.join(ROOT, 'public/data/world-static.json')))


def ring(g):
    if g['t'] == 'multi': g = g['parts'][0]
    c = g['c']
    while isinstance(c[0][0], list): c = c[0]
    return Polygon([(toX(lo), toZ(la)) for la, lo in c])


AREA = sys.argv[1]
SRC = json.load(open(os.path.join(ROOT, f'data/gwanghwamun/overture-{AREA}.json')))
LAY = json.load(open(os.path.join(ROOT, 'data/gwanghwamun/streets.json')))[AREA]
free = [ring(e['g']) for e in SRC['land_use'] if e['class'] in LAY['base_class'] and e['g']['t'] in ('poly', 'multi')]
assert free, AREA
blds = unary_union([ring(e['g']).buffer(0) for e in SRC['buildings'] if e['g']['t'] in ('poly', 'multi') and e.get('name') not in LAY.get('underground', [])])
R = unary_union(free).difference(blds.buffer(2)).buffer(0)
if 'center' in LAY: R = R.intersection(Point(*LAY['center']).buffer(LAY.get('r', 150))).buffer(0)   # gen_streets 덱 범위와 같게
PIN = Polygon()
# ── 타일 읽기 ──
tiles = []
for f in sorted(glob.glob(os.path.join(DIR, 'height_*.bin'))):
    b = bytearray(open(f, 'rb').read())
    tx, tz, cell, n, halo = struct.unpack_from('<hhHHH', b, 6)
    x0, z0 = tx * 1000 - halo * cell, tz * 1000 - halo * cell
    if x0 > R.bounds[2] or z0 > R.bounds[3] or x0 + (n - 1) * cell < R.bounds[0] or z0 + (n - 1) * cell < R.bounds[1]: continue
    tiles.append({'f': f, 'b': b, 'n': n, 'x0': x0, 'z0': z0})
gx0 = int(np.floor(R.bounds[0] / CELL) - 3) * CELL; gz0 = int(np.floor(R.bounds[1] / CELL) - 3) * CELL
nx = int((R.bounds[2] - gx0) / CELL) + 5; nz = int((R.bounds[3] - gz0) / CELL) + 5
Hm = np.full((nz, nx), np.nan)
for t in tiles:
    n = t['n']
    for j in range(n):
        z = t['z0'] + j * CELL; gj = (z - gz0) // CELL
        if not (0 <= gj < nz): continue
        for i in range(n):
            x = t['x0'] + i * CELL; gi = (x - gx0) // CELL
            if 0 <= gi < nx and np.isnan(Hm[gj, gi]):
                Hm[gj, gi] = struct.unpack_from('<h', t['b'], 16 + (j * n + i) * 2)[0]
assert not np.isnan(Hm).any()
H0 = Hm.copy()
F = np.zeros((nz, nx), bool)
for gj in range(nz):
    for gi in range(nx):
        p = Point(gx0 + gi * CELL, gz0 + gj * CELL)
        if PIN.contains(p): Hm[gj, gi] = FLOOR
        elif R.contains(p): F[gj, gi] = True
# 가우스 자이델 라플라스 (수렴까지)
H = Hm.copy()
for it in range(4000):
    d = 0.0
    for gj, gi in zip(*np.nonzero(F)):
        v = (H[gj - 1, gi] + H[gj + 1, gi] + H[gj, gi - 1] + H[gj, gi + 1]) / 4
        d = max(d, abs(v - H[gj, gi])); H[gj, gi] = v
    if d < 1e-3: break
NEW = np.where(F, np.round(H), Hm).astype(np.int64)
changed = {(gj, gi): (int(H0[gj, gi]), int(NEW[gj, gi])) for gj in range(nz) for gi in range(nx) if abs(NEW[gj, gi] - H0[gj, gi]) > 1}   # 0.1 m 반올림 흔들림은 무시 (멱등)
print(f'[flatten-plaza-dem] free {int(F.sum())}, pinned {int((Hm != H0).sum() - 0)}, changed {len(changed)}, iters {it}, '
      f'max change {max([abs(a - b) for a, b in changed.values()] or [0]) / 10:.1f} m')
if CHECK:
    if changed: print('[flatten-plaza-dem] --check: not applied'); sys.exit(1)
    print('[flatten-plaza-dem] --check: clean'); sys.exit(0)
if not changed: print('[flatten-plaza-dem] no change'); sys.exit(0)
for t in tiles:
    n, dirty = t['n'], False
    for j in range(n):
        for i in range(n):
            gi = (t['x0'] + i * CELL - gx0) // CELL; gj = (t['z0'] + j * CELL - gz0) // CELL
            c = changed.get((gj, gi))
            if c: struct.pack_into('<h', t['b'], 16 + (j * n + i) * 2, c[1]); dirty = True
    if dirty: open(t['f'], 'wb').write(t['b'])
ovp = os.path.join(ROOT, 'public', man.get('terrain', {}).get('overview') or 'chunks/terrain_overview.bin')
ov = bytearray(open(ovp, 'rb').read())
ocell, = struct.unpack_from('<H', ov, 6); ox0, oz0 = struct.unpack_from('<ff', ov, 8); onx, onz = struct.unpack_from('<HH', ov, 16)
k = 0
for (gj, gi), (h0, h1) in changed.items():
    fi = (gx0 + gi * CELL - ox0) / ocell; fj = (gz0 + gj * CELL - oz0) / ocell
    if fi != int(fi) or fj != int(fj) or not (0 <= fi < onx and 0 <= fj < onz): continue
    o = 20 + (int(fj) * onx + int(fi)) * 2
    if struct.unpack_from('<h', ov, o)[0] != h0: continue
    struct.pack_into('<h', ov, o, h1); k += 1
if k: open(ovp, 'wb').write(ov)
print('[flatten-plaza-dem] overview vertices', k)
