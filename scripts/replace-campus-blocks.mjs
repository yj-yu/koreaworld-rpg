// Remove generic buildings replaced by detailed campus models.
// Keep chunk and building indices intact for saved links.
// Reapply after regenerating the source chunks. --check never writes.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-decode.js';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';
import { hideBuildings } from './lib/hide-buildings.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = f => readFileSync(path.join(ROOT, 'public/chunks', f));
const manTxt = read('manifest.json').toString(), manifest = JSON.parse(manTxt);
const replacements = [
  // Yonsei Appenzeller Hall, OSM way 246156116, is part of the Underwood model.
  ['-7,0', 98, 10.5, -3443.142, 65.7, 12],
  // Hongmun Hall bridges the vehicle lane and two footpaths at Hongik.
  ['-10,3', 89, 64.8, -4683.86, 1564.136, 25],
  // Estimated tiled roof at Sejong University. The gate has three openings.
  ['17,3', 120, 8, 8605.8, 1822.25, 6],
];
const chunks = new Map(), targets = [];
function load(ck) {
  if (chunks.has(ck)) return chunks.get(ck);
  const meta = manifest.chunks[ck], buf = read(meta.file);
  const dec = decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const chunk = { ck, meta, buf, dec };
  chunks.set(ck, chunk);
  return chunk;
}
for (const [ck, bi, h, x, z, n] of replacements) {
  const b = load(ck).dec.buildings[bi], P = b.pts;
  let cx = 0, cz = 0;
  for (let i = 0; i < P.length; i += 2) { cx += P[i] / n; cz += P[i + 1] / n; }
  // Refuse an unrelated structure if a new map has changed the ordering.
  if (b.h !== h || P.length !== n * 2 || Math.hypot(cx - x, cz - z) > .1) {
    throw Error(`Campus footprint changed at ${ck} #${bi}, verify against the new map`);
  }
  if (!isHiddenFootprint(P)) targets.push({ ck, bi, h, cx, cz, P });
}
if (targets.length) {
  if (process.argv.includes('--check')) throw Error('Solid campus blocks still obstruct the passage');
  // Include neighboring footprints for nearest-host shop sign matching.
  for (const ck of Object.keys(manifest.chunks)) load(ck);
  hideBuildings({ ROOT, manifest, manTxt, chunks, targets, tag: 'campus' });
}
// The original sign atlas still contains a floating name on the old roof.
// Leave manifest.namedBuildings intact for search.
const towerFile = path.join(ROOT, 'public/data/tower-names.json');
const old = readFileSync(towerFile, 'utf8'), towers = JSON.parse(old);
const names = [['홍문관', -4678.1, 1563.9], ['형남공학관', -1935.9, 7848.4], ['광개토관', 8420.8, 1804.2], ['북악관', 1665.2, -5076.2], ['상상관', 2845.4, -1789.6]];
const kept = towers.filter(t => !names.some(([name,x,z]) => t[7] === name && Math.hypot(t[0]-x,t[1]-z) < 1));
if (kept.length !== towers.length) {
  if (process.argv.includes('--check')) throw Error('Duplicate campus sign');
  writeFileSync(towerFile, JSON.stringify(kept) + (old.endsWith('\n') ? '\n' : ''));
}

// Remove attachments whose original host was replaced, in both the source
// and the independently streamed tiles. In particular, the generated stair
// lobby would otherwise stand in the middle opening of the Sejong gate.
const props = JSON.parse(read('bake-meta.json')).names;
for (const [name, x, z] of [['commercial-awning', -3431.8, 68.9], ['villa-stair-entry', 8610.8, 1820.6], ['building-glass-canopy', -4713, 1560.6]]) {
  for (const file of ['bake.json', `bake_${Math.floor(x / 1000)}_${Math.floor(z / 1000)}.json`]) {
    const text = read(file).toString();
    const row = JSON.parse(text).find(([i, u, , v]) => props[i] === name && u === x && v === z);
    if (!row) continue;
    if (process.argv.includes('--check')) throw Error(`Obsolete ${name} in ${file}`);
    const key = JSON.stringify(row);
    const result = text.replace(key + ',', '').replace(',' + key, '');
    if (text === result) throw Error('Unexpected prop format in ' + file);
    writeFileSync(path.join(ROOT, 'public/chunks', file), result);
  }
}
