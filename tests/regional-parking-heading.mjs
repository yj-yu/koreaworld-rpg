// 서울 밖 갓길 주차(public/data/parking-kr, scripts/bake-regional-parking.mjs) 우측 통행 방향 검사(V13 택시 승강장 규칙과 같음):
// 차와 나란한(|f . 선분 방향| > 0.9) 가장 가까운 c3,c4 길 선분(20 m 안)에서 차 쪽 법선이 차 진행 방향 f의 오른쪽(-fz, fx)이어야 한다.
// 120대마다 하나 표본(약 1만 대). 교차로 근처에서 다른 나란한 길이 더 가까운 경우를 감안해 99.5 % 이상이면 통과.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cellOf } from '../scripts/lib/korea-cells.mjs';

const D = 'public/data/parking-kr', T = 6000, q = T / 4e4, cars = [];
let total = 0;
for (const f of fs.readdirSync(D).filter(f => /^p_-?\d+_-?\d+\.bin$/.test(f)).sort()) {
  const [, X, Z] = f.match(/^p_(-?\d+)_(-?\d+)/).map(Number), b = fs.readFileSync(`${D}/${f}`);
  for (let i = 0, n = b.readUInt32LE(4); i < n; i++, total++) if (total % 120 === 0) { const o = 8 + i * 6; cars.push([X * T + b.readUInt16LE(o) * q, Z * T + b.readUInt16LE(o + 2) * q, b[o + 4] * Math.PI / 128]); }
}
assert.ok(cars.length >= 8000, `${cars.length} sampled cars`);
let right = 0, left = 0, none = 0;
for (const [x, z, y] of cars) {
  const fx = Math.sin(y), fz = Math.cos(y), tx = Math.floor(x / 500), tz = Math.floor(z / 500); let best = null;
  for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const [, P, rc, br] of cellOf(tx + a, tz + c).r) {
    if (rc < 3 || rc > 4 || br) continue;
    for (let i = 0; i + 3 < P.length; i += 2) {
      const dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1], L2 = dx * dx + dz * dz || 1; if (Math.abs(fx * dx + fz * dz) / Math.sqrt(L2) < 0.9) continue;
      const t = Math.max(0, Math.min(1, ((x - P[i]) * dx + (z - P[i + 1]) * dz) / L2)), qx = P[i] + dx * t, qz = P[i + 1] + dz * t, d = Math.hypot(x - qx, z - qz);
      if (!best || d < best[0]) best = [d, x - qx, z - qz];
    }
  }
  if (!best || best[0] > 20) { none++; continue; }
  if (-fz * best[1] + fx * best[2] > 0) right++; else left++;
}
const share = right / (right + left);
console.log(`regional kerbside cars facing the travel direction (kerb on the right): ${right} of ${right + left} sampled (${(share * 100).toFixed(2)} %), ${none} with no parallel c3/c4 segment within 20 m`);
assert.ok(share >= 0.995, `only ${(share * 100).toFixed(2)} % face the right-hand travel direction`);
console.log(`[PASS] regional parking heading: ${(share * 100).toFixed(2)} % of ${right + left} sampled kerbside cars face the travel direction`);
process.exit(0);
