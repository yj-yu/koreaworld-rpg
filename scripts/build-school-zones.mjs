#!/usr/bin/env node
/**
 * build-school-zones.mjs, 어린이보호구역 붉은 노면 근사 → public/data/school-zones.json
 *   입력: raw/overture/schools.json (scripts/fetch-overture-schools.py, OSM 초등학교,유치원 면, ODbL).
 *   학교 면의 최소 넓이 외접 사각형을 둘레 18 m 넓혀 구역으로 삼는다(학교 앞 생활도로가 들어오게).
 *   도로 셰이더(streamer-shaders road)가 이 사각형 안, 반폭 8 m 미만 차도를 붉게 칠한다. 실제 지정 구역 경계,표시 위치가 아닌 추정(estimated).
 *   항목: [cx, cz, ux, uz, hx, hz] (긴 축 단위 벡터 ux,uz, 반길이 hx(긴 축), hz), 0.1 m 반올림, 서울 경계 안만.
 * 사용: node scripts/build-school-zones.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/overture/schools.json'), OUT = path.join(ROOT, 'public/data/school-zones.json');
if (!fs.existsSync(RAW)) { console.log('[school-zones] raw/overture/schools.json 없음, python3 scripts/fetch-overture-schools.py 먼저 (건너뜀)'); process.exit(0); }
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 }, PAD = 18;
const has = new Set(fs.readdirSync(path.join(ROOT, 'public/chunks')).filter(f => f.startsWith('c_')).map(f => f.slice(2, -4)));
const r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1000) / 1000;
const out = [];
for (const s of JSON.parse(fs.readFileSync(RAW, 'utf8')).rows.sort((a, b) => a.id < b.id ? -1 : 1)) {
  const p = s.ring.map(([lo, la]) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz]);
  let best = null;
  for (let i = 0; i + 1 < p.length; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < .5) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const [x, z] of p) { const a = x * ux + z * uz, b = -x * uz + z * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    const A = (a1 - a0) * (b1 - b0); if (!best || A < best.A) best = { A, ux, uz, a0, a1, b0, b1 };
  }
  if (!best || best.A > 60000) continue; // 대학 부지급 큰 면 제외
  let { ux, uz, a0, a1, b0, b1 } = best;
  if (a1 - a0 < b1 - b0) { [ux, uz] = [-uz, ux]; [a0, a1, b0, b1] = [b0, b1, -a1, -a0]; }
  const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2, cx = ca * ux - cb * uz, cz = ca * uz + cb * ux;
  if (!has.has(Math.floor(cx / 500) + '_' + Math.floor(cz / 500))) continue;
  out.push([r1(cx), r1(cz), r3(ux), r3(uz), r1((a1 - a0) / 2 + PAD), r1((b1 - b0) / 2 + PAD)]);
}
const txt = JSON.stringify(out) + '\n';
if (process.argv.includes('--check')) { const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === txt; console.log(`[school-zones] ${out.length} ${same ? '같음' : '다름'}`); process.exit(same ? 0 : 1); }
fs.writeFileSync(OUT, txt);
console.log(`[school-zones] 구역 ${out.length}개 → ${path.relative(ROOT, OUT)} ${txt.length} B`);
