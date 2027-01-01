# Replace fragmented or missing 5+ storey buildings with their 도로명주소 전자지도 (TL_SPBD_BULD) footprints.
#
# Why (상도동, 2026-12-10): complexes built after the V-World survey (e편한세상 상도 노빌리티 2018, 상도역 롯데캐슬 파크엘 2020)
#   exist in the chunks only as leftover houses of the old neighbourhood plus a few small tower fragments with tower heights,
#   so the player saw thin needles standing in an empty paved lot. The address map has the current footprint and floor count.
#
# For each address building with 5+ ground floors and at least 80 m2:
#   pieces = chunk buildings with at least 30% of their own area inside it (old houses or fragments under the tower).
#   Skip when one piece already is the building (IoU >= 0.6) or the pieces cover at least 40% of it without a needle
#   (only clearly missing or fragmented buildings are replaced; ordinary footprint differences stay).
#   Otherwise remove the pieces and add the address footprint (simplified 0.3 m) with h = floors x 3.5 m,
#   kind 1 for 공동주택 (02xxx), otherwise the largest piece's kind (3 when there is none), flags of the largest piece.
#   Houses partly (10% or more) under a missing footprint (< 40% covered) that are not inside any address building and are at most 12 m tall
#   were demolished for the redevelopment and are removed too. Otherwise skipped when the footprint would touch another
#   chunk building (> 0.5 m2) or overlap carriageways by more than 2%.
# A needle is h >= 25 m with h / sqrt(area) > 4.
# Writes chunk files and manifest chunk entries (b, bytes, maxH) and stats.buildings, heightMeta.towers.
# Run after scripts/fill-building-heights.py, then: node scripts/audit-conflicts.mjs, node scripts/cluster-buildings.mjs,
#   HLOD sync (this script prints removed tall pieces; scripts/hlod-add-tall.mjs adds new towers), regen-bldg-derived.
# Usage: python3 scripts/consolidate-juso-towers.py [--juso=raw/juso/juso-buildings.jsonl.gz] [--skip=raw/towers-skip.json] [--dry-run]
import gzip, json, os, re, struct, sys, time, subprocess
import numpy as np
import shapely

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
CH = os.path.join(ROOT, 'public', 'chunks')
args = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--') and '=' in a)
DRY = '--dry-run' in sys.argv
JUSO = args.get('juso', os.path.join(ROOT, 'raw/juso/juso-buildings.jsonl.gz'))
LAT0, LON0, KX, KZ = 37.5665, 126.978, 88237.38064104556, 110950
FLOOR_H, MIN_FL, MIN_AREA = 3.5, 5, 80
t0 = time.time()


def log(*a):
    print(f'[towers {time.time() - t0:5.0f}s]', *a, flush=True)


# ── chunks (buildings kept as raw records so untouched ones are copied byte for byte) ──
chunks = {}  # file -> dict(tx, tz, head, brecs[list of bytes], roads bytes, rc)
B = []  # (file, idx, h, kbyte, flags, xs, zs)
R = []  # (w, xs, zs, c, flags)
for f in sorted(os.listdir(CH)):
    m = re.match(r'c_(-?\d+)_(-?\d+)\.bin$', f)
    if not m:
        continue
    b = open(os.path.join(CH, f), 'rb').read()
    _, _, tx, tz, bc, rc = struct.unpack_from('<IHhhHH', b, 0)
    ox, oz = tx * 500 + 250, tz * 500 + 250
    o, recs = 20, []
    for i in range(bc):
        hh, kb, fl, n = struct.unpack_from('<HBBH', b, o)
        p = np.frombuffer(b, dtype='<i2', count=n * 2, offset=o + 6).astype(np.float64) / 10
        recs.append(b[o:o + 6 + n * 4])
        B.append((f, i, hh / 10, kb, fl, p[0::2] + ox, p[1::2] + oz))
        o += 6 + n * 4
    ro = o
    for i in range(rc):
        c, rf, w, n = struct.unpack_from('<BBHH', b, o)
        p = np.frombuffer(b, dtype='<i2', count=n * 2, offset=o + 6).astype(np.float64) / 10
        R.append((w / 10, p[0::2] + ox, p[1::2] + oz, c, rf))
        o += 6 + n * 4
    chunks[f] = dict(tx=tx, tz=tz, head=b[:20], recs=recs, roads=b[ro:], rc=rc, add=[], drop=set())
