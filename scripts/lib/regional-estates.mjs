// Houses that made way for new estates outside Seoul, taken out of one 500 m slot of a public/korea/m_*.bin tile.
// The list is scripts/lib/regional-new-estates.json. scripts/regional-new-estates.mjs writes the tiles.
import { readFileSync } from 'node:fs';
import { decodeSlotRecords, encodeH8 } from '../patch-korea-buildings-overture.mjs';

export const ESTATES = JSON.parse(readFileSync(new URL('regional-new-estates.json', import.meta.url)));

export const isCleared = (rows, r) => rows.some(([x, z, area]) => Math.hypot(r.cx - x, r.cz - z) < .2 && Math.abs(r.area - area) < 1.5 + area * .01);

/** Slot bytes from building records and what follows them (the shop signs), padded to an even length. */
export function encodeSlot(records, tail) {
  const head = Buffer.alloc(2);
  head.writeUInt16LE(records.length, 0);
  const body = Buffer.concat([head, ...records, tail]);
  return body.length & 1 ? Buffer.concat([body, Buffer.alloc(1)]) : body;
}

// A new tower may stand on the outline of the old building
export const isNew = (rows, r) => rows.some(([h, , , P]) => r.h8 === encodeH8(h) && Math.abs(r.pts[0] - P[0]) + Math.abs(r.pts[1] - P[1]) < .3);

/** The slot without the cleared houses, or the same bytes when none of them stands in it. */
export function clearSlot(slot, tx, tz) {
  const rows = ESTATES.hide[`${tx},${tz}`];
  const towers = ESTATES.add[`${tx},${tz}`] || [];
  if (!rows || slot.length <= 2) return slot;
  const { recs, tail } = decodeSlotRecords(slot, 0, slot.length, tx, tz), stay = recs.filter(r => !isCleared(rows, r) || isNew(towers, r));
  return stay.length === recs.length ? slot : encodeSlot(stay.map(r => r.bytes), tail);
}
