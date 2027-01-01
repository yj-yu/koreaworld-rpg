#!/usr/bin/env node
// The map knows the bank of the pond of Hyangwonjeong as a retaining wall (type 10 in public/data/road-structures.bin), so a concrete wall of 2.5 m
// stood in the water. public/palaces/ponds.js builds the bank itself. Numbers in the list of names follow. Run again after scripts/build-road-structures.mjs.
// Usage: node scripts/palaces/drop-pond-wall.mjs [--check]
import fs from 'node:fs';

const OUT = new URL('../../public/data/road-structures.bin', import.meta.url), CHECK = process.argv.includes('--check');
const AT = [-70, -1791.3], src = fs.readFileSync(OUT);
if (src.readUInt32LE(0) !== 0x52545352) throw new Error('road-structures.bin: bad magic');
const items = []; let o = 8;
for (let k = 0, n = src.readUInt32LE(4); k < n; k++) {
  const type = src[o], m = src.readUInt16LE(o + 2), at = o; let hit = false; o += 4;
  for (let i = 0; i < m; i++, o += 10) hit ||= type === 10 && Math.hypot(src.readInt32LE(o) / 10 - AT[0], src.readInt32LE(o + 4) / 10 - AT[1]) < 1.5;
  items.push({ hit, bytes: src.subarray(at, o) });
}
let kept = 0; const to = items.map(i => i.hit ? -1 : kept++), names = [], lost = items.length - kept;
for (let k = 0, n = src.readUInt16LE(o), p = o + 2; k < n; k++) {
  const l = src[p + 2], b = Buffer.from(src.subarray(p, p + 3 + l)), i = to[b.readUInt16LE(0)]; p += 3 + l;
  if (i >= 0) { b.writeUInt16LE(i, 0); names.push(b); }
}
const head = Buffer.from(src.subarray(0, 8)), tail = Buffer.alloc(2); head.writeUInt32LE(kept, 4); tail.writeUInt16LE(names.length, 0);
if (lost && !CHECK) fs.writeFileSync(OUT, Buffer.concat([head, ...items.filter(i => !i.hit).map(i => i.bytes), tail, ...names]));
console.log(`[pond-wall] ${lost} walls ${CHECK ? 'found' : 'dropped'} of ${items.length} structures`);
if (CHECK && lost) process.exitCode = 1;
