#!/usr/bin/env node
// 지방 항만 컨테이너 부두 선(추정, estimated): 크레인,컨테이너 소품(public/props/ports.js)이 쓰는 안벽 선과 야드 깊이
//   항만 자리 자료가 따로 없다(MVT 토지이용에 항만 갈래 없음, 정류장 이름은 드묾). 그래서 전국 규칙 하나로 찾는다:
//   ESA WorldCover 40 m 칸(public/korea/lc_*.bin, CC BY 4.0)에서 시가지(0) 칸이 물(13) 칸과 닿는 경계가
//   350 m 넘게 곧은 줄(주변 160 m 경계 칸 주성분 비 < 0.02, 방향 6도 안, 줄에서 25 m 안)이고
//   뒤(육지 쪽 60 ~ 240 m)가 시가지,맨땅 칸 75% 이상이면서 건물 윤곽(public/korea m_ 칸, OSM via Overture)이 12% 미만(넓고 빈 야드),
//   앞(물 쪽 40 ~ 160 m)이 물 칸 90% 이상, 2 km 개요 격자 바다 칸(public/data/korea-overview.bin cover 3)이 6 km 안(강,호수 뺌)이고 남한 안(scripts/lib/korea-cells.mjs korea, 규슈 뺌)이면 안벽.
//   야드 깊이 = 뒤로 120 ~ 400 m 중 그 줄이 같은 조건(시가지,맨땅 70%, 건물 15% 미만)을 지키는 가장 깊은 곳. 서울 청크 안은 뺀다.
// 출력: public/props/ports.json { estimated, source, quays: [{ id, p: [x0, z0, x1, z1](안벽 선, 육지 끝 칸 가운데), n: [nx, nz](물 쪽), yard }] }
// 사용: node scripts/bake-regional-ports.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { cellOf, seoulChunk, inPoly, korea, O } from './lib/korea-cells.mjs';
import { decodeTerrainOverview } from '../src/chunk-format.js';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/props/ports.json'), CHECK = process.argv.includes('--check');
const KR = path.join(ROOT, 'public/korea'), C = 40, N = 400;
const LC = new Map();
const lcTile = (gx, gz) => { const k = gx + '_' + gz; if (!LC.has(k)) { const f = path.join(KR, `lc_${k}.bin`); let t = null; if (fs.existsSync(f)) { const u = zlib.inflateRawSync(fs.readFileSync(f)); if (u.readUInt32LE(0) === 0x434c4b53) t = u; } LC.set(k, t); } return LC.get(k); };
// 전역 40 m 칸 (gi, gj)의 분류(없으면 255)
const lcAt = (gi, gj) => { const gx = Math.floor(gi / N), gz = Math.floor(gj / N), t = lcTile(gx, gz); return t ? t[8 + (gj - gz * N) * N + (gi - gx * N)] : 255; };
const lcXZ = (x, z) => lcAt(Math.floor(x / C), Math.floor(z / C));
const ovB = fs.readFileSync(path.join(ROOT, 'public/data/korea-overview.bin')), OV = decodeTerrainOverview(ovB.buffer.slice(ovB.byteOffset, ovB.byteOffset + ovB.byteLength));
const coastal = (x, z) => { const ci = Math.round((x - OV.x0) / OV.cell), cj = Math.round((z - OV.z0) / OV.cell); for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const i = ci + a, j = cj + b; if (i >= 0 && j >= 0 && i < OV.nx && j < OV.nz && OV.cover[j * OV.nx + i] === 3) return true; } return false; };
const inBld = (x, z) => { const c = cellOf(Math.floor(x / 500), Math.floor(z / 500)); return c.b.some(B => inPoly(x, z, B)); };

