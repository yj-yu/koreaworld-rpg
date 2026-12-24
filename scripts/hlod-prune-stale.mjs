#!/usr/bin/env node
/**
 * hlod-prune-stale.mjs, 원거리 HLOD(hlod.bin)에서 짝 건물이 없어진 블록 지우기
 *
 * 왜: 청크 건물을 지우거나 높이를 고치면(scripts/consolidate-juso-towers.py, fix-isolated-needles.py, fill-building-heights.py)
 *   hlod.bin에는 예전 높이의 블록이 남아 2km 밖에서 바늘 같은 옛 탑이 보인다.
 * 하는 일: 블록마다 같은 청크 격자 근처에서 중심(꼭짓점 평균) 0.6 m, 높이 0.15 m 안의 건물을 찾고(hlod-add-tall.mjs와 같은 기준),
 *   없으면 지운다. 나머지 블록 순서와 바이트는 그대로. 그 뒤 hlod-add-tall.mjs → recolor-hlod.mjs 순서로 새 탑을 더하고 칠한다.
 * 사용: node scripts/hlod-prune-stale.mjs --before <고치기 전 c_*.bin 폴더> [--check] [--dir <청크 폴더>]
 *   --replaced-only를 추가하면 같은 필지에 새 자동 원경까지 확인된 옛 위치만 지운다.
 *   (--before 없이 돌리면 원래 빌드부터 짝이 없던 약 1천 블록까지 지우므로 쓰지 말 것)
 */
import { fitLots } from '../src/station-spans.js';
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk, decodeHLOD, encodeHLOD } from '../src/chunk-format.js';

import { automaticBox, centre } from './lib/skyline-lots.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const CD = path.resolve(args.includes('--dir') ? args[args.indexOf('--dir') + 1] : path.join(ROOT, 'public/chunks'));
const CHECK = args.includes('--check'), SAME_R = 0.6, SAME_DH = 0.15;
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const BEFORE = args.includes('--before') ? path.resolve(args[args.indexOf('--before') + 1]) : null;
const REPLACED = args.includes('--replaced-only');
if (REPLACED && !BEFORE) throw new Error('--replaced-only requires --before');
const gk = (x, z) => Math.floor(x / 10) + ',' + Math.floor(z / 10);
const tiles = dir => fs.readdirSync(dir).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f));
function index(dir) {
  const grid = new Map(), mf = path.join(dir, 'manifest.json');
  const meta = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf)) : null;
  const centres = meta?.hlod?.centres;
  function put(x, z, h) {
    const k = gk(x, z);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push([x, z, h]);
  }
  for (const f of tiles(dir)) {
    const { tx, tz, buildings } = decodeChunk(ab(path.join(dir, f)));
    const parts = fitLots(buildings, meta?.roofParts?.[tx + ',' + tz]);
    for (const [i, o] of buildings.entries()) {
      // Keep the short box when it belongs to a fitted lobby.
      if (o.pts.length < 6 || (o.h < 10 && !(parts?.[i]?.fitted && parts[i].deck === o.h))) continue;
      put(...centre(o.pts), o.h);
      const fitted = centres?.[tx + ',' + tz + '#' + i];
      if (fitted) put(...fitted, o.h);
    }
  }
  return grid;
}
const has = (grid, cx, cz, h) => {
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++)
    for (const [x, z, bh] of grid.get(gk(cx + i * 10, cz + j * 10)) || []) if (Math.hypot(x - cx, z - cz) < SAME_R && Math.abs(bh - h) < SAME_DH) return true;
  return false;
};
const hf = path.join(CD, 'hlod.bin'), base = decodeHLOD(ab(hf));
// A setback keeps lot indices and vertex counts stable. Require both the
// old centre and the replacement box on that same lot. A moved building
// without a replacement must retain its only silhouette.
function replacedBlocks() {
  const result = new Set(), grid = new Map();
  for (const b of base) {
    const k = gk(b.cx, b.cz);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(b);
  }
  const find = lot => {
    const [x, z] = centre(lot.pts), matches = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const b of grid.get(gk(x + 10 * i, z + 10 * j)) || []) {
        if (b.kind === lot.k && b.h === Math.fround(lot.h) && Math.hypot(x - b.cx, z - b.cz) < .002) matches.push(b);
      }
    }
    return matches.length === 1 ? matches[0] : null;
  };
  for (const f of tiles(BEFORE)) {
    if (!fs.existsSync(path.join(CD, f))) continue;
    const old = decodeChunk(ab(path.join(BEFORE, f))).buildings;
    const current = decodeChunk(ab(path.join(CD, f))).buildings;
    for (const [i, a] of old.entries()) {
      const b = current[i];
      if (!b || a.h < 40 || a.h !== b.h || a.k !== b.k || a.pts.length < 6 || a.pts.length !== b.pts.length) continue;
      // The two road setback passes move a vertex by at most 3 m each.
      // Allow one decimetre for encoding. A renumbered lot can otherwise
      // impersonate its predecessor by matching its height and use.
      if (a.pts.some((v, j) => !(j & 1) && Math.hypot(v - b.pts[j], a.pts[j + 1] - b.pts[j + 1]) > 6.1)) continue;
      const from = find(a), to = find(b);
      if (from && to && from !== to && automaticBox(to, b)) result.add(from);
    }
  }
  return result;
}
const now = index(CD), replaced = REPLACED && replacedBlocks();
const before = !REPLACED && BEFORE && index(BEFORE);
const keep = base.filter(b => {
  if (has(now, b.cx, b.cz, b.h)) return true;
  if (replaced) return !replaced.has(b);
  return before && !has(before, b.cx, b.cz, b.h);
});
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
