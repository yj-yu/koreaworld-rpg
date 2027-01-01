#!/usr/bin/env python3
"""Better estimates for building heights nobody measured, in the nationwide tiles (public/korea/m_{gx}_{gz}.bin).

Where V-World and Overture had neither a height nor a floor count, build-korea-buildings.mjs drew one from a hash of the
position: any large building of unknown use became a "commercial" block of 15 to 36.6 m, so factories, warehouses, barns
and school halls stood as office towers. fill-korea-heights.py replaced part of them. This script takes the ones that
still carry the hashed height (hdr bit 12 set and h8 equal to the hash value) with a footprint of MIN_A m2 or more and
  1. uses the Overture height or floor count when a newer release has one for that building;
  2. otherwise lowers it to what a gradient boosted model expects. The model learns from the buildings of known height in
     the same box: footprint, land use (Overture base/land_use), Overture building class, and the known heights, uses and
     distances of the nearest buildings. It never raises a building;
  3. turns "commercial" ones that the same kind of model holds for industrial with a probability over P_IND into kind 6
     (factory, warehouse) with its low roof colours, unless a real shop sign stands on them.
Bit 12 stays set: these are still estimates (rule 1 included, footprints are matched by centre only). Nothing else in a
tile changes, and a building whose height is no longer the hash value is left alone, so a second run changes only what
the first left. `--check` prints the error on 3 km blocks the model did not see and writes nothing.

Usage: python3 scripts/estimate-korea-heights.py --bbox=125.9,36.9,127.86,38.3 --cache=/tmp/kh [--check]
Needs numpy, scipy, scikit-learn, shapely, pyarrow, requests. First run downloads the attributes (ODbL, Overture) to --cache.
"""
import importlib.util, io, json, math, os, pickle, re, struct, sys
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location('fill', os.path.join(ROOT, 'scripts', 'fill-korea-heights.py'))
fill = importlib.util.module_from_spec(spec); spec.loader.exec_module(fill)
KX, KZ, LAT0, LON0 = fill.KX, fill.KZ, fill.LAT0, fill.LON0
MIN_A, P_IND, FLOOR = 150, 0.8, {1: 2.95, 2: 3.05, 6: 4.8}
ROOF_IND = (11, 9)  # pickRoofAndGlass, kind 6


def overture(box):
    """Reader for the newest Overture release: run(prefix, columns, keep) gives what keep returns for the rows in the box."""
    import pyarrow.parquet as pq, requests
    from concurrent.futures import ThreadPoolExecutor
    S, B = requests.Session(), 'https://overturemaps-us-west-2.s3.amazonaws.com/'
    rel = sorted(re.findall(r'<Prefix>release/([^<]+)/</Prefix>', S.get(B + '?list-type=2&prefix=release/&delimiter=/').text))[-1]

    class Remote(io.RawIOBase):
        def __init__(s, k, n): s.u, s.n, s.p = B + k, n, 0
        def readable(s): return True
        def seekable(s): return True
        def tell(s): return s.p
        def seek(s, o, w=0): s.p = o if w == 0 else s.p + o if w == 1 else s.n + o; return s.p
        def read(s, n=-1):
            n = s.n - s.p if n < 0 else n
            if not n: return b''
            a = S.get(s.u, headers={'Range': f'bytes={s.p}-{s.p + n - 1}'}, timeout=120); a.raise_for_status()
            s.p += len(a.content); return a.content
        def readinto(s, b): d = s.read(len(b)); b[:len(d)] = d; return len(d)

    def run(prefix, cols, keep):
        files = re.findall(r'<Key>([^<]+)</Key><.*?<Size>(\d+)<', S.get(B + f'?list-type=2&prefix=release/{rel}/{prefix}/').text)
        hit = lambda a: a['xmin'] < box[2] and a['xmax'] > box[0] and a['ymin'] < box[3] and a['ymax'] > box[1]
        def one(f):
            t = pq.ParquetFile(Remote(f[0], int(f[1]))); m = t.metadata; got = []
            names = [m.row_group(0).column(i).path_in_schema for i in range(m.num_columns)]
            for g in range(m.num_row_groups):
                st = {c: m.row_group(g).column(names.index('bbox.' + c)).statistics for c in ('xmin', 'xmax', 'ymin', 'ymax')}
                if hit({'xmin': st['xmin'].min, 'xmax': st['xmax'].max, 'ymin': st['ymin'].min, 'ymax': st['ymax'].max}):
                    got += [keep(q) for q in t.read_row_group(g, columns=cols).to_pylist() if hit(q['bbox'])]
            return got
        with ThreadPoolExecutor(8) as ex:
            return [q for o in ex.map(one, files) for q in o if q]
    return run, rel


