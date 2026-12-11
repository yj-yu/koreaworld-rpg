#!/usr/bin/env node
/**
 * build-rail-station-houses.mjs, 선로 위에 걸친 역 건물(선상역사)을 청크에서 빼고 따로 적는다.
 *
 * 근거: 노량진역(2026-12-11 촬영). 청크 건물은 땅에서 바로 솟는 상자라, 선로 위에 걸친 역 건물이 선로를 벽으로 막고
 *   build-railways.mjs 는 건물 안 선로 점을 빼서 선로가 벽 앞에서 끊겼다. 그런 건물은 이 스크립트가 청크에서 숨기고
 *   (scripts/lib/hide-buildings.mjs, 제자리 방식) 다각형과 높이를 data/transit/rail-station-houses.json 에 적는다.
 *   build-railways.mjs 가 그 다각형 안 선로를 다시 그리고(덮개 is_covered 도 지상으로), 기둥 자리와 함께 레일 타일에 넣으면
 *   번들 밖 public/props-ext/railways.js 가 선로 위 7.5 m부터 기둥 위에 띄워 그린다(같은 메시, 그리기 호출 늘지 않음).
 * 판정: 넓이 400 m² 이상, 높이 6~25 m, 지상 선로(일반,지하철 노선, 터널,고가 아님)가 다각형을 들어갔다 나가고
 *   (안 점 3개 이상, 앞뒤 각 3점 이상 밖이 지상), OSM 승강장 중심이 150 m 안. 높은 백화점 민자역사(영등포 60 m)는 그대로 둔다.
 * 사용: node scripts/build-rail-station-houses.mjs [--check]   (청크를 원본에서 다시 만든 뒤 다시 돌린다, 멱등)
 *   이어서 node scripts/build-railways.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-decode.js';
import { hideBuildings } from './lib/hide-buildings.mjs';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks'), MAN = path.join(DIR, 'manifest.json');
const RAW = path.join(ROOT, 'raw/overture/railways.json'), OUT = path.join(ROOT, 'data/transit/rail-station-houses.json');
const CHECK = process.argv.includes('--check');
if (!fs.existsSync(RAW)) { console.log('[station-houses] raw/overture/railways.json 없음 (건너뜀)'); process.exit(0); }
const manTxt = fs.readFileSync(MAN, 'utf8'), manifest = JSON.parse(manTxt);
const raw = JSON.parse(fs.readFileSync(RAW, 'utf8'));
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const xz = (lo, la) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const pip = (x, z, p) => { let c = false; for (let i = 0, n = p.length / 2, j = n - 1; i < n; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };

// 선로 4 m 간격 점, ok = 지상(터널,지하,고가 아님, 덮개는 지상으로 봄)
const G = 50, grid = new Map(), gk = (x, z) => Math.floor(x / G) + ',' + Math.floor(z / G);
for (const r of raw.rails) {
  if (r.cls !== 'standard_gauge' && r.cls !== 'subway') continue;
  const P = r.pts.map(p => xz(...p)), cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const L = cum[cum.length - 1]; if (L < 1) continue;
  const S = [];
  for (let i = 1; i < P.length; i++) {
    const n = Math.max(1, Math.ceil((cum[i] - cum[i - 1]) / 4));
    for (let k = i == 1 ? 0 : 1; k <= n; k++) { const f = k / n; S.push({ x: P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, z: P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f, d: cum[i - 1] + (cum[i] - cum[i - 1]) * f }); }
  }
  for (const s of S) {
    const f = s.d / L, inR = bw => !bw || (f >= bw[0] && f <= bw[1]);
    let bad = false;
    for (const [v, bw] of r.fl) if (inR(bw) && (v.includes('is_tunnel') || v.includes('is_bridge'))) bad = true;
    for (const [v, bw] of r.lv) if (v < 0 && inR(bw)) bad = true;
    s.ok = !bad;
  }
  const li = { S };
  S.forEach((s, i) => { const k = gk(s.x, s.z); (grid.get(k) || grid.set(k, []).get(k)).push([li, i]); });
}
const plats = raw.platforms.map(p => { const P = p.pts.map(q => xz(...q)); return [P.reduce((a, q) => a + q[0], 0) / P.length, P.reduce((a, q) => a + q[1], 0) / P.length]; });

const prev = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')).houses : [];
const have = new Set(prev.map(h => h.ck + '#' + h.bi));
const chunks = new Map(), targets = [], found = [];
for (const [ck, meta] of Object.entries(manifest.chunks)) {
  const buf = fs.readFileSync(path.join(DIR, meta.file));
  const c = { ck, meta, buf, dec: decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)) };
  chunks.set(ck, c);
  c.dec.buildings.forEach((b, bi) => {
    const p = b.pts, n = p.length / 2;
    if (n < 3 || isHiddenFootprint(p) || b.h < 6 || b.h > 25) return;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, A = 0, cx = 0, cz = 0;
    for (let i = 0, j = n - 1; i < n; j = i++) { x0 = Math.min(x0, p[i * 2]); x1 = Math.max(x1, p[i * 2]); z0 = Math.min(z0, p[i * 2 + 1]); z1 = Math.max(z1, p[i * 2 + 1]); A += p[j * 2] * p[i * 2 + 1] - p[i * 2] * p[j * 2 + 1]; cx += p[i * 2]; cz += p[i * 2 + 1]; }
    if (Math.abs(A / 2) < 400) return;
    const seen = new Map();
    for (let gx = Math.floor(x0 / G); gx <= Math.floor(x1 / G); gx++) for (let gz = Math.floor(z0 / G); gz <= Math.floor(z1 / G); gz++)
      for (const [li, i] of grid.get(gx + ',' + gz) || []) { const s = li.S[i]; if (s.x >= x0 && s.x <= x1 && s.z >= z0 && s.z <= z1 && pip(s.x, s.z, p)) (seen.get(li) || seen.set(li, []).get(li)).push(i); }
    let through = 0, chord = 0;
    for (const [li, idx] of seen) {
      idx.sort((a, q) => a - q);
      const a = idx[0], e = idx[idx.length - 1]; if (e - a < 2 || !idx.every(i => li.S[i].ok)) continue;
      const bef = li.S.slice(Math.max(0, a - 8), a), aft = li.S.slice(e + 1, e + 9), out = s => s.ok && !pip(s.x, s.z, p);
      if (bef.length >= 3 && aft.length >= 3 && bef.every(out) && aft.every(out)) { through++; chord = Math.max(chord, (e - a) * 4); }
    }
    cx /= n; cz /= n;
    if (!through || !plats.some(q => Math.hypot(q[0] - cx, q[1] - cz) < 150)) return;
    if (!have.has(ck + '#' + bi)) found.push({ ck, bi, h: Math.round(b.h * 10) / 10, P: Array.from(p, v => Math.round(v * 10) / 10), cx, cz, through, chord, span: Math.max(x1 - x0, z1 - z0) });
  });
}
// 이미 적힌 역 건물이 청크를 다시 만들어 되살아났으면 다시 숨긴다
for (const h of prev) {
  const b = chunks.get(h.ck)?.dec.buildings[h.bi];
  if (b && !isHiddenFootprint(b.pts)) targets.push({ ck: h.ck, bi: h.bi, h: b.h, P: b.pts, cx: h.cx, cz: h.cz });
}
for (const f of found) targets.push({ ck: f.ck, bi: f.bi, h: f.h, P: f.P, cx: f.cx, cz: f.cz });
console.log(`[station-houses] 선로 위 역 건물 새로 ${found.length}, 다시 숨길 것 ${targets.length - found.length}, 적힌 것 ${prev.length}`);
for (const f of found) console.log(`  ${f.ck}#${f.bi} 높이 ${f.h} m, 지나는 선로 ${f.through}, 안 길이 ${f.chord} / 폭 ${f.span.toFixed(0)}, 중심 (${f.cx.toFixed(0)}, ${f.cz.toFixed(0)})`);
if (CHECK) process.exit(targets.length ? 1 : 0);
if (!targets.length) process.exit(0);
const houses = prev.concat(found.map(({ ck, bi, h, P, cx, cz }) => ({ ck, bi, h, P, cx: Math.round(cx * 10) / 10, cz: Math.round(cz * 10) / 10 })));
fs.writeFileSync(OUT, JSON.stringify({ note: 'Station houses spanning ground tracks, hidden in chunks and drawn on piloti by public/props-ext/railways.js (scripts/build-rail-station-houses.mjs). Footprint and height from chunk buildings (OSM/V-World); deck clearance 7.5 m over the tracks is an estimate.', houses }) + '\n');
hideBuildings({ ROOT, manifest, manTxt, chunks, targets, tag: 'station-houses' });
