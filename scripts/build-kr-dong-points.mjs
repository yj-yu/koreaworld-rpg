// node scripts/build-kr-dong-points.mjs [--check]
// 27차 비평: 서울 밖에서는 장소판(#where)에 동, 읍, 면이 거의 보이지 않았다 (10곳 중 0곳). 서울만 동 경계(seoul-dongs.json)가 있었다.
// data/npc-4m/buildings.parquet의 전국 건물 대표점(행정동은 vuski/admdongkor 2025-04-01 경계와 대조한 값)을 동마다 몇 개의 무리로 묶어
// 대표점을 만들고, 게임은 가장 가까운 대표점의 동을 쓴다 (서울 밖에서만 받는다). 경계 근처는 틀릴 수 있는 근사다 (단순화, 아래 정확도).
// 출력 public/data/kr-dong-points.json: { v, src, sido: [짧은 시도], names: ["시도번호|시군구|동"], p: base64(Uint16 lat, lon, name 묶음) }
//   lat = (위도 - 33) * 1e4, lon = (경도 - 124) * 8000 (약 10 ~ 14 m 해상도)
import fs from 'node:fs';
import { DuckDBInstance } from '@duckdb/node-api';

const OUT = 'public/data/kr-dong-points.json';
const SIDO = [['서울특별시', '서울'], ['부산광역시', '부산'], ['대구광역시', '대구'], ['인천광역시', '인천'], ['광주광역시', '광주'], ['대전광역시', '대전'],
  ['울산광역시', '울산'], ['세종특별자치시', '세종'], ['경기도', '경기'], ['강원특별자치도', '강원'], ['강원도', '강원'], ['충청북도', '충북'], ['충청남도', '충남'],
  ['전북특별자치도', '전북'], ['전라북도', '전북'], ['전라남도', '전남'], ['경상북도', '경북'], ['경상남도', '경남'], ['제주특별자치도', '제주']];
const SHORT = [...new Set(SIDO.map(s => s[1]))];

const db = await DuckDBInstance.create(); const c = await db.connect();
const rows = (await c.runAndReadAll(`SELECT lat, lon, dong FROM 'data/npc-4m/buildings.parquet' WHERE dong IS NOT NULL AND dong NOT LIKE '서울%' ORDER BY building_id`)).getRows();
const by = new Map();
for (const [lat, lon, dong] of rows) { let a = by.get(dong); if (!a) by.set(dong, a = []); a.push(lat, lon); }

// 결정적 k-평균 (가장 먼 점으로 시작, 8번 되풀이). 동 하나의 건물 수에 따라 1 ~ 10개
function clusters(a) {
  const n = a.length / 2, k = Math.max(1, Math.min(10, Math.ceil(n / 90)));
  const cs = [[a[0], a[1]]];
  const d2 = (i, c) => { const y = a[2 * i] - c[0], x = (a[2 * i + 1] - c[1]) * .8; return y * y + x * x; };
  while (cs.length < k) { let bi = 0, bd = -1; for (let i = 0; i < n; i++) { let m = Infinity; for (const c of cs) m = Math.min(m, d2(i, c)); if (m > bd) { bd = m; bi = i; } } cs.push([a[2 * bi], a[2 * bi + 1]]); }
  for (let it = 0; it < 8; it++) {
    const s = cs.map(() => [0, 0, 0]);
    for (let i = 0; i < n; i++) { let bj = 0, bd = Infinity; cs.forEach((c, j) => { const d = d2(i, c); if (d < bd) { bd = d; bj = j; } }); s[bj][0] += a[2 * i]; s[bj][1] += a[2 * i + 1]; s[bj][2]++; }
    cs.forEach((c, j) => { if (s[j][2]) { c[0] = s[j][0] / s[j][2]; c[1] = s[j][1] / s[j][2]; } });
  }
  return cs;
}
// 자료의 시군구는 '전주시덕진구'처럼 붙어 있다. 일반구가 있는 시는 '전주시 덕진구'로 띄운다
const sgg = parts => parts.slice(1, -1).join(' ').replace(/^(\S+?시)(\S+구)$/, '$1 $2');
const names = [], pts = [];
for (const [dong, a] of [...by].sort((x, y) => x[0] < y[0] ? -1 : 1)) {
  const parts = dong.replace(/[\u00b7,]/g, '.').split(' '), sd = SIDO.find(s => s[0] === parts[0]); // '신천1.2동' (가운뎃점과 쉼표는 장소판 쉼표와 섞이지 않게 점으로)
  if (!sd || parts.length < 3) continue;
  const id = names.length; names.push(`${SHORT.indexOf(sd[1])}|${sgg(parts)}|${parts.at(-1)}`);
  for (const [la, lo] of clusters(a)) pts.push(Math.round((la - 33) * 1e4), Math.round((lo - 124) * 8000), id);
}
const u = new Uint16Array(pts), b64 = Buffer.from(u.buffer).toString('base64');
// 정확도: 모든 건물을 가장 가까운 대표점의 동과 비교한다 (격자로 찾기)
const G = 200, grid = new Map();
for (let i = 0; i < pts.length; i += 3) { const k = (pts[i] / G | 0) * 4096 + (pts[i + 1] / G | 0); (grid.get(k) || grid.set(k, []).get(k)).push(i); }
let ok = 0, all = 0;
const want = new Map(names.map((s, i) => [s, i]));
for (const [dong, a] of by) {
  const parts = dong.replace(/[\u00b7,]/g, '.').split(' '), sd = SIDO.find(s => s[0] === parts[0]); if (!sd) continue;
  const id = want.get(`${SHORT.indexOf(sd[1])}|${sgg(parts)}|${parts.at(-1)}`);
  for (let i = 0; i < a.length; i += 2) {
    const y = (a[i] - 33) * 1e4, x = (a[i + 1] - 124) * 8000, gy = y / G | 0, gx = x / G | 0; let bd = Infinity, bi = -1;
    for (let r = 0; r <= 3 && bi < 0 || r <= 1; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) for (const j of grid.get((gy + dy) * 4096 + gx + dx) || []) { const py = pts[j] - y, px = (pts[j + 1] - x) * 1.25 * .8; const d = py * py + px * px; if (d < bd) { bd = d; bi = j; } }
    all++; if (bi >= 0 && pts[bi + 2] === id) ok++;
  }
}
const out = JSON.stringify({ v: 1, src: 'data/npc-4m/buildings.parquet (V-World GIS building data KOGL Type 1, Overture Maps, OpenStreetMap contributors ODbL 1.0; dong from vuski/admdongkor 2025-04-01). Nearest-centroid approximation (estimate).', acc: +(ok / all).toFixed(3), sido: SHORT, names, p: b64 });
console.log(`[kr-dong-points] ${names.length} dongs, ${pts.length / 3} points, building agreement ${(100 * ok / all).toFixed(1)}%, ${(out.length / 1024).toFixed(0)} KB`);
if (process.argv.includes('--check')) { if (fs.readFileSync(OUT, 'utf8') !== out) { console.error('out of date: node scripts/build-kr-dong-points.mjs'); process.exit(1); } }
else fs.writeFileSync(OUT, out);
