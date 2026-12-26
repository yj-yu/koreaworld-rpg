#!/usr/bin/env node
// The map data also holds the Cheonggyecheon's own retaining walls (type 10 in public/data/road-structures.bin). The channel builds those
//   walls itself (src/cheonggyecheon.js), so the second set stood on the street as a 2.5 m concrete bank with a soil slope and hid the
//   stream from the road. This drops every retaining wall that runs along the channel; numbers in the name list follow.
// The same for the two altars of Sajikdan (public/palaces/survey.js): their edges are walls in the map data and stood as white frames beside the surveyed altars.
// Usage: node scripts/trim-cheonggyecheon-walls.mjs [--check] [--list]   (rerun after scripts/build-road-structures.mjs)
import fs from 'node:fs';
import { setCheonggyeData, inCgcBand } from '../src/cheonggyecheon.js';

const OUT = new URL('../public/data/road-structures.bin', import.meta.url), CHECK = process.argv.includes('--check'), LIST = process.argv.includes('--list');
setCheonggyeData(JSON.parse(fs.readFileSync(new URL('../public/data/cheonggyecheon.json', import.meta.url))));
const src = fs.readFileSync(OUT), MAGIC = 0x52545352, BESIDE = 6, ALTARS = [-911, -1014, 24]; // x, z, radius
if (src.readUInt32LE(0) !== MAGIC) throw new Error('road-structures.bin: bad magic');
const items = []; let o = 8;
for (let k = 0, n = src.readUInt32LE(4); k < n; k++) {
  const type = src.readUInt8(o), m = src.readUInt16LE(o + 2), at = o; let near = 0; o += 4;
  for (let i = 0; i < m; i++, o += 10) {
    const x = src.readInt32LE(o) / 10, z = src.readInt32LE(o + 4) / 10;
    if (inCgcBand(x, z, BESIDE) || Math.hypot(x - ALTARS[0], z - ALTARS[1]) < ALTARS[2]) near++;
  }
  items.push({ type, m, near, bytes: src.subarray(at, o) });
}
if (LIST) { const by = {}; for (const [k, it] of items.entries()) if (it.near) (by[it.type] ||= []).push(`${k}(${it.near}/${it.m})`); console.log(by); }
const drop = new Set(items.flatMap((it, k) => it.type === 10 && it.near * 2 >= it.m ? [k] : [])), to = []; let kept = 0;
for (let k = 0; k < items.length; k++) to.push(drop.has(k) ? -1 : kept++);
const names = []; for (let k = 0, n = src.readUInt16LE(o), p = o + 2; k < n; k++) { const l = src[p + 2], b = Buffer.from(src.subarray(p, p + 3 + l)); p += 3 + l; const i = to[b.readUInt16LE(0)]; if (i >= 0) { b.writeUInt16LE(i, 0); names.push(b); } }
const head = Buffer.alloc(8), tail = Buffer.alloc(2); head.writeUInt32LE(MAGIC, 0); head.writeUInt32LE(kept, 4); tail.writeUInt16LE(names.length, 0);
if (drop.size && !CHECK) fs.writeFileSync(OUT, Buffer.concat([head, ...items.filter((_, k) => !drop.has(k)).map(i => i.bytes), tail, ...names]));
console.log(`[cheonggyecheon-walls] ${drop.size} doubled retaining walls ${CHECK ? 'found' : 'dropped'} of ${items.length} structures`);
if (CHECK && drop.size) process.exitCode = 1;
