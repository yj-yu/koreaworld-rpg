#!/usr/bin/env node
// The link bridges of the Han river piers (data/hangang/pier-bridges.json, OpenStreetMap through Overture Maps, ODbL) stand as walkable
// bridges in public/hanriver/han-water.js. The chunks still carried them as flat paths over the bank and the river bed: fold them up.
// Other tables count the ways of a chunk, so a folded way keeps its number as 0.5 m of path under the pontoon, where nobody sees or walks it.
// What runs on over land after the bridge stays, as an ordinary path. Building numbers stay, the hash pins (arch-inst header, arch-map
// index, manifest) follow. A second run finds nothing.
// Usage: node scripts/drop-pier-paths.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { decodeChunk, encodeChunk, RFLAG_BRIDGE } from '../src/chunk-format.js';

const ROOT = path.resolve(import.meta.dirname, '..'), at = f => path.join(ROOT, 'public', f), CHECK = process.argv.includes('--check');
const near = (a, b, d = 1.5) => Math.hypot(a[0] - b[0], a[1] - b[1]) < d;
const ARCH = at('data/arch-map/index.json'), MAN = at('chunks/manifest.json');
const archTxt = fs.readFileSync(ARCH, 'utf8'), arch = JSON.parse(archTxt), manTxt = fs.readFileSync(MAN, 'utf8'), man = JSON.parse(manTxt), O = man.origin;
const xz = ([lo, la]) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz], piers = JSON.parse(fs.readFileSync(at('data/hangang-water.json'), 'utf8')).piers, no = new Map();
const LINKS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hangang/pier-bridges.json'), 'utf8')).rows.map(l => { const k = no.get(l.pier) || 0; no.set(l.pier, k + 1); return { from: xz(l.from), to: xz(l.to), end: piers.find(p => p.id === l.pier).ways[k].b, mid: piers.find(p => p.id === l.pier).c }; });
const keys = new Set(LINKS.flatMap(l => [l.from, l.to].map(([x, z]) => Math.floor(x / 500) + ',' + Math.floor(z / 500)))); let gone = 0, cut = 0;
for (const key of keys) {
  const [cx, cz] = key.split(','), name = `c_${cx}_${cz}.bin`; if (!fs.existsSync(at('chunks/' + name))) continue;
  const b = fs.readFileSync(at('chunks/' + name)), ch = decodeChunk(b); let any = false;
  const keep = ch.roads.flatMap(r => {
    if (r.c < 6 || !(r.flags & RFLAG_BRIDGE)) return [r];
    let P = []; for (let i = 0; i < r.pts.length; i += 2) P.push([r.pts[i], r.pts[i + 1]]);
    // from the land inwards: the first point at the land end of a bridge whose next point is on its pontoon
    for (const Q of [P, [...P].reverse()]) for (const l of LINKS) {
      const i = Q.findIndex(p => near(p, l.from)); if (i < 0 || !Q[i + 1] || !near(Q[i + 1], l.to)) continue;
      any = true; const rest = near(l.end, l.to) ? Q.slice(i + 1) : [l.end, ...Q.slice(i + 1)]; if (rest.length < 2) { gone++; const [x, z] = l.from, c = l.mid, d = Math.hypot(c[0] - x, c[1] - z); return [{ ...r, flags: r.flags & ~RFLAG_BRIDGE, pts: [1, 1.5].flatMap(m => [x + (c[0] - x) * m / d, z + (c[1] - z) * m / d]) }]; }
      cut++; return [{ ...r, flags: r.flags & ~RFLAG_BRIDGE, pts: rest.flat() }];
    }
    return [r];
  });
  if (!any || CHECK) continue;
  const out = Buffer.from(encodeChunk(ch.tx, ch.tz, ch.buildings, keep)), dg = createHash('sha256').update(out).digest(), inst = at(`data/arch-inst/${cx}_${cz}.bin`);
  fs.writeFileSync(at('chunks/' + name), out);
  if (fs.existsSync(inst)) { const ib = fs.readFileSync(inst); dg.copy(ib, 16, 0, 32); fs.writeFileSync(inst, ib); }
  if (arch.chunks[name]) arch.chunks[name].chunkSha256 = dg.toString('hex');
  man.stats.totalChunkBytes += out.length - b.length;
  Object.assign(man.chunks[key], { r: keep.length, bytes: out.length });
}
if (gone + cut && !CHECK) {
  fs.writeFileSync(ARCH, JSON.stringify(arch, null, archTxt.startsWith('{\n') ? 2 : 0) + (archTxt.endsWith('\n') ? '\n' : ''));
  fs.writeFileSync(MAN, JSON.stringify(man, null, manTxt.startsWith('{\n') ? 2 : 0) + (manTxt.endsWith('\n') ? '\n' : ''));
}
console.log(`flat paths under the link bridges: ${gone} whole, ${cut} in part${CHECK ? '' : ' removed'}`);
if (CHECK && gone + cut) process.exit(1);
