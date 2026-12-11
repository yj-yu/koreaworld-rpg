#!/usr/bin/env node
/**
 * hlod-prune-stale.mjs, 원거리 HLOD(hlod.bin)에서 짝 건물이 없어진 블록 지우기
 *
 * 왜: 청크 건물을 지우거나 높이를 고치면(scripts/consolidate-juso-towers.py, fix-isolated-needles.py, fill-building-heights.py)
 *   hlod.bin에는 예전 높이의 블록이 남아 2km 밖에서 바늘 같은 옛 탑이 보인다.
 * 하는 일: 블록마다 같은 청크 격자 근처에서 중심(꼭짓점 평균) 0.6 m, 높이 0.15 m 안의 건물을 찾고(hlod-add-tall.mjs와 같은 기준),
 *   없으면 지운다. 나머지 블록 순서와 바이트는 그대로. 그 뒤 hlod-add-tall.mjs → recolor-hlod.mjs 순서로 새 탑을 더하고 칠한다.
 * 사용: node scripts/hlod-prune-stale.mjs --before <고치기 전 c_*.bin 폴더> [--check] [--dir <청크 폴더>]
 *   (--before 없이 돌리면 원래 빌드부터 짝이 없던 약 1천 블록까지 지우므로 쓰지 말 것)
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk, decodeHLOD, encodeHLOD } from '../src/chunk-format.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const CD = path.resolve(args.includes('--dir') ? args[args.indexOf('--dir') + 1] : path.join(ROOT, 'public/chunks'));
const CHECK = args.includes('--check'), SAME_R = 0.6, SAME_DH = 0.15;
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const BEFORE = args.includes('--before') ? path.resolve(args[args.indexOf('--before') + 1]) : null;
const gk = (x, z) => Math.floor(x / 10) + ',' + Math.floor(z / 10);
const index = dir => { const grid = new Map(); for (const f of fs.readdirSync(dir).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f))) {
  for (const o of decodeChunk(ab(path.join(dir, f))).buildings) {
    const P = o.pts, n = P.length >> 1;
    if (n < 3 || o.h < 10) continue;
    let cx = 0, cz = 0;
    for (let i = 0; i < n; i++) { cx += P[i * 2]; cz += P[i * 2 + 1]; }
    cx /= n; cz /= n;
    const k = gk(cx, cz); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([cx, cz, o.h]);
  }
} return grid; };
const has = (grid, cx, cz, h) => {
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++)
    for (const [x, z, bh] of grid.get(gk(cx + i * 10, cz + j * 10)) || []) if (Math.hypot(x - cx, z - cz) < SAME_R && Math.abs(bh - h) < SAME_DH) return true;
  return false;
};
const hf = path.join(CD, 'hlod.bin'), base = decodeHLOD(ab(hf));
const now = index(CD), before = BEFORE && index(BEFORE);
// --before <폴더>: 고치기 전 청크에서 짝이 있던 블록만 대상(원래 빌드에서부터 짝이 없던 약 1천 블록은 그대로 둔다)
const keep = base.filter(b => has(now, b.cx, b.cz, b.h) || (before && !has(before, b.cx, b.cz, b.h)));
console.log(`[hlod-prune-stale] 블록 ${base.length}, 짝 없는 블록 ${base.length - keep.length} 지움 → ${keep.length}`);
if (CHECK || keep.length === base.length) process.exit(0);
const out = Buffer.from(encodeHLOD(keep));
fs.writeFileSync(hf, out);
const mf = path.join(CD, 'manifest.json');
if (fs.existsSync(mf)) {
  const m = JSON.parse(fs.readFileSync(mf, 'utf8'));
  m.hlod = { ...(m.hlod || { file: 'chunks/hlod.bin' }), blocks: keep.length, bytes: out.length };
  if (m.stats) {
    m.stats.hlodBlocks = keep.length; m.stats.hlodBytes = out.length;
    if (m.stats.initial3x3Bytes != null) m.stats.initialBootBytes = m.stats.initial3x3Bytes + (m.stats.initialTerrainBytes || 0) + out.length;
  }
  fs.writeFileSync(mf, JSON.stringify(m));
}
