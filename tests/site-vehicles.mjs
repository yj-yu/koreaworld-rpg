// 공사장 차량 자리(public/data/site-veh, scripts/bake-site-vehicles.mjs) 검사:
// 골목 주차와 같은 형식(6km 타일, 좌표 0.15 m), 차종 7(덤프트럭),8(소형 굴착기)만, 교통 종류 dump,excav가 움직이는 대수 0으로 있는지,
// 서울 청크 안 표본의 차체가 건물 안이나 차도 위(반폭 + 1 m)에 놓이지 않는지.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeChunk } from '../src/chunk-decode.js';

const D = 'public/data/site-veh', files = fs.readdirSync(D).filter(f => /^p_-?\d+_-?\d+\.bin$/.test(f));
assert.ok(files.length >= 150, `site tiles: ${files.length}`);
const spec = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')).agentSpec;
for (const k of ['dump', 'excav']) { const r = spec.find(s => s[0] === k); assert.ok(r && r[3] === 0 && r[1] === 'truck_1t' && r[2] === k, k); }
const cars = [], kinds = [0, 0];
for (const f of files) {
  const [, X, Z] = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/).map(Number), b = fs.readFileSync(`${D}/${f}`);
  assert.equal(b.readUInt32LE(0), 0x4b504c41, f);
  const n = b.readUInt32LE(4); assert.ok(n > 0, f); assert.equal(b.length, 8 + n * 6, f);
  for (let i = 0; i < n; i++) { const o = 8 + i * 6, m = b[o + 5]; assert.ok(m === 7 || m === 8, f); kinds[m - 7]++; cars.push([X * 6000 + b.readUInt16LE(o) * 0.15, Z * 6000 + b.readUInt16LE(o + 2) * 0.15, b[o + 4] * Math.PI / 128, m]); }
}
assert.ok(kinds[0] > 1000 && kinds[1] > 1000, `dump ${kinds[0]}, excav ${kinds[1]}`);
const cache = new Map(), chunk = (tx, tz) => {
  const k = tx + ',' + tz; if (cache.has(k)) return cache.get(k);
  const f = `public/chunks/c_${tx}_${tz}.bin`, r = fs.existsSync(f) ? fs.readFileSync(f) : null;
  const d = r && decodeChunk(r.buffer.slice(r.byteOffset, r.byteOffset + r.byteLength)); cache.set(k, d); return d;
};
const inPoly = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
let inBld = 0, onRoad = 0, n = 0;
for (const [x, z, yaw, m] of cars) {
  const tx = Math.floor(x / 500), tz = Math.floor(z / 500); if (!chunk(tx, tz)) continue;
  n++;
  const fx = Math.sin(yaw), fz = Math.cos(yaw), L = m === 7 ? 4 : 2.6, W = m === 7 ? 1.25 : 1.1, pts = [[x, z]];
  for (const a of [L, -L]) for (const s of [W, -W]) pts.push([x + fx * a + fz * s, z + fz * a - fx * s]);
  let b = false, r = false;
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const d = chunk(tx + dx, tz + dz); if (!d) continue;
    for (const B of d.buildings) if (!b && pts.some(([px, pz]) => inPoly(px, pz, B.pts))) b = true;
    for (const R of d.roads) if (!r && R.c <= 6) for (let i = 0; i + 3 < R.pts.length; i += 2) {
      const ax = R.pts[i], az = R.pts[i + 1], ex = R.pts[i + 2] - ax, ez = R.pts[i + 3] - az;
      if (pts.some(([px, pz]) => { const t = Math.max(0, Math.min(1, ((px - ax) * ex + (pz - az) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(ax + ex * t - px, az + ez * t - pz) < R.w * 0.5 + 1; })) { r = true; break; }
    }
  }
  inBld += b; onRoad += r;
}
assert.ok(n > 300, `Seoul samples: ${n}`);
assert.ok(inBld === 0, `${inBld} of ${n} site vehicles touch a building`);
assert.ok(onRoad === 0, `${onRoad} of ${n} site vehicles sit on a road`);
console.log(`[PASS] site vehicles: ${files.length} tiles, ${kinds[0]} dump + ${kinds[1]} excav, ${n} Seoul samples: 0 in buildings, 0 on roads`);
