#!/usr/bin/env node
// New estates just outside Seoul: take the cleared houses out of the building tiles (public/korea/m_*.bin) and stand the towers there.
// Chunks that Seoul shares with a neighbour city keep their towers in scripts/lib/seoul-new-estates.json, because the
// tiles only fill gaps there. Their cleared houses leave the tiles here all the same.
//   node scripts/regional-new-estates.mjs [--check]
// Running it again changes nothing.
import fs from 'node:fs';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { SKRB_MAGIC, HEST_BIT, decodeSlotRecords, encodeH8, encodePolyRecord, pickRoofAndGlass } from './patch-korea-buildings-overture.mjs';
import { ESTATES, clearSlot, encodeSlot, isNew } from './lib/regional-estates.mjs';

const CHECK = process.argv.includes('--check'), tiles = new Map();
for (const key of new Set([...Object.keys(ESTATES.hide), ...Object.keys(ESTATES.add)])) {
  const [tx, tz] = key.split(',').map(Number), tile = `${tx >> 5}_${tz >> 5}`;
  (tiles.get(tile) || tiles.set(tile, []).get(tile)).push([tx, tz, key]);
}
let gone = 0, up = 0, behind = 0;
for (const [tile, slots] of tiles) {
  const file = new URL(`../public/korea/m_${tile}.bin`, import.meta.url), raw = inflateRawSync(fs.readFileSync(file));
  if (raw.readUInt32LE(0) !== SKRB_MAGIC) throw new Error('Not a building tile: ' + tile);
  const parts = Array.from({ length: 1024 }, (_, i) => raw.subarray(raw.readUInt32LE(4 + i * 4), raw.readUInt32LE(8 + i * 4)));
  let changed = false;
  for (const [tx, tz, key] of slots) {
    const i = (tz & 31) << 5 | tx & 31, read = b => b.length > 2 ? decodeSlotRecords(b, 0, b.length, tx, tz) : { recs: [], tail: Buffer.alloc(0) };
    const before = read(parts[i]).recs.length, slot = clearSlot(parts[i], tx, tz), { recs, tail } = read(slot), fresh = [];
    gone += before - recs.length;
    for (const [h, kind, , pts] of ESTATES.add[key] || []) {
      if (recs.some(r => isNew([[h, kind, '', pts]], r))) continue;
      const mid = [0, 1].map(k => pts.reduce((s, v, j) => s + (j % 2 === k ? v : 0), 0) * 2 / pts.length);
      fresh.push(encodePolyRecord(kind << 4 | pickRoofAndGlass(kind, h, ...mid).roofIdx << 8 | HEST_BIT, encodeH8(h), pts, tx, tz));
    }
    up += fresh.length;
    if (slot === parts[i] && !fresh.length) continue;
    parts[i] = encodeSlot([...recs.map(r => r.bytes), ...fresh], tail);
    changed = true;
  }
  if (!changed) continue;
  behind++;
  if (CHECK) continue;
  const head = Buffer.alloc(4104);
  let end = 4104;
  head.writeUInt32LE(SKRB_MAGIC, 0);
  parts.forEach((p, i) => { head.writeUInt32LE(end, 4 + i * 4); end += p.length; });
  head.writeUInt32LE(end, 4100);
  fs.writeFileSync(file, deflateRawSync(Buffer.concat([head, ...parts]), { level: 9 }));
}
console.log(`[regional-new-estates] ${gone} old houses ${CHECK ? 'still stand' : 'cleared'}, ${up} buildings ${CHECK ? 'missing' : 'added'}, ${behind} tiles`);
if (CHECK && behind) process.exit(1);
