// Tiles of the open grounds outside Seoul (public/data/grounds/<group>_<gx>_<gz>.bin), shared by the bakes (scripts/lib/grounds/pack.mjs) and the game.
//   'GRD1', number of rows, then for each row its length and that many whole numbers. All of them are zigzag varints, so small differences take one byte.
//   The first two numbers of a row are its middle in decimetres from the corner of the tile. What the others mean is up to the group that wrote them.
export const TILE = 16000; // metres
const MAGIC = [71, 82, 68, 49];

export const tileOf = v => Math.floor(v / TILE);
export const tileName = (group, gx, gz) => `${group}_${gx}_${gz}.bin`;

/** rows: [[x, z, ...]] with x and z in decimetres from the corner of the tile */
export function encodeTile(rows) {
  const out = [...MAGIC];
  const put = v => {
    if (!Number.isSafeInteger(v)) throw new Error('not a whole number: ' + v);
    let n = v < 0 ? -2 * v - 1 : 2 * v;
    while (n >= 128) {
      out.push(n % 128 + 128);
      n = Math.floor(n / 128);
    }
    out.push(n);
  };
  put(rows.length);
  for (const row of rows) {
    put(row.length);
    row.forEach(put);
  }
  return Uint8Array.from(out);
}

/** Byte offsets are local to this tile. An index can reuse one scratch row, then read a site again on approach. */
export function tileReader(bytes) {
  if (MAGIC.some((v, i) => bytes[i] !== v)) throw new Error('not a tile of grounds');
  let at = MAGIC.length;
  const get = () => {
    if (at >= bytes.length) throw new Error('a tile of grounds ends too early');
    let b = bytes[at++];
    if (b < 128) return (b >>> 1) ^ -(b & 1);
    let n = b & 127, shift = 7;
    // Coordinates and lengths in the ground tiles fit in four bytes.
    // Use the arithmetic decoder once a value needs wider bits.
    do {
      if (at >= bytes.length) throw new Error('a tile of grounds ends too early');
      b = bytes[at++];
      n |= (b & 127) << shift;
      shift += 7;
      if (b < 128) return (n >>> 1) ^ -(n & 1);
    } while (shift < 28);
    let unit = 2 ** 28;
    do {
      if (at >= bytes.length) throw new Error('a tile of grounds ends too early');
      b = bytes[at++];
      n += (b & 127) * unit;
      unit *= 128;
    } while (b > 127);
    return n % 2 ? -(n + 1) / 2 : n / 2;
  };
  return {
    count: get(),
    offset: () => at,
    row(target = [], offset = at) {
      at = offset;
      const size = get();
      if (size < 0) throw new Error('invalid row size');
      if (size > bytes.length - at) throw new Error('a tile of grounds ends too early');
      target.length = size;
      for (let i = 0; i < size; i++) target[i] = get();
      return target;
    },
    finish() {
      if (at !== bytes.length) throw new Error('a tile of grounds is too long');
    },
  };
}

/** The rows of a tile one after the other, so that a long one can be read in pieces */
export function* tileRows(bytes) {
  const reader = tileReader(bytes);
  for (let i = 0; i < reader.count; i++) yield reader.row();
  reader.finish();
}

export const decodeTile = bytes => [...tileRows(bytes)];

/** A line as differences: numbers for a row, from points in metres */
export function packPoints(points, x, z) {
  let [px, pz] = [Math.round(x * 10), Math.round(z * 10)];
  return points.flatMap(p => {
    const [qx, qz] = [Math.round(p[0] * 10), Math.round(p[1] * 10)];
    const d = [qx - px, qz - pz];
    [px, pz] = [qx, qz];
    return d;
  });
}

/** Points in metres from the numbers of a row */
export function unpackPoints(row, from, count, x, z) {
  let [px, pz] = [Math.round(x * 10), Math.round(z * 10)];
  return Array.from({ length: count }, (_, i) => {
    px += row[from + 2 * i];
    pz += row[from + 2 * i + 1];
    return [px / 10, pz / 10];
  });
}
