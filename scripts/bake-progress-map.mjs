// 여정 수집 지도(J 창 🗺️ 수집 지도 탭)용 한국 시도 격자 굽기 -> public/journey/map-data.js
// 근거: public/data/korea-atlas.json regions([시도, 시군구, 위도, 경도, 반경 km], 시군구 중심 근사)와 places([이름, "시도 시군구", 종류, 위도, 경도]).
// 해안선 자료가 아님: 각 칸(경도 0.075도 x 위도 0.06도, 약 6.6 km)을 가장 가까운 시군구 중심의 시도로 칠하고(중심에서 반경의 0.6 을 뺀 거리가 REACH_KM 안일 때),
// 2 칸 닫기로 좁은 골을 메우고 둘레 바다와 이어지지 않은 안쪽 빈칸은 가장 가까운 시도로 메움. 서울은 atlas 에 없어 시청(37.5665, 126.978) 둘레 SEOUL_KM 안을 서울로 칠함.
// 결과는 놀이용 도식 지도(실제 경계와 해안선과 다름).
// 사용: node scripts/bake-progress-map.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd(), OUT = path.join(ROOT, 'public/journey/map-data.js');
const atlas = JSON.parse(readFileSync(path.join(ROOT, 'public/data/korea-atlas.json'), 'utf8'));
const LON0 = 124.5, LAT0 = 38.7, DLON = 0.075, DLAT = 0.06, NX = 87, NY = 96, REACH_KM = 20, SEOUL = [37.5665, 126.978], SEOUL_KM = 13;
const KX = 88.7, KZ = 111; // km per degree near 36N
const pts = [
  ...atlas.regions.map(([sd, , la, lo, r]) => [sd, la, lo, r]),
  ...atlas.places.map(([, where, , la, lo]) => [where.split(' ')[0], la, lo, 0]),
].filter(p => p[0] && Number.isFinite(p[1]) && Number.isFinite(p[2]));
const provs = ['서울', ...new Set(atlas.regions.map(r => r[0]))];
const idx = new Map(provs.map((p, i) => [p, i]));
for (const p of pts) if (!idx.has(p[0])) throw new Error('unknown province in atlas places: ' + p[0]);
const CH = 'abcdefghijklmnopqrstuvwxyz';
const cellLL = (i, j) => [LAT0 - (j + 0.5) * DLAT, LON0 + (i + 0.5) * DLON];
const nearest = (la, lo) => {
  let best = null, bd = Infinity;
  for (const p of pts) { const d = Math.hypot((lo - p[2]) * KX, (la - p[1]) * KZ) - p[3] * 0.6; if (d < bd) { bd = d; best = p; } }
  return [best, bd];
};
const g = [];
for (let j = 0; j < NY; j++) {
  const row = [];
  for (let i = 0; i < NX; i++) {
    const [la, lo] = cellLL(i, j);
    if (Math.hypot((lo - SEOUL[1]) * KX, (la - SEOUL[0]) * KZ) < SEOUL_KM) { row.push(0); continue; }
    const [p, d] = nearest(la, lo);
    row.push(d < REACH_KM ? idx.get(p[0]) : -1);
  }
  g.push(row);
}
// 닫기(팽창 뒤 침식, 반경 CLOSE 칸): 시군구 중심 사이 좁은 바다 골(강원 산간 등)을 메움. 새로 메운 칸은 가장 가까운 시도
const CLOSE = 2, disk = []; for (let b = -CLOSE; b <= CLOSE; b++) for (let a = -CLOSE; a <= CLOSE; a++) if (a * a + b * b <= CLOSE * CLOSE + 0.5) disk.push([a, b]);
const at = (m, i, j) => i >= 0 && j >= 0 && i < NX && j < NY && m[j][i];
const land0 = g.map(r => r.map(v => v >= 0)), dil = land0.map((r, j) => r.map((_, i) => disk.some(([a, b]) => at(land0, i + a, j + b))));
const clo = dil.map((r, j) => r.map((_, i) => disk.every(([a, b]) => { const x = i + a, y = j + b; return x < 0 || y < 0 || x >= NX || y >= NY || dil[y][x]; })));
let closed = 0;
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) if (clo[j][i] && g[j][i] < 0) { const [la, lo] = cellLL(i, j); g[j][i] = idx.get(nearest(la, lo)[0][0]); closed++; }
// 둘레 바다에서 닿는 빈칸만 바다, 나머지 빈칸(안쪽 구멍)은 가장 가까운 시도
const sea = g.map(r => r.map(() => false)), q = [];
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) if ((i === 0 || j === 0 || i === NX - 1 || j === NY - 1) && g[j][i] < 0) { sea[j][i] = true; q.push([i, j]); }
while (q.length) {
  const [i, j] = q.pop();
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < NX && y < NY && !sea[y][x] && g[y][x] < 0) { sea[y][x] = true; q.push([x, y]); } }
}
let holes = 0;
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) if (g[j][i] < 0 && !sea[j][i]) { const [la, lo] = cellLL(i, j); g[j][i] = idx.get(nearest(la, lo)[0][0]); holes++; }
const rows = g.map(r => r.map(v => (v < 0 ? '.' : CH[v])).join(''));
// 이름 자리: 시도 칸 무게중심에 가장 가까운 그 시도 칸
const label = provs.map((p, k) => {
  const c = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) if (g[j][i] === k) c.push([i, j]);
  if (!c.length) throw new Error('province without cells: ' + p);
  const mx = c.reduce((s, v) => s + v[0], 0) / c.length, my = c.reduce((s, v) => s + v[1], 0) / c.length;
  const b = c.reduce((a, v) => (Math.hypot(v[0] - mx, v[1] - my) < Math.hypot(a[0] - mx, a[1] - my) ? v : a));
  return [b[0], b[1], c.length];
});
const data = { version: 1, grid: { lon0: LON0, lat0: LAT0, dlon: DLON, dlat: DLAT, nx: NX, ny: NY }, provs, label, rows };
const body = `// 자동 생성: node scripts/bake-progress-map.mjs (손으로 고치지 말 것)
// 근거: public/data/korea-atlas.json regions, places(시군구 중심 근사). 칸마다 가장 가까운 시군구의 시도, 2 칸 닫기와 안쪽 빈칸 메움, 서울은 시청 둘레 ${SEOUL_KM} km.
// 놀이용 도식 지도(실제 경계,해안선 아님). rows: 북쪽부터 한 줄에 칸 ${NX}개, '.' 바다, 'a' 부터 provs 차례. label: [칸 x, 칸 y, 칸 수]
export const MAP_DATA = ${JSON.stringify(data)};
`;
if (process.argv.includes('--check')) {
  let cur = ''; try { cur = readFileSync(OUT, 'utf8'); } catch {}
  if (cur !== body) { console.error('map-data.js 가 굽기 결과와 다름: node scripts/bake-progress-map.mjs'); process.exit(1); }
  console.log(`map-data.js OK (${provs.length} provinces)`);
} else {
  writeFileSync(OUT, body);
  console.log(`map-data.js: ${provs.length} provinces, ${NX}x${NY} cells, ${closed} cells closed, ${holes} inner holes filled, ${body.length} B`);
  console.log(rows.join('\n'));
}