def fetch(box, cache):
    """Overture building attributes and land use areas in the box (range reads of the public parquet files)."""
    out = os.path.join(cache, 'overture.pkl')
    if os.path.exists(out):
        return pickle.load(open(out, 'rb'))
    run, rel = overture(box)
    mid = lambda b: ((b['xmin'] + b['xmax']) / 2, (b['ymin'] + b['ymax']) / 2)
    data = {'release': rel,
            'bld': run('theme=buildings/type=building', ['bbox', 'subtype', 'class', 'height', 'num_floors'], lambda q: (
                *mid(q['bbox']), q['subtype'] or '', q['class'] or '', q['height'], q['num_floors']) if q['subtype'] or q['class'] or q['height'] or q['num_floors'] else None),
            'lu': run('theme=base/type=land_use', ['bbox', 'class', 'geometry'], lambda q: (q['class'] or '', q['geometry']))}
    os.makedirs(cache, exist_ok=True); pickle.dump(data, open(out, 'wb')); return data


def signs(raw, box_slots):
    """Shop sign points of a tile (after the building records of each slot), world x, z."""
    offs, out = struct.unpack_from('<1025I', raw, 4), []
    for slot, end in box_slots.items():
        o, b = end, offs[slot + 1]
        cx0, cz0 = slot_origin(slot)
        n = raw[o] if o < b else 0; o += 1
        for _ in range(n):
            if o + 6 > b: break
            x, z = struct.unpack_from('<HH', raw, o); out.append((x / 64 - 250 + cx0, z / 64 - 250 + cz0)); o += 6 + raw[o + 5]
    return out