N = len(B)
log('buildings', N, 'roads', len(R))
P = shapely.make_valid(np.array([shapely.Polygon(np.c_[x[5], x[6]]) if len(x[5]) >= 3 else shapely.Point(x[5].mean(), x[6].mean()).buffer(.5) for x in B], dtype=object))
PA = shapely.area(P)
H = np.array([x[2] for x in B])
needle = (H >= 25) & (H / np.sqrt(np.maximum(PA, 1)) > 4)
log('needles before', int(needle.sum()))
RP = [shapely.LineString(np.c_[x[1], x[2]]).buffer(x[0] / 2, cap_style='flat') for x in R if len(x[1]) >= 2 and x[0] > 0]
RP = shapely.make_valid(np.array(RP, dtype=object))
rtree = shapely.STRtree(RP)


def toxz(c):
    c = np.asarray(c)
    return np.c_[(c[:, 0] - LON0) * KX, (LAT0 - c[:, 1]) * KZ]


J = [json.loads(l) for l in gzip.open(JUSO, 'rt', encoding='utf-8')]
sel = [i for i, j in enumerate(J) if (j['fl'] or 0) >= MIN_FL and j['area'] >= MIN_AREA]
JP = shapely.make_valid(np.array([shapely.Polygon(toxz(J[i]['ring'])) for i in sel], dtype=object))
JA = shapely.area(JP)
order = np.argsort([-J[i]['fl'] for i in sel], kind='stable')
log('address buildings 5F+', len(sel))
ptree = shapely.STRtree(P)
ji, pi = ptree.query(JP, predicate='intersects')
inter = shapely.area(shapely.intersection(JP[ji], P[pi]))
hits = {}
for a, b, v in zip(ji, pi, inter):
    hits.setdefault(a, []).append((b, v))
# a chunk building whose point on surface lies inside any address building (any floor count) still stands;
# one that does not, partly under a missing tower, is a house demolished for the redevelopment
JALL = shapely.make_valid(np.array([shapely.Polygon(toxz(j['ring'])) for j in J], dtype=object))
qi, _ = shapely.STRtree(JALL).query(shapely.point_on_surface(P), predicate='within')
standing = np.zeros(N, bool); standing[qi] = True
log('chunk buildings inside an address building', int(standing.sum()))
# --skip=<json [[x, z], ...]>: points flagged by audit-conflicts (campus, hero landmark, overlap, road, orphan sign) after a run;
#   address buildings within 40 m of one are left alone
SKIP = np.array(json.load(open(args['skip'])) if 'skip' in args else np.zeros((0, 2)), dtype=float).reshape(-1, 2)
skipJ = set()
if len(SKIP):
    a_, b_ = shapely.STRtree(shapely.buffer(JP, 40)).query(shapely.points(SKIP), predicate='within')
    skipJ = set(b_.tolist())
log('skipped by audit points', len(skipJ))
# shop signs (s_*.json) must keep a building within 12.5 m (audit-conflicts orphan sign rule)
import glob
SG = np.array([e[:2] for f in glob.glob(os.path.join(CH, 's_*.json')) for e in json.load(open(f))], dtype=float).reshape(-1, 2)
sgtree = shapely.STRtree(shapely.points(SG)) if len(SG) else None
used = np.zeros(N, bool)


def orphans_ok(rm, new_shape):
    if sgtree is None or not rm:
        return True
    si = np.unique(sgtree.query(P[rm], predicate='dwithin', distance=12.5)[1])
    for i in si:
        pt = shapely.Point(*SG[i])
        if new_shape.distance(pt) <= 12.0:
            continue
        near = ptree.query(pt, predicate='dwithin', distance=12.0)
        if not any((not used[b]) and b not in rm for b in near):
            return False
    return True
