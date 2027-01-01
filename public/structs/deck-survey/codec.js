// Tiles of surveyed deck heights outside Seoul, public/data/regional-decks/<gx>_<gz>.bin (32 km squares).
// Built by scripts/build-regional-decks.mjs. No imports: the page, the worker, the builder and the tests share it.
export const DECK_MAGIC = 0x314b4344; // 'DCK1'
export const TILE = 32000;
export const tileOf = (x, z) => Math.floor(x / TILE) + '_' + Math.floor(z / TILE);

// decks: [{ P: [[x, z], ...], Y: [...], land: [bool, bool] }], anchors: [[x, z, y], ...]. Decimetres, as steps from the last value.
export function encodeDecks({ decks, anchors }) {
  const out = [];
  const u = v => { while (v > 127) { out.push(v % 128 | 128); v = Math.floor(v / 128); } out.push(v); }, z = v => u(v < 0 ? -2 * v - 1 : 2 * v);
  for (let i = 0; i < 4; i++) out.push(DECK_MAGIC >>> 8 * i & 255);
  let a = 0, b = 0, c = 0;
  const step = (x, zz, y) => { x = Math.round(x * 10); zz = Math.round(zz * 10); y = Math.round(y * 10); z(x - a); z(zz - b); z(y - c); a = x; b = zz; c = y; };
  u(decks.length); u(anchors.length);
  for (const d of decks) { u(d.P.length * 4 + (d.land[0] ? 1 : 0) + (d.land[1] ? 2 : 0)); d.P.forEach((p, i) => step(p[0], p[1], d.Y[i])); }
  for (const p of anchors) step(...p);
  return Uint8Array.from(out);
}

export function decodeDecks(buffer) {
  const b = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let o = 4, x = 0, zz = 0, y = 0;
  if ((b[0] | b[1] << 8 | b[2] << 16 | b[3] << 24) !== DECK_MAGIC) throw Error('Not a deck tile');
  const u = () => { let v = 0, s = 1, c; do { c = b[o++]; if (c === undefined) throw Error('Truncated deck tile'); v += (c & 127) * s; s *= 128; } while (c & 128); return v; };
  const z = () => { const v = u(); return v % 2 ? -(v + 1) / 2 : v / 2; };
  const step = () => { x += z(); zz += z(); y += z(); return [x / 10, zz / 10, y / 10]; };
  const n = u(), m = u(), decks = [], anchors = [];
  for (let i = 0; i < n; i++) { const h = u(), Q = Array.from({ length: h >> 2 }, step); decks.push({ Q, land: [!!(h & 1), !!(h & 2)] }); }
  for (let i = 0; i < m; i++) anchors.push(step());
  if (o !== b.length) throw Error('Unexpected deck data');
  return { decks, anchors };
}
