// A mapped waterline from the sand polygon already used for Jeju terrain.
// The polygon is from OpenStreetMap (ODbL), not an invented parallel coast.
// Keep the sea to the right so the existing swimmers, guards and rental
// placement all share the same shore ruler. Selecting the seaward edge is
// an estimate, especially where a beach curves into a rocky cove.
import { BEACHES } from '../../props/beaches-data.js';

const X = 88237.38, Z = 110950, STEP = 15;
const DIRECTIONS = new Set(['north', 'south', 'east', 'west']);

export function mappedShore(id, sea) {
  if (!DIRECTIONS.has(sea)) throw new RangeError('Unknown seaward direction');
  const row = BEACHES.find(b => b[0] === id);
  if (!row?.[4]?.length) throw new RangeError('Missing mapped beach: ' + id);
  const horizontal = sea === 'north' || sea === 'south';
  const axis = horizontal ? 0 : 1, other = horizontal ? 1 : 0;
  const low = sea === 'north' || sea === 'west';
  let chosen, left = 0, right = 0, width = -1;
  // Use one contiguous strand, not the union of separate sand patches.
  // An outlying rock or a tiny second cove must not bridge a gap.
  for (const ring of row[4]) {
    if (ring.length < 6) continue;
    let a = Infinity, b = -Infinity;
    for (let i = axis; i < ring.length; i += 2) {
      a = Math.min(a, ring[i]); b = Math.max(b, ring[i]);
    }
    if (b - a > width) { chosen = ring; left = a; right = b; width = b - a; }
  }
  if (!chosen || width < 70) throw new RangeError('Unusable mapped sand: ' + id);
  const points = [];
  // Sample actual polygon edges in 15 m bands. The seaward intersection
  // follows the OSM beach boundary, without storing another coastal map.
  for (let u = left + 5; u <= right - 5; u += STEP) {
    let edge = low ? Infinity : -Infinity;
    for (let i = 0; i < chosen.length; i += 2) {
      const j = (i + 2) % chosen.length;
      const a = chosen[i + axis], b = chosen[j + axis];
      const c = chosen[i + other], d = chosen[j + other];
      if (a === b) {
        if (Math.abs(u - a) <= STEP / 2) edge = low ? Math.min(edge, c, d) : Math.max(edge, c, d);
      } else if (u >= Math.min(a, b) && u <= Math.max(a, b)) {
        const p = c + (d - c) * (u - a) / (b - a);
        edge = low ? Math.min(edge, p) : Math.max(edge, p);
      }
    }
    if (Number.isFinite(edge)) points.push(horizontal ? [u, edge] : [edge, u]);
  }
  if (points.length < 3) throw new RangeError('Incomplete mapped shore: ' + id);
  // East to west on the north, south to north on the east; sea on right.
  if (sea === 'north' || sea === 'east') points.reverse();
  let length = 0;
  for (let i = 1; i < points.length; i++)
    length += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  const [cx, cz] = row[1];
  return {
    at: [126.978 + cx / X, 37.5665 - cz / Z],
    line: points.map(([x, z]) => [126.978 + (cx + x) / X, 37.5665 - (cz + z) / Z]),
    length,
  };
}
