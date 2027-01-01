#!/usr/bin/env node
// Take the old lanes off the ground of new estates and blocks that closed them: "lanes" in scripts/lib/seoul-new-estates.json, rings in metres.
// Lanes (class 4 and up) inside a ring go from the chunk records, and so does their asphalt in the metre-wide ground survey. Wider roads stay.
//   node scripts/clear-estate-lanes.mjs [--check]
// Run it after scripts/clear-old-estates.mjs and before scripts/add-seoul-gap-buildings.mjs. Running it again changes nothing.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { decodeChunk, encodeChunk } from '../src/chunk-format.js';
import { inRing } from './lib/seoul-sites.mjs';

const SHORT = 8, CHECK = process.argv.includes('--check'); // metres: a stub of a lane shorter than this goes too
const ROOT = path.resolve(import.meta.dirname, '..'), at = f => path.join(ROOT, 'public', f), MAN = at('chunks/manifest.json'), ARCH = at('data/arch-map/index.json');
const rings = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/lib/seoul-new-estates.json'))).lanes.map(P => Array.from({ length: P.length / 2 }, (_, i) => [P[i * 2], P[i * 2 + 1]]));
const box = rings.map(R => [0, 1].flatMap(k => [Math.min(...R.map(p => p[k])), Math.max(...R.map(p => p[k]))]));
const gone = (x, z) => rings.some((R, i) => x > box[i][0] && x < box[i][1] && z > box[i][2] && z < box[i][3] && inRing(x, z, R));
const near = (x0, z0, size) => box.some(b => b[0] < x0 + size && b[1] > x0 && b[2] < z0 + size && b[3] > z0);

/** What is left of a lane outside the rings: pieces, or null if it is untouched */
function outside(pts) {
  const fine = [], out = []; let run = [], hit = false;
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const [ax, az, bx, bz] = pts.slice(i, i + 4), n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)));
    for (let k = 0; k < n; k++) fine.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n, !k]);
  }
  fine.push([pts.at(-2), pts.at(-1), true]);
  const close = () => {
    let len = 0; for (let i = 1; i < run.length; i++) len += Math.hypot(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1]);
    if (len >= SHORT) out.push(run.filter((p, i) => p[2] || !i || i === run.length - 1).flatMap(p => [p[0], p[1]]));
    run = [];
  };
  for (const p of fine) if (gone(p[0], p[1])) { hit = true; close(); } else run.push(p);
  close();
  return hit ? out : null;
}

const manTxt = fs.readFileSync(MAN, 'utf8'), man = JSON.parse(manTxt), archTxt = fs.readFileSync(ARCH, 'utf8'), arch = JSON.parse(archTxt);
const write = (f, v, old) => fs.writeFileSync(f, JSON.stringify(v, null, old.startsWith('{\n') ? 2 : 0) + (old.endsWith('\n') ? '\n' : ''));
let lanes = 0, posts = 0;
for (const meta of Object.values(man.chunks)) {
  if (meta.kr) continue;
  const [tx, tz] = meta.file.match(/-?\d+/g).map(Number);
  if (!near(tx * 500, tz * 500, 500)) continue;
  const buf = fs.readFileSync(at('chunks/' + meta.file)), dec = decodeChunk(Uint8Array.from(buf).buffer); let cut = 0;
  const roads = dec.roads.flatMap(r => { const left = r.c >= 4 && outside([...r.pts]); if (!left) return [r]; cut++; return left.map(pts => ({ ...r, pts })); });
  if (!cut) continue;
  lanes += cut;
  if (CHECK) continue;
  const out = Buffer.from(encodeChunk(dec.tx, dec.tz, dec.buildings, roads)), dg = createHash('sha256').update(out).digest(), inst = at(`data/arch-inst/${dec.tx}_${dec.tz}.bin`);
  fs.writeFileSync(at('chunks/' + meta.file), out);
  if (fs.existsSync(inst)) { const ib = fs.readFileSync(inst); dg.copy(ib, 16, 0, 32); fs.writeFileSync(inst, ib); }
  if (arch.chunks[meta.file]) arch.chunks[meta.file].chunkSha256 = dg.toString('hex');
  man.stats.roads += roads.length - dec.roads.length; man.stats.totalChunkBytes += out.length - buf.length;
  Object.assign(meta, { r: roads.length, bytes: out.length });
}
if (lanes && !CHECK) { write(ARCH, arch, archTxt); write(MAN, man, manTxt); }
// asphalt of the lanes in the ground survey (HBM1 of src/survey-surface.js, 2 bits a post: 0 is plain ground), 50 m patches
for (const key of man.terrain.tiles) {
  const [tx, tz] = key.split(',').map(Number);
  if (!near(tx * 1000, tz * 1000, 1000)) continue;
  const file = at(`chunks/height_${tx}_${tz}.bin`), b = fs.readFileSync(file), n = b.readUInt16LE(12), was = posts;
  let o = 16 + n * n * 3;
  if (b.toString('latin1', o, o + 4) === 'YDM1') o += 6 + b.readUInt16LE(o + 4) * 5206;
  if (b.toString('latin1', o, o + 4) !== 'HBM1') continue;
  const patches = b.readUInt16LE(o + 4); o += 6;
  for (let k = 0; k < patches; k++, o += 5206 + 652) {
    const x0 = b.readInt16LE(o) * 50, z0 = b.readInt16LE(o + 2) * 50, codes = o + 5206;
    for (let j = 0; j < 2601; j++) {
      const w = codes + (j >> 3) * 2, bits = 3 << (j & 7) * 2, v = b.readUInt16LE(w);
      if (v & bits && gone(x0 + j % 51, z0 + Math.floor(j / 51))) { b.writeUInt16LE(v & ~bits & 65535, w); posts++; }
    }
  }
  if (posts > was && !CHECK) fs.writeFileSync(file, b);
}
console.log(`[clear-estate-lanes] ${lanes} lanes cut, ${posts} posts of asphalt`);
if (CHECK && (lanes || posts)) process.exit(1);
