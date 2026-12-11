# Fill placeholder building heights in public/chunks/c_*.bin with surveyed floor counts and heights.
#
# Why: about 20% of chunk buildings carry a pipeline placeholder height instead of data (build-seoul-25gu.mjs:
#   8.5 m import default, kind defaults 9.5 m (k=2), 42 m (k=1), 14 m (other kinds)). Overture checks show these
#   placeholders match the real height only 9% of the time (8.5 m) while surveyed heights agree about 74%.
#   Small unaddressed sheds and annexes (median 36 m2) were drawn as 2.5 storey houses.
#
# Sources, in priority order (each building keeps the first that applies):
#   1. juso   : 도로명주소 전자지도 TL_SPBD_BULD 지상층수 GRO_FLO_CO (행정안전부, 공공누리), h = floors * 3.5 m
#               (the same floor height build-seoul-25gu.mjs uses). Match: best footprint IoU >= 0.3, or our footprint
#               at least 60% inside one juso building (V-World splits one address building into parts).
#   2. overture: Overture Maps buildings height (m), else num_floors * 3.5 (ODbL). Match: our point on surface inside
#               the Overture footprint, area ratio 0.4..2.5.
#   3. estimate: median height of surveyed buildings of the same kind group and footprint size bin within 80 m
#               (at least 5), else the city-wide median for that kind, size bin and address coverage.
#               Estimated buildings get the kind byte bit 7 (BK_HEST in src/chunk-decode.js), per CLAUDE.md section 2.
# Kind: k=2 buildings whose address map use is 아파트 (02001) with 5+ floors become k=1 (apartment palette, numbers),
#   and so do estimated 5+ storey k=2 blocks whose nearest address building (30 m) is such an apartment.
# Only placeholder heights (or buildings already flagged as estimated) are touched; surveyed heights stay as they are.
# Footprints, order and byte layout are unchanged (in-place 2 byte height + 1 byte kind writes).
#
# Inputs (not committed, too large):
#   --juso=<juso-buildings.jsonl.gz>  one JSON per line {lon,lat,area,fl,ufl,use,name,ring}, extracted from
#                                     서울특별시.zip 11000/TL_SPBD_BULD (EPSG:5179 to WGS84, CP949 DBF)
#   --overture=<seoul.parquet>        Overture buildings in the Seoul bbox (fetched with pyarrow anonymous S3 if missing)
# Writes: chunk files in place, manifest.json heightMeta, public/data/building-use.bin is written by
#   scripts/fill-building-use.py (separate step).
# Usage: python3 scripts/fill-building-heights.py --juso=raw/juso/juso-buildings.jsonl.gz [--overture=raw/overture/buildings-seoul.parquet] [--dry-run]
# Needs: pip install shapely numpy pyarrow
import gzip, json, os, re, struct, sys, time, collections
import numpy as np
import shapely

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
CH = os.path.join(ROOT, 'public', 'chunks')
args = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--') and '=' in a)
DRY = '--dry-run' in sys.argv
JUSO = args.get('juso', os.path.join(ROOT, 'raw/juso/juso-buildings.jsonl.gz'))
OVER = args.get('overture', os.path.join(ROOT, 'raw/overture/buildings-seoul.parquet'))
REL = args.get('release', '2026-11-18.0')
LAT0, LON0, KX, KZ = 37.5665, 126.978, 88237.38064104556, 110950
FLOOR_H = 3.5
BINS = [0, 20, 40, 60, 100, 200, 400, 1e18]
t0 = time.time()


def log(*a):
    print(f'[heights {time.time() - t0:5.0f}s]', *a, flush=True)


def placeholder(h, k):
    h = round(h, 1)
    return h == 8.5 or (k == 2 and h == 9.5) or (k == 1 and h == 42) or (k not in (1, 2) and h == 14)


