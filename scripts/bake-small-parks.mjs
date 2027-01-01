#!/usr/bin/env node
// 지방 7개 광역,특별자치시 옛 도심 작은 공원 소품 자리(public/props/small-parks.js 자료 public/props/small-parks-data.js)
// 입력: raw/osm/small-parks-korea.json(scripts/fetch-osm-small-parks.mjs, OSM ODbL: leisure=park 면), 전국 길,건물 타일(scripts/lib/korea-cells.mjs cellOf)
// 공원: 넓이 250 m² 이상 1 ha 미만, 가운데가 서울 청크 밖, 같은 면 겹침(가운데 5 m 안) 하나만
// 쓸 수 있는 칸: 면 안 1 m 격자 점 중 면 가장자리 1 m 안쪽, 건물 밖 0.8 m, 길(등급 ≤ 6) 가장자리 0.8 m 밖 (= free)
// 소품(모두 추정, 실측 아님), 큰 것부터 자리 차지(서로 겹침 없음):
//   정자: 넓이 1500 m² 이상, 4.6 × 4.6 m 사각 + 0.8 m 둘레가 모두 free인 자리 중 면 가운데에 가장 가까운 곳, 방향 = 면 가장 긴 변
//   운동 기구 마당: 넓이 600 m² 이상, 7 × 4.5 m 사각 + 0.6 m가 free, 정자에서 3 m 밖, 면 가운데에 가까운 곳. 기구 4(철봉, 허리 돌리기, 윗몸 일으키기 판, 공중 걷기)
//   의자: 면 가장자리 안 2 m 선을 따라 9 m마다 후보, 2.0 × 0.9 m가 free이고 다른 소품 2 m 밖, 넓이 / 400 개(2 ~ 6), 안쪽(면 가운데 쪽)을 봄
//   건물 거리(면 안에 건물이 있는 공원, gpu-a shots-1213-h 2): 정자,운동 마당,의자 둘레 1.5 m, 나무 3.5 m 안에 건물 없음
//   나무: 면 가장자리 안 2.5 m 선을 따라 7 m마다, 반경 1.6 m가 free이고 다른 소품 2.5 m, 나무끼리 5 m 밖, 넓이 / 100 그루(2 ~ 20). 소나무 30 %(해시), 나머지 느티
// 출력 SMALL_PARKS = [[x, z, 넓이, 도시 번호, 소품 평평 목록, 면 고리(0.5 m 줄임, 0.1 m 단위 dx, dz)]], 소품마다 4수 = 종류(0 정자, 1 운동 마당, 2 의자, 3 나무 느티, 4 나무 소나무), dx, dz(공원 x, z에서 0.1 m 단위), yaw(도)
// 사용: node scripts/bake-small-parks.mjs [--check]   (raw가 없으면 건너뜀)
import fs from 'node:fs';
import path from 'node:path';
import { xz, segD, cellOf, inPoly, hash, seoulChunk } from './lib/korea-cells.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/small-parks-korea.json'), OUT = path.join(ROOT, 'public/props/small-parks-data.js'), CHECK = process.argv.includes('--check');
if (!fs.existsSync(RAW)) { console.log('[small-parks] raw/osm/small-parks-korea.json 없음 (건너뜀)'); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const DT = J.downtowns.map(([id, la, lo]) => ({ id, c: xz(lo, la) }));
const area = P => { let a = 0; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) a += P[j] * P[i + 1] - P[i] * P[j + 1]; return Math.abs(a) / 2; };
const edgeD = (x, z, P) => { let d = Infinity; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) d = Math.min(d, segD(x, z, P[j], P[j + 1], P[i], P[i + 1])); return d; };
const out = [], st = {}, cents = [];
// 면 고리(바닥 풀,흙색 칸용): 0.5 m 더글러스-포이커로 줄여 공원 가운데에서 0.1 m 단위 정수 [dx, dz, ...]
const ring = (P, cx, cz) => {
  const n = P.length / 2, keep = new Uint8Array(n); keep[0] = 1; keep[n - 1] = 1;
  const dp = (a, b) => { let m = -1, d = 0.5; for (let i = a + 1; i < b; i++) { const e = segD(P[i * 2], P[i * 2 + 1], P[a * 2], P[a * 2 + 1], P[b * 2], P[b * 2 + 1]); if (e > d) { d = e; m = i; } } if (m >= 0) { keep[m] = 1; dp(a, m); dp(m, b); } };
  // 닫힌 고리: 첫 점에서 가장 먼 점으로 나눠 두 번
  let far = 0, fd = -1; for (let i = 1; i < n; i++) { const d = Math.hypot(P[i * 2] - P[0], P[i * 2 + 1] - P[1]); if (d > fd) { fd = d; far = i; } }
  keep[far] = 1; dp(0, far); dp(far, n - 1);
  const o = []; for (let i = 0; i < n; i++) if (keep[i]) o.push(Math.round((P[i * 2] - cx) * 10), Math.round((P[i * 2 + 1] - cz) * 10));
  return o;
};
const sorted = J.parks.map(p => ({ ...p, P: p.g.flatMap(q => xz(...q)) })).sort((a, b) => (a.id < b.id ? -1 : 1));
for (const pk of sorted) {
  const P = pk.P.slice(0, -2), A = area(P);
  if (A < 250 || A >= 10000) continue;
  let cx = 0, cz = 0; for (let i = 0; i < P.length; i += 2) { cx += P[i]; cz += P[i + 1]; } cx /= P.length / 2; cz /= P.length / 2;
  if (seoulChunk(Math.floor(cx / 500), Math.floor(cz / 500))) continue;
  if (cents.some(([a, b]) => Math.hypot(a - cx, b - cz) < 5)) continue;
  cents.push([cx, cz]);
  const city = DT.reduce((b, d, i) => Math.hypot(d.c[0] - cx, d.c[1] - cz) < Math.hypot(DT[b].c[0] - cx, DT[b].c[1] - cz) ? i : b, 0);
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); }
  const B = [], R = [];
  for (let tx = Math.floor((x0 - 20) / 500); tx <= Math.floor((x1 + 20) / 500); tx++) for (let tz = Math.floor((z0 - 20) / 500); tz <= Math.floor((z1 + 20) / 500); tz++) {
    const c = cellOf(tx, tz);
    for (const b of c.b) { let bx0 = Infinity, bx1 = -Infinity, bz0 = Infinity, bz1 = -Infinity; for (let i = 0; i < b.length; i += 2) { bx0 = Math.min(bx0, b[i]); bx1 = Math.max(bx1, b[i]); bz0 = Math.min(bz0, b[i + 1]); bz1 = Math.max(bz1, b[i + 1]); } if (bx1 > x0 - 5 && bx0 < x1 + 5 && bz1 > z0 - 5 && bz0 < z1 + 5) B.push(b); }
    for (const [hw, Q, rc] of c.r) if (rc <= 6) for (let i = 0; i + 3 < Q.length; i += 2) if (Math.max(Q[i], Q[i + 2]) > x0 - 20 && Math.min(Q[i], Q[i + 2]) < x1 + 20 && Math.max(Q[i + 1], Q[i + 3]) > z0 - 20 && Math.min(Q[i + 1], Q[i + 3]) < z1 + 20) R.push([Q[i], Q[i + 1], Q[i + 2], Q[i + 3], hw]);
  }
  // 칸 판정(1 m 격자 기억)
  const memo = new Map();
  const free = (x, z) => {
    const k = Math.round(x) + ',' + Math.round(z); if (memo.has(k)) return memo.get(k);
    const v = inPoly(x, z, P) && edgeD(x, z, P) >= 1 && !B.some(b => inPoly(x, z, b) || edgeD(x, z, b) < 0.8) && !R.some(([ax, az, bx, bz, hw]) => segD(x, z, ax, az, bx, bz) < hw + 0.8);
    memo.set(k, v); return v;
  };
  const used = [];
  const rectFree = (x, z, yaw, hx, hz) => { const c = Math.cos(yaw), s = Math.sin(yaw); for (let i = -hx; i <= hx + 1e-6; i += Math.max(0.5, hx / 4)) for (let j = -hz; j <= hz + 1e-6; j += Math.max(0.5, hz / 4)) if (!free(x + c * i + s * j, z - s * i + c * j)) return false; return true; };
  // 건물에서 m 밖(안도 아님): 정자,운동 마당 1.5 m, 의자 1.5 m, 나무 3.5 m(잎 반경, gpu-a shots-1213-h 1: 공원 면 안 건물에 나무 잎이 닿음)
  const bFar = (x, z, m) => !B.some(b => inPoly(x, z, b) || edgeD(x, z, b) < m);
  const rectFar = (x, z, yaw, hx, hz, m) => { const c = Math.cos(yaw), s = Math.sin(yaw); const ni = Math.ceil(hx * 2), nj = Math.ceil(hz * 2); for (let a = 0; a <= ni; a++) for (let b = 0; b <= nj; b++) { const i = -hx + 2 * hx * a / ni, j = -hz + 2 * hz * b / nj; if (!bFar(x + c * i + s * j, z - s * i + c * j, m)) return false; } return true; };
  const clearOf = (x, z, r) => used.every(([a, b, q]) => Math.hypot(a - x, b - z) >= q + r);
  // 가장 긴 변 방향
  let yaw0 = 0, bl = 0; for (let i = 0; i + 3 < pk.P.length; i += 2) { const dx = pk.P[i + 2] - pk.P[i], dz = pk.P[i + 3] - pk.P[i + 1], l = Math.hypot(dx, dz); if (l > bl) { bl = l; yaw0 = Math.atan2(dx, dz); } }
  const cand = []; for (let x = Math.floor(x0); x <= x1; x += 1) for (let z = Math.floor(z0); z <= z1; z += 1) if (free(x, z)) cand.push([x, z, Math.hypot(x - cx, z - cz)]);
  cand.sort((a, b) => a[2] - b[2]);
  const props = [];
  if (A >= 1500) for (const [x, z] of cand) if (rectFree(x, z, yaw0, 3.1, 3.1) && rectFar(x, z, yaw0, 3.1, 3.1, 1.5)) { props.push([0, r1(x), r1(z), r2(yaw0)]); used.push([x, z, 3.3]); break; }
  if (A >= 600) for (const [x, z] of cand) if (clearOf(x, z, 4.4 + 3) && rectFree(x, z, yaw0 + Math.PI / 2, 4.1, 2.85) && rectFar(x, z, yaw0 + Math.PI / 2, 4.1, 2.85, 1.5)) { props.push([1, r1(x), r1(z), r2(yaw0 + Math.PI / 2)]); used.push([x, z, 4.4]); break; }
  // 가장자리 안쪽 선 점(면 꼭짓점을 따라 간격 d, 안쪽 inset): 안쪽 = 면 가운데 쪽 법선
  const inner = (inset, step) => { const o = []; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const ax = P[j], az = P[j + 1], bx = P[i], bz = P[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < step * 0.6) continue; const ux = (bx - ax) / l, uz = (bz - az) / l; let nx = -uz, nz = ux; const mx = (ax + bx) / 2, mz = (az + bz) / 2; if (!inPoly(mx + nx * 0.5, mz + nz * 0.5, P)) { nx = -nx; nz = -nz; } const n = Math.max(1, Math.floor(l / step)); for (let k = 0; k < n; k++) { const t = l * (k + 0.5) / n; o.push([ax + ux * t + nx * inset, az + uz * t + nz * inset, Math.atan2(nx, nz)]); } } return o; };
  const nBench = Math.max(2, Math.min(6, Math.round(A / 400)));
  let nb = 0;
  for (const [x, z, yaw] of inner(2, 9)) { if (nb >= nBench) break; if (!clearOf(x, z, 1.2 + 2) || !rectFree(x, z, yaw, 1.0, 0.45) || !rectFar(x, z, yaw, 1.0, 0.45, 1.5)) continue; props.push([2, r1(x), r1(z), r2(yaw)]); used.push([x, z, 1.2]); nb++; }
  const nTree = Math.max(2, Math.min(20, Math.round(A / 100)));
  let nt = 0;
  for (const [x, z] of inner(2.5, 7)) { if (nt >= nTree) break; if (!clearOf(x, z, 2.5) || used.some(([a, b, q]) => q === 1.6 && Math.hypot(a - x, b - z) < 5) || ![[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].every(([a, b]) => free(x + a, z + b)) || !bFar(x, z, 3.5)) continue; props.push([hash(Math.round(x * 3), Math.round(z * 3)) < 0.3 ? 4 : 3, r1(x), r1(z), 0]); used.push([x, z, 1.6]); nt++; }
  if (!props.length) continue;
  out.push([r1(cx), r1(cz), Math.round(A), city, props.flatMap(([k, x, z, yaw]) => [k, Math.round((x - r1(cx)) * 10), Math.round((z - r1(cz)) * 10), Math.round(yaw * 180 / Math.PI)]), ring(P, r1(cx), r1(cz))]);
  const s = st[DT[city].id] ||= { parks: 0, pav: 0, gym: 0, bench: 0, tree: 0 };
  s.parks++; for (const [k] of props) s[['pav', 'gym', 'bench', 'tree', 'tree'][k]]++;
}
const body = `// scripts/bake-small-parks.mjs 출력(손으로 고치지 않음). OSM(ODbL) leisure=park 면 + 전국 길,건물 타일, 자리만(이름 글 없음)\n// [x, z, 넓이 m², 도시(${DT.map(d => d.id).join(', ')}), [종류 0 정자 1 운동 마당 2 의자 3 느티 4 소나무, dx(0.1 m), dz(0.1 m), yaw(도), ...], 면 고리 [dx(0.1 m), dz(0.1 m), ...]]\nexport const SMALL_PARKS = ${JSON.stringify(out)};\n`;
if (CHECK) { const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : ''; if (cur !== body) { console.error('[small-parks] --check: public/props/small-parks-data.js differs from the bake'); process.exit(1); } console.log('[small-parks] --check ok'); }
else fs.writeFileSync(OUT, body);
console.log(`[small-parks] ${JSON.stringify(st)} -> ${out.length} parks (${(body.length / 1024).toFixed(1)} KB)`);
