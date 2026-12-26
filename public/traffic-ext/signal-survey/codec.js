// Tiles of surveyed signals outside Seoul, public/data/regional-signals/<gx>_<gz>.bin (16 km squares).
// Source: NGII HD road map (KOGL Type 1), layers C1, A2 and B2. Built by scripts/build-regional-signals.mjs.
// No imports: the game, the builder and the tests share it.
//
// Junctions: middle, stop lines (heading, distance from the middle, left arrow), pedestrian lamps. All of it is surveyed.
// Empty cells: ground where the survey looked and found no lamp, so that an estimated signal there can go.
// The source has no timing at all. Cycle, split and offset stay estimates (signal-plan.js).
export const SIGNAL_MAGIC = 0x3147534b; // 'KSG1'
export const TILE = 16000, CELL = 32;
const SIDE = TILE / CELL, STEP = TILE / 65536, TURN = Math.PI * 2 / 256;
const WALK = 1, CROSS = 2, FLASH = 4;
export const tileOf = (x, z) => Math.floor(x / TILE) + '_' + Math.floor(z / TILE);

// junctions: [{ x, z, walk, cross, flash, arms: [{ heading, dist, arrow }] }], heading = atan2(ux, uz) of the traffic that waits.
// empty: [[i, j], ...] world cells of CELL metres
export function encodeSignals(id, { junctions, empty }) {
  const [gx, gz] = id.split('_').map(Number), out = [];
  const u16 = v => out.push(v & 255, v >> 8), u = v => { while (v > 127) { out.push(v % 128 | 128); v = Math.floor(v / 128); } out.push(v); };
  for (let i = 0; i < 4; i++) out.push(SIGNAL_MAGIC >>> 8 * i & 255);
  u16(junctions.length);
  for (const J of junctions) {
    const arms = J.arms.slice(0, 15);
    u16(Math.min(65535, Math.round((J.x - gx * TILE) / STEP))); u16(Math.min(65535, Math.round((J.z - gz * TILE) / STEP)));
    out.push((J.walk ? WALK : 0) | (J.cross ? CROSS : 0) | (J.flash ? FLASH : 0) | arms.length << 4);
    for (const a of arms) out.push(Math.round(a.heading / TURN) & 255, Math.min(127, Math.round(a.dist)) | (a.arrow ? 128 : 0));
  }
  // Runs along the rows: cells to skip, cells that are empty
  const on = empty.map(([i, j]) => (j - gz * SIDE) * SIDE + i - gx * SIDE).sort((a, b) => a - b);
  let at = 0;
  for (let k = 0; k < on.length;) { let e = k; while (on[e + 1] === on[e] + 1) e++; u(on[k] - at); u(e - k + 1); at = on[e] + 1; k = e + 1; }
  return Uint8Array.from(out);
}

export function decodeSignals(id, buffer) {
  const [gx, gz] = id.split('_').map(Number), b = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let o = 4;
  if ((b[0] | b[1] << 8 | b[2] << 16 | b[3] << 24) !== SIGNAL_MAGIC) throw Error('Not a signal tile');
  const byte = () => { if (o >= b.length) throw Error('Truncated signal tile'); return b[o++]; };
  const u16 = () => byte() | byte() << 8, u = () => { let v = 0, s = 1, c; do { c = byte(); v += (c & 127) * s; s *= 128; } while (c & 128); return v; };
  const junctions = [];
  for (let n = u16(); n > 0; n--) {
    const x = gx * TILE + u16() * STEP, z = gz * TILE + u16() * STEP, f = byte(), arms = [];
    for (let k = f >> 4; k > 0; k--) { const heading = byte() * TURN, d = byte(); arms.push({ ux: Math.sin(heading), uz: Math.cos(heading), dist: d & 127, arrow: d > 127 }); }
    junctions.push({ x, z, walk: !!(f & WALK), cross: !!(f & CROSS), flash: !!(f & FLASH), arms });
  }
  const bits = new Uint8Array(Math.ceil(SIDE * SIDE / 8));
  for (let at = 0; o < b.length;) {
    at += u();
    const end = at + u();
    if (end > SIDE * SIDE) throw Error('Signal tile out of range');
    for (; at < end; at++) bits[at >> 3] |= 1 << (at & 7);
  }
  return {
    junctions,
    empty(x, z) {
      const i = Math.floor(x / CELL) - gx * SIDE, j = Math.floor(z / CELL) - gz * SIDE, k = j * SIDE + i;
      return i >= 0 && j >= 0 && i < SIDE && j < SIDE && !!(bits[k >> 3] >> (k & 7) & 1);
    },
  };
}
