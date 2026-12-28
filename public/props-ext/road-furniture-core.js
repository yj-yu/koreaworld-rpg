// Stop signs, height bars, parking entrances and speed humps outside Seoul: tile format and the fit to a street.
// No DOM, no three: the bake (scripts/bake-road-furniture.mjs), the tests and the game share this file.
//
// Tile public/data/road-furniture/<gx>_<gz>.bin (16 km squares): 'KRF1', u16 count per kind in the order of KINDS, then the rows
// [u16 x, u16 z (TILE / 65536 m from the corner), u8 value], kind after kind.
// Value: stop 0 stop, 1 give way; bar height limit in 0.1 m; entrance 0 both or unknown, 1 way in, 2 way out; hump 0.
export const MAGIC = 0x3146524b, TILE = 16000, KINDS = ['stop', 'bar', 'entrance', 'hump'];
const STEP = TILE / 65536, HEAD = 4 + KINDS.length * 2, ROW = 5;

// The Seoul tables (stop-signs.json, height-bars.json, parking-entrances.json) were cut to 126.76 to 127.19 E, 37.42 to 37.71 N.
// The tiles hold nothing inside that box, so no point is drawn twice. [west, north, east, south] in world metres
export const SEOUL = [-19235.7, -15921.3, 18706.3, 16254.2];
export const inSeoul = (x, z) => x > SEOUL[0] && x < SEOUL[2] && z > SEOUL[1] && z < SEOUL[3];
export const tileOf = (x, z) => Math.floor(x / TILE) + '_' + Math.floor(z / TILE);
export function tilesAround(x, z, r) {
  const c = v => Math.floor(v / TILE), out = [];
  for (let i = c(x - r); i <= c(x + r); i++) for (let j = c(z - r); j <= c(z + r); j++) out.push(i + '_' + j);
  return out;
}

// rows: { kind: [[x, z, value], ...] } in world metres
export function encodeTile(id, rows) {
  const [gx, gz] = id.split('_').map(Number), n = KINDS.reduce((s, k) => s + (rows[k]?.length || 0), 0);
  const v = new DataView(new ArrayBuffer(HEAD + n * ROW)), q = (a, g) => Math.min(65535, Math.max(0, Math.round((a - g * TILE) / STEP)));
  v.setUint32(0, MAGIC, true);
  let o = HEAD;
  KINDS.forEach((k, i) => {
    v.setUint16(4 + i * 2, rows[k]?.length || 0, true);
    for (const [x, z, value] of rows[k] || []) { v.setUint16(o, q(x, gx), true); v.setUint16(o + 2, q(z, gz), true); v.setUint8(o + 4, value); o += ROW; }
  });
  return new Uint8Array(v.buffer);
}

export function decodeTile(id, buffer) {
  const [gx, gz] = id.split('_').map(Number), v = ArrayBuffer.isView(buffer) ? new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength) : new DataView(buffer), out = {};
  if (v.byteLength < HEAD || v.getUint32(0, true) !== MAGIC) throw Error('Not a road furniture tile');
  let o = HEAD;
  KINDS.forEach((k, i) => {
    out[k] = [];
    for (let n = v.getUint16(4 + i * 2, true); n > 0; n--, o += ROW) out[k].push([gx * TILE + v.getUint16(o, true) * STEP, gz * TILE + v.getUint16(o + 2, true) * STEP, v.getUint8(o + 4)]);
  });
  if (o !== v.byteLength) throw Error('Road furniture tile of a wrong length');
  return out;
}

// The nearest street line within reach of a point, of the classes lo to hi and off bridges: { way, x, z, ux, uz, d }, or null.
// ways: [{ pts: [[x, z], ...], c, bridge }] as the streamer gives them
export function onStreet(ways, x, z, reach, lo, hi) {
  let best = null;
  for (const way of ways) {
    if (way.c < lo || way.c > hi || way.bridge) continue;
    for (let i = 0; i + 1 < way.pts.length; i++) {
      const [ax, az] = way.pts[i], dx = way.pts[i + 1][0] - ax, dz = way.pts[i + 1][1] - az, l = Math.hypot(dx, dz);
      if (!l) continue;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z);
      if (d <= reach && (!best || d < best.d)) best = { way, x: px, z: pz, ux: dx / l, uz: dz / l, d };
    }
  }
  return best;
}

// Mapped humps take the place of the estimated ones (speed-humps.js): an estimate goes within CLEAR m of a mapped hump, and so do
// all estimates outside school zones on a street that has a mapped one.
export const HUMP = { reach: 6, lo: 2, hi: 6 }, CLEAR = 30;
export const mappedHumps = (rows, ways) => rows.map(([x, z]) => onStreet(ways, x, z, HUMP.reach, HUMP.lo, HUMP.hi)).filter(Boolean);
export const estimateStays = (mapped, way, x, z, inZone) => !mapped.some(m => Math.hypot(m.x - x, m.z - z) < CLEAR || !inZone && m.way === way);
