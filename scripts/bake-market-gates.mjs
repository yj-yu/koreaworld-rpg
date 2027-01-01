#!/usr/bin/env node
// 지방 큰 전통시장 입구 간판 문 자리(public/props/market-gates.js 자료 public/props/market-gates-data.js): 대구 서문, 부산 국제, 광주 양동, 대전 중앙시장
// 입력: raw/osm/market-gates-korea.json(scripts/fetch-osm-market-gates.mjs, OSM ODbL: 시장 면,점), public/props/market-arcades.js 시장 원(면 없는 시장),
//   전국 길,건물 타일(scripts/lib/korea-cells.mjs cellOf: 길 [반폭, 점, 등급, 다리], 건물 꼭짓점)
// 시장 범위: OSM 면 안이거나 면 둘레 30 m 안, 면이 없으면 시장 원(반경 + 20 m)
// 어귀: 좁은 골목(등급 3~5, 폭 ≤ 8 m, 다리 아님) 끝이 큰 길(등급 ≤ 2 또는 폭 > 8 m, 다리 아님) 중심선에서 그 반폭 + 2 m 안,
//   문 자리 = 골목을 따라 안으로 큰 길 반폭 + 2.5 m(골목이 그보다 짧으면 없음), 시장 범위 안, 기둥 두 자리(가로 ±(골목 반폭 + 0.6 m))가 건물 밖
//   시장마다 큰 길 반폭이 큰 순(같으면 시장 가운데에 가까운 순) 5곳, 서로 40 m 이상
// 출력: MARKET_GATES = [[x, z, yaw(골목 방향 = 시장 안쪽, atan2(ux, uz)), 골목 반폭, 시장 번호(0 서문, 1 국제, 2 양동, 3 중앙)]], 이름 글 없음
// 사용: node scripts/bake-market-gates.mjs [--check]   (raw가 없으면 건너뜀)
import fs from 'node:fs';
import path from 'node:path';
import { xz, segD, cellOf, inPoly } from './lib/korea-cells.mjs';
import { MARKETS, MARKETS_BIG } from '../public/props/market-arcades.js';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/market-gates-korea.json'), OUT = path.join(ROOT, 'public/props/market-gates-data.js'), CHECK = process.argv.includes('--check');
if (!fs.existsSync(RAW)) { console.log('[market-gates] raw/osm/market-gates-korea.json 없음 (건너뜀)'); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
const ARC = { seomun: 'daegu-seomun', gukje: 'busan-gukje', yangdong: 'gwangju-yangdong', jungang: 'daejeon-jungang' };
const circ = Object.fromEntries([...MARKETS, ...MARKETS_BIG].map(([id, la, lo, r]) => [id, { c: xz(lo, la), r }]));
const st = {}, gates = [];
for (const [mi, id] of J.ids.entries()) {
  const areas = J.markets[id].areas.map(A => A.flatMap(p => xz(...p))), C = circ[ARC[id]];
  const edgeD = (x, z, P) => { let d = Infinity; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) d = Math.min(d, segD(x, z, P[j], P[j + 1], P[i], P[i + 1])); return d; };
  const inArea = (x, z) => areas.length ? areas.some(P => inPoly(x, z, P) || edgeD(x, z, P) <= 30) : Math.hypot(x - C.c[0], z - C.c[1]) <= C.r + 20;
  // 범위 상자(+ 120 m 길,건물)
  let x0 = C.c[0] - C.r, x1 = C.c[0] + C.r, z0 = C.c[1] - C.r, z1 = C.c[1] + C.r;
  for (const P of areas) for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); }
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
      // 이 끝이 큰 길(반폭 + 2 m 안) 위, hb = 그 큰 길 반폭
      let hb = 0;
      for (const s of R) { if (!big(s)) continue; const S2 = s[1]; for (let i = 2; i < S2.length; i += 2) if (segD(ex, ez, S2[i - 2], S2[i - 1], S2[i], S2[i + 1]) <= s[0] + 2) { hb = Math.max(hb, s[0]); break; } }
      if (!hb) continue;
      // 골목 안으로 d0 = 큰 길 반폭 + 2.5 m
      const d0 = hb + 2.5; let acc = 0, g = null;
      for (let i = 1; i < Q.length && !g; i++) { const [ax, az] = Q[i - 1], [bx, bz] = Q[i], l = Math.hypot(bx - ax, bz - az); if (acc + l >= d0) { const t = (d0 - acc) / l; g = [ax + (bx - ax) * t, az + (bz - az) * t, (bx - ax) / l, (bz - az) / l, acc + l]; } acc += l; }
      if (!g) { st.short = (st.short || 0) + 1; continue; }
      const [gx, gz, ux, uz] = g, hw = r[0], nx = -uz, nz = ux;
      if (!inArea(gx, gz)) { st.out = (st.out || 0) + 1; continue; }
      // 기둥 두 자리 건물 밖
      if ([1, -1].some(sd => inB(gx + nx * (hw + 0.6) * sd, gz + nz * (hw + 0.6) * sd))) { st.bldg = (st.bldg || 0) + 1; continue; }
      cand.push({ x: gx, z: gz, yaw: Math.atan2(ux, uz), hw, hb });
    }
  }
  cand.sort((a, b) => b.hb - a.hb || Math.hypot(a.x - C.c[0], a.z - C.c[1]) - Math.hypot(b.x - C.c[0], b.z - C.c[1]));
  const pick = [];
  for (const c of cand) { if (pick.length >= 5) break; if (pick.some(p => Math.hypot(p.x - c.x, p.z - c.z) < 40)) continue; pick.push(c); }
  st[id] = `${pick.length}/${cand.length}`;
  for (const p of pick) gates.push([+p.x.toFixed(1), +p.z.toFixed(1), +p.yaw.toFixed(3), +p.hw.toFixed(2), mi]);
}
const out = `// scripts/bake-market-gates.mjs 출력(손대지 말 것): 지방 큰 전통시장 입구 간판 문 자리. 시장 범위 OpenStreetMap(ODbL) 면,점 또는 public/props/market-arcades.js 원,
//   어귀 = 전국 길 타일 좁은 골목 끝이 큰 길에 닿는 곳(절차적 추정). [x, z, yaw(시장 안쪽), 골목 반폭, 시장 번호]
export const MARKET_GATES = ${JSON.stringify(gates)};
`;
if (CHECK) { const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === out; console.log(`[market-gates] --check ${same ? 'same' : 'DIFFERENT'}`); process.exit(same ? 0 : 1); }
fs.writeFileSync(OUT, out);
console.log(`[market-gates] ${gates.length} gates ${JSON.stringify(st)}`);
