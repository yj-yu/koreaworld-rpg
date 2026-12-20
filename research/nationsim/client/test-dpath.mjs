// Compact path block (tiles.py header flag bit6, path_codec "delta"): JS decoder, positionAt and underAt against the
// Python fixture; the same tile with the bit4 and bit5 blocks gives the same records, waypoints within 0.55 m per
// axis, the same fractions and underground flags; readers without bit6 see the records and no paths; the feed
// follows the waypoints; JS and Python decode the same paths from every hour pack of public/nationsim/tiles
// (recoded to the compact block by Python when they are baked with the bit4 block), with the decode time per pack.
// Run: NSIM_PY=<python with numpy> node research/nationsim/client/test-dpath.mjs
//      (fixture: python research/nationsim/tests/fixture_dpath.py)
import { python, hasNumpy } from '../../../scripts/lib/python.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { decodeTile, positionAt, underAt, unpackHour, start } from './nationsim-feed.js';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../..');
const PY = process.env.NSIM_PY || python;
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const buf = ab(fs.readFileSync(path.join(here, 'fixture-tile-dpath.bin')));
const rawBuf = ab(fs.readFileSync(path.join(here, 'fixture-tile-dpath-raw.bin')));
const exp = JSON.parse(fs.readFileSync(path.join(here, 'fixture-dpath-expected.json'), 'utf8'));
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);
const strip = ({ path: _p, ug: _u, ...rest }) => rest;

// 1. decoder: waypoints, underground flags, positions and underAt equal Python
const T = decodeTile(buf), W = decodeTile(rawBuf);
assert.equal(T.flags, exp.flags); assert.equal(T.flags & 64, 64); assert.equal(T.flags & 16, 0); assert.equal(T.flags & 32, 32);
assert.equal(W.flags & 64, 0); assert.equal(W.flags & 48, 48);
let paths = 0, under = 0;
T.recs.forEach((r, i) => {
  const e = exp.recs[i];
  if (e.path === null) assert.equal(r.path, undefined, `rec ${i} no path`);
  else {
    paths++;
    assert.equal(r.path.length, e.path.length + 3, `rec ${i} path length (+ 'to')`);
    e.path.forEach((v, k) => assert.equal(r.path[k], v, `rec ${i} path ${k}`));
    assert.deepEqual(r.path.slice(-3), [r.tx, r.tz, 1], 'path ends at to');
  }
  assert.deepEqual(r.ug ?? null, e.ug, `rec ${i} ug`);
  exp.query_ms.forEach((q, k) => {
    const [x, z] = positionAt(r, q);
    near(x, e.pos[k][0], 1e-6, `rec ${i} x at ${q}`); near(z, e.pos[k][1], 1e-6, `rec ${i} z at ${q}`);
    assert.equal(underAt(r, q), e.under[k], `rec ${i} under at ${q}`);
    under += e.under[k];
  });
});
assert.equal(paths, 6); assert.ok(under >= 10, 'some queries underground');

// 2. against the bit4 codec: same records, waypoints within 0.55 m per axis, same fractions and flags
T.recs.forEach((r, i) => {
  const w = W.recs[i];
  assert.deepEqual(strip(r), strip(w), `rec ${i} fields`);
  assert.equal(r.path?.length, w.path?.length, `rec ${i} path length`);
  assert.deepEqual(r.ug, w.ug, `rec ${i} ug`);
  if (r.path) r.path.forEach((v, k) => (k % 3 === 2 ? assert.equal(v, w.path[k]) : near(v, w.path[k], 0.55 + 1e-9, `rec ${i} path ${k}`)));
});
const a = new Uint8Array(buf), b = new Uint8Array(rawBuf), recEnd = 56 + T.recs.length * 30;
assert.deepEqual(a.subarray(0, 5), b.subarray(0, 5)); assert.deepEqual(a.subarray(6, recEnd), b.subarray(6, recEnd));
assert.ok(a.length < b.length, 'smaller');

// 3. readers without bit6 (header flags without 64: bit5 alone is ignored without bit4) decode the same records
const old = a.slice(); old[5] &= ~64;
assert.deepEqual(decodeTile(old.buffer).recs, W.recs.map(strip));

