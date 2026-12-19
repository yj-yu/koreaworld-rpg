// 지방 주유소,충전소 앞마당이 철도,차도,건물과 안 겹침 (node tests/regional-fuel-rail.mjs)
//   public/data/fuel-stations.bin(간판, scripts/bake-fuel-stations.mjs) + public/data/fuel-osm.bin(OSM, scripts/bake-regional-osm-fuel.mjs) 모든 자리:
//   크기 바이트로 앞마당(주유소 20/16 x 14/12/10 m, 충전소 11 x 7.5 / 6 x 7 m), 방향 바이트로 축을 다시 만들어 1 m 간격 점으로
//  1. 철도: 점마다 선로 가운데선(public/korea/rw_*.json, 이 검사가 따로 풂: runtime public/props-ext/railways.js와 같은 0.1 m 누적 차이값)에서 2.5 m 밖
//  2. 차도: 점마다 등급 ≤ 6 길 가운데선에서 반폭 밖, 3. 건물: 점이 건물 윤곽 안 아님, 건물 꼭짓점이 앞마당 안 아님
//  4. gpu-a shots-1212-n 3: 대구 도심 35.87614,128.59461 옛 자리(지붕 밑 선로)는 없고, 가장 가까운 자리는 선로에서 떨어짐. scripts/lib/korea-cells.mjs railOf가 이 풀이와 같은 선분 수
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { cellOf, inPoly, segD, railOf, xz } from '../scripts/lib/korea-cells.mjs';