# ── chunks ──
files, recs = [], []  # rec: (file idx, byte offset of h, h, kind, est, xs, zs)
for f in sorted(os.listdir(CH)):
    m = re.match(r'c_(-?\d+)_(-?\d+)\.bin$', f)
    if not m:
        continue
    b = open(os.path.join(CH, f), 'rb').read()
    _, _, tx, tz, bc, _ = struct.unpack_from('<IHhhHH', b, 0)
    ox, oz = tx * 500 + 250, tz * 500 + 250
    o, fi = 20, len(files)
    files.append([f, bytearray(b)])
    for _ in range(bc):
        hh, kb, _fl, n = struct.unpack_from('<HBBH', b, o)
        p = np.frombuffer(b, dtype='<i2', count=n * 2, offset=o + 6).astype(np.float64) / 10
        recs.append((fi, o, hh / 10, kb & 127, kb >> 7, p[0::2] + ox, p[1::2] + oz))
        o += 6 + n * 4
N = len(recs)
log('chunks', len(files), 'buildings', N)


def poly(xs, zs):
    return shapely.Polygon(np.c_[xs, zs]) if len(xs) >= 3 else shapely.Point(xs.mean(), zs.mean()).buffer(1)


P = shapely.make_valid(np.array([poly(r[5], r[6]) for r in recs], dtype=object))
PA = shapely.area(P)
H = np.array([r[2] for r in recs]); K = np.array([r[3] for r in recs]); EST0 = np.array([r[4] for r in recs])
cand = np.array([bool(placeholder(r[2], r[3]) or r[4]) for r in recs])
log('candidates (placeholder or flagged)', int(cand.sum()), f'{100 * cand.mean():.1f}%')


def toxz(c):
    c = np.asarray(c)
    return np.c_[(c[:, 0] - LON0) * KX, (LAT0 - c[:, 1]) * KZ]


# ── juso ──
J = [json.loads(l) for l in gzip.open(JUSO, 'rt', encoding='utf-8')]
JP = shapely.make_valid(np.array([shapely.Polygon(toxz(j['ring'])) for j in J], dtype=object))
JA = shapely.area(JP); JF = np.array([j['fl'] or 0 for j in J]); JU = [j.get('use') or '' for j in J]
log('juso buildings', len(J), 'with floors', int((JF > 0).sum()))
tree = shapely.STRtree(JP)
pi, oi = tree.query(P, predicate='intersects')
inter = shapely.area(shapely.intersection(P[pi], JP[oi]))
iou = inter / (PA[pi] + JA[oi] - inter + 1e-9); cov = inter / (PA[pi] + 1e-9)
bestI = np.full(N, -1); bestIv = np.zeros(N); bestC = np.full(N, -1); bestCv = np.zeros(N)
for a, b, u, c in zip(pi, oi, iou, cov):
    if u > bestIv[a]: bestIv[a], bestI[a] = u, b
    if c > bestCv[a]: bestCv[a], bestC[a] = c, b
jmatch = np.where(bestIv >= 0.3, bestI, np.where(bestCv >= 0.6, bestC, -1))
covered = jmatch >= 0
log('matched to juso', int(covered.sum()))

# ── overture ──
if not os.path.exists(OVER):
    import pyarrow.fs as pafs, pyarrow.dataset as ds, pyarrow.parquet as pq
    W, S, E, Nn = 126.76, 37.42, 127.19, 37.71
    d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=buildings/type=building/',
                   filesystem=pafs.S3FileSystem(anonymous=True, region='us-west-2'), format='parquet')
    f = (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < Nn) & (ds.field('bbox', 'ymax') > S)
    os.makedirs(os.path.dirname(OVER), exist_ok=True)
    pq.write_table(d.to_table(filter=f, columns=['id', 'height', 'num_floors', 'geometry']), OVER)
import pyarrow.parquet as pq
ot = pq.read_table(OVER, columns=['height', 'num_floors', 'geometry']).to_pydict()
osel = [j for j in range(len(ot['height'])) if ot['height'][j] is not None or ot['num_floors'][j] is not None]
OG = shapely.make_valid(shapely.transform(shapely.from_wkb([ot['geometry'][j] for j in osel]), toxz))
OA = shapely.area(OG)
pi, oi = shapely.STRtree(OG).query(shapely.point_on_surface(P), predicate='within')
oh = np.full(N, np.nan)
for a, b in zip(pi, oi):
    r = PA[a] / max(OA[b], 1)
    if 0.4 < r < 2.5:
        j = osel[b]; v = ot['height'][j]
        v = v if v is not None and v > 0 else (ot['num_floors'][j] or 0) * FLOOR_H
        if v >= 2.5: oh[a] = v
