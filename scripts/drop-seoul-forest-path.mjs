#!/usr/bin/env node
// The map draws two footways straight across the fountain square of Seoul Forest (OpenStreetMap, ODbL). There is no asphalt there, one walks over the paving
// (public/nature/seoulsup.js, with a paved strip to the paths on either side), and it lay on top of the stone: take them out.
// Building numbers stay, the hash pins (arch-inst header, arch-map index, manifest) follow. A second run finds nothing.
// Usage: node scripts/drop-seoul-forest-path.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { decodeChunk, encodeChunk } from '../src/chunk-format.js';

const ROOT = path.resolve(import.meta.dirname, '..'), at = f => path.join(ROOT, 'public', f), CHECK = process.argv.includes('--check');
const WAYS = [[[5635.5, 2466.3], [5623, 2505]], [[5624.6, 2462.2], [5611.1, 2500.8]]], near = (x, z, p) => Math.hypot(x - p[0], z - p[1]) < 1.5;
const ARCH = at('data/arch-map/index.json'), MAN = at('chunks/manifest.json');
const archTxt = fs.readFileSync(ARCH, 'utf8'), arch = JSON.parse(archTxt), manTxt = fs.readFileSync(MAN, 'utf8'), man = JSON.parse(manTxt);
let gone = 0;
for (const key of ['11,4', '11,5']) {
  const [cx, cz] = key.split(','), name = `c_${cx}_${cz}.bin`, b = fs.readFileSync(at('chunks/' + name)), ch = decodeChunk(b);
  const keep = ch.roads.filter(r => {
    const p = r.pts, n = p.length, ends = [[p[0], p[1]], [p[n - 2], p[n - 1]]];
    return !(r.c === 7 && n === 4 && WAYS.some(W => W.every(w => ends.some(e => near(...e, w)))));
  });
  if (keep.length === ch.roads.length) continue;
  gone += ch.roads.length - keep.length;
  const out = Buffer.from(encodeChunk(ch.tx, ch.tz, ch.buildings, keep)), dg = createHash('sha256').update(out).digest(), inst = at(`data/arch-inst/${cx}_${cz}.bin`);
  if (CHECK) continue;
  fs.writeFileSync(at('chunks/' + name), out);
  if (fs.existsSync(inst)) { const ib = fs.readFileSync(inst); dg.copy(ib, 16, 0, 32); fs.writeFileSync(inst, ib); }
  if (arch.chunks[name]) arch.chunks[name].chunkSha256 = dg.toString('hex');
  man.stats.roads += keep.length - ch.roads.length; man.stats.totalChunkBytes += out.length - b.length;
  Object.assign(man.chunks[key], { r: keep.length, bytes: out.length });
}
if (gone && !CHECK) {
  fs.writeFileSync(ARCH, JSON.stringify(arch, null, archTxt.startsWith('{\n') ? 2 : 0) + (archTxt.endsWith('\n') ? '\n' : ''));
  fs.writeFileSync(MAN, JSON.stringify(man, null, manTxt.startsWith('{\n') ? 2 : 0) + (manTxt.endsWith('\n') ? '\n' : ''));
}
console.log(`paths over the fountain square: ${gone}${CHECK ? '' : ' removed'}`);
if (CHECK && gone) process.exit(1);
