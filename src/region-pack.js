// Southern 16 km packs have 32 by 32 cells. A short response may
// still have the right signature and the whole table. Check the sizes
// before decoding arrays or admitting any cell to the shared cache.
export function regionPack(buffer, buildings) {
  const dv = new DataView(buffer), u8 = new Uint8Array(buffer);
  const magic = buildings ? 0x42524b53 : 0x52524b53; // SKRB, SKRR
  const header = 4 + 1025 * 4;
  if (u8.length < header || dv.getUint32(0, true) !== magic ||
      dv.getUint32(4, true) !== header || dv.getUint32(header - 4, true) !== u8.length)
    throw Error('Invalid regional pack');
  let start = header;
  for (let i = 8; i < header; i += 4) {
    const end = dv.getUint32(i, true);
    if (start === end) continue;
    if (end > u8.length || (end & 1) || start + 2 > end) throw Error('Invalid regional offsets');
    const n = dv.getUint16(start, true);
    let o = start + 2;
    if (buildings) {
      for (let j = 0; j < n; j++) {
        if (o + 4 > end) throw Error('Short building record');
        const vertices = u8[o] & 15;
        if (vertices === 1 || vertices === 2) throw Error('Invalid building ring');
        o += vertices ? 4 + 4 * vertices : 10;
      }
      if (o >= end) throw Error('Missing sign count');
      const signs = u8[o++];
      for (let j = 0; j < signs; j++) {
        if (o + 6 > end) throw Error('Short sign record');
        o += 6 + u8[o + 5];
      }
      // build-korea-buildings aligns each cell to a two byte boundary.
      if ((o & 1) && o < end && !u8[o]) o++;
    } else {
      for (let j = 0; j < n; j++) {
        if (o + 6 > end) throw Error('Short road record');
        const points = dv.getUint16(o + 4, true);
        if (points < 2) throw Error('Invalid road path');
        o += 6 + 4 * points;
      }
    }
    if (o !== end) throw Error('Invalid regional record size');
    start = end;
  }
  return { dv, u8 };
}
