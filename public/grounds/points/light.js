// The light of the mapped lamps on the ground: rows for the light map of the streets (../../app-ext/street-glow.js, areaFronts), without a light or draw call of their own.
// ESTIMATED: their strength, about that of the lamps of a lane.
const KEY = 'grounds-points';
const REACH = 170;     // metres from the player over which the map takes such rows
const HANG = 2.4;      // the map hangs the light of a row at this many metres for a reach of 1
const FOOT = 2.9;      // and takes the ground this far below the height in the row
const SHARE = 1.15;

/** [x, z, y, name, half width, nx, nz, floor, share, reach, keeps its own hours, warm]: a light over its own foot */
export const rowOf = (x, y, z, high) => [x, z, y + FOOT, '', 0, 0, 0, 1, high > 5 ? SHARE * 1.2 : SHARE, high / HANG, true, true];

let shown = '';
let lights = null;

/** lamps: sites near the player; those that are built have a row. street: what holds the lights of the game */
export function shine(lamps, x, z, street = globalThis.__game?.streetlights) {
  if (!street) return;
  const near = lamps.filter(s => s.row && Math.hypot(s.x - x, s.z - z) < REACH);
  const now = near.map(s => s.k).sort().join(';');
  if (now === shown && street === lights) return;
  shown = now;
  lights = street;
  if (near.length) (street.areaFronts ||= new Map()).set(KEY, near.map(s => s.row));
  else street.areaFronts?.delete(KEY);
}

export function dark() {
  lights?.areaFronts?.delete(KEY);
  shown = '';
  lights = null;
}

/** A lamp or lit utility pole that the game has placed within r metres */
export function litBy(x, z, r, street = globalThis.__game?.streetlights) {
  const near = (a, b) => Math.hypot(a - x, b - z) < r;
  return (street?.lamps || []).some(p => near(p.x, p.z)) || (street?.lowLamps || []).some(list => (list || []).some(p => near(p.hx, p.hz)));
}