// 1) 경계 칸: 시가지(0) 칸 중 물(13) 칸과 4방향으로 닿는 칸
const tiles = fs.readdirSync(KR).filter(f => /^lc_-?\d+_-?\d+\.bin$/.test(f)).map(f => f.match(/^lc_(-?\d+)_(-?\d+)/).slice(1).map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const edge = new Map();
for (const [gx, gz] of tiles) {
  const t = lcTile(gx, gz); if (!t) continue;
  const cx = (gx + 0.5) * N * C, cz = (gz + 0.5) * N * C;
  let any = false;
  for (let a = -5; a <= 5 && !any; a++) for (let b = -5; b <= 5 && !any; b++) any = coastal(cx + a * 1600, cz + b * 1600);
  if (!any) continue;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    if (t[8 + j * N + i] !== 0) continue;
    const gi = gx * N + i, gj = gz * N + j;
    if (lcAt(gi + 1, gj) === 13 || lcAt(gi - 1, gj) === 13 || lcAt(gi, gj + 1) === 13 || lcAt(gi, gj - 1) === 13) edge.set(gi + ',' + gj, [gi, gj]);
  }
}
// 2) 곧은 경계 칸: 반경 4칸(160 m) 안 경계 칸 주성분
const straight = [];
for (const [k, [gi, gj]] of edge) {
  const pts = [];
  for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) if (a * a + b * b <= 16 && edge.has((gi + a) + ',' + (gj + b))) pts.push([a, b]);
  if (pts.length < 7) continue;
  let mx = 0, mz = 0; for (const [a, b] of pts) { mx += a; mz += b; } mx /= pts.length; mz /= pts.length;
  let sxx = 0, szz = 0, sxz = 0; for (const [a, b] of pts) { sxx += (a - mx) ** 2; szz += (b - mz) ** 2; sxz += (a - mx) * (b - mz); }
  const tr = sxx + szz, det = sxx * szz - sxz * sxz, l1 = tr / 2 + Math.sqrt(Math.max(0, tr * tr / 4 - det)), l2 = tr - l1;
  if (l2 / l1 >= 0.02) continue;
  const th = Math.atan2(l1 - sxx, sxz || 1e-9);
  straight.push({ k, gi, gj, th: ((th % Math.PI) + Math.PI) % Math.PI });
}
// 3) 묶기: 이웃(2칸 안) + 방향 6도 안
const idx = new Map(straight.map((s, i) => [s.k, i])), par = straight.map((_, i) => i);
const find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
const angD = (a, b) => { const d = Math.abs(a - b) % Math.PI; return Math.min(d, Math.PI - d); };
for (const [i, s] of straight.entries()) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
  const j = idx.get((s.gi + a) + ',' + (s.gj + b));
  if (j !== undefined && j !== i && angD(s.th, straight[j].th) < 6 * Math.PI / 180) par[find(i)] = find(j);
}
const groups = new Map();
for (const [i, s] of straight.entries()) { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(s); }
// 4) 묶음마다 안벽 판정
const quays = [];
for (const G of groups.values()) {
  if (G.length < 8) continue;
  let sx = 0, sy = 0; for (const s of G) { sx += Math.cos(2 * s.th); sy += Math.sin(2 * s.th); }
  const th = Math.atan2(sy, sx) / 2, ux = Math.cos(th), uz = Math.sin(th);
  let cx = 0, cz = 0; for (const s of G) { cx += (s.gi + 0.5) * C; cz += (s.gj + 0.5) * C; } cx /= G.length; cz /= G.length;
  let u0 = Infinity, u1 = -Infinity, vs = 0;
  for (const s of G) { const x = (s.gi + 0.5) * C - cx, z = (s.gj + 0.5) * C - cz, u = x * ux + z * uz, v = -x * uz + z * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); vs += v * v; }
  if (Math.sqrt(vs / G.length) > 25 || u1 - u0 < 350) continue;
  if (!coastal(cx, cz) || seoulChunk(Math.floor(cx / 500), Math.floor(cz / 500)) || !korea(cx / O.kx + O.lon, O.lat - cz / O.kz)) continue;
  // 물 쪽
  let nx = -uz, nz = ux, wp = 0, wm = 0;
  for (let u = u0; u <= u1; u += 40) for (const d of [60, 100]) { const x = cx + ux * u, z = cz + uz * u; wp += lcXZ(x + nx * d, z + nz * d) === 13; wm += lcXZ(x - nx * d, z - nz * d) === 13; }
  if (wm > wp) nx = -nx, nz = -nz;
  const at = (u, d) => [cx + ux * u + nx * d, cz + uz * u + nz * d];
  // 앞: 물, 뒤: 시가지,맨땅 + 건물 적음
  let w = 0, wn = 0, land = 0, ln = 0, bl = 0, bn = 0;
  for (let u = u0; u <= u1; u += 40) {
    for (const d of [40, 100, 160]) { wn++; w += lcXZ(...at(u, d)) === 13; }
    for (const d of [-60, -120, -180, -240]) { const c = lcXZ(...at(u, d)); ln++; land += c === 0 || c === 12; }
    for (let d = -20; d >= -260; d -= 20) { bn++; bl += inBld(...at(u, d)); }
  }
  if (w / wn < 0.9 || land / ln < 0.75 || bl / bn >= 0.12) continue;
  let yard = 120;
  for (let D = 140; D <= 400; D += 20) {
    let l = 0, b = 0, n = 0;
    for (let u = u0; u <= u1; u += 40) { const p = at(u, -D), c = lcXZ(...p); n++; l += c === 0 || c === 12; b += inBld(...p); }
    if (l / n < 0.7 || b / n >= 0.15) break;
    yard = D;
  }
  const r1 = v => Math.round(v * 10) / 10, [x0, z0] = at(u0, 0), [x1, z1] = at(u1, 0);
  quays.push({ p: [r1(x0), r1(z0), r1(x1), r1(z1)], n: [Math.round(nx * 1e4) / 1e4, Math.round(nz * 1e4) / 1e4], yard });
}
quays.sort((a, b) => a.p[0] - b.p[0] || a.p[1] - b.p[1]);
quays.forEach((q, i) => { q.id = i; });
const out = JSON.stringify({ estimated: true, source: 'ESA WorldCover 10m 2021 v200 (CC BY 4.0) built/water edges + OSM via Overture building outlines (ODbL), rule in scripts/bake-regional-ports.mjs', quays: quays.map(({ id, p, n, yard }) => ({ id, p, n, yard })) }) + '\n';
if (CHECK) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (cur !== out) { console.error('ports.json is stale: run node scripts/bake-regional-ports.mjs'); process.exit(1); }
  console.log(`bake-regional-ports --check OK (${quays.length} quays)`);
} else {
  fs.writeFileSync(OUT, out);
  console.log(`ports.json: ${quays.length} quays, ${(out.length / 1024).toFixed(1)} KB`);
}
