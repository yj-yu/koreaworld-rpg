#!/usr/bin/env python3
"""Paint Seoul terrain tile cover from the Sentinel-2 ground classes (public/korea/sg_*.bin), data step, runtime JS 0 B.

Outside Seoul the Korea streamer applies these classes at runtime; Seoul uses baked height tiles, so the same
built-up green is written into their cover bytes here. Only plain urban ground changes:
  - cover 0 -> 2 lawn          where the satellite sees a built-up green group (class 8)
  - cover 0 -> 15 shaded lawn  where it sees a tree group (class 10; the chunk worker plants broadleaf trees there)
Every other cover (lawn, forest, water, sand, school dirt, campus, stone, farmland) and every height value stays.
Vertices within road half width + 6 m, 2 m of a building or 8 m of a community prop (scripts/lib/seoul-road-cells.mjs)
and outside Seoul (scripts/lib/seoul-inside-mask.mjs) are left alone. School grounds and parking lots keep their
baked plates, so classes 1 to 7 and 20+ are not painted here.
Idempotent: a second run changes nothing. Afterwards run node scripts/regen-bldg-derived.mjs (bakes read terrain cover).
Usage: python3 scripts/paint-sentinel-seoul.py [--check]
"""
import json, os, struct, subprocess, sys, tempfile, zlib
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHECK = '--check' in sys.argv
SG_N, SG_CELL, SG_T = 1600, 10, 16000
sg_cache = {}


def sg_tile(gx, gz):
    k = (gx, gz)
    if k not in sg_cache:
        fp = os.path.join(ROOT, f'public/korea/sg_{gx}_{gz}.bin')
        sg_cache[k] = np.frombuffer(zlib.decompress(open(fp, 'rb').read(), -15)[8:], np.uint8).reshape(SG_N, SG_N) if os.path.exists(fp) else None
    return sg_cache[k]


def sg_at(xs, zs):
    """Class at the nearest 10 m sg point for world x (cols) and z (rows) arrays."""
    X = (np.round(xs / SG_CELL) * SG_CELL).astype(np.int64)[None, :] + 0 * zs[:, None].astype(np.int64)
    Z = (np.round(zs / SG_CELL) * SG_CELL).astype(np.int64)[:, None] + 0 * xs[None, :].astype(np.int64)
    gx, gz = np.floor_divide(X, SG_T), np.floor_divide(Z, SG_T)
    out = np.zeros(X.shape, np.uint8)
    for a, b in set(zip(gx.ravel().tolist(), gz.ravel().tolist())):
        t = sg_tile(a, b)
        if t is None: continue
        m = (gx == a) & (gz == b)
        out[m] = t[(Z[m] - b * SG_T) // SG_CELL, (X[m] - a * SG_T) // SG_CELL]
    return out


man = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))
tpl, G = man['terrain']['template'], man['grid']
mfp = os.path.join(tempfile.gettempdir(), 'seoul-road-cells.bin')
subprocess.run(['node', os.path.join(ROOT, 'scripts/lib/seoul-road-cells.mjs'), mfp], check=True)
RM = np.fromfile(mfp, np.uint8).reshape(G['nz'], G['nx'])
ifp = os.path.join(tempfile.gettempdir(), 'seoul-inside-mask.bin')
subprocess.run(['node', os.path.join(ROOT, 'scripts/lib/seoul-inside-mask.mjs'), ifp], check=True)
IM = np.fromfile(ifp, np.uint8).reshape(G['nz'], G['nx'])
changed_tiles, counts = 0, {2: 0, 15: 0}
for k in man['terrain']['tiles']:
    tx, tz = map(int, k.split(','))
    fp = os.path.join(ROOT, 'public', tpl.replace('{tx}', str(tx)).replace('{tz}', str(tz)))
    b = bytearray(open(fp, 'rb').read())
    cell, n, halo = struct.unpack_from('<HHH', b, 10)
    cov = np.frombuffer(b, np.uint8, n * n, 16 + n * n * 2).reshape(n, n).copy()
    xs = (tx * 1000 + (np.arange(n) - halo) * cell).astype(np.float64)
    zs = (tz * 1000 + (np.arange(n) - halo) * cell).astype(np.float64)
    gi = np.clip(np.round((xs - G['x0']) / G['cell']).astype(int), 0, G['nx'] - 1)
    gj = np.clip(np.round((zs - G['z0']) / G['cell']).astype(int), 0, G['nz'] - 1)
    ok = (cov == 0) & (RM[gj[:, None], gi[None, :]] == 0) & (IM[gj[:, None], gi[None, :]] == 1)
    if not ok.any(): continue
    sg = sg_at(xs, zs)
    new = cov.copy()
    new[ok & (sg == 8)] = 2
    new[ok & (sg == 10)] = 15
    if (new != cov).any():
        changed_tiles += 1
        for c in counts: counts[c] += int(((new != cov) & (new == c)).sum())
        if not CHECK:
            b[16 + n * n * 2:16 + n * n * 3] = new.tobytes()
            open(fp, 'wb').write(b)
print(f'[paint-sentinel-seoul] tiles {changed_tiles}, vertices -> lawn {counts[2]}, tree-group lawn {counts[15]}' + (' (check)' if CHECK else ''))
if CHECK and changed_tiles: sys.exit(1)
