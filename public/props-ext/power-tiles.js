// Tiles of the overhead power lines (public/data/power/w_{gx}_{gz}.bin, 16 km, scripts/bake-power-grid.mjs), read by power-lines.js
// Little endian: u16 own towers, u16 guests (towers of a neighbour tile a span of this one ends at), u16 spans; then per tower
//   u16 x, u16 z (steps of 0.32 m from the tile corner minus EDGE: a tile is a whole number of them, so a tower has one place in all tiles), u8 height in metres, u8 heading (256 steps of half a turn, the line runs along it);
//   per span u16 a, u16 b. A span lies in the tile of its first tower
export const TILE = 16000, EDGE = 1800, STEP = .32;

export function write(towers, spans, own, gx, gz) {
  const b = new Uint8Array(6 + towers.length * 6 + spans.length * 4), v = new DataView(b.buffer); let o = 6;
  v.setUint16(0, own, true); v.setUint16(2, towers.length - own, true); v.setUint16(4, spans.length, true);
  for (const [x, z, h, yaw] of towers) {
    const u = Math.round((x - gx * TILE + EDGE) / STEP), w = Math.round((z - gz * TILE + EDGE) / STEP); if (u < 0 || w < 0 || u > 65535 || w > 65535) throw RangeError('tower outside its tile');
    v.setUint16(o, u, true); v.setUint16(o + 2, w, true); b[o + 4] = Math.round(h); b[o + 5] = Math.round(yaw / Math.PI * 256) & 255; o += 6;
  }
  for (const [p, q] of spans) { v.setUint16(o, p, true); v.setUint16(o + 2, q, true); o += 4; }
  return b;
}
/** { own, t: [[x, z, height, heading]], s: [[a, b]] } */
export function read(buf, gx, gz) {
  const v = new DataView(buf), own = v.getUint16(0, true), n = own + v.getUint16(2, true), t = [], s = []; let o = 6;
  for (let i = 0; i < n; i++, o += 6) t.push([v.getUint16(o, true) * STEP + gx * TILE - EDGE, v.getUint16(o + 2, true) * STEP + gz * TILE - EDGE, v.getUint8(o + 4), v.getUint8(o + 5) / 256 * Math.PI]);
  for (let i = v.getUint16(4, true); i > 0; i--, o += 4) s.push([v.getUint16(o, true), v.getUint16(o + 2, true)]);
  if (o !== buf.byteLength) throw Error('power tile size');
  return { own, t, s };
}
/** One name for a tower in every tile that holds it */
export const nameOf = t => Math.round(t[0] / STEP) + ',' + Math.round(t[1] / STEP);
