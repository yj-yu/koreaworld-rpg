#!/usr/bin/env node
// [BLDG-D] 지방 전통시장 골목 차양 줄,입구 문 자료(public/props/market-streets-data.js, 런타임 public/props/market-streets.js). 절차적 추정, 실측 아님
// 입력: raw/osm/market-streets-korea.json(scripts/fetch-osm-market-streets.mjs, OSM ODbL 자갈치,대인시장 면과 대인시장 문 어귀 점),
//   public/props/market-arcades.js 시장 원(대구 서문시장: 면 없음), 전국 길,건물 타일(scripts/lib/korea-cells.mjs cellOf)
// 시장 범위(차양 줄): 면(꼭짓점 0.1 m 반올림) + 둘레 10 m, 서문시장은 원(반경 그대로)
// 입구 문(자갈치, 대인만: 서문시장은 public/props/market-gates.js 문 5개가 이미 있음): scripts/bake-market-gates.mjs와 같은 어귀 규칙
//   좁은 골목(등급 3~5, 폭 ≤ 8 m, 다리 아님) 끝이 큰 길(등급 ≤ 2 또는 폭 > 8 m, 다리 아님) 중심선 반폭 + 2 m 안, 문 자리 = 골목 안으로 큰 길 반폭 + 2.5 m,
//   면 둘레 30 m 안, 기둥 두 자리(가로 ±(골목 반폭 + 0.6 m))가 건물 밖
//   고르기: OSM 문 어귀 점(대인시장 남문, 동문다리, 동계천입구) 35 m 안 후보를 먼저(점마다 가장 가까운 하나), 나머지는 큰 길 반폭이 큰 순, 시장마다 4곳, 서로 40 m 이상
// 출력: MARKET_STREETS = { markets: [[id, 'ring', [x, z, ...]] | [id, 'circle', x, z, r]], gates: [[x, z, yaw(시장 안쪽), 골목 반폭, 시장 번호]] }, 이름 글 없음
//   node scripts/bake-market-streets.mjs [--check]   (raw 없으면 건너뜀)
import fs from 'node:fs';
import path from 'node:path';
import { xz, segD, cellOf, inPoly } from './lib/korea-cells.mjs';
import { MARKETS } from '../public/props/market-arcades.js';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/market-streets-korea.json'), OUT = path.join(ROOT, 'public/props/market-streets-data.js'), CHECK = process.argv.includes('--check');
if (!fs.existsSync(RAW)) { console.log('[market-streets] raw/osm/market-streets-korea.json 없음 (건너뜀)'); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
const r1 = v => Math.round(v * 10) / 10;
const seomun = MARKETS.find(m => m[0] === 'daegu-seomun'), [sx, sz] = xz(seomun[2], seomun[1]);
const markets = [['daegu-seomun', 'circle', r1(sx), r1(sz), seomun[3]]], gates = [], st = {};
for (const id of J.ids) {
  const mi = markets.length, A = J.markets[id].areas[0].flatMap(p => xz(...p)).map(r1), GP = J.markets[id].gates.map(p => xz(...p));
  markets.push([id, 'ring', A]);
  const edgeD = (x, z) => { let d = Infinity; for (let i = 0, j = A.length - 2; i < A.length; j = i, i += 2) d = Math.min(d, segD(x, z, A[j], A[j + 1], A[i], A[i + 1])); return d; };
  const inArea = (x, z) => inPoly(x, z, A) || edgeD(x, z) <= 30;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < A.length; i += 2) { x0 = Math.min(x0, A[i]); x1 = Math.max(x1, A[i]); z0 = Math.min(z0, A[i + 1]); z1 = Math.max(z1, A[i + 1]); }
  const R = [], B = [];
  for (let tx = Math.floor((x0 - 120) / 500); tx <= Math.floor((x1 + 120) / 500); tx++) for (let tz = Math.floor((z0 - 120) / 500); tz <= Math.floor((z1 + 120) / 500); tz++) { const c = cellOf(tx, tz); for (const r of c.r) R.push(r); for (const b of c.b) B.push(b); }
  const inB = (x, z) => B.some(P => inPoly(x, z, P));
  const lane = r => r[2] >= 3 && r[2] <= 5 && r[0] * 2 <= 8 && !r[3];
  const big = r => !r[3] && (r[2] <= 2 || r[0] * 2 > 8);
  const cand = [];
  for (const r of R) {
    if (!lane(r)) continue;
    const P = r[1], pts = []; for (let i = 0; i < P.length; i += 2) pts.push([P[i], P[i + 1]]);
    for (const end of [0, 1]) {
      const Q = end ? [...pts].reverse() : pts, [ex, ez] = Q[0];
      let hb = 0;
      for (const s of R) { if (!big(s)) continue; const S2 = s[1]; for (let i = 2; i < S2.length; i += 2) if (segD(ex, ez, S2[i - 2], S2[i - 1], S2[i], S2[i + 1]) <= s[0] + 2) { hb = Math.max(hb, s[0]); break; } }
      if (!hb) continue;
      const d0 = hb + 2.5; let acc = 0, g = null;
      for (let i = 1; i < Q.length && !g; i++) { const [ax, az] = Q[i - 1], [bx, bz] = Q[i], l = Math.hypot(bx - ax, bz - az); if (acc + l >= d0) { const t = (d0 - acc) / l; g = [ax + (bx - ax) * t, az + (bz - az) * t, (bx - ax) / l, (bz - az) / l]; } acc += l; }
      if (!g) continue;
      const [gx, gz, ux, uz] = g, hw = r[0], nx = -uz, nz = ux;
      if (!inArea(gx, gz) || [1, -1].some(sd => inB(gx + nx * (hw + 0.6) * sd, gz + nz * (hw + 0.6) * sd))) continue;
      cand.push({ x: gx, z: gz, yaw: Math.atan2(ux, uz), hw, hb, ex, ez });
    }
  }
  // 같은 자리 중복(골목 두 조각 끝) 정리 후 OSM 문 점 가까운 것부터
  const pick = [], far = c => pick.every(p => Math.hypot(p.x - c.x, p.z - c.z) >= 40);
  for (const [px, pz] of GP) {
    const near = cand.map(c => [Math.hypot(c.ex - px, c.ez - pz), c]).filter(([d]) => d <= 35).sort((a, b) => a[0] - b[0] || b[1].hb - a[1].hb);
    const c = near.find(([, c]) => far(c)); if (c && pick.length < 4) pick.push(c[1]);
  }
  const fromOsm = pick.length;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  cand.sort((a, b) => b.hb - a.hb || Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz) || a.x - b.x);
  for (const c of cand) { if (pick.length >= 4) break; if (far(c)) pick.push(c); }
  st[id] = `${pick.length} gates (${fromOsm} at OSM gate points) of ${cand.length}`;
  for (const p of pick) gates.push([r1(p.x), r1(p.z), +p.yaw.toFixed(3), +p.hw.toFixed(2), mi]);
}
const body = `// scripts/bake-market-streets.mjs 출력(손대지 말 것): 지방 전통시장 골목 차양 줄 범위(OSM ODbL 면 또는 public/props/market-arcades.js 원)와 입구 문 자리(절차적 추정).
//   markets: [id, 'ring', 면 꼭짓점 xz] | [id, 'circle', x, z, 반경], gates: [x, z, yaw(시장 안쪽), 골목 반폭, 시장 번호]
export const MARKET_STREETS = ${JSON.stringify({ estimated: true, markets, gates })};
`;
if (CHECK) { const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === body; console.log(`[market-streets] --check ${same ? 'same' : 'DIFFERENT'}`); process.exit(same ? 0 : 1); }
fs.writeFileSync(OUT, body);
console.log(`[market-streets] ${JSON.stringify(st)} -> ${(body.length / 1024).toFixed(1)} KB`);
