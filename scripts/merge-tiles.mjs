#!/usr/bin/env node
// Settles merge conflicts in the ground tiles and city chunks while a merge with main is open (scripts/merge-main.mjs lists them under
// "These need you"). Ground: every height and every cover on its own. Chunks: buildings from the side that changed them, roads one by one.
// Heights that both sides changed keep the branch's value and are listed. Where both changed the buildings or the same road of a chunk, it stays a conflict.
// 병합 중 충돌한 지형 타일과 청크를 점 단위, 건물과 도로 단위로 합친다. 양쪽이 같은 것을 바꾼 청크는 충돌로 남긴다.
// Usage: node scripts/merge-tiles.mjs   then the steps it prints, git add, git commit
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk, encodeChunk } from '../src/chunk-format.js';
import { mergeShared } from './lib/json-merge.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), ARCH = 'public/data/arch-map/index.json', MANIFEST = 'public/chunks/manifest.json';
const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 28 });
const open = git('diff', '--name-only', '--diff-filter=U').toString().split('\n').filter(Boolean);
const sides = file => [1, 2, 3].map(n => git('show', `:${n}:${file}`)); // base, branch, main
const write = (file, data) => fs.writeFileSync(path.join(ROOT, file), data);
const decode = b => decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), text = v => JSON.stringify(v, (k, x) => ArrayBuffer.isView(x) ? [...x] : x);
const settled = [], left = new Set(open), done = file => { settled.push(file); left.delete(file); };

for (const file of open.filter(f => /\/height_-?\d+_-?\d+\.bin$|terrain_overview\.bin$/.test(f))) {
  const [base, ours, main] = sides(file), head = /overview/.test(file) ? 20 : 16, n = (base.length - head) / 3, out = Buffer.from(ours);
  if (ours.length !== base.length || main.length !== base.length || !ours.subarray(0, head).equals(main.subarray(0, head))) continue;
  let both = 0, far = 0;
  const step = (at, size) => {
    const a = base.readIntLE(at, size), b = ours.readIntLE(at, size), c = main.readIntLE(at, size);
    if (c === a || c === b) return;
    if (b === a) out.writeIntLE(c, at, size); else { both++; far = Math.max(far, size > 1 ? Math.abs(b - c) / 10 : 0); }
  };
  for (let i = 0; i < n; i++) { step(head + i * 2, 2); step(head + n * 2 + i, 1); }
  write(file, out); done(file);
  if (both) console.log(`${file}: ${both} points changed on both sides, the branch's kept, up to ${far.toFixed(1)} m apart`);
}
// Roads one by one: `same` kept the list and changed some of its roads, `other` removed or added roads. null when both touched the same road.
function eachRoad(base, same, other) {
  if (same.length !== base.length) return null;
  const kept = new Set(other.map(text)), at = new Map(base.map((r, i) => [text(r), i]));
  if (at.size !== base.length || base.some((r, i) => text(same[i]) !== text(r) && !kept.has(text(r)))) return null;
  return other.map(r => at.has(text(r)) ? same[at.get(text(r))] : r);
}
const digest = new Map();
for (const file of open.filter(f => /\/c_-?\d+_-?\d+\.bin$/.test(f))) {
  const [base, ours, main] = sides(file).map(decode), part = k => { const [a, b, c] = [base, ours, main].map(d => text(d[k])); return a === c || b === c ? ours[k] : a === b ? main[k] : null; };
  const buildings = part('buildings'), roads = part('roads') || eachRoad(base.roads, ours.roads, main.roads) || eachRoad(base.roads, main.roads, ours.roads);
  if (!buildings || !roads) { console.log(`${file}: both sides changed the ${buildings ? 'roads' : 'buildings'}`); continue; }
  const raw = Buffer.from(encodeChunk(ours.tx, ours.tz, buildings, roads)); write(file, raw); done(file);
  digest.set(`${ours.tx}_${ours.tz}`, createHash('sha256').update(raw).digest());
}
// the building instances carry the checksum of their chunk
for (const file of open.filter(f => f.startsWith('public/data/arch-inst/'))) {
  const sum = digest.get(path.basename(file, '.bin')), all = sides(file).map(b => { const c = Buffer.from(b); c.fill(0, 16, 48); return c; });
  if (!sum) continue;
  const pick = all[0].equals(all[2]) || all[1].equals(all[2]) ? all[1] : all[0].equals(all[1]) ? all[2] : null;
  if (pick) { sum.copy(pick, 16); write(file, pick); done(file); } else console.log(`${file}: both sides changed the instances`);
}
if (left.has(ARCH)) {
  const [base, ours, main] = sides(ARCH).map(b => JSON.parse(b)), out = ours;
  for (const k in main.chunks) if (text(main.chunks[k]) !== text(base.chunks[k])) out.chunks[k] = main.chunks[k];
  for (const k in out.chunks) out.chunks[k].chunkSha256 = createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'public/chunks', k))).digest('hex');
  write(ARCH, JSON.stringify(out)); done(ARCH);
}
if (left.has(MANIFEST)) {
  const [base, ours, main] = sides(MANIFEST), { conflicts, data } = mergeShared(MANIFEST, base, main, ours);
  if (conflicts.every(c => /^\/chunks\/[^/]+\/bytes$|^\/playgrounds/.test(c))) { write(MANIFEST, data); done(MANIFEST); } // sizes and grounds are counted again
  else console.log(`${MANIFEST}: both sides changed ${conflicts.slice(0, 5).join(', ')}`);
}
if (settled.length) git('add', ...settled);
console.log(`[merge-tiles] ${settled.length} settled${left.size ? `, left: ${[...left].join(', ')}` : ''}
Now: node scripts/sync-chunk-index.mjs --write && node scripts/build-playgrounds.mjs && node scripts/gen-worker-tables.mjs && npm run shaders`);
