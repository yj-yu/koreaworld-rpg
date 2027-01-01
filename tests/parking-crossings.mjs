// 길가 주차 금지 구역 검사(scripts/lib/parking-clear.mjs, bake-alley-parking.mjs, bake-regional-parking.mjs):
// 서울 골목 주차가 교차로 횡단보도,정지선 판(앞뒤 1 m), 횡단보도 앞뒤 10 m, 모퉁이 5 m, 가게 점 옆(10 m)에 없고,
// 서울 밖 갓길 주차 표본도 가게 점 옆에 없는지. 금지 구역은 차체 직사각형(4.7 x 1.9 m)과 겹침으로, 가게 점은 0.2 m 여유를 두고 본다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeChunk } from '../src/chunk-decode.js';
import { parkingClearZones, clearParkedTile } from '../scripts/lib/parking-clear.mjs';
import { cellOf } from '../scripts/lib/korea-cells.mjs';

const CH = 'public/chunks', roads = [], shops = new Map();
for (const f of fs.readdirSync(CH)) {
  let m = f.match(/^c_(-?\d+)_(-?\d+)\.bin$/);
  if (m) { const b = fs.readFileSync(`${CH}/${f}`); roads.push(decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)).roads); continue; }
  m = f.match(/^s_(-?\d+)_(-?\d+)\.json$/);
  if (m) for (const [x, z, , , label] of JSON.parse(fs.readFileSync(`${CH}/${f}`, 'utf8'))) if (label) { const sx = x, sz = z, k = Math.floor(sx / 50) + ',' + Math.floor(sz / 50); (shops.get(k) || shops.set(k, []).get(k)).push([sx, sz]); }
}
const clear = parkingClearZones(roads, fs.readFileSync('public/data/seoul-crossings.bin'));
assert.ok(clear.pads > 50000 && clear.corners > 50000, `clear zones: ${clear.pads} pads, ${clear.corners} corners`);
// A path can parallel a service lane, cross the middle of a car or end
// just across a grid boundary. Elevated paths do not occupy the road.
{
  const band = (c, flags = 0) => parkingClearZones([[{ c, w: 2.6, flags, pts: [49, 0, 49, 0, 49, 120] }]]);
  for (const c of [6, 7]) {
    const zone = band(c);
    assert.equal(zone.walks, 1);
    assert.ok(zone.hit(51.54, 60, 0, 1, 2.35, .95), 'parallel, including clearance');
    assert.ok(!zone.hit(51.56, 60, 0, 1, 2.35, .95), 'alongside, outside the band');
    assert.ok(zone.hit(52.8, 60, 1, 0, 2.35, .95), 'front end across path');
    assert.ok(zone.hit(49, -2.69, 0, 1, 2.35, .95), 'approach to end');
    assert.ok(!zone.hit(49, -2.71, 0, 1, 2.35, .95), 'beyond end');
    assert.ok(!band(c, 1).hit(49, 60, 0, 1, 2.35, .95), 'under bridge');
  }
  assert.ok(!band(5).hit(49, 60, 0, 1, 2.35, .95), 'service lane alone');
}
// The old SUV and sedan blocked the path by Bongcheon-ro 467.
// Reinsert both between valid rows to check byte order during compaction.
{
  const tile = fs.readFileSync('public/data/parking/p_-2_4.bin');
  const extra = Buffer.from('49865768b900d78544683902', 'hex');
  const old = Buffer.concat([tile.subarray(0, 14), extra, tile.subarray(14)]);
  old.writeUInt32LE(tile.readUInt32LE(4) + 2, 4);
  assert.deepEqual(clearParkedTile(old, -2, 4, clear), tile, 'Bongcheon-ro footpath');
}
// Hangang-daero by Yongsan Station. The marked side arm used to have a
// procedurally placed car 4.21 m from its crossing centre. Restore it in
// memory only. Recompilation must keep every other row byte for byte.
{
  const tile = fs.readFileSync('public/data/parking/p_-1_2.bin');
  const old = Buffer.concat([tile, Buffer.from('ed49c30f2604', 'hex')]);
  old.writeUInt32LE(tile.readUInt32LE(4) + 1, 4);
  const zones = parkingClearZones([], fs.readFileSync('public/data/seoul-crossings.bin'));
  assert.deepEqual(clearParkedTile(old, -1, 2, zones), tile, 'Yongsan crossing did not clear parked car');
  assert.deepEqual(clearParkedTile(tile, -1, 2, zones), tile, 'parking repair is not stable');
}
// Teheran-ro. Restoring the six synthetic cars in memory catches
// the five placements missed by checking the SXWK bands alone.
{
  const tile = fs.readFileSync('public/data/parking/p_2_3.bin');
  const extra = Buffer.from('5f4702678e0586476f670e021f2c1d750e05862b67738e02a13c0e82cf0405390e834e00','hex');
  const old = Buffer.concat([tile, extra]);
  old.writeUInt32LE(tile.readUInt32LE(4) + 6, 4);
  const marks = parkingClearZones([], fs.readFileSync('public/data/seoul-crossings.bin'));
  assert.equal(clearParkedTile(old, 2, 3, marks).length, tile.length + 5*6);
  assert.deepEqual(clearParkedTile(old, 2, 3, clear), tile, 'Teheran-ro approaches and corners');
}
const beside = (pts, x, z, fx, fz) => pts.some(([sx, sz]) => { const u = (sx - x) * fx + (sz - z) * fz, v = Math.abs(-(sx - x) * fz + (sz - z) * fx); return Math.abs(u) < 3.35 - 0.2 && v > 1.2 && v < 9.8; });
let n = 0, zone = 0, shop = 0;
for (const f of fs.readdirSync('public/data/parking').filter(f => /^p_/.test(f))) {
  const [, X, Z] = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/).map(Number), b = fs.readFileSync(`public/data/parking/${f}`);
  for (let i = 0, c = b.readUInt32LE(4); i < c; i++) {
    const o = 8 + i * 6, x = X * 2000 + b.readUInt16LE(o) * 0.05, z = Z * 2000 + b.readUInt16LE(o + 2) * 0.05, y = b[o + 4] * Math.PI / 128, fx = Math.sin(y), fz = Math.cos(y); n++;
    if (clear.hit(x, z, fx, fz, 2.35, 0.95)) zone++;
    const near = []; for (let a = -1; a <= 1; a++) for (let bb = -1; bb <= 1; bb++) near.push(...(shops.get((Math.floor(x / 50) + a) + ',' + (Math.floor(z / 50) + bb)) || []));
    if (beside(near, x, z, fx, fz)) shop++;
  }
}
assert.ok(n > 120000, `Seoul alley cars: ${n}`);
assert.equal(zone, 0, `${zone} of ${n} Seoul alley cars on a ground path, crosswalk, stop line, within 10 m of a crosswalk or 5 m of a corner`);
assert.equal(shop, 0, `${shop} of ${n} Seoul alley cars beside a shop`);
let m2 = 0, shop2 = 0;
for (const f of fs.readdirSync('public/data/parking-kr').sort().filter((_, i) => i % 5 === 0)) {
  const [, X, Z] = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/).map(Number), b = fs.readFileSync(`public/data/parking-kr/${f}`);
  for (let i = 0, c = b.readUInt32LE(4); i < c; i += 5) {
    const o = 8 + i * 6, x = X * 6000 + b.readUInt16LE(o) * 0.15, z = Z * 6000 + b.readUInt16LE(o + 2) * 0.15, y = b[o + 4] * Math.PI / 128; m2++;
    const tx = Math.floor(x / 500), tz = Math.floor(z / 500), near = [];
    for (let a = -1; a <= 1; a++) for (let bb = -1; bb <= 1; bb++) near.push(...cellOf(tx + a, tz + bb).s);
    if (beside(near, x, z, Math.sin(y), Math.cos(y))) shop2++;
  }
}
assert.ok(m2 > 10000, `regional sample: ${m2}`);
assert.equal(shop2, 0, `${shop2} of ${m2} sampled regional cars beside a shop`);
console.log(`[PASS] parking clear zones: ${n} Seoul alley cars (${clear.pads} crossing zones, ${clear.corners} corners, ${clear.walks} path segments): 0 in zones, 0 beside shops; ${m2} regional samples: 0 beside shops`);
