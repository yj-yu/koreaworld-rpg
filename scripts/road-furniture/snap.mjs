// Which points can stand on the streets of the game. The rule is the reach of the renderer that will draw them, so a tile holds
// no point the game would skip:
//   stop      a street within 9 m and a junction within 35 m along it (stop-signs.js facing)
//   bar       a street of class 2 to 5 within 8 m (height-bars.js)
//   entrance  a street of class up to 5 within 25 m (parking-entrances.js)
//   hump      a street of class 2 to 6 within 6 m, off bridges. The point moves onto its line
// Only humps move. Points of a kind closer than APART metres to an earlier one are dropped.
import { facing } from '../../public/props-ext/stop-signs.js';
import { onStreet, HUMP } from '../../public/props-ext/road-furniture-core.js';

export const APART = { stop: 3, bar: 6, entrance: 6, hump: 5 };
const drivable = ways => ways.filter(w => w.c <= 5).map(w => (w.bridge ? { ...w, bridge: 0 } : w)); // roadSegsAround looks at bridges too

// [x, z] where the point stands, or null. waysNear(x, z): [{ pts, c, w, bridge }] around it
export function stand(kind, x, z, waysNear) {
  const ways = waysNear(x, z);
  if (kind === 'stop') return facing(ways, x, z) ? [x, z] : null;
  if (kind === 'bar') return onStreet(drivable(ways), x, z, 8, 2, 5) ? [x, z] : null;
  if (kind === 'entrance') return onStreet(drivable(ways), x, z, 25, 0, 5) ? [x, z] : null;
  const s = onStreet(ways, x, z, HUMP.reach, HUMP.lo, HUMP.hi);
  return s && [s.x, s.z];
}

// points [{ kind, value, x, z, ... }] -> { kept: the same with x, z rounded to 0.1 m, lost: { kind: { street, twin } } }
export function snap(points, waysNear) {
  const kept = [], lost = {}, grid = new Map(), G = 10;
  for (const p of points) {
    const n = lost[p.kind] ||= { street: 0, twin: 0 }, at = stand(p.kind, p.x, p.z, waysNear);
    if (!at) { n.street++; continue; }
    const [x, z] = at.map(v => Math.round(v * 10) / 10), cx = Math.floor(x / G), cz = Math.floor(z / G);
    let twin = false;
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) for (const q of grid.get(p.kind + i + ',' + j) || []) twin ||= Math.hypot(q.x - x, q.z - z) < APART[p.kind];
    if (twin) { n.twin++; continue; }
    const row = { ...p, x, z }, k = p.kind + cx + ',' + cz;
    (grid.get(k) || grid.set(k, []).get(k)).push(row);
    kept.push(row);
  }
  return { kept, lost };
}
