// Tiles of posted speed limits outside Seoul, public/data/regional-speed/<gx>_<gz>.bin (16 km squares).
// Source: OpenStreetMap maxspeed (ODbL), matched to the game's regional roads by scripts/bake-regional-speed.mjs.
// No imports: the game, the builder and the tests share it.
//
// A tile is a list of samples: points about 50 m apart along the middle of a game road whose limit is known, each with the
// way the road runs there (16 steps over half a turn, a limit holds both ways) and the limit in tens of km/h.
// Samples are grouped by 250 m cell: 3 bytes each (x and z within the cell in metres, heading step << 4 | limit / 10).
// Roads with no sample keep the estimate by road class (traffic-ext/regional.js edgeLimits).
export const SPEED_MAGIC = 0x314c534b; // 'KSL1'
export const TILE = 16000, CELL = 250, SIDE = TILE / CELL, HEADINGS = 16;
export const tileOf = (x, z) => Math.floor(x / TILE) + '_' + Math.floor(z / TILE);
// the step of a direction (ux, uz), the same for both ways along the road
export const headingOf = (ux, uz) => { const a = Math.atan2(uz, ux) / Math.PI; return Math.round((a - Math.floor(a)) * HEADINGS) % HEADINGS; };

// samples: [{ x, z, h (heading step), kmh }] in world metres, all inside tile id. Returns Uint8Array.
export function encodeSpeed(id, samples) {
  const [gx, gz] = id.split('_').map(Number), cells = new Map(), out = [];
  const u = v => { while (v > 127) { out.push(v % 128 | 128); v = Math.floor(v / 128); } out.push(v); };
  for (const s of samples) {
    const lx = Math.floor(s.x - gx * TILE), lz = Math.floor(s.z - gz * TILE), code = s.kmh / 10;
    if (!(lx >= 0 && lx < TILE && lz >= 0 && lz < TILE)) throw Error(`Sample outside tile ${id}`);
    if (!(Number.isInteger(code) && code >= 1 && code <= 15 && Number.isInteger(s.h) && s.h >= 0 && s.h < HEADINGS)) throw Error('Bad sample');
    const c = Math.floor(lz / CELL) * SIDE + Math.floor(lx / CELL);
    (cells.get(c) || cells.set(c, []).get(c)).push((lz % CELL) << 16 | (lx % CELL) << 8 | s.h << 4 | code);
  }
  for (let i = 0; i < 4; i++) out.push(SPEED_MAGIC >>> 8 * i & 255);
  let at = 0;
  for (const c of [...cells.keys()].sort((a, b) => a - b)) {
    // one sample per place and heading: the same road piece can come from two 500 m chunks
    const list = [...new Set(cells.get(c))].sort((a, b) => a - b), seen = new Set();
    const kept = list.filter(v => !seen.has(v >> 4) && seen.add(v >> 4));
    u(c - at); u(kept.length); at = c + 1;
    for (const v of kept) out.push(v >> 8 & 255, v >> 16, v & 255);
  }
  return Uint8Array.from(out);
}

// Returns { n, start: Uint16Array or Uint32Array(SIDE * SIDE + 1) (first sample of each cell), data: Uint8Array (x, z, heading << 4 | limit / 10) }
export function decodeSpeed(buffer) {
  const b = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if (b.length < 4 || (b[0] | b[1] << 8 | b[2] << 16 | b[3] << 24) !== SPEED_MAGIC) throw Error('Not a speed tile');
  let o = 4, n = 0, c = 0;
  const byte = () => { if (o >= b.length) throw Error('Truncated speed tile'); return b[o++]; };
  const u = () => { let v = 0, s = 1, k; do { k = byte(); v += (k & 127) * s; s *= 128; } while (k & 128); return v; };
  // Every sample occupies three bytes. Bound the largest possible end
  // offset before decoding so future denser packs cannot wrap at 65536.
  const Offset = b.length - 4 < 65536 * 3 ? Uint16Array : Uint32Array;
  const start = new Offset(SIDE * SIDE + 1), data = new Uint8Array(b.length);
  while (o < b.length) {
    const first = c;
    c += u();
    const count = u();
    if (c >= SIDE * SIDE || !count || o + count * 3 > b.length) throw Error('Bad speed tile');
    // Empty cells and the next populated cell all begin at n.
    start.fill(n, first, c + 1);
    data.set(b.subarray(o, o + count * 3), n * 3);
    o += count * 3; n += count; c++;
  }
  start.fill(n, c);
  return { n, start, data: data.subarray(0, n * 3) };
}
