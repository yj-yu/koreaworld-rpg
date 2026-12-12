#!/usr/bin/env node
// 공사장 차량 자리: OSM landuse=construction 윤곽(raw/osm/construction-korea.json, node scripts/fetch-osm-construction.mjs) 안에
// 덤프트럭,소형 굴착기를 세운다. 실제 장비 위치 자료는 없어 추정 배치(estimated): 면적에 따라 1~4대, 결정적 해시로 자리,방향.
//   뺌: opening_date가 지난 곳(공사 끝났을 가능성), 면적 300 m2 미만,25만 m2 넘음, 북한,규슈, 윤곽 가장자리 4 m 안,
//       건물 안(서울 청크 / 전국 m_ 타일), 차도 가까이(서울 청크 / 전국 r_ 타일 도로 반폭 + 2.5 m), 차끼리 9 m 안.
// 출력: public/data/site-veh/p_{X}_{Z}.bin, 6km 타일(Pages 파일 수), 골목 주차와 같은 형식이되 좌표 단위 0.15 m('ALPK' u32 + count u32 + count x (u16 x, u16 z (0.15m), u8 yaw, u8 차종))
//   차종 번호는 런타임 PK_K 순서: 7 dump(덤프트럭), 8 excav(소형 굴착기). 차가 있는 타일만 쓴다(빈 곳은 404, 런타임은 빈 타일로 침).
//   [BLDG-A] V44 큰 공사장(4000 m2 이상)의 레미콘(차종 12, 60 %)과 큰 공사장(1만 m2 이상)의 이동식 크레인 트럭(차종 13, 75 %)은 같은 형식의
//   public/data/site-big/p_{X}_{Z}.bin에 따로 쓴다(site-veh는 그대로: 그 자료는 덤프트럭,굴착기만이라는 계약, tests/site-vehicles.mjs).
//   기존 차와 12 m, 윤곽 가장자리 4 m, 건물,차도(blocked) 여유는 같게 보고, 크레인은 아웃리거 폭(반폭 2.6 m)까지 본다(붐은 차 길이 안). 추정 배치.
// 사용: node scripts/bake-site-vehicles.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { xz, korea, hash, inPoly, segD, blocked } from './lib/korea-cells.mjs';
import { writeParkedTiles } from './lib/parked-tiles.mjs';
import { hardGround } from './lib/korea-landcover.mjs';
// [BLDG-A] V47 WorldCover is the drawn ground outside Seoul only (Seoul chunks have their own terrain cover): the hard ground check skips Seoul chunk points
const seoulC = new Map(), inSeoul = (x, z) => { const k = Math.floor(x / 500) + '_' + Math.floor(z / 500); if (!seoulC.has(k)) seoulC.set(k, fs.existsSync(path.join(path.resolve(import.meta.dirname, '..'), `public/chunks/c_${k}.bin`))); return seoulC.get(k); };
const hard = (x, z) => inSeoul(x, z) || hardGround(x, z);

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/construction-korea.json'), OUT = path.join(ROOT, 'public/data/site-veh'), OUT_BIG = path.join(ROOT, 'public/data/site-big');
const CHECK = process.argv.includes('--check');
if (!fs.existsSync(RAW)) { console.log('[site-veh] raw/osm/construction-korea.json 없음, node scripts/fetch-osm-construction.mjs 먼저 (건너뜀)'); process.exit(0); }
const TODAY = '2026-12';
const edgeD = (x, z, P) => { let d = 1e9; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) d = Math.min(d, segD(x, z, P[j], P[j + 1], P[i], P[i + 1])); return d; };
const area = P => { let s = 0; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) s += P[j] * P[i + 1] - P[i] * P[j + 1]; return Math.abs(s / 2); };

