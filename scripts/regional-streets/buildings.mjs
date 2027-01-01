// The buildings outside Seoul as the game reads them: public/korea/m_*.bin, one slot for each 500 m tile. Used by build.mjs and by the tests of the areas.
import fs from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { decodeSlotRecords } from '../patch-korea-buildings-overture.mjs';
import { centre } from '../snu-station/build.mjs';
const packs = new Map(), slots = new Map();
/** Buildings of the tile tx, tz: { pts, h, kind, at: mean of the corners }. The game compares that mean with the registry. */
export function buildingsOf(tx, tz) {
  const key = tx + ',' + tz, pack = `${tx >> 5}_${tz >> 5}`;
  if (!packs.has(pack)) packs.set(pack, inflateRawSync(fs.readFileSync(new URL(`../../public/korea/m_${pack}.bin`, import.meta.url))));
  if (!slots.has(key)) {
    const raw = packs.get(pack), i = (tz & 31) << 5 | tx & 31, a = raw.readUInt32LE(4 + i * 4), b = raw.readUInt32LE(8 + i * 4);
    slots.set(key, b - a > 2 ? decodeSlotRecords(raw, a, b, tx, tz).recs.map(r => ({ ...r, at: centre(r.pts) })) : []);
  }
  return slots.get(key);
}
export function inBox([x0, x1, z0, z1]) {
  const out = [];
  for (let tx = Math.floor(x0 / 500); tx <= Math.floor(x1 / 500); tx++) for (let tz = Math.floor(z0 / 500); tz <= Math.floor(z1 / 500); tz++) for (const b of buildingsOf(tx, tz)) if (b.at[0] >= x0 && b.at[0] <= x1 && b.at[1] >= z0 && b.at[1] <= z1) out.push(b);
  return out;
}
/** Every building whose centre lies within r of a point, nearest first, across tile edges */
export const near = ([x, z], r = 2) => inBox([x - r, x + r, z - r, z + r]).map(b => ({ b, d: Math.hypot(b.at[0] - x, b.at[1] - z) })).filter(q => q.d < r).sort((p, q) => p.d - q.d);
