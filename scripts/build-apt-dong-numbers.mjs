#!/usr/bin/env node
/**
 * build-apt-dong-numbers.mjs, 아파트 동 번호(벽 위쪽에 크게 칠한 "101" 같은 글자) → public/data/apt-dong-numbers.json
 *   입력: raw/overture/apt-dongs.json (scripts/fetch-overture-apt-dongs.py, OSM 건물 이름 'N동', ODbL).
 *   대표점이 든 청크 건물 풋프린트를 찾아 최소 외접 사각형(긴 축)으로 바꾼다. 높이 15 m 미만, 짧은 변 8 m 미만은 뺀다.
 *   런타임(src/props/guide-signs.js createAptNumbers)이 짧은 쪽 두 벽 위쪽에 번호를 그린다. 글자 크기,위치,색은 일반적인 모습의 예시(estimated).
 *   항목: [cx, cz, ux, uz, a(긴 축 반길이), b(짧은 축 반폭), h, "번호"]
 * 사용: node scripts/build-apt-dong-numbers.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-decode.js';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/overture/apt-dongs.json'), OUT = path.join(ROOT, 'public/data/apt-dong-numbers.json');
if (!fs.existsSync(RAW)) { console.log('[apt-dongs] raw/overture/apt-dongs.json 없음, python3 scripts/fetch-overture-apt-dongs.py 먼저 (건너뜀)'); process.exit(0); }
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const cache = new Map(), chunk = k => { if (!cache.has(k)) { const f = path.join(ROOT, `public/chunks/c_${k}.bin`); cache.set(k, fs.existsSync(f) ? decodeChunk(new Uint8Array(fs.readFileSync(f)).buffer) : null); } return cache.get(k); };
const pip = (x, z, p) => { let c = false; for (let i = 0, n = p.length / 2, j = n - 1; i < n; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1000) / 1000;
const out = [], seen = new Set(); let miss = 0, small = 0;
for (const d of JSON.parse(fs.readFileSync(RAW, 'utf8')).rows.sort((a, b) => a.id < b.id ? -1 : 1)) {
  const x = (d.lon - O.lon) * O.kx, z = -(d.lat - O.lat) * O.kz, ch = chunk(Math.floor(x / 500) + '_' + Math.floor(z / 500));
  const b = ch?.buildings.find(q => pip(x, z, q.pts));
  if (!b) { miss++; continue; }
  const p = b.pts, n = p.length / 2; let best = null;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ex = p[j * 2] - p[i * 2], ez = p[j * 2 + 1] - p[i * 2 + 1], L = Math.hypot(ex, ez); if (L < .5) continue;
    const ux = ex / L, uz = ez / L; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (let k = 0; k < n; k++) { const a = p[k * 2] * ux + p[k * 2 + 1] * uz, c = -p[k * 2] * uz + p[k * 2 + 1] * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, c); b1 = Math.max(b1, c); }
    const A = (a1 - a0) * (b1 - b0); if (!best || A < best.A) best = { A, ux, uz, a0, a1, b0, b1 };
  }
  let { ux, uz, a0, a1, b0, b1 } = best;
  if (a1 - a0 < b1 - b0) { [ux, uz] = [-uz, ux]; [a0, a1, b0, b1] = [b0, b1, -a1, -a0]; }
  if (b.h < 15 || b1 - b0 < 8) { small++; continue; }
  const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2, cx = ca * ux - cb * uz, cz = ca * uz + cb * ux, key = (cx | 0) + ',' + (cz | 0);
  if (seen.has(key)) continue; seen.add(key);
  out.push([r1(cx), r1(cz), r3(ux), r3(uz), r1((a1 - a0) / 2), r1((b1 - b0) / 2), r1(b.h), d.num]);
}
const txt = JSON.stringify(out) + '\n';
if (process.argv.includes('--check')) { const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === txt; console.log(`[apt-dongs] ${out.length} ${same ? '같음' : '다름'}`); process.exit(same ? 0 : 1); }
fs.writeFileSync(OUT, txt);
console.log(`[apt-dongs] 동 번호 ${out.length}개 (청크 건물 못 찾음 ${miss}, 낮거나 좁음 ${small}) → ${path.relative(ROOT, OUT)} ${txt.length} B`);
