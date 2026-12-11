#!/usr/bin/env node
// 공사장 차량 자리: OSM landuse=construction 윤곽(raw/osm/construction-korea.json, node scripts/fetch-osm-construction.mjs) 안에
// 덤프트럭,소형 굴착기를 세운다. 실제 장비 위치 자료는 없어 추정 배치(estimated): 면적에 따라 1~4대, 결정적 해시로 자리,방향.
//   뺌: opening_date가 지난 곳(공사 끝났을 가능성), 면적 300 m2 미만,25만 m2 넘음, 북한,규슈, 윤곽 가장자리 4 m 안,
//       건물 안(서울 청크 / 전국 m_ 타일), 차도 가까이(서울 청크 / 전국 r_ 타일 도로 반폭 + 2.5 m), 차끼리 9 m 안.
// 출력: public/data/site-veh/p_{X}_{Z}.bin, 6km 타일(Pages 파일 수), 골목 주차와 같은 형식이되 좌표 단위 0.15 m('ALPK' u32 + count u32 + count x (u16 x, u16 z (0.15m), u8 yaw, u8 차종))
//   차종 번호는 런타임 PK_K 순서: 7 dump(덤프트럭), 8 excav(소형 굴착기). 차가 있는 타일만 쓴다(빈 곳은 404, 런타임은 빈 타일로 침).
// 사용: node scripts/bake-site-vehicles.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { xz, korea, hash, inPoly, segD, blocked } from './lib/korea-cells.mjs';
import { writeParkedTiles } from './lib/parked-tiles.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/construction-korea.json'), OUT = path.join(ROOT, 'public/data/site-veh');
const CHECK = process.argv.includes('--check');
if (!fs.existsSync(RAW)) { console.log('[site-veh] raw/osm/construction-korea.json 없음, node scripts/fetch-osm-construction.mjs 먼저 (건너뜀)'); process.exit(0); }
const TODAY = '2026-12';
const edgeD = (x, z, P) => { let d = 1e9; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) d = Math.min(d, segD(x, z, P[j], P[j + 1], P[i], P[i + 1])); return d; };
const area = P => { let s = 0; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) s += P[j] * P[i + 1] - P[i] * P[j + 1]; return Math.abs(s / 2); };

const J = JSON.parse(fs.readFileSync(RAW, 'utf8')), st = {}, inc = k => { st[k] = (st[k] || 0) + 1; };
const rings = e => e.type === 'way' ? [e.geometry] : (e.members || []).filter(m => m.role === 'outer' && m.geometry).map(m => m.geometry);
const tiles = new Map(); let total = 0;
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
      if (pts.some(([px, pz]) => !inPoly(px, pz, P)) || blocked(pts, 2.5)) continue;
      put.push([x, z, yaw, kind]);
    }
    if (!put.length) { inc('noRoom'); continue; }
    inc('sites');
    for (const [x, z, yaw, kind] of put) {
      const X = Math.floor(x / 6000), Z = Math.floor(z / 6000), k = X + ',' + Z;
      (tiles.get(k) || tiles.set(k, []).get(k)).push([Math.min(65535, Math.round((x - X * 6000) / 0.15)), Math.min(65535, Math.round((z - Z * 6000) / 0.15)), Math.round(((yaw / (2 * Math.PI)) % 1 + 1) % 1 * 256) & 255, kind]);
      total++; inc(kind === 7 ? 'dump' : 'excav');
    }
  }
}
const bufs = [...tiles].sort().map(([k, t]) => {
  const b = Buffer.alloc(8 + t.length * 6); b.writeUInt32LE(0x4b504c41, 0); b.writeUInt32LE(t.length, 4);
  t.forEach(([x, z, y, m], i) => { const o = 8 + i * 6; b.writeUInt16LE(x, o); b.writeUInt16LE(z, o + 2); b.writeUInt8(y, o + 4); b.writeUInt8(m, o + 5); });
  const [X, Z] = k.split(','); return [`p_${X}_${Z}.bin`, b];
});
if (CHECK) {
  const have = fs.existsSync(OUT) ? fs.readdirSync(OUT).sort() : [], diff = have.length !== bufs.length || bufs.some(([f, b]) => !have.includes(f) || !fs.readFileSync(path.join(OUT, f)).equals(b));
  console.log(`[site-veh] --check: ${total} vehicles, ${bufs.length} tiles, ${diff ? 'MISMATCH' : 'same'}`); process.exit(diff ? 1 : 0);
}
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
for (const [f, b] of bufs) fs.writeFileSync(path.join(OUT, f), b);
writeParkedTiles();
console.log(`[site-veh] ${total} vehicles in ${bufs.length} tiles, ${(bufs.reduce((a, [, b]) => a + b.length, 0) / 1024).toFixed(0)} KB`, JSON.stringify(st));
