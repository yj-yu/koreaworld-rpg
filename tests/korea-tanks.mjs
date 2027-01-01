// Storage tanks of the nationwide tiles (scripts/mark-korea-tanks.py) and the shapes that stand on them (public/props/tanks.js).
//  1. Tiles: every record with header bit 14 is round, of 9 to 13 corners, never a greenhouse as well, and every kind occurs. Every tile passes the loader's own check.
//  2. Shapes: each kind stands on its own corner count only, covers the plain block, and stays light.
//  3. The older layer of round buildings (industry.js) leaves marked tanks alone, and no car park is laid out beside them.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';
import * as sp from '../src/street-props.js';
import { rnd } from '../src/chunk-decode.js';
import { regionPack } from '../src/region-pack.js';
import { isTank, storageTank } from '../public/structs/storage-tank.js';
import { KIND, make } from '../public/props/tanks.js';
import { make as industry } from '../public/props/industry.js';
import { make as yards } from '../public/props/block-yards.js';

const seen = {}, turn = (u8, o, n) => { let s = 0; for (let i = 0; i < n; i++) { const a = o + i * 4, b = o + (i + 1) % n * 4; s += u8.readUInt16LE(a) * u8.readUInt16LE(b + 2) - u8.readUInt16LE(b) * u8.readUInt16LE(a + 2); } return s; };
for (const f of fs.readdirSync('public/korea').filter(f => /^m_-?\d+_-?\d+\.bin$/.test(f))) {
  const u8 = zlib.inflateRawSync(fs.readFileSync(`public/korea/${f}`));
  regionPack(u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.length), true); // the check the game makes: one bad slot and the whole 16 km tile stays empty
  for (let sl = 0; sl < 1024; sl++) {
    const o0 = u8.readUInt32LE(4 + sl * 4), o1 = u8.readUInt32LE(8 + sl * 4);
    if (o1 <= o0 + 2) continue;
    let o = o0 + 2;
    for (let n = u8.readUInt16LE(o0); n--;) {
      const hd = u8.readUInt16LE(o), nv = hd & 15;
      if (hd >> 14 & 1) { assert.ok(KIND[nv] && !(hd >> 13 & 1), `${f}: header ${hd.toString(16)}`); seen[KIND[nv]] = (seen[KIND[nv]] || 0) + 1; assert.ok(turn(u8, o + 4, nv) > 0, `${f}: outline wound the other way`); }
      o += 4 + (nv * 4 || 6);
    }
  }
}
for (const [k, least] of Object.entries({ tank: 1500, open: 100, lng: 40, silo: 50, sphere: 8 })) assert.ok(seen[k] >= least, `${seen[k]} of ${k}`);

const L = { THREE, ...sp, rnd }, G = make(L), H = () => 10;
const round = (n, r, x, z) => { const pts = Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * 2 * Math.PI), z + r * Math.sin(i / n * 2 * Math.PI)]).flat(); return { pts, x0: x - r, x1: x + r, z0: z - r, z1: z + r, top: 22, vat: 1, fittedRoof: true }; };
const farm = [round(12, 12, 100, 100), round(12, 12, 140, 100), round(12, 12, 100, 140), round(9, 30, 200, 200), round(13, 40, 320, 200)];
assert.deepEqual(['tank', 'open', 'lng', 'silo', 'sphere'].map(k => G.place({ coll: farm, H }, k).length), [3, 1, 1, 0, 0]);
for (const t of G.place({ coll: farm, H }, 'tank')) assert.ok(t.s[0] > 12 && t.s[0] < 12.4 && t.y < 10 && t.y + t.s[1] > 22, `covers the block: ${t.s}`);
assert.equal(G.place({ coll: farm.map(b => ({ ...b, vat: undefined })), H }, 'tank').length, 0, 'other round buildings stay');
const tris = Object.values(KIND).map(k => { const g = G.buildGeometry(k); assert.ok(g.index.count / 3 <= 600, `${k}: ${g.index.count / 3} triangles`); return `${k} ${g.index.count / 3}`; });

// the plain body the tile worker builds: closed ring and top, as high as the record says, floating roof lower
for (const n of [9, 12]) {
  const w = { p: [], tri: [], v(...a) { this.p.push(a[0], a[1], a[2]); }, t(...a) { this.tri.push(a); } }, coll = [], b = { ...round(n, 12, 100, 100), h: 12, k: 7, flags: 1 };
  assert.ok(isTank(b) && !isTank({ ...b, flags: 0 }) && !isTank({ ...b, k: 3 }) && storageTank(b, w, coll, H));
  assert.equal(w.tri.length, 2 * n + n - 2); assert.equal(w.p.length, (n + 1) * 9);
  assert.ok(w.tri.flat().every(i => i >= 0 && i < w.p.length / 3));
  const tops = w.p.filter((_, i) => i % 3 === 1); assert.ok(Math.abs(Math.max(...tops) - (n === 9 ? 8.8 + 13.2 * .7 : 22)) < 1e-9 && Math.min(...tops) === 8.8);
  assert.ok(coll.length === 1 && coll[0].vat && coll[0].top === 22 && coll[0].k === undefined);
}

const bAt = list => (x, z) => list.filter(b => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1), none = () => false;
const I = industry(L), old = list => { [...I.placeSteps({ tx: 0, tz: 0, coll: list, bAt: bAt(list), rd: none, H })]; return I.placeSteps.last.tanks; };
assert.equal(old(farm), 0); assert.equal(old(farm.map(b => ({ ...b, vat: undefined }))), 3);
const Y = yards(L), stalls = list => { [...Y.placeSteps({ tx: 0, tz: 0, coll: list, bAt: bAt(list), rd: none, H, bare: true })]; return Y.placeSteps.last.stalls; };
const park = Array.from({ length: 36 }, (_, i) => round(12, 12, 100 + i % 6 * 56, 100 + (i / 6 | 0) * 56));
const near = list => stalls(list).filter(s => { const x = s.x ?? s[0], z = s.z ?? s[1]; return park.some(b => Math.hypot(x - (b.x0 + b.x1) / 2, z - (b.z0 + b.z1) / 2) < (b.x1 - b.x0) * .75 + 8); }).length;
const plain = near(park.map(b => ({ ...b, vat: undefined }))), now = near(park);
assert.ok(plain > 0 && now === 0, `stalls beside tanks: ${plain} before, ${now} now`);
console.log(`korea-tanks: ok (${JSON.stringify(seen)}, triangles: ${tris.join(', ')})`);