// 4. feed: segmentsNear follows the waypoints, carries path and under
const hour = 10, utcAt = s => ((hour * 3600 + s) * 1000) * 25 / 1000;
let nowS = 60;
globalThis.fetch = async (u) => (String(u).endsWith(`nsim_${T.tx}_${T.tz}_${hour}.bin`) ? { ok: true, arrayBuffer: async () => buf } : { ok: false });
const c = [T.tx * 1000 + 500, T.tz * 1000 + 500];
const H = start({ staticBase: 'https://cdn.example/nsim', getPlayerXZ: () => c, nowMs: () => utcAt(nowS) });
for (let i = 0; i < 50 && H.busy(); i++) await new Promise(r => setTimeout(r, 5));
const segs = H.segmentsNear(c[0], c[1], 5000), r7 = T.recs.find(r => r.id === 7), s7 = segs.find(s => s.id === 7);
assert.deepEqual(s7.path, r7.path); assert.equal(s7.under, true, 'agent 7 in the subway at 60 s');
const p7 = positionAt(r7, (hour * 3600 + nowS) * 1000); near(s7.x, p7[0], 1e-6, 'feed x'); near(s7.z, p7[1], 1e-6, 'feed z');
assert.ok(!('under' in segs.find(s => s.id === 123456)), 'no path, no under field');
H.stop();

// 5. real trips: every hour pack of the committed demo tiles, JS and Python decode the same paths (hash of the
// waypoint doubles and flags); decode time per pack
const dir = path.join(root, 'public/nationsim/tiles'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nsim-dpath-'));
const py = `
import sys, json, hashlib, glob, os
sys.path.insert(0, sys.argv[1])
import numpy as np
from nationsim import tiles, bake_static
out = {}
for f in sorted(glob.glob(os.path.join(sys.argv[2], "nsim_h*.bin"))):
    h = int(f.rsplit("_h", 1)[1][:-4])
    m = {k: tiles.recode(b) for k, b in bake_static.unpack_hour(open(f, "rb").read()).items()}
    open(os.path.join(sys.argv[3], os.path.basename(f)), "wb").write(bake_static.pack_hour(m, h))
    sha, n, w = hashlib.sha256(), 0, 0
    for b in m.values():
        d = tiles.decode_tile(b)
        for i, p in enumerate(d.get("path") or ()):
            if p is None: continue
            n, w = n + 1, w + p.shape[0]
            sha.update(np.uint32(d["id"][i]).tobytes()); sha.update(np.ascontiguousarray(p, "<f8").tobytes())
            if "under" in d: sha.update(d["under"][i].astype(np.uint8).tobytes())
    out[h] = [sha.hexdigest(), n, w]
print(json.dumps(out))`;
const truth = hasNumpy(PY) ? JSON.parse(execFileSync(PY, ['-c', py, path.join(root, 'research'), dir, tmp], { env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' }, maxBuffer: 1 << 26 }).toString()) : null;
if (!truth) console.warn('Python or NumPy unavailable (NSIM_PY): reference comparison skipped');
if (truth) {
  let trips = 0, wps = 0, worst = 0, worstH = -1, bytes = 0;
  for (const [h, [hex, n, w]] of Object.entries(truth)) {
    const pk = ab(fs.readFileSync(path.join(tmp, `nsim_h${h}.bin`))), t0 = performance.now();
    let tiles = [];
    for (let rep = 0; rep < 3; rep++) tiles = [...unpackHour(pk).values()].map(decodeTile);
    const ms = (performance.now() - t0) / 3;
    if (ms > worst) { worst = ms; worstH = +h; }
    const sha = crypto.createHash('sha256');
    let cn = 0, cw = 0;
    for (const t of tiles) for (const r of t.recs) {
      if (!r.path) continue;
      cn++; cw += r.path.length / 3 - 1;
      const id = new Uint32Array([r.id]); sha.update(new Uint8Array(id.buffer));
      sha.update(new Uint8Array(new Float64Array(r.path.slice(0, -3)).buffer));
      if (t.flags & 32) sha.update(Uint8Array.from(r.ug));
    }
    assert.equal(cn, n, `hour ${h} paths`); assert.equal(cw, w, `hour ${h} waypoints`);
    assert.equal(sha.digest('hex'), hex, `hour ${h}: JS and Python paths differ`);
    trips += n; wps += w; bytes += pk.byteLength;
  }
  assert.ok(trips > 1000, 'many real trips');
  console.log(`real trips: ${trips} paths, ${wps} waypoints, ${(bytes / 1e6).toFixed(2)} MB of packs; JS = Python; slowest pack decode ${worst.toFixed(1)} ms (hour ${worstH})`);
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`ok: ${T.recs.length} records, compact block decoded like Python and like the bit4 codec (0.55 m); old readers see the records; feed follows the waypoints`);
