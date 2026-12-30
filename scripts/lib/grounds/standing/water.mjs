// Fountains, drinking water and hydrants. MEASURED: place, and the basin of a fountain that is mapped as an outline. ESTIMATED: a round basin of 2.4 m radius else, as
// scripts/bake-park-amenities.mjs has it for Seoul, and which of them have no basin.
import { packPoints } from '../../../../public/grounds/format.js';
import { NOTE } from '../../../../public/grounds/standing/format.js';
import { onBuilding, onRail, onRoad } from '../clear.mjs';
import { facing } from './across.mjs';
import { area, inside } from '../shapes.mjs';
import { simple } from '../../../bake-grounds-playgrounds.mjs';

const POINT = 2.4;
const LARGEST = 1600; // square metres: more is a pond
const LONGEST = 50;   // metres: more is a watercourse
const JETS = new Set(['splash_pad', 'nozzle', 'jet_water']);

const covered = (x, z) => onBuilding(x, z, .2) || onRoad(x, z, .2) || onRail(x, z, 3);

export function fountain({ x, z, points, tags, seed }, { room }) {
  const taken = room.taken(x, z);
  if (taken) return { why: taken };
  const look = Math.floor(seed(9) * 16);
  if (points.length < 3) {
    const jets = JETS.has(tags.fountain) || seed(1) < .3;
    const at = room.settle(x, z, POINT + .3, 5);
    return at ? { kind: jets ? 'pavement' : 'basin', x: at[0], z: at[1], wide: 2 * POINT, deep: 2 * POINT, high: 2.2, look, notes: NOTE.size } : { why: 'no room' };
  }
  const ring = simple(points, .2);
  const size = Math.abs(area(ring));
  if (size > LARGEST) return { why: 'a pond' };
  if (size < 1) return { why: 'too small' };
  if (area(ring) < 0) ring.reverse();
  const [a, b] = [0, 1].map(k => [Math.min(...ring.map(p => p[k])), Math.max(...ring.map(p => p[k]))]);
  if (Math.max(a[1] - a[0], b[1] - b[0]) > LONGEST) return { why: 'a pond' };
  const [mx, mz] = [(a[0] + a[1]) / 2, (b[0] + b[1]) / 2].map(v => Math.round(v * 10) / 10);
  const edge = ring.flatMap((p, i) => [p, [(p[0] + ring[(i + 1) % ring.length][0]) / 2, (p[1] + ring[(i + 1) % ring.length][1]) / 2]]);
  if (covered(mx, mz) || edge.some(p => covered(...p))) return { why: 'under a building or road' };
  if (room.clash(mx, mz, Math.sqrt(size) / 2) || edge.some(p => room.walls.near(...p, .3).length)) return { why: 'beside another' };
  return {
    kind: JETS.has(tags.fountain) ? 'pavement' : 'basin', x: mx, z: mz, wide: a[1] - a[0], deep: b[1] - b[0], high: Math.min(5, 1 + Math.sqrt(size) * .22),
    look, notes: inside(mx, mz, ring) ? 0 : NOTE.size, outline: packPoints(ring, mx, mz), ring,
  };
}

/** A pedestal in a park, a spring with its trough on a hill */
export function tap({ x, z, way, cover, seed }, { room }) {
  const taken = room.taken(x, z);
  if (taken) return { why: taken };
  if (onBuilding(x, z)) return { why: 'the building stands' };
  const spring = cover === 1;
  const r = spring ? 1.3 : .5;
  const at = room.settle(x, z, r, 5);
  if (!at) return { why: 'no room' };
  const yaw = way ? facing(x + way.x - at[0] || way.uz, z + way.z - at[1] || way.ux) : seed(8) * 6.28;
  return { kind: spring ? 'spring' : 'tap', x: at[0], z: at[1], yaw, wide: spring ? 2 : .5, deep: spring ? 1.3 : .5, high: 1, look: Math.floor(seed(9) * 16), notes: NOTE.size };
}

export function hydrant({ x, z, seed }, { room }) {
  const taken = room.taken(x, z);
  if (taken) return { why: taken };
  if (onBuilding(x, z)) return { why: 'the building stands' };
  const at = room.settle(x, z, .3, 3);
  return at ? { kind: 'hydrant', x: at[0], z: at[1], yaw: seed(8) * 6.28, wide: .4, deep: .4, high: .75, look: 0, notes: 0 } : { why: 'no room' };
}