const J = JSON.parse(fs.readFileSync(RAW, 'utf8')), st = {}, inc = k => { st[k] = (st[k] || 0) + 1; };
const rings = e => e.type === 'way' ? [e.geometry] : (e.members || []).filter(m => m.role === 'outer' && m.geometry).map(m => m.geometry);
const tiles = new Map(), tilesBig = new Map(), allVeh = [], bigC = []; let total = 0, totalBig = 0;
for (const e of J.elements.sort((a, b) => a.id - b.id)) {
  const od = e.tags?.opening_date; if (od && od.slice(0, 7) < TODAY) { inc('opened'); continue; }
  for (const g of rings(e)) {
    if (!g?.length || !korea(g[0].lon, g[0].lat)) { inc('outside'); continue; }
    const P = g.flatMap(p => xz(p.lon, p.lat)), A = area(P);
    if (A < 300 || A > 250000) { inc('size'); continue; }
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); }
    const want = Math.max(1, Math.min(4, Math.round(Math.sqrt(A) / 40))), put = [];
    for (let t = 0; t < 40 && put.length < want; t++) {
      // 저장 정밀도(0.15 m, 방향 1/256 바퀴)로 먼저 맞춘 뒤 판정
      const x = Math.round((x0 + (x1 - x0) * hash(e.id % 1e9 + t * 7, 11)) / .15) * .15, z = Math.round((z0 + (z1 - z0) * hash(e.id % 1e9 + t * 13, 29)) / .15) * .15, yaw = Math.floor(hash(e.id % 1e9, t + 5) * 256) * Math.PI / 128;
      if (!inPoly(x, z, P) || edgeD(x, z, P) < 4 || put.some(([px, pz]) => Math.hypot(px - x, pz - z) < 9)) continue;
      const kind = hash(e.id % 1e9 + put.length, 3) < 0.45 ? 8 : 7, L = kind === 7 ? 4 : 2.6, Wd = kind === 7 ? 1.25 : 1.1, fx = Math.sin(yaw), fz = Math.cos(yaw);
      // 여유 0.4 m 둘레, 옆면 가운데, 꼭짓점 그대로도 본다
      const pts = [[x, z]]; for (const a of [L + .4, 0, -L - .4]) for (const s of [Wd + .4, -Wd - .4]) pts.push([x + fx * a + fz * s, z + fz * a - fx * s]); pts.push([x + fx * (L + .4), z + fz * (L + .4)], [x - fx * (L + .4), z - fz * (L + .4)]);
      for (const a of [L, -L]) for (const s of [Wd, -Wd]) pts.push([x + fx * a + fz * s, z + fz * a - fx * s]);
      // [BLDG-A] V47 on the drawn hard ground only (outside Seoul: WorldCover built-up or bare at every body point, scripts/lib/korea-landcover.mjs): gpu-a 1213-b 1
      //   saw a crane on the grass beside a site's gravel pad and a mixer on a lawn between offices
      if (pts.some(([px, pz]) => !inPoly(px, pz, P)) || blocked(pts, 2.5) || pts.some(([px, pz]) => !hard(px, pz))) continue;
      put.push([x, z, yaw, kind]);
    }
    if (!put.length) { inc('noRoom'); continue; }
    // V44 큰 공사장의 레미콘,크레인(site-big): [차종, 반길이, 반폭, 앞 붐 끝]
    const plan = [];
    if (A >= 4000 && hash(e.id % 1e9, 41) < 0.6) plan.push([12, 4.9, 1.25, 0]);
    if (A >= 10000 && hash(e.id % 1e9, 43) < 0.75) plan.push([13, 4.8, 2.6, 0]);
    const big = [];
    for (const [kind, L, Wd, tip] of plan) for (let t = 0; t < 40; t++) {
      const x = Math.round((x0 + (x1 - x0) * hash(e.id % 1e9 + t * 17 + kind, 53)) / .15) * .15, z = Math.round((z0 + (z1 - z0) * hash(e.id % 1e9 + t * 19 + kind, 59)) / .15) * .15, yaw = Math.floor(hash(e.id % 1e9 + kind, t + 61) * 256) * Math.PI / 128;
      if (!inPoly(x, z, P) || edgeD(x, z, P) < 4 || [...put, ...big].some(([px, pz]) => Math.hypot(px - x, pz - z) < 12)) continue;
      const fx = Math.sin(yaw), fz = Math.cos(yaw), pts = [[x, z]];
      for (const a of [L + .4, 0, -L - .4]) for (const sd of [Wd + .4, -Wd - .4]) pts.push([x + fx * a + fz * sd, z + fz * a - fx * sd]);
      pts.push([x + fx * (L + .4), z + fz * (L + .4)], [x - fx * (L + .4), z - fz * (L + .4)]);
      if (tip) pts.push([x + fx * tip, z + fz * tip]);
      if (pts.some(([px, pz]) => !inPoly(px, pz, P)) || blocked(pts, 2.5) || pts.some(([px, pz]) => !hard(px, pz))) continue;
      big.push([x, z, yaw, kind]); break;
    }
    bigC.push(...big); for (const [x, z] of put) allVeh.push([x, z]);
    inc('sites');
    for (const [x, z, yaw, kind] of put) {
      const X = Math.floor(x / 6000), Z = Math.floor(z / 6000), k = X + ',' + Z;
      (tiles.get(k) || tiles.set(k, []).get(k)).push([Math.min(65535, Math.round((x - X * 6000) / 0.15)), Math.min(65535, Math.round((z - Z * 6000) / 0.15)), Math.round(((yaw / (2 * Math.PI)) % 1 + 1) % 1 * 256) & 255, kind]);
      total++; inc(kind === 7 ? 'dump' : 'excav');
    }
  }
}
// 이웃 공사장(윤곽이 붙어 있음)의 차와도 12 m 띄운다: 모든 site-veh 차와 앞서 둔 큰 차를 50 m 격자로 보고 걸리면 뺀다(site-veh는 그대로)
const grid = new Map(), cell = (x, z) => Math.floor(x / 50) + ',' + Math.floor(z / 50), addG = (x, z) => { const k = cell(x, z); (grid.get(k) || grid.set(k, []).get(k)).push([x, z]); };
for (const [x, z] of allVeh) addG(x, z);
for (const [x, z, yaw, kind] of bigC) {
  let hit = false; for (let a = -1; a <= 1 && !hit; a++) for (let b = -1; b <= 1 && !hit; b++) for (const [px, pz] of grid.get((Math.floor(x / 50) + a) + ',' + (Math.floor(z / 50) + b)) || []) if (Math.hypot(px - x, pz - z) < 12) { hit = true; break; }
  if (hit) { inc('bigNear'); continue; }
  addG(x, z);
  const X = Math.floor(x / 6000), Z = Math.floor(z / 6000), k = X + ',' + Z;
  (tilesBig.get(k) || tilesBig.set(k, []).get(k)).push([Math.min(65535, Math.round((x - X * 6000) / 0.15)), Math.min(65535, Math.round((z - Z * 6000) / 0.15)), Math.round(((yaw / (2 * Math.PI)) % 1 + 1) % 1 * 256) & 255, kind]);
  totalBig++; inc(kind === 12 ? 'mixer' : 'crane');
}
const pack = T => [...T].sort().map(([k, t]) => {
  const b = Buffer.alloc(8 + t.length * 6); b.writeUInt32LE(0x4b504c41, 0); b.writeUInt32LE(t.length, 4);
  t.forEach(([x, z, y, m], i) => { const o = 8 + i * 6; b.writeUInt16LE(x, o); b.writeUInt16LE(z, o + 2); b.writeUInt8(y, o + 4); b.writeUInt8(m, o + 5); });
  const [X, Z] = k.split(','); return [`p_${X}_${Z}.bin`, b];
});
const bufs = pack(tiles), bufsBig = pack(tilesBig);
const same = (dir, B) => { const have = fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []; return have.length === B.length && B.every(([f, b]) => have.includes(f) && fs.readFileSync(path.join(dir, f)).equals(b)); };
if (CHECK) {
  const diff = !same(OUT, bufs) || !same(OUT_BIG, bufsBig);
  console.log(`[site-veh] --check: ${total} vehicles, ${bufs.length} tiles; site-big ${totalBig} in ${bufsBig.length} tiles; ${diff ? 'MISMATCH' : 'same'}`); process.exit(diff ? 1 : 0);
}
for (const [dir, B] of [[OUT, bufs], [OUT_BIG, bufsBig]]) { fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); for (const [f, b] of B) fs.writeFileSync(path.join(dir, f), b); }
writeParkedTiles();
console.log(`[site-veh] ${total} vehicles in ${bufs.length} tiles, ${(bufs.reduce((a, [, b]) => a + b.length, 0) / 1024).toFixed(0)} KB; site-big ${totalBig} in ${bufsBig.length} tiles`, JSON.stringify(st));
