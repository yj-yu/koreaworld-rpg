// Tiles of turn restrictions outside Seoul, public/data/regional-turns/<gx>_<gz>.bin (16 km squares).
// Source: OpenStreetMap relations type=restriction (ODbL), through scripts/bake-regional-turns.mjs.
// No imports: the game, the builder and the tests share it.
//
// A rule is one forbidden movement at one point: a car that arrives heading `in` may not leave heading `out`. Headings are
// steps of a full circle, HEADINGS of them, from the x axis towards z (atan2(dz, dx)). A tile is 'KTR1' and then 6 bytes a
// rule, little endian: x and z within the tile in quarter metres (uint16), in, out (uint8). Rules are sorted and unique.
export const TURN_MAGIC = 0x3152544b; // 'KTR1'
export const TILE = 16000, SCALE = 4, HEADINGS = 256, ROW = 6;
export const tileOf = (x, z) => Math.floor(x / TILE) + '_' + Math.floor(z / TILE);
export const headingOf = (dx, dz) => Math.round(Math.atan2(dz, dx) / (2 * Math.PI) * HEADINGS + HEADINGS) % HEADINGS;
export const angleOf = h => h / HEADINGS * 2 * Math.PI;

// rules: [{ x, z, in, out }] in world metres, all inside tile id. Returns Uint8Array.
export function encodeTurns(id, rules) {
  const [gx, gz] = id.split('_').map(Number), side = TILE * SCALE;
  const rows = rules.map(r => {
    const x = Math.floor((r.x - gx * TILE) * SCALE), z = Math.floor((r.z - gz * TILE) * SCALE);
    if (!(x >= 0 && x < side && z >= 0 && z < side)) throw Error(`Rule outside tile ${id}`);
    for (const h of [r.in, r.out]) if (!(Number.isInteger(h) && h >= 0 && h < HEADINGS)) throw Error('Bad heading');
    return [x, z, r.in, r.out];
  }).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3])
    .filter((r, i, a) => !i || r.some((v, k) => v !== a[i - 1][k]));
  const out = new Uint8Array(4 + rows.length * ROW), dv = new DataView(out.buffer);
  dv.setUint32(0, TURN_MAGIC, true);
  rows.forEach(([x, z, a, b], i) => { const o = 4 + i * ROW; dv.setUint16(o, x, true); dv.setUint16(o + 2, z, true); out[o + 4] = a; out[o + 5] = b; });
  return out;
}

// Returns the rules of a tile in world metres, as encodeTurns takes them.
export function decodeTurns(id, buffer) {
  const [gx, gz] = id.split('_').map(Number), b = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b.length < 4 || dv.getUint32(0, true) !== TURN_MAGIC || (b.length - 4) % ROW) throw Error('Not a turn tile');
  const rules = [];
  for (let o = 4; o < b.length; o += ROW) rules.push({ x: gx * TILE + dv.getUint16(o, true) / SCALE, z: gz * TILE + dv.getUint16(o + 2, true) / SCALE, in: b[o + 4], out: b[o + 5] });
  return rules;
}
