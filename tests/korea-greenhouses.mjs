// Plastic greenhouses of the nationwide tiles (scripts/mark-korea-greenhouses.py) and the rows that stand on them (public/props/greenhouses.js).
//  1. Tiles: every record with header bit 13 is kind 6, of estimated height (bit 12) and low, bit 14 (a storage tank, tests/korea-tanks.mjs) and bit 15 stay clear, and Icheon and Gwangju have them.
//  2. Rows: a field of greenhouses gets one row per 7 m across it, a single narrow house one along it, all within the outline. A factory gets none.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';
import * as sp from '../src/street-props.js';
import { rnd } from '../src/chunk-decode.js';
import { make } from '../public/props/greenhouses.js';

let green = 0;
for (const f of fs.readdirSync('public/korea').filter(f => /^m_-?\d+_-?\d+\.bin$/.test(f))) {
  const u8 = zlib.inflateRawSync(fs.readFileSync(`public/korea/${f}`));
  for (let sl = 0; sl < 1024; sl++) {
    const o0 = u8.readUInt32LE(4 + sl * 4), o1 = u8.readUInt32LE(8 + sl * 4);
    if (o1 <= o0 + 2) continue;
    let o = o0 + 2;
    for (let n = u8.readUInt16LE(o0); n--;) {
      const hd = u8.readUInt16LE(o);
      if (hd >> 15 || (hd >> 13) === 3) assert.fail(`${f}: header ${hd.toString(16)}`);
      if (hd >> 13 & 1) { green++; assert.ok((hd >> 4 & 7) === 6 && hd >> 12 & 1 && !(hd & 0x80) && u8[o + 2] <= 7, `${f}: header ${hd.toString(16)}`); }
      o += 4 + ((hd & 15) * 4 || 6);
    }
    assert.ok(o <= o1, `${f}: slot ${sl} ends where the next begins`);
  }
}
assert.ok(green > 5000, `${green} greenhouses`);

const G = make({ THREE, ...sp, rnd }), H = () => 10;
const box = (w, d, h, k = 7, a = 0) => { const pts = [[0, 0], [w, 0], [w, d], [0, d]].flatMap(([x, z]) => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)]); return { pts, k, top: 10 + h }; };
const field = G.place({ coll: [box(140, 70, 1.6, 7, .4)], H });
assert.equal(field.length, 20);
for (const r of field) {
  assert.ok(Math.abs(r.s[0] - 35.15) < .01 && Math.abs(r.s[2] * 2 - 7) < .2, `rows cross the field: ${r.s}`);
  const u = r.x * Math.cos(.4) + r.z * Math.sin(.4), v = r.z * Math.cos(.4) - r.x * Math.sin(.4);
  assert.ok(u > 3 && u < 137 && Math.abs(v - 35) < .01, 'inside the outline');
  assert.ok(Math.abs(Math.sin(r.yaw + .4 + Math.PI / 2)) < 1e-6 || Math.abs(Math.sin(r.yaw + .4 - Math.PI / 2)) < 1e-6, 'turned with the field');
}
const one = G.place({ coll: [box(80, 7, 1.6)], H });
assert.equal(one.length, 1); assert.ok(one[0].s[0] > 39);
assert.equal(G.place({ coll: [box(80, 40, 7, 6), box(80, 40, 1.6, 3)], H }).length, 0, 'factories and shops have no rows');
const g = G.buildGeometry(); assert.ok(g.index.count / 3 <= 32, `${g.index.count / 3} triangles a row`);
console.log(`korea-greenhouses: ok (${green} greenhouses, ${g.index.count / 3} triangles a row)`);