const KR = 'public/korea', tiles = new Map();
const rail = (gx, gz) => {
  const k = gx + '_' + gz;
  if (!tiles.has(k)) {
    const f = path.join(KR, `rw_${k}.json`), S = [];
    if (fs.existsSync(f)) for (const [, a] of JSON.parse(fs.readFileSync(f, 'utf8')).t || []) {
      const p = []; let x = 0, z = 0;
      for (let i = 0; i < a.length; i += 3) { x += a[i]; z += a[i + 1]; p.push([x / 10, z / 10]); }
      for (let i = 1; i < p.length; i++) S.push([...p[i - 1], ...p[i]]);
    }
    tiles.set(k, S);
  }
  return tiles.get(k);
};
const railNear = (x, z, r) => { const out = []; for (let gx = Math.floor((x - r) / 16000); gx <= Math.floor((x + r) / 16000); gx++) for (let gz = Math.floor((z - r) / 16000); gz <= Math.floor((z + r) / 16000); gz++) for (const s of rail(gx, gz)) if (Math.min(s[0], s[2]) <= x + r && Math.max(s[0], s[2]) >= x - r && Math.min(s[1], s[3]) <= z + r && Math.max(s[1], s[3]) >= z - r) out.push(s); return out; };
const read = f => { const b = fs.readFileSync(f), out = []; assert.equal(b.readUInt32LE(0), 0x4c455546, `${f} magic`); for (let k = 0, n = b.readUInt32LE(8); k < n; k++) { const o = 12 + k * 11; out.push({ x: b.readInt32LE(o) / 10, z: b.readInt32LE(o + 4) / 10, yaw: b[o + 8], v: b[o + 10] }); } return out; };
// 크기: 주유소 비트 0 = 16 m(아니면 20), 비트 1~2 = 7 − 반 깊이. 충전소(비트 3): 비트 0 = 11 x 7.5 m 지붕형, 아니면 6 x 7 m
const size = v => v & 8 ? (v & 1 ? [5.5, 3.75] : [3, 3.5]) : [v & 1 ? 8 : 10, 7 - ((v >> 1) & 3)];
const pad = s => {
  const [hl, hd] = size(s.v), th = s.yaw / 256 * 2 * Math.PI, ux = Math.sin(th), uz = Math.cos(th), P = [];
  for (let a = -hl; a <= hl + 1e-6; a += 2 * hl / Math.ceil(2 * hl)) for (let d = -hd; d <= hd + 1e-6; d += 2 * hd / Math.ceil(2 * hd)) P.push([s.x + ux * a - uz * d, s.z + uz * a + ux * d]);
  return { P, hl, hd, ux, uz, inside: (x, z) => { const dx = x - s.x, dz = z - s.z; return Math.abs(dx * ux + dz * uz) < hl && Math.abs(-dx * uz + dz * ux) < hd; } };
};
// A rotated forecourt fits inside its half-diagonal in both axes. Reject
// distant bounding boxes before sampling every metre of the forecourt.
function outside(line, s, reach) {
  let left = true, right = true, above = true, below = true;
  for (let i = 0; i < line.length; i += 2) {
    const x = line[i] - s.x, z = line[i + 1] - s.z;
    if (x >= -reach) left = false;
    if (x <= reach) right = false;
    if (z >= -reach) above = false;
    if (z <= reach) below = false;
    if (!(left || right || above || below)) return false;
  }
  return true;
}
const stats = {};
for (const [name, f] of [['sign', 'public/data/fuel-stations.bin'], ['osm', 'public/data/fuel-osm.bin']]) {
  const S = read(f), bad = { rail: [], road: [], bldg: [] };
  let nearRailSites = 0;
  for (const s of S) {
    const p = pad(s), R = railNear(s.x, s.z, 30);
    const reach = Math.ceil(Math.hypot(p.hl, p.hd));
    if (R.length) nearRailSites++;
    if (p.P.some(([x, z]) => R.some(q => segD(x, z, ...q) < 2.5))) bad.rail.push(s);
    const tx = Math.floor(s.x / 500), tz = Math.floor(s.z / 500);
    let road = false, bldg = false;
    for (let a = -1; a <= 1 && !(road && bldg); a++) for (let b = -1; b <= 1; b++) {
      const c = cellOf(tx + a, tz + b);
      if (!road && c.r.some(([hw, L, rc]) => rc <= 6 && !outside(L, s, reach + hw) && p.P.some(([x, z]) => { for (let i = 0; i + 3 < L.length; i += 2) if (segD(x, z, L[i], L[i + 1], L[i + 2], L[i + 3]) < hw) return true; return false; }))) road = true;
      if (!bldg && c.b.some(B => { if (outside(B, s, reach)) return false; for (let i = 0; i < B.length; i += 2) if (p.inside(B[i], B[i + 1])) return true; return p.P.some(([x, z]) => inPoly(x, z, B)); })) bldg = true;
    }
    if (road) bad.road.push(s); if (bldg) bad.bldg.push(s);
  }
  const ll = s => `${(37.5665 + -s.z / 110950).toFixed(5)},${(126.978 + s.x / 88237.38064104556).toFixed(5)}`;
  for (const [k, v] of Object.entries(bad)) assert.equal(v.length, 0, `${name}: ${v.length} footprints cross ${k}: ${v.slice(0, 5).map(ll).join(' ')}`);
  stats[name] = { sites: S.length, within30mOfRail: nearRailSites };
}
// 4
{
  const [X, Z] = xz(128.59461, 35.87614), S = read('public/data/fuel-osm.bin');
  assert.ok(!S.some(s => Math.hypot(s.x - X, s.z - Z) < 1), 'old Daegu forecourt over the railway is gone');
  const n = S.reduce((a, s) => (Math.hypot(s.x - X, s.z - Z) < Math.hypot(a.x - X, a.z - Z) ? s : a));
  const R = railNear(n.x, n.z, 40), d = Math.min(...pad(n).P.flatMap(([x, z]) => R.map(q => segD(x, z, ...q))));
  assert.ok(R.length > 0 && d >= 2.5, `nearest Daegu site footprint ${d.toFixed(2)} m from the track centreline`);
  const tx = Math.floor(X / 500), tz = Math.floor(Z / 500), lib = railOf(tx, tz).length, own = railNear(tx * 500 + 250, tz * 500 + 250, 270).length;
  assert.ok(lib > 0 && lib === own, `korea-cells railOf ${lib} segments = test decode ${own}`);
  stats.daegu = { moved: Math.hypot(n.x - X, n.z - Z).toFixed(1), clearance: d.toFixed(2) };
}
console.log(`[PASS] regional-fuel-rail ${JSON.stringify(stats)}`);