stats = dict(replaced=0, added_empty=0, removed_pieces=0, skip_road=0, skip_bldg=0, skip_ok=0)
removed_tall = []
for t in order:
    jp, ja, j = JP[t], JA[t], J[sel[t]]
    if jp.geom_type != 'Polygon' or ja < MIN_AREA or t in skipJ:
        continue
    hl = hits.get(t, [])
    pieces = [b for b, v in hl if v >= 0.3 * PA[b]]
    others = [b for b, v in hl if v < 0.3 * PA[b] and v > 0.5]
    iou_best = max([v / (PA[b] + ja - v) for b, v in hl], default=0)
    covered = sum(v for b, v in hl if b in pieces) / ja
    if iou_best >= 0.6 or (covered >= 0.4 and not any(needle[b] for b in pieces)):
        stats['skip_ok'] += 1
        continue
    ov = dict(hl)
    if covered < 0.4 and all(not standing[b] and H[b] <= 12 and ov[b] >= 0.1 * PA[b] for b in others):
        pieces, others = pieces + others, []  # demolished houses straddling the new footprint
    if others or any(used[b] for b in pieces):
        stats['skip_bldg'] += 1
        continue
    shape = shapely.simplify(jp, 0.3)
    ri = rtree.query(shape, predicate='intersects')
    if len(ri) and shapely.area(shapely.intersection(shape, RP[ri])).sum() > 0.02 * ja:
        stats['skip_road'] += 1
        continue
    if not orphans_ok(pieces, shape):
        stats['skip_sign'] = stats.get('skip_sign', 0) + 1
        continue
    big = max(pieces, key=lambda b: PA[b]) if pieces else None
    use = j.get('use') or ''
    k = 1 if use.startswith('02') else (B[big][3] & 127 if big is not None else 3)
    flags = B[big][4] if big is not None else 0
    ring = np.asarray(shape.exterior.coords)[:-1]
    if (np.dot(ring[:, 0], np.roll(ring[:, 1], -1)) - np.dot(ring[:, 1], np.roll(ring[:, 0], -1))) < 0:
        ring = ring[::-1]  # chunks store counter-clockwise rings (x right, z down), like most V-World footprints
    if len(ring) < 3:
        continue
    cx, cz = ring[:, 0].mean(), ring[:, 1].mean()
    f = f'c_{int(np.floor(cx / 500))}_{int(np.floor(cz / 500))}.bin'
    if f not in chunks:
        continue
    for b in pieces:
        used[b] = True
        chunks[B[b][0]]['drop'].add(B[b][1])
        if B[b][2] >= 16:
            removed_tall.append([round(float(B[b][5].mean()), 2), round(float(B[b][6].mean()), 2), round(float(B[b][2]), 1)])
    chunks[f]['add'].append((j['fl'] * FLOOR_H, k, flags, ring))
    stats['removed_pieces'] += len(pieces)
    stats['replaced' if pieces else 'added_empty'] += 1
log(stats)
if DRY:
    sys.exit(0)

man_upd = {}
for f, c in chunks.items():
    if not c['add'] and not c['drop']:
        continue
    ox, oz = c['tx'] * 500 + 250, c['tz'] * 500 + 250
    recs = [r for i, r in enumerate(c['recs']) if i not in c['drop']]
    for h, k, fl, ring in c['add']:
        q = np.round(np.c_[ring[:, 0] - ox, ring[:, 1] - oz] * 10).astype('<i2')
        recs.append(struct.pack('<HBBH', int(round(h * 10)), k, fl, len(q)) + q.tobytes())
    head = bytearray(c['head'])
    struct.pack_into('<H', head, 10, len(recs))
    out = bytes(head) + b''.join(recs) + c['roads']
    open(os.path.join(CH, f), 'wb').write(out)
    maxh = max([struct.unpack_from('<H', r, 0)[0] / 10 for r in recs], default=0)
    man_upd[f'{c["tx"]},{c["tz"]}'] = dict(bytes=len(out), b=len(recs), maxH=round(maxh))
json.dump(removed_tall, open(os.path.join(ROOT, 'raw', 'towers-removed-tall.json'), 'w'))
js = ("const fs=require('fs'),p=process.argv[1],m=JSON.parse(fs.readFileSync(p,'utf8')),u=JSON.parse(process.argv[2]),s=JSON.parse(process.argv[3]);"
      "let d=0;for(const[k,v]of Object.entries(u)){const e=m.chunks[k];if(!e)continue;d+=v.b-e.b;Object.assign(e,v)}"
      "m.stats.buildings+=d;m.heightMeta=m.heightMeta||{};m.heightMeta.towers=s;fs.writeFileSync(p,JSON.stringify(m));console.log('buildings delta',d)")
stats['source'] = '도로명주소 전자지도 TL_SPBD_BULD footprint and GRO_FLO_CO (행정안전부, 공공누리 제1유형)'
subprocess.run(['node', '-e', js, os.path.join(CH, 'manifest.json'), json.dumps(man_upd), json.dumps(stats, ensure_ascii=False)], check=True)
log('wrote', len(man_upd), 'chunks; tall pieces removed', len(removed_tall))
