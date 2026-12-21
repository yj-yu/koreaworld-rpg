#!/usr/bin/env node
/**
 * build-seoul-crossings.mjs, OSM 횡단보도 점(Overture crossing, ODbL)으로 교차로가 아닌 길 중간 횡단보도 자리를 만든다.
 *
 * 입력: raw/overture/crossings.json (scripts/fetch-overture-crossings.py), public/chunks/c_*.bin 도로.
 * 규칙: crossing=no, unmarked 는 뺀다. 동네길 이상(c <= 4, 폭 6 m 이상) 교량 아닌 차도 중심선에서 반폭 + 2 m 안에 있는 점만,
 *   차도 3갈래 이상 만나는 교차로 점에서 30 m 넘게 떨어진 것만 남긴다(교차로 횡단보도는 워커가 이미 그림). 같은 길 6 m 안 중복은 하나로.
 * 용산역: fit-station-crossings.mjs가 가공 청크에 남은 정류장 측도와 좁은 도로의 횡단 지점을 추가 확인한다.
 * 출력: public/data/seoul-crossings.bin 'SXWK' u16 ver 1, u32 n, 레코드 n개(청크 순 정렬)
 *   i32 x*10, i32 z*10, i16 ux*10000, i16 uz*10000(차도 방향), u8 폭*5, u8 도로 등급. 런타임: streamer 가 청크별로 워커에 넘기고
 *   워커가 교차로 횡단보도와 같은 노면(det 2, 정지선 없음)으로 그린다.
 * 사용: node scripts/build-seoul-crossings.mjs
 */
import fs from 'node:fs';
import { fitStationCrossings, syncCrossingParking } from './fit-station-crossings.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeChunk, RFLAG_BRIDGE } from '../src/chunk-decode.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), DIR = path.join(ROOT, 'public/chunks');
const SRC = path.join(ROOT, 'raw/overture/crossings.json'), OUT = path.join(ROOT, 'public/data/seoul-crossings.bin');
if (!fs.existsSync(SRC)) { console.log('[skip] raw/overture/crossings.json 없음 (python3 scripts/fetch-overture-crossings.py)'); process.exit(0); }
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const G = 40, grid = new Map(), gk = (i, j) => i * 100003 + j, deg = new Map(), nk = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2);
const roadLists = [];
let wid = 0;
for (const f of fs.readdirSync(DIR).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f))) {
  const ch = decodeChunk(new Uint8Array(fs.readFileSync(path.join(DIR, f))).buffer);
  roadLists.push(ch.roads);
  for (const r of ch.roads) {
    if (r.c > 4 || r.w < 6 || r.flags & RFLAG_BRIDGE) continue;
    const p = r.pts, n = p.length / 2, id = wid++;
    for (let i = 0; i < n; i++) { const k = nk(p[i * 2], p[i * 2 + 1]); deg.set(k, (deg.get(k) || 0) + (i > 0) + (i < n - 1)); }
    for (let i = 1; i < n; i++) {
      const s = [p[i * 2 - 2], p[i * 2 - 1], p[i * 2], p[i * 2 + 1], r.w, r.c, id];
      for (let a = Math.floor(Math.min(s[0], s[2]) / G); a <= Math.floor(Math.max(s[0], s[2]) / G); a++)
        for (let b = Math.floor(Math.min(s[1], s[3]) / G); b <= Math.floor(Math.max(s[1], s[3]) / G); b++) (grid.get(gk(a, b)) || grid.set(gk(a, b), []).get(gk(a, b))).push(s);
    }
  }
}
const J = new Map();
for (const [k, d] of deg) if (d >= 3) { const [a, b] = k.split(',').map(v => v / 2), q = gk(Math.floor(a / G), Math.floor(b / G)); (J.get(q) || J.set(q, []).get(q)).push([a, b]); }
const nearJ = (x, z, R) => { const gi = Math.floor(x / G), gj = Math.floor(z / G); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [jx, jz] of J.get(gk(gi + a, gj + b)) || []) if (Math.hypot(jx - x, jz - z) < R) return true; return false; };

const { rows } = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const out = [], seen = new Map(); let skipTag = 0, offRoad = 0, atJ = 0, dup = 0;
for (const [lat, lon, cr] of rows) {
  if (cr === 'no' || cr === 'unmarked') { skipTag++; continue; }
  const x = (lon - O.lon) * O.kx, z = -(lat - O.lat) * O.kz, gi = Math.floor(x / G), gj = Math.floor(z / G);
  let best = null;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const s of grid.get(gk(gi + a, gj + b)) || []) {
    const dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx * dx + dz * dz; if (L2 < .01) continue;
    const t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / L2)), px = s[0] + dx * t, pz = s[1] + dz * t, d = Math.hypot(x - px, z - pz);
    if (d <= s[4] / 2 + 2 && (!best || d < best.d)) best = { d, px, pz, ux: dx / Math.sqrt(L2), uz: dz / Math.sqrt(L2), w: s[4], c: s[5], id: s[6] };
  }
  if (!best) { offRoad++; continue; }
  if (nearJ(best.px, best.pz, 30)) { atJ++; continue; }
  const sk = best.id, prev = seen.get(sk) || [];
  if (prev.some(([a, b]) => Math.hypot(a - best.px, b - best.pz) < 6)) { dup++; continue; }
  prev.push([best.px, best.pz]); seen.set(sk, prev);
  out.push(best);
}
const ck = o => [Math.floor(o.px / 500), Math.floor(o.pz / 500)];
out.sort((a, b) => ck(a)[0] - ck(b)[0] || ck(a)[1] - ck(b)[1] || a.px - b.px || a.pz - b.pz);
const buf = Buffer.alloc(10 + out.length * 14);
buf.write('SXWK', 0, 'ascii'); buf.writeUInt16LE(1, 4); buf.writeUInt32LE(out.length, 6);
out.forEach((o, i) => {
  const q = 10 + i * 14;
  buf.writeInt32LE(Math.round(o.px * 10), q); buf.writeInt32LE(Math.round(o.pz * 10), q + 4);
  buf.writeInt16LE(Math.round(o.ux * 1e4), q + 8); buf.writeInt16LE(Math.round(o.uz * 1e4), q + 10);
  buf.writeUInt8(Math.min(255, Math.round(o.w * 5)), q + 12); buf.writeUInt8(o.c, q + 13);
});
const fitted = fitStationCrossings(buf);
fs.writeFileSync(OUT, fitted);
syncCrossingParking(fitted, true, roadLists);
console.log(`[crossings] OSM 횡단보도 ${rows.length}점 → 용산역 보정 포함 ${fitted.readUInt32LE(6)}곳 (태그 제외 ${skipTag}, 차도 밖 ${offRoad}, 교차로 ${atJ}, 중복 ${dup}), ${fitted.length} B`);
