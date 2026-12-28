// Block numbers of apartments outside Seoul, one file per 16 km tile (public/data/building-names/t_{gx}_{gz}.json). No DOM, no three.
// File: { "500 m cell of the tile": [x, z, number, x, z, number, ...] }. The cell is the chunk that owns the building (0 to 1023, row by row),
// x and z are whole metres from the corner of the tile, a point inside the outline the game draws. Such a point can lie past the edge of
// its cell or tile, since a building belongs to the chunk of its record.
export const TILE = 16000, CELL = 500, SIDE = TILE / CELL;
export const tileOf = (tx, tz) => Math.floor(tx / SIDE) + '_' + Math.floor(tz / SIDE);
export const cellOf = (tx, tz) => (tz - Math.floor(tz / SIDE) * SIDE) * SIDE + (tx - Math.floor(tx / SIDE) * SIDE);

/** Points of one chunk in world metres: [[x, z, number], ...]. */
export function decodeCell(json, tx, tz) {
  const a = json[cellOf(tx, tz)] || [], x0 = Math.floor(tx / SIDE) * TILE, z0 = Math.floor(tz / SIDE) * TILE, out = [];
  for (let i = 0; i < a.length; i += 3) out.push([x0 + a[i], z0 + a[i + 1], a[i + 2]]);
  return out;
}

/** Files from rows { tx, tz, x, z, num }: Map tile -> object, everything in a fixed order. */
export function encodeTiles(rows) {
  const tiles = new Map(), sorted = [...rows].sort((a, b) => a.tz - b.tz || a.tx - b.tx || a.z - b.z || a.x - b.x || a.num - b.num);
  for (const { tx, tz, x, z, num } of sorted) {
    const id = tileOf(tx, tz), cell = cellOf(tx, tz), t = tiles.get(id) || tiles.set(id, {}).get(id);
    (t[cell] ||= []).push(x - Math.floor(tx / SIDE) * TILE, z - Math.floor(tz / SIDE) * TILE, num);
  }
  return new Map([...tiles].sort(([a], [b]) => a < b ? -1 : 1));
}