def main():
    arg = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--') and '=' in a)
    box, cache, check = [float(v) for v in arg['bbox'].split(',')], arg.get('cache', '/tmp/korea-heights'), '--check' in sys.argv
    from scipy.spatial import cKDTree
    from sklearn.ensemble import HistGradientBoostingClassifier, HistGradientBoostingRegressor
    import shapely
    global slot_origin
    ov = fetch(box, cache)
    rows, tiles, shop = [], [], []
    for gx, gz, path in fill.tiles():
        lon, lat = LON0 + (gx + .5) * 16000 / KX, LAT0 - (gz + .5) * 16000 / KZ
        if not (box[0] - .1 < lon < box[2] + .1 and box[1] - .08 < lat < box[3] + .08): continue
        raw, recs = fill.decode(path, gx, gz); t = len(tiles); tiles.append((path, raw)); ends = {}
        offs = struct.unpack_from('<1025I', raw, 4)
        slot_origin = lambda s: ((gx * 32 + (s & 31)) * 500, (gz * 32 + (s >> 5)) * 500)
        s = 0
        for ob, hd, h8, cx, cz, area, pts in recs:
            while offs[s + 1] <= ob: s += 1
            ends[s] = ob + 4 + (4 * (hd & 15) or 6)
            rows.append((t, ob, hd, h8, cx, cz, area, len(pts)))
        shop += signs(raw, ends)
    R = np.array(rows, float); t, ob, hd, h8, X, Z, A, nv = R.T; hd = hd.astype(int)
    kind, est = hd >> 4 & 7, (hd >> 12 & 1).astype(bool); H = np.array([fill.dec_h8(v) for v in h8])
    hashed = np.array([h8[i] in fill.proc_heights(kind[i], X[i], Z[i]) for i in range(len(R))])
    lon, lat = LON0 + X / KX, LAT0 - Z / KZ
    inside = (lon > box[0]) & (lon < box[2]) & (lat > box[1]) & (lat < box[3])
    real, todo = ~est & ~hashed, est & hashed & (A >= MIN_A) & inside
    P = np.c_[X, Z]; use = np.where((real | todo) & (A >= MIN_A))[0]
    # Overture attributes by centre (5 m)
    b = ov['bld']; d, i = cKDTree(np.array([((q[0] - LON0) * KX, -(q[1] - LAT0) * KZ) for q in b])).query(P, distance_upper_bound=5)
    hit = np.isfinite(d); i = np.where(hit, i, 0); cat = lambda v: (lambda u: np.array([u.index(q) for q in v], float))(sorted(set(v)))
    sub, cls = (np.where(hit, np.minimum(cat([q[c] for q in b])[i], 250), np.nan) for c in (2, 3))
    num = lambda c: np.where(hit, np.array([q[c] or np.nan for q in b], float)[i], np.nan)
    oh, fl = num(4), num(5)
    geo = shapely.from_wkb([q[1] for q in ov['lu']]); poly = np.isin(shapely.get_type_id(geo), (3, 6)); geo = geo[poly]
    luc = cat([q[0] for q in ov['lu']])[poly]; size = shapely.area(geo)
    pi, gi = shapely.STRtree(geo).query(shapely.points(lon, lat), predicate='within'); o = np.lexsort((-size[gi], pi))
    lu = np.full(len(R), np.nan); lu[pi[o]] = np.minimum(luc[gi[o]], 250)  # the smallest area wins

    def near(mask, n):
        src = np.where(mask)[0]; d, j = cKDTree(P[src]).query(P[use], k=n + 1, workers=-1); j = src[j]
        d = np.where(j == use[:, None], 1e9, d); o = np.argsort(d, 1)[:, :n]
        return np.take_along_axis(d, o, 1), np.take_along_axis(j, o, 1)
    d1, j1 = near(real, 12); d2, j2 = near(real & (A >= 250), 8); every = cKDTree(P)
    w = 1 / (d2 + 30) / (.3 + np.abs(np.log(A[j2] / A[use][:, None]))); share = lambda j, k: (kind[j] == k).mean(1)
    count = lambda r: every.query_ball_point(P[use], r, return_length=True, workers=-1)
    Q = np.c_[np.log(A[use]), nv[use], lu[use], sub[use], cls[use], np.median(H[j1], 1), H[j1].max(1), H[j1][:, 0], d1[:, 0], d1[:, -1],
              np.median(H[j2], 1), H[j2][:, 0], (w * H[j2]).sum(1) / w.sum(1), d2[:, 0], d2[:, -1], share(j1, 6), share(j1, 2), share(j1, 1),
              share(j2, 6), share(j2, 1), share(j2, 4), count(100), count(300)]
    tr, a = real[use], A[use]
    held = ((np.floor(X[use] / 3000).astype(int) * 7 + np.floor(Z[use] / 3000).astype(int) * 13) % 5 == 0) if check else np.zeros(len(use), bool)
    reg = HistGradientBoostingRegressor(loss='absolute_error', max_iter=400, learning_rate=.08, max_leaf_nodes=63, categorical_features=[2, 3], random_state=1)
    clf = HistGradientBoostingClassifier(max_iter=250, learning_rate=.1, categorical_features=[2, 3], random_state=1)
    h = reg.fit(Q[tr & ~held], H[use][tr & ~held]).predict(Q)
    ind = clf.fit(Q[tr & ~held], kind[use][tr & ~held] == 6).predict_proba(Q)[:, 1]
    if check:
        for lo, hi in ((150, 420), (420, 1000), (1000, 3000), (3000, 1e9)):
            q = tr & held & (a >= lo) & (a < hi); e = h[q] - H[use][q]
            print(f'{lo}+ m2: {q.sum()} held out, mean error {np.abs(e).mean():.1f} m, {100 * (e > 10).mean():.1f}% over 10 m too tall, {100 * (e < -10).mean():.1f}% over 10 m too low')
        q = tr & held & (ind > P_IND); print(f'industrial: {100 * (kind[use][q] == 6).mean():.1f}% right of {q.sum()}')
    signed = np.zeros(len(R), bool)
    if shop: signed = np.isfinite(cKDTree(np.array(shop)).query(P, distance_upper_bound=40)[0])
    n = dict(known=0, lowered=0, industrial=0); touched = set()
    for m, r in enumerate(use):
        if not todo[r]: continue
        k, head, new = kind[r], hd[r], H[r]
        known = oh[r] if oh[r] >= 3 else fl[r] * FLOOR.get(k, 3.65) if fl[r] >= 1 else np.nan
        if known == known: new = known; n['known'] += 1
        elif h[m] < H[r] - .75: new = max(3.5, h[m]); n['lowered'] += 1
        if k == 3 and known != known and ind[m] > P_IND and not signed[r]:
            head = head & ~0xF70 | 6 << 4 | ROOF_IND[int(X[r]) + int(Z[r]) & 1] << 8; new = min(new, 14 if a[m] < 3000 else 20); n['industrial'] += 1
        if new < 26: head &= ~0x80  # the glass front belongs to towers
        v = fill.enc_h8(new)
        if v == h8[r] and head == hd[r]: continue
        struct.pack_into('<HB', tiles[int(t[r])][1], int(ob[r]), int(head), v); touched.add(int(t[r]))
    print(f"[estimate-korea-heights] {todo.sum()} hashed heights in the box: {n['known']} from Overture {ov['release']}, {n['lowered']} lowered, {n['industrial']} to industrial; {len(touched)} tiles")
    if not check:
        for q in touched: open(tiles[q][0], 'wb').write(fill.encode(tiles[q][1]))


if __name__ == '__main__':
    main()
