#!/usr/bin/env node
// Dallaenae-ro beside the third Pangyo Techno Valley. The official road map already holds the district's new road, 11.5 m wide, and still
// holds the old lane that runs through the middle of the building lots. Take the old lane out from the bend at (9439, 17000) to the new
// road at (9724, 17230), and join the ends that would hang loose. Changes slots 18_34 and 19_34 of public/korea/r_0_1.bin only.
// Usage: node scripts/patch-pangyo3-roads.mjs   (a second run changes nothing)
import fs from 'node:fs';
import zlib from 'node:zlib';

const FILE = 'public/korea/r_0_1.bin', HEAD = 4 + 1025 * 4;
const EDITS = { // first point of a road: its new points, or null to remove it
  '18_34': { '9439,17000': [[9439, 17000], [9437, 17012], [9431, 17030], [9423.3, 17047]] },
  '19_34': { '9502,17026': null, '9700,17313': [[9700, 17313], [9738, 17283], [9768.5, 17256]] },
};
const old = new Uint8Array(zlib.inflateRawSync(fs.readFileSync(FILE))), dv = new DataView(old.buffer, old.byteOffset, old.byteLength), offset = i => dv.getUint32(4 + i * 4, true);
if (offset(0) !== HEAD) throw Error(`unexpected header, first slot at ${offset(0)}`);
const parts = []; let changed = 0;
for (let i = 0; i < 1024; i++) {
  const tx = i & 31, tz = 32 + (i >> 5), rules = EDITS[`${tx}_${tz}`], bytes = old.subarray(offset(i), offset(i + 1));
  if (!rules) { parts.push(bytes); continue; }
  const ox = tx * 500 + 250, oz = tz * 500 + 250, out = []; let o = offset(i) + 2;
  for (let n = dv.getUint16(offset(i), true); n--;) {
    const size = 6 + dv.getUint16(o + 4, true) * 4, road = Buffer.from(old.subarray(o, o + size)), point = k => `${Math.round(ox + road.readInt16LE(6 + k * 4) * .1)},${Math.round(oz + road.readInt16LE(8 + k * 4) * .1)}`;
    const next = rules[point(0)], last = point(road.readUInt16LE(4) - 1); o += size;
    // Two roads can start at one point. The old lane is the one that ends at the slot border, the link the one that ends on the lane.
    if (next === undefined || !['9502,17026', '9724,17230'].includes(last)) { out.push(road); continue; }
    changed++; if (!next) continue;
    const b = Buffer.alloc(6 + next.length * 4); road.copy(b, 0, 0, 4); b.writeUInt16LE(next.length, 4);
    next.forEach(([x, z], k) => { b.writeInt16LE(Math.round((x - ox) * 10), 6 + k * 4); b.writeInt16LE(Math.round((z - oz) * 10), 8 + k * 4); }); out.push(b);
  }
  const count = Buffer.alloc(2); count.writeUInt16LE(out.length); parts.push(Buffer.concat([count, ...out]));
}
if (changed) {
  const head = Buffer.from(old.subarray(0, HEAD)); let at = HEAD;
  parts.forEach((p, i) => { head.writeUInt32LE(at, 4 + i * 4); at += p.length; }); head.writeUInt32LE(at, HEAD - 4);
  fs.writeFileSync(FILE, zlib.deflateRawSync(Buffer.concat([head, ...parts]), { level: 9 }));
}
console.log(`${changed} roads changed`);
