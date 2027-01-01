# Cap isolated needle towers in public/chunks/c_*.bin.
#
# A needle cluster: buildings 25 m or taller that touch (0.6 m) form a group whose tallest height h and ground area A give
#   h / sqrt(A) > 6 (for example a 44 m block on 30 m2). Slim real officetels reach about 4 to 5; beyond 6 these are V-World
#   fragments of a larger building or height values copied onto an annex. Heights that Overture (OSM) confirms within 25% stay. Run after consolidate-juso-towers.py (which already replaced the
#   fragments it could with the real address footprint).
# Each building of a needle cluster gets, in order: the 도로명주소 전자지도 floor count of the address building containing it
#   (floors x 3.5 m) when that is not itself a needle, else min(h, 4 x sqrt(A)) with the estimated flag (kind byte bit 7).
#   Pieces inside a real address tower (5+ floors, its own footprint not slim, floors within 2 of the height) keep their height.
# Usage: python3 scripts/fix-isolated-needles.py [--juso=raw/juso/juso-buildings.jsonl.gz] [--dry-run]
import gzip, json, os, re, struct, sys, subprocess
import numpy as np
import shapely

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
CH = os.path.join(ROOT, 'public', 'chunks')
args = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--') and '=' in a)
JUSO = args.get('juso', os.path.join(ROOT, 'raw/juso/juso-buildings.jsonl.gz'))
LAT0, LON0, KX, KZ = 37.5665, 126.978, 88237.38064104556, 110950
RATIO = 6  # h / sqrt(A): slim real officetels reach about 4 to 5; the 상도동 needles were 7 to 10

files, T = {}, []  # T: (file, offset, h, kbyte, xs, zs) for h >= 25
for f in sorted(os.listdir(CH)):
    m = re.match(r'c_(-?\d+)_(-?\d+)\.bin$', f)
    if not m:
        continue
    b = bytearray(open(os.path.join(CH, f), 'rb').read())
    files[f] = b
    _, _, tx, tz, bc, _ = struct.unpack_from('<IHhhHH', b, 0)
    ox, oz, o = tx * 500 + 250, tz * 500 + 250, 20
    for _ in range(bc):
        hh, kb, _fl, n = struct.unpack_from('<HBBH', b, o)
        if hh >= 250 and n >= 3:
            p = np.frombuffer(bytes(b[o + 6:o + 6 + n * 4]), dtype='<i2').astype(np.float64) / 10
            T.append((f, o, hh / 10, kb, p[0::2] + ox, p[1::2] + oz))
        o += 6 + n * 4
P = shapely.make_valid(np.array([shapely.Polygon(np.c_[x[4], x[5]]) for x in T], dtype=object))
U = shapely.union_all(shapely.buffer(P, 0.6))
parts = list(U.geoms) if hasattr(U, 'geoms') else [U]
tree = shapely.STRtree(P)
J = [json.loads(l) for l in gzip.open(JUSO, 'rt', encoding='utf-8')]
toxz = lambda r: np.c_[(np.asarray(r)[:, 0] - LON0) * KX, (LAT0 - np.asarray(r)[:, 1]) * KZ]
JP = shapely.make_valid(np.array([shapely.Polygon(toxz(j['ring'])) for j in J], dtype=object))
jtree = shapely.STRtree(JP)
n_cl = n_juso = n_cap = 0
stat = {'tower': 0, 'overture': 0}
import pyarrow.parquet as pq
OV = args.get('overture', os.path.join(ROOT, 'raw/overture/buildings-seoul.parquet'))
ot = pq.read_table(OV, columns=['height', 'num_floors', 'geometry']).to_pydict()
osel = [j for j in range(len(ot['height'])) if (ot['height'][j] or 0) > 0 or (ot['num_floors'][j] or 0) > 0]
OG = shapely.transform(shapely.from_wkb([ot['geometry'][j] for j in osel]), toxz)
ovh = np.full(len(T), np.nan)
for a, b in zip(*shapely.STRtree(OG).query(shapely.point_on_surface(P), predicate='within')):
    j = osel[b]; ovh[a] = ot['height'][j] or ot['num_floors'][j] * 3.5
for g in parts:
    idx = tree.query(g, predicate='intersects')
    A = sum(shapely.area(P[i]) for i in idx)
    h = max(T[i][2] for i in idx)
    if h / np.sqrt(max(A, 1)) <= RATIO:
        continue
    n_cl += 1
    cap = RATIO * np.sqrt(max(A, 1))
    for i in idx:
        f, o, hi, kb, xs, zs = T[i]
        jj = jtree.query(shapely.point_on_surface(P[i]), predicate='within')
        fl = max([J[j]['fl'] or 0 for j in jj], default=0)
        ja = max([shapely.area(JP[j]) for j in jj], default=0)
        oh = ovh[i]
        if np.isfinite(oh) and abs(oh - hi) <= 0.25 * hi:
            stat['overture'] += 1; continue  # Overture (OSM) confirms this height: a real slim tower
        if fl >= 5 and fl * 3.5 / np.sqrt(max(ja, 1)) <= RATIO and abs(fl * 3.5 - hi) <= 7:
            nh, nk = hi, kb; stat['tower'] += 1  # piece of a real address tower (floors agree), consolidate-juso-towers could not replace it
        elif fl and fl * 3.5 / np.sqrt(max(A, 1)) <= RATIO:
            nh, nk = fl * 3.5, kb & 127; n_juso += 1
        else:
            nh, nk = min(hi, cap), (kb & 127) | 128; n_cap += 1
        struct.pack_into('<H', files[f], o, int(round(nh * 10))); files[f][o + 2] = nk
print(f'[needles] isolated needle clusters {n_cl}, buildings set from address floors {n_juso}, capped {n_cap}, kept: address tower pieces {stat["tower"]}, Overture confirmed {stat["overture"]}')
if '--dry-run' in sys.argv:
    sys.exit(0)
for f, b in files.items():
    open(os.path.join(CH, f), 'wb').write(b)
# manifest maxH per chunk
upd = {}
for f, b in files.items():
    _, _, tx, tz, bc, _ = struct.unpack_from('<IHhhHH', b, 0)
    o, mh = 20, 0
    for _ in range(bc):
        hh, _, _, n = struct.unpack_from('<HBBH', b, o); mh = max(mh, hh / 10); o += 6 + n * 4
    upd[f'{tx},{tz}'] = round(mh)
subprocess.run(['node', '-e', "const fs=require('fs'),p=process.argv[1],m=JSON.parse(fs.readFileSync(p,'utf8')),u=JSON.parse(process.argv[2]);"
                "for(const[k,v]of Object.entries(u))if(m.chunks[k])m.chunks[k].maxH=v;fs.writeFileSync(p,JSON.stringify(m))",
                os.path.join(CH, 'manifest.json'), json.dumps(upd)], check=True)
