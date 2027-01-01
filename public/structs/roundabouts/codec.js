// RBT1: the surveyed roundabouts outside Seoul, one record of 16 bytes each. Lengths in centimetres.
//   int32 x, int32 z   centre in game coordinates
//   uint16 inner       radius of the central island (edge of the circulating lane)
//   uint16 outer       outer edge of the circulating lane
//   uint8 start        where the drawn ring begins, 1/256 turn: the middle of the widest gap between two arms
//   uint8 lanes        circulating lanes of the survey
//   uint8 road         class of the strongest road that meets it
//   uint8 sure         1 the inner edge is surveyed, 2 the outer edge. Without the bit it is an estimate from the lane.
const MAGIC = 0x31544252, HEAD = 8, SIZE = 16;
export const INNER = 1, OUTER = 2;

export function encodeRounds(list) {
  const d = new DataView(new ArrayBuffer(HEAD + SIZE * list.length)), cm = v => Math.round(v * 100);
  d.setUint32(0, MAGIC, true); d.setUint32(4, list.length, true);
  list.forEach((r, i) => {
    const o = HEAD + SIZE * i;
    d.setInt32(o, cm(r.x), true); d.setInt32(o + 4, cm(r.z), true);
    d.setUint16(o + 8, cm(r.inner), true); d.setUint16(o + 10, cm(r.outer), true);
    d.setUint8(o + 12, Math.round(r.start / Math.PI * 128) & 255); d.setUint8(o + 13, r.lanes);
    d.setUint8(o + 14, r.c); d.setUint8(o + 15, r.sure);
  });
  return new Uint8Array(d.buffer);
}

export function decodeRounds(buffer) {
  const d = ArrayBuffer.isView(buffer) ? new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength) : new DataView(buffer);
  if (d.byteLength < HEAD || d.getUint32(0, true) !== MAGIC || d.byteLength !== HEAD + SIZE * d.getUint32(4, true)) throw Error('Invalid RBT1');
  return Array.from({ length: d.getUint32(4, true) }, (_, i) => {
    const o = HEAD + SIZE * i, r = {
      x: d.getInt32(o, true) / 100, z: d.getInt32(o + 4, true) / 100, inner: d.getUint16(o + 8, true) / 100, outer: d.getUint16(o + 10, true) / 100,
      start: d.getUint8(o + 12) * Math.PI / 128, lanes: d.getUint8(o + 13), c: d.getUint8(o + 14), sure: d.getUint8(o + 15),
    };
    if (!(r.inner >= 1 && r.outer > r.inner + 3 && r.outer < 90 && r.c >= 1 && r.c <= 4 && r.lanes >= 1)) throw Error('Invalid roundabout ' + i);
    return r;
  });
}
