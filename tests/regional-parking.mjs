// 서울 밖 갓길 주차 자리(public/data/parking-kr, scripts/bake-regional-parking.mjs) 검사:
// 6km 타일 형식(좌표 0.15 m), 차종 0..6, 서울 청크 칸에는 없음, 표본 차체가 건물 안이나 전국 도로 타일 차도(반폭) 위에 놓이지 않는지
// (서울 밖 교통 AI는 c4까지 달리고 세운 차를 피하지 않음).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cellOf, inPoly, segD } from '../scripts/lib/korea-cells.mjs';
import { parkedTilesIndex } from '../scripts/lib/parked-tiles.mjs';

const D = 'public/data/parking-kr', files = fs.readdirSync(D).filter(f => /^p_-?\d+_-?\d+\.bin$/.test(f));
assert.ok(files.length >= 500 && files.length < 4000, `regional parking tiles: ${files.length}`);
const cars = []; let total = 0;
for (const f of files) {
  const [, X, Z] = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/).map(Number), b = fs.readFileSync(`${D}/${f}`);
  assert.equal(b.readUInt32LE(0), 0x4b504c41, f);
  const n = b.readUInt32LE(4); assert.ok(n > 0, f); assert.equal(b.length, 8 + n * 6, f); total += n;
  for (let i = 0; i < n; i++) { const o = 8 + i * 6; assert.ok(b[o + 5] <= 6, f); if (i % 400 === 0) cars.push([X * 6000 + b.readUInt16LE(o) * 0.15, Z * 6000 + b.readUInt16LE(o + 2) * 0.15, b[o + 4] * Math.PI / 128]); }
}
assert.ok(total > 300000, `regional parked cars: ${total}`);
let seoul = 0, inBld = 0, onRoad = 0;
for (const [x, z, yaw] of cars) {
  const tx = Math.floor(x / 500), tz = Math.floor(z / 500), fx = Math.sin(yaw), fz = Math.cos(yaw), pts = [[x, z]];
  if (cellOf(tx, tz).seoul) { seoul++; continue; }
  for (const a of [2.3, -2.3]) for (const s of [0.9, -0.9]) pts.push([x + fx * a + fz * s, z + fz * a - fx * s]);
  let b = false, r = false;
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const c = cellOf(tx + dx, tz + dz);
    if (!b && c.b.some(B => pts.some(([px, pz]) => inPoly(px, pz, B)))) b = true;
    if (!r) for (const [hw, P, , br] of c.r) { if (br) continue; for (let i = 0; i + 3 < P.length && !r; i += 2) if (pts.some(([px, pz]) => segD(px, pz, P[i], P[i + 1], P[i + 2], P[i + 3]) < hw)) r = true; }
  }
  inBld += b; onRoad += r;
}
assert.equal(seoul, 0, `${seoul} regional cars inside Seoul chunks`);
assert.ok(inBld === 0, `${inBld} of ${cars.length} sampled cars touch a building`);
assert.ok(onRoad === 0, `${onRoad} of ${cars.length} sampled cars sit on a carriageway`);
// 런타임은 타일 목록에 있는 타일만 받는다(없는 타일 404). 굽기 뒤 목록이 맞아야 한다.
assert.equal(fs.readFileSync('public/data/parked-tiles.json', 'utf8'), parkedTilesIndex(), 'public/data/parked-tiles.json is stale (node scripts/lib/parked-tiles.mjs)');
console.log(`[PASS] regional parking: ${files.length} tiles, ${total} cars, ${cars.length} samples: 0 in Seoul, 0 in buildings, 0 on carriageways`);
