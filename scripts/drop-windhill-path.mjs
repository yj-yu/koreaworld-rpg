#!/usr/bin/env node
// The footbridge of Wind Hill in Seoul Forest (OpenStreetMap ways 64981293 and 64981217, ODbL) stands as a walkable bridge in public/nature/windhill.js.
// The chunks still carried it as two flat footways on the ground, over the deer yard, the pond and the riverside expressway: take them out.
// Building numbers stay, the hash pins (arch-inst header, arch-map index, manifest) follow. A second run finds nothing.
// Usage: node scripts/drop-windhill-path.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { decodeChunk, encodeChunk, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { WAY } from '../public/nature/windhill.js';

const ROOT = path.resolve(import.meta.dirname, '..'), at = f => path.join(ROOT, 'public', f), CHECK = process.argv.includes('--check');
const near = (x, z, p) => Math.hypot(x - p[0], z - p[1]) < 1.5;
const ARCH = at('data/arch-map/index.json'), MAN = at('chunks/manifest.json');
const archTxt = fs.readFileSync(ARCH, 'utf8'), arch = JSON.parse(archTxt), manTxt = fs.readFileSync(MAN, 'utf8'), man = JSON.parse(manTxt);
let gone = 0;
for (const key of ['9,5', '10,5']) {
  const [cx, cz] = key.split(','), name = `c_${cx}_${cz}.bin`, b = fs.readFileSync(at('chunks/' + name)), ch = decodeChunk(b);
  const keep = ch.roads.filter(r => {
    const p = r.pts, n = p.length, ends = [[p[0], p[1]], [p[n - 2], p[n - 1]]];
    return !(r.c === 7 && r.flags & RFLAG_BRIDGE && n === 4 && WAY.slice(1).some((w, i) => ends.some(e => near(...e, w)) && ends.some(e => near(...e, WAY[i]))));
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
console.log(`flat paths under the footbridge: ${gone}${CHECK ? '' : ' removed'}`);
if (CHECK && gone) process.exit(1);