log('overture heights matched', int(np.isfinite(oh).sum()))

# ── resolve ──
newH = H.copy(); newE = EST0.copy(); src = np.zeros(N, dtype=np.int8)  # 0 keep, 1 juso, 2 overture, 3 estimate
# needle guard (상도동 2026-12-10): a small V-World fragment of a newer tower (inside the juso footprint, IoU < 0.5) must not take
#   the whole tower's height; h >= 25 m with h / sqrt(area) > 4 counts as a needle and falls through to the estimate.
#   scripts/consolidate-juso-towers.py replaces such fragment clusters with the real footprint.
needle = lambda h, a: h >= 25 and h / np.sqrt(max(PA[a], 1)) > 4
for a in np.nonzero(cand)[0]:
    j = jmatch[a]
    if j >= 0 and JF[j] > 0 and needle(JF[j] * FLOOR_H, a) and bestIv[a] < 0.5:
        j = -1
    if j < 0 and np.isfinite(oh[a]) and needle(oh[a], a):
        oh[a] = np.nan
    if j >= 0 and JF[j] > 0:
        newH[a], newE[a], src[a] = JF[j] * FLOOR_H, 0, 1
    elif np.isfinite(oh[a]):
        newH[a], newE[a], src[a] = min(oh[a], 560), 0, 2
    else:
        src[a] = 3
grp = np.where(np.isin(K, (1, 2, 3)), K, 9)
abin = np.searchsorted(BINS, PA, side='right') - 1
known = (~cand | (src == 1) | (src == 2)) & ~np.array([needle(newH[a], a) for a in range(N)])
cx = np.array([r[5].mean() for r in recs]); cz = np.array([r[6].mean() for r in recs])
table = collections.defaultdict(list)
for a in np.nonzero(known)[0]:
    table[(grp[a], abin[a], covered[a])].append(newH[a])
tmed = {k: float(np.median(v)) for k, v in table.items() if len(v) >= 20}
tcap = {}  # estimate ceiling per kind group and size bin: p90 of surveyed, non-needle buildings
for (g_, b_, c_), v in table.items():
    tcap[(g_, b_)] = max(tcap.get((g_, b_), 0), float(np.percentile(v, 90)) if len(v) >= 20 else 0)
