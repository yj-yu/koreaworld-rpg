// 택시 승강장(public/data/rest-veh 차종 9, scripts/bake-rest-vehicles.mjs) 우측 통행 방향 검사:
// 택시와 나란한(|f . 선분 방향| > 0.9) 가장 가까운 길 선분에서 택시 쪽 법선 n이 택시 진행 방향 f의 오른쪽
// (-fz, fx, src/traffic/index.js 정류장 규칙)이어야 한다. 교차로에선 넓은 제 길보다 가로지르는 길이 더 가까울 수 있어 나란한 선분만 본다.
// 20 m 안에 나란한 선분이 없는 택시(굽은 길)는 2 % 아래여야 한다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cellOf } from '../scripts/lib/korea-cells.mjs';

const D = 'public/data/rest-veh', taxis = [];
for (const f of fs.readdirSync(D).filter(f => /^p_-?\d+_-?\d+\.bin$/.test(f))) {
  const [, X, Z] = f.match(/^p_(-?\d+)_(-?\d+)/).map(Number), b = fs.readFileSync(`${D}/${f}`);
  for (let i = 0, n = b.readUInt32LE(4); i < n; i++) { const o = 8 + i * 6; if (b[o + 5] === 9) taxis.push([X * 6000 + b.readUInt16LE(o) * 0.15, Z * 6000 + b.readUInt16LE(o + 2) * 0.15, b[o + 4] * Math.PI / 128]); }
}
assert.ok(taxis.length >= 300, `${taxis.length} taxis`);
let wrong = 0, skew = 0;
for (const [x, z, y] of taxis) {
  const fx = Math.sin(y), fz = Math.cos(y), tx = Math.floor(x / 500), tz = Math.floor(z / 500); let best = null;
  for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const [, P, rc] of cellOf(tx + a, tz + c).r) {
    if (rc > 5) continue;
    for (let i = 0; i + 3 < P.length; i += 2) { const dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - P[i]) * dx + (z - P[i + 1]) * dz) / L2)), qx = P[i] + dx * t, qz = P[i + 1] + dz * t, d = Math.hypot(x - qx, z - qz); if (Math.abs(fx * dx + fz * dz) / Math.sqrt(L2) < 0.9) continue; if (!best || d < best[0]) best = [d, x - qx, z - qz, dx / Math.sqrt(L2), dz / Math.sqrt(L2)]; }
  }
  if (!best || best[0] > 20) { skew++; continue; }
  const [d, nx, nz] = best;
  if (d > 0.3 && (-fz * nx + fx * nz) / d <= 0) wrong++;
}
assert.equal(wrong, 0, `${wrong} of ${taxis.length} taxis have the kerb on their left (facing the oncoming carriageway)`);
assert.ok(skew <= taxis.length * 0.02, `${skew} taxis not parallel to their road`);
console.log(`[PASS] taxi rank heading: ${taxis.length} taxis, 0 facing oncoming traffic (kerb on the right of the parallel road), ${skew} with no parallel segment within 20 m (bends)`);
process.exit(0);
