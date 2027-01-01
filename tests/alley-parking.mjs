// 골목 주차 차량 자리(public/data/parking, scripts/bake-alley-parking.mjs) 검사:
// 타일 형식, 서울 전역 수량, 표본 자리의 차체가 건물 안이나 간선 차도(c0~c2, 교통 AI가 다니는 길) 위에 놓이지 않는지.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createAlleys } from '../public/traffic-ext/alleys.js';
import { decodeChunk } from '../src/chunk-decode.js';

const D = 'public/data/parking', files = fs.readdirSync(D).filter(f => /^p_-?\d+_-?\d+\.bin$/.test(f));
assert.ok(files.length >= 150, `parking tiles: ${files.length}`);
const { chunks } = JSON.parse(fs.readFileSync('public/chunks/manifest.json'));
const tiles = Object.keys(chunks).map(k => 'p_' + k.split(',').map(i => Math.floor(i / 4)).join('_') + '.bin');
assert.deepEqual(new Set(tiles), new Set(files), 'parking fetches can use the existing chunk index at tile boundaries');

// On arrival the regional roads can still be loading. Exercise that first build, including
// a search that straddles each side of the Seoul parking survey.
function parkingAt(x, z) {
  const files = [], alleys = createAlleys({
    agents: [], edgeBuckets: new Map(), streamer: { roadWaysAround: () => [] },
    asset(path) { files.push(path); return 'data:,'; },
  });
  for (let i = 0; i < 40 && !alleys.stats.builds; i++) alleys.frame(1 / 30, x, z);
  assert.equal(alleys.stats.builds, 1);
  return files;
}
for (const [place, x, z] of [['Jeju', -40272, 449691], ['Jukdo', 157257, -45367], ['Yongpyong', 150917, -7383]])
  assert.deepEqual(parkingAt(x, z), [], place);
assert.deepEqual(parkingAt(0, 0), ['-1_-1', '-1_0', '0_-1', '0_0'].map(k => `data/parking/p_${k}.bin`));
for (const [x, z, edge] of [[21980, 3000, '10_1'], [-19980, 1000, '-10_0'], [9000, 17980, '4_8'], [5000, -15980, '2_-8']])
  assert.deepEqual(parkingAt(x, z), [`data/parking/p_${edge}.bin`]);
// Even inside the rectangle the easternmost column skips 10_0 and resumes at 10_1.
const previous = globalThis.__game;
try {
  globalThis.__game = { manifest: { chunks } };
  assert.deepEqual(parkingAt(21000, 2000), ['data/parking/p_10_1.bin']);
  assert.deepEqual(parkingAt(-40272, 449691), [], 'Jeju after the index loads');
} finally { if (previous === undefined) delete globalThis.__game; else globalThis.__game = previous; }

const cars = [];
for (const f of files) {
  const [, X, Z] = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/).map(Number), b = fs.readFileSync(`${D}/${f}`);
  assert.equal(b.readUInt32LE(0), 0x4b504c41, f);
  const n = b.readUInt32LE(4); assert.equal(b.length, 8 + n * 6, f);
  for (let i = 0; i < n; i++) { const o = 8 + i * 6, m = b[o + 5]; assert.ok(m <= 6, f); if (i % 50 === 0) cars.push([X * 2000 + b.readUInt16LE(o) * 0.05, Z * 2000 + b.readUInt16LE(o + 2) * 0.05, b[o + 4] * Math.PI / 128]); }
}
assert.ok(cars.length * 50 > 100000, `parked cars citywide: ~${cars.length * 50}`);
const cache = new Map(), chunk = (tx, tz) => {
  const k = tx + ',' + tz; if (cache.has(k)) return cache.get(k);
  const f = `public/chunks/c_${tx}_${tz}.bin`, r = fs.existsSync(f) ? fs.readFileSync(f) : null;
  const d = r && decodeChunk(r.buffer.slice(r.byteOffset, r.byteOffset + r.byteLength)); cache.set(k, d); return d;
};
const inPoly = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
let inBld = 0, onArterial = 0, n = 0;
for (const [x, z, yaw] of cars.filter((_, i) => i % 3 === 0)) {
  n++;
  const fx = Math.sin(yaw), fz = Math.cos(yaw), pts = [[x, z]];
  for (const a of [2.3, -2.3]) for (const s of [0.9, -0.9]) pts.push([x + fx * a + fz * s, z + fz * a - fx * s]);
  const tx = Math.floor(x / 500), tz = Math.floor(z / 500);
  let b = false, r = false;
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const d = chunk(tx + dx, tz + dz); if (!d) continue;
    for (const B of d.buildings) if (!b && pts.some(([px, pz]) => inPoly(px, pz, B.pts))) b = true;
    for (const R of d.roads) if (!r && R.c <= 2) for (let i = 0; i + 3 < R.pts.length; i += 2) {
      const ax = R.pts[i], az = R.pts[i + 1], ex = R.pts[i + 2] - ax, ez = R.pts[i + 3] - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)));
      if (Math.hypot(ax + ex * t - x, az + ez * t - z) < R.w * 0.5) { r = true; break; }
    }
  }
  inBld += b; onArterial += r;
}
assert.ok(inBld === 0, `${inBld} of ${n} sampled parked cars touch a building`);
assert.ok(onArterial === 0, `${onArterial} of ${n} sampled parked cars sit on an arterial carriageway`);
console.log(`[PASS] alley parking: ${files.length} tiles, ~${cars.length * 50} cars, ${n} samples: 0 in buildings, 0 on arterial roads`);