cell = collections.defaultdict(list)
for a in np.nonzero(known)[0]:
    cell[(int(cx[a] // 80), int(cz[a] // 80))].append(a)
nLocal = 0
for a in np.nonzero(src == 3)[0]:
    gx, gz = int(cx[a] // 80), int(cz[a] // 80)
    near = [b for dx in (-1, 0, 1) for dz in (-1, 0, 1) for b in cell.get((gx + dx, gz + dz), ())
            if grp[b] == grp[a] and abin[b] == abin[a] and (cx[b] - cx[a]) ** 2 + (cz[b] - cz[a]) ** 2 < 6400]
    if len(near) >= 5:
        v = float(np.median(newH[near])); nLocal += 1
    else:
        v = tmed.get((grp[a], abin[a], covered[a])) or tmed.get((grp[a], abin[a], not covered[a])) or H[a]
    v = min(v, tcap.get((grp[a], abin[a])) or v)
    newH[a], newE[a] = max(3.0, round(v, 1)), 1

# kind fix from the address map use code: 아파트 (BDTYP_CD 02001, 5 floors or more) still drawn as k=2 low-rise housing
# (brick villa palette on 20 storey towers, e.g. 힐스테이트 신촌) becomes k=1 apartment.
newK = K.copy()
for a in np.nonzero((K == 2) & (jmatch >= 0))[0]:
    j = jmatch[a]
    if JU[j] == '02001' and JF[j] >= 5:
        newK[a] = 1
# estimated 5+ storey k=2 blocks inside an apartment complex (nearest address building within 30 m is 아파트) follow it
est_tall = np.nonzero((newK == 2) & (newE == 1) & (newH >= 17.5))[0]
if len(est_tall):
    ni, nj = tree.query_nearest(P[est_tall], max_distance=30, return_distance=False)
    for a, j in zip(est_tall[ni], nj):
        if JU[j] == '02001' and JF[j] >= 5:
            newK[a] = 1
nApt = int((newK != K).sum())
# audit-conflicts slender rule (src/footprint-metrics.js SLIVER_RULES: h >= 10 and h / minWidth > 12 is a sliver):
#   thin V-World parts of an apartment block (containment match) or estimates must not turn into needles
def min_width(xs, zs):  # same as minAreaRect().minWidth in src/footprint-metrics.js (min over hull edges of min(w, d))
    hull = shapely.get_coordinates(shapely.convex_hull(shapely.MultiPoint(np.c_[xs, zs])))
    if len(hull) < 4:
        return min(np.ptp(xs), np.ptp(zs))
    best = np.inf
    for i in range(len(hull) - 1):
        u = hull[i + 1] - hull[i]; L = np.hypot(*u)
        if L < 1e-6: continue
        u = u / L; s_ = hull @ u; t_ = hull @ np.array([-u[1], u[0]])
        best = min(best, np.ptp(s_), np.ptp(t_))
    return best


ci = np.nonzero(cand)[0]
nCap = 0
for a in ci:
    w = min_width(recs[a][5], recs[a][6])
    lim = max(9.9, 11.0 * w)
    if newH[a] >= 10 and newH[a] > lim:
        newH[a] = max(H[a] if H[a] <= lim else 0, round(min(newH[a], lim) - 0.05, 1)); nCap += 1
log('slender caps', nCap)
cnt = collections.Counter(src[cand].tolist())
log('resolved', {'juso': cnt[1], 'overture': cnt[2], 'estimate': cnt[3], 'estimate_local': nLocal})
d = newH[cand] - H[cand]
log('apartment kind fixes (k2 to k1)', nApt)
log('height change on candidates: median', round(float(np.median(d)), 2), 'mean', round(float(d.mean()), 2),
    'abs>3.5m', int((abs(d) > 3.5).sum()))
if DRY:
    sys.exit(0)

# ── write ──
dirty = set()
for a in np.nonzero(cand | (newK != K))[0]:
    fi, o = recs[a][0], recs[a][1]
    buf = files[fi][1]
    hv = max(0, min(65535, int(round(newH[a] * 10))))
    kv = (int(newK[a]) & 127) | (128 if newE[a] else 0)
    if struct.unpack_from('<H', buf, o)[0] != hv or buf[o + 2] != kv:
        struct.pack_into('<H', buf, o, hv); buf[o + 2] = kv; dirty.add(fi)
for fi in dirty:
    open(os.path.join(CH, files[fi][0]), 'wb').write(files[fi][1])
meta = {
    'updatedAt': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
    'rule': 'placeholder heights (8.5 m, k2 9.5 m, k1 42 m, other 14 m) replaced; kind byte bit 7 = estimated height',
    'sources': {'juso': '도로명주소 전자지도 TL_SPBD_BULD GRO_FLO_CO (행정안전부, 공공누리 제1유형), floors x 3.5 m',
                'overture': f'Overture Maps buildings {REL} height / num_floors (ODbL)',
                'estimate': 'median of surveyed same kind, same size buildings within 80 m, else city median'},
    'counts': {'juso': cnt[1], 'overture': cnt[2], 'estimated': int(newE.sum()), 'apartmentKindFromJuso': nApt},
}
# manifest is rewritten by node so number formatting stays JSON.stringify's
import subprocess
subprocess.run(['node', '-e', "const fs=require('fs'),p=process.argv[1],m=JSON.parse(fs.readFileSync(p,'utf8'));"
                "m.heightMeta=JSON.parse(process.argv[2]);fs.writeFileSync(p,JSON.stringify(m))",
                os.path.join(CH, 'manifest.json'), json.dumps(meta, ensure_ascii=False)], check=True)
log('wrote', len(dirty), 'chunks; estimated flag on', int(newE.sum()), 'buildings')
