// Bollards. Where the map has several side by side each of them is one; a single point on a path stands for the row across it.
// Rule: 보행안전시설물의 구조 시설기준 under 교통약자의 이동편의 증진법, as the ministries sum it up: 80 to 100 cm high, 10 to 20 cm thick, about 1.5 m apart.
import { NOTE } from '../../../../public/grounds/standing/format.js';
import { segD } from '../../korea-cells.mjs';
import { facing, placer, postFree, roadAt } from './across.mjs';

const APART = 1.5;
const HIGH = .85;
const SINGLE = 4; // metres to the next mapped one from which they are single ones

const MATERIAL = { plastic: 1, stone: 2, wood: 3, aluminium: 4, steel: 0, metal: 0, concrete: 2 };

/** others(x, z): metres to the nearest other bollard of the map */
export function bollards({ x, z, points, tags, way, seed }, { room, others }) {
  const taken = room.taken(x, z);
  if (taken) return { why: taken };
  const told = Number(tags.height);
  const high = told >= .3 && told <= 1.5 ? told : HIGH;
  // the look says the material: 0 steel, 1 plastic, 2 stone, 3 wood, 4 aluminium, with a shade from 0 to 2
  const look = (MATERIAL[tags.material] ?? (seed(1) < .75 ? 0 : 2)) + 5 * Math.floor(seed(2) * 3);
  const base = { kind: 'bollards', high, deep: .15, look };
  const free = (a, b) => postFree(a, b) && !room.walls.near(a, b, .3).length;
  let row = null;
  if (points.length > 1 && points.length < 3) { // mapped as a line
    const [[ax, az], [bx, bz]] = points;
    row = { x: (ax + bx) / 2, z: (az + bz) / 2, yaw: Math.atan2(az - bz, bx - ax), wide: Math.hypot(bx - ax, bz - az) };
  } else if (way?.on && others(x, z) > SINGLE) row = { x, z, yaw: facing(way.ux, way.uz), wide: Math.max(0, way.wide - .6) };
  else row = { x, z, yaw: 0, wide: 0 };
  if (row.wide > 25) return { why: 'the outline of a place' };
  if (room.clash(row.x, row.z, .1)) return { why: 'beside another' };
  const n = Math.max(1, Math.round(row.wide / APART) + 1);
  const place = placer(row.x, row.z, row.yaw);
  for (let i = 0; i < n; i++) {
    const p = place(n > 1 ? (i / (n - 1) - .5) * row.wide : 0);
    if (!free(...p)) return { why: roadAt(...p) ? 'on a road' : 'no room for it' };
  }
  return { ...base, ...row, notes: way?.on ? NOTE.size : 0 };
}

/** Metres to the nearest other place of a list, at most r */
export function nearest(list, squares, r) {
  for (const p of list) squares.put(p, p[0], p[1], p[0], p[1]);
  return (x, z) => Math.min(r, ...[...squares.near(x, z, r)].map(p => segD(x, z, ...p, ...p)).filter(d => d > .05));
}
