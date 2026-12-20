// Busan demo tiles (public/nationsim/tiles-busan, bake_seoul_tiles.py --area busan --calib kosis --detail metro
// --ident --paths --travel table): the JS decoder reads every hour pack like Python (paths, underground flags of
// the regional rail legs), the feed with staticBase pointing there and pack: true serves agents around Seomyeon and
// Haeundae, and the manifest matches the files.
// Run: NSIM_PY=<python with numpy> node research/nationsim/client/test-busan.mjs
import { python, hasNumpy } from '../../../scripts/lib/python.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { decodeTile, unpackHour, start } from './nationsim-feed.js';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../..');
const dir = path.join(root, 'public/nationsim/tiles-busan');
if (!fs.existsSync(path.join(dir, 'manifest.json'))) { console.log('skip: Busan demo not baked'); process.exit(0); }
const PY = process.env.NSIM_PY || python;
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
assert.equal(m.area, 'busan'); assert.equal(m.layout, 'pack'); assert.equal(m.path_codec, 'delta'); assert.equal(m.detail, 'metro');
let bytes = 0;
for (let h = 0; h < 24; h++) bytes += fs.statSync(path.join(dir, `nsim_h${h}.bin`)).size;
assert.equal(bytes, m.bytes); assert.ok(bytes < 4e6, 'under 4 MB');

// 1. JS = Python for every pack (hash of ids, waypoint doubles and underground flags)
const py = `
import sys, json, hashlib, glob, os
sys.path.insert(0, sys.argv[1])
import numpy as np
from nationsim import tiles, bake_static
out = {}
for f in sorted(glob.glob(os.path.join(sys.argv[2], "nsim_h*.bin"))):
    h = int(f.rsplit("_h", 1)[1][:-4])
    sha, n, u = hashlib.sha256(), 0, 0
    for b in bake_static.unpack_hour(open(f, "rb").read()).values():
        d = tiles.decode_tile(b)
        for i, p in enumerate(d.get("path") or ()):
            if p is None: continue
            n += 1
            sha.update(np.uint32(d["id"][i]).tobytes()); sha.update(np.ascontiguousarray(p, "<f8").tobytes())
            if "under" in d:
                sha.update(d["under"][i].astype(np.uint8).tobytes()); u += int(d["under"][i].any())
    out[h] = [sha.hexdigest(), n, u]
print(json.dumps(out))`;
const truth = hasNumpy(PY) ? JSON.parse(execFileSync(PY, ['-c', py, path.join(root, 'research'), dir], { env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' }, maxBuffer: 1 << 26 }).toString()) : null;
if (!truth) console.warn('Python or NumPy unavailable (NSIM_PY): reference comparison skipped');
let trips = 0, rail = 0;
for (let h = 0; h < 24; h++) {
  const tiles = [...unpackHour(ab(fs.readFileSync(path.join(dir, `nsim_h${h}.bin`)))).values()].map(decodeTile);
  assert.equal(tiles.length, m.hours[h], `hour ${h} tiles`);
  const sha = crypto.createHash('sha256');
  let n = 0, u = 0;
  for (const t of tiles) for (const r of t.recs) {
    if (!r.path) continue;
    n++;
    sha.update(new Uint8Array(new Uint32Array([r.id]).buffer));
    sha.update(new Uint8Array(new Float64Array(r.path.slice(0, -3)).buffer));
    if (t.flags & 32) { sha.update(Uint8Array.from(r.ug)); if (r.ug.some(Boolean)) u++; }
  }
  if (truth) { assert.equal(n, truth[h][1], `hour ${h} paths`); assert.equal(u, truth[h][2], `hour ${h} rail`); assert.equal(sha.digest('hex'), truth[h][0], `hour ${h}: JS and Python differ`); }
  trips += n; rail += u;
}
assert.ok(trips > 10000 && rail > 50, `${trips} paths, ${rail} with rail legs`);

// 2. feed: staticBase -> tiles-busan, one pack per game hour, agents near Seomyeon at 8:00 and Haeundae at 19:00
globalThis.fetch = async (u) => {
  const f = path.join(dir, path.basename(String(u)));
  return String(u).startsWith('https://cdn.example/nationsim/tiles-busan/') && fs.existsSync(f) ? { ok: true, arrayBuffer: async () => ab(fs.readFileSync(f)) } : { ok: false };
};
const to = (lat, lon) => [(lon - 126.978) * 111320 * Math.cos(37.5665 * Math.PI / 180), -(lat - 37.5665) * 110950];
for (const [hour, lat, lon, what] of [[8, 35.1578, 129.0592, 'Seomyeon'], [19, 35.1631, 129.1587, 'Haeundae']]) {
  const c = to(lat, lon), utc = (hour * 3600 + 600) * 25;
  const H = start({ staticBase: 'https://cdn.example/nationsim/tiles-busan', pack: true, getPlayerXZ: () => c, nowMs: () => utc });
  for (let i = 0; i < 200 && H.segmentsNear(c[0], c[1], 1500).length === 0; i++) await new Promise(r => setTimeout(r, 5));
  const segs = H.segmentsNear(c[0], c[1], 1500);
  H.stop();
  assert.ok(segs.length > 50, `${what} ${hour}:00: ${segs.length} agents`);
  console.log(`${what} ${hour}:00: ${segs.length} agents within 1.5 km, ${segs.filter(s => s.under).length} on rail`);
}
console.log(`ok: ${(bytes / 1e6).toFixed(2)} MB in 24 packs, ${trips} paths (${rail} with regional rail legs), JS = Python${truth ? '' : ' (skipped)'}`);
