// Junction names outside Seoul (public/data/junction-names/{gx}_{gz}.json, scripts/bake-junction-names.mjs). One tile is 16 km square:
// an array of [Korean, English or '', x, z], x and z in whole metres from the tile's north-west corner.
// Shared by the bake, the tests and the game. No DOM, no three.
export const TILE = 16000, LONGEST = 16, LONGEST_EN = 24;
export const tileOf = (x, z) => Math.floor(x / TILE) + '_' + Math.floor(z / TILE);

const by = (a, b) => a < b ? -1 : a > b ? 1 : 0;
// rows of one tile { ko, en, x, z } in world metres to the tile's JSON
export function encodeTile(id, rows) {
  const [gx, gz] = id.split('_').map(Number), at = v => Math.min(TILE - 1, Math.max(0, Math.round(v)));
  return rows.map(r => [r.ko, r.en, at(r.x - gx * TILE), at(r.z - gz * TILE)]).sort((a, b) => a[3] - b[3] || a[2] - b[2] || by(a[0], b[0]));
}

const inTile = v => Number.isInteger(v) && v >= 0 && v < TILE;
// null when the tile is sound, else what is wrong with it
export function tileError(t) {
  if (!Array.isArray(t) || !t.length) return 'no rows';
  for (const r of t) {
    if (!Array.isArray(r) || r.length !== 4 || !inTile(r[2]) || !inTile(r[3])) return 'row ' + JSON.stringify(r);
    if (typeof r[0] !== 'string' || !/[가-힣]/.test(r[0]) || [...r[0]].length > LONGEST || /[\u00b7\u2013\u2014<>()]/.test(r[0])) return 'name ' + JSON.stringify(r);
    if (typeof r[1] !== 'string' || r[1].length > LONGEST_EN || !/^[\x20-\x7e]*$/.test(r[1])) return 'English ' + JSON.stringify(r);
  }
  return null;
}

// the tile's JSON to rows in world metres, in the form of public/data/intersections.json: [Korean, English, x, z]
export function decodeTile(id, t) {
  const bad = tileError(t);
  if (bad) throw Error(`Bad junction name tile ${id}: ${bad}`);
  const [gx, gz] = id.split('_').map(Number);
  return t.map(r => [r[0], r[1], gx * TILE + r[2], gz * TILE + r[3]]);
}
