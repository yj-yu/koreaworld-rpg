// SZN1: painted safety zones of one 64 km tile (128 x 128 chunks of 500 m), in steps of 2 cm.
//   'SZN1', uint16 count, then for each zone
//   uint16 cell      the chunk that draws it, x + 128 z within the tile
//   uint8 corners, uint8 flags (1 yellow, 2 chevrons, else slanted strokes), uint8 axis (1/256 turn, x to z), uint8 0
//   int16 x, z       a point on the middle line of the strokes, from the middle of the chunk
//   corners times int16 x, z, from the same place
const MAGIC = 0x314e5a53, STEP = .02, CHUNK = 500, { floor, round, PI } = Math;
export const TILE = 128, YELLOW = 1, CHEVRON = 2;
export const tileOf = v => floor(v / (CHUNK * TILE)), chunkOf = v => floor(v / CHUNK);

export function encodeZones(list) {
  const d = new DataView(new ArrayBuffer(6 + list.reduce((s, z) => s + 10 + 4 * z.P.length, 0)));
  d.setUint32(0, MAGIC, true); d.setUint16(4, list.length, true); let o = 6;
  for (const z of list) {
    const X = chunkOf(z.home[0]), Z = chunkOf(z.home[1]), ox = X * CHUNK + 250, oz = Z * CHUNK + 250, put = (x, y) => {
      const a = round((x - ox) / STEP), b = round((y - oz) / STEP); if (Math.max(Math.abs(a), Math.abs(b)) > 32767) throw Error('Zone too far from its chunk');
      d.setInt16(o, a, true); d.setInt16(o + 2, b, true); o += 4;
    };
    d.setUint16(o, (X & 127) + 128 * (Z & 127), true); d.setUint8(o + 2, z.P.length); d.setUint8(o + 3, (z.yellow ? YELLOW : 0) | (z.chevron ? CHEVRON : 0)); d.setUint8(o + 4, round(z.axis / PI * 128) & 255); o += 6;
    put(z.x, z.z); for (const p of z.P) put(...p);
  }
  return new Uint8Array(d.buffer);
}

// Zones by chunk: 'tx,tz' to [{ P: [[x, z], ...], x, z, axis, yellow, chevron, box }].
export function decodeZones(buffer, a, b) {
  const d = ArrayBuffer.isView(buffer) ? new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength) : new DataView(buffer), cells = new Map();
  if (d.byteLength < 6 || d.getUint32(0, true) !== MAGIC) throw Error('Invalid SZN1');
  let o = 6;
  for (let k = d.getUint16(4, true); k--;) {
    const cell = d.getUint16(o, true), n = d.getUint8(o + 2), flags = d.getUint8(o + 3), axis = d.getUint8(o + 4) * PI / 128; o += 6;
    if (cell > 16383 || n < 3 || o + 4 + 4 * n > d.byteLength) throw Error('Invalid SZN1');
    const tx = a * TILE + (cell & 127), tz = b * TILE + (cell >> 7), get = () => { const p = [tx * CHUNK + 250 + d.getInt16(o, true) * STEP, tz * CHUNK + 250 + d.getInt16(o + 2, true) * STEP]; o += 4; return p; };
    const [x, z] = get(), P = Array.from({ length: n }, get), box = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [X, Z] of P) { box[0] = Math.min(box[0], X); box[1] = Math.min(box[1], Z); box[2] = Math.max(box[2], X); box[3] = Math.max(box[3], Z); }
    const key = tx + ',' + tz; (cells.get(key) || cells.set(key, []).get(key)).push({ P, x, z, axis, yellow: !!(flags & YELLOW), chevron: !!(flags & CHEVRON), box });
  }
  if (o !== d.byteLength) throw Error('Invalid SZN1');
  return cells;
}
