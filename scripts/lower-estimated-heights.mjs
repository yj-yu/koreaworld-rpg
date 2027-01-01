#!/usr/bin/env node
// 높이를 모르는 건물에 넣은 기본 추정값(26, 29.5, 33, 36.5 m)이 창고, 온실, 테니스장, 유도로 위에 큰 건물을 세운 곳을 고친다.
// data/places/seoul-low-buildings.json 은 위성사진으로 하나씩 본 표: 새 높이(여전히 추정)로 낮추고, 0이면 건물을 지운다.
// Lowers blocks whose default height estimate was wrong, and removes the ones where no building stands. The new heights
// stay estimates (BK_HEST is kept). Idempotent: a row whose building no longer has the old height is skipped.
// Usage: node scripts/lower-estimated-heights.mjs [--check], then node scripts/build-playgrounds.mjs --dir public/chunks
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-decode.js';
import { SEOUL_ORIGIN as O } from '../src/districts.js';
import { hideBuildings } from './lib/hide-buildings.mjs';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks');
const manTxt = fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'), manifest = JSON.parse(manTxt);
const rows = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/places/seoul-low-buildings.json'), 'utf8')).rows
  .map(([lat, lon, was, to]) => ({ x: (lon - O.lon) * O.kx, z: (O.lat - lat) * O.kz, was, to }));
const chunks = new Map(), targets = [];
for (const [ck, meta] of Object.entries(manifest.chunks)) {
  const buf = fs.readFileSync(path.join(DIR, meta.file));
  const c = { ck, meta, buf, dec: decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)) };
  chunks.set(ck, c);
  c.dec.buildings.forEach((b, bi) => {
    if (!b.hEst || isHiddenFootprint(b.pts)) return;
    let cx = 0, cz = 0; const n = b.pts.length / 2;
    for (let k = 0; k < b.pts.length; k += 2) { cx += b.pts[k] / n; cz += b.pts[k + 1] / n; }
    const row = rows.find(r => Math.abs(b.h - r.was) < .06 && Math.hypot(cx - r.x, cz - r.z) < .5);
    if (row) targets.push({ ck, bi, h: b.h, P: b.pts, cx, cz, to: row.to });
  });
}
const gone = targets.filter(t => !t.to).length;
console.log(`[lower-estimated-heights] ${targets.length} of ${rows.length} rows still to apply: ${targets.length - gone} lowered, ${gone} removed`);
if (process.argv.includes('--check')) process.exitCode = targets.length ? 1 : 0;
else if (targets.length) hideBuildings({ ROOT, manifest, manTxt, chunks, targets, tag: 'lower' });
