// The roads of one 500 m cell as they lie in public/korea/r_*.bin (SKRR), and a key over their bytes. The surveyed footways
// name a road by its place in that list, so they hold only while the key is the same.
export const CELL = 500;
export const packOf = (tx, tz) => (tx >> 5) + '_' + (tz >> 5);

export function slotRange(dv, tx, tz) {
  const at = 4 + (((tz & 31) << 5) | (tx & 31)) * 4;
  return [dv.getUint32(at, true), dv.getUint32(at + 4, true)];
}

// FNV-1a, 32 bits.
export function slotKey(u8, from, to) {
  let h = 0x811c9dc5;
  for (let i = from; i < to; i++) h = Math.imul(h ^ u8[i], 0x01000193);
  return h >>> 0;
}

// pick(i): whether road i is wanted. Gives [{ i, c, flags, w, P: [[x, z], ...] }] in game metres.
export function slotRoads(dv, from, to, tx, tz, pick = () => true) {
  const out = [], ox = tx * CELL + 250, oz = tz * CELL + 250;
  if (to <= from + 2) return out;
  const n = dv.getUint16(from, true);
  for (let i = 0, o = from + 2; i < n; i++) {
    const m = dv.getUint16(o + 4, true);
    if (pick(i)) {
      const P = [];
      for (let k = 0, q = o + 6; k < m; k++, q += 4) P.push([ox + dv.getInt16(q, true) * .1, oz + dv.getInt16(q + 2, true) * .1]);
      out.push({ i, c: dv.getUint8(o), flags: dv.getUint8(o + 1), w: dv.getUint16(o + 2, true) * .1, P });
    }
    o += 6 + 4 * m;
  }
  return out;
}
