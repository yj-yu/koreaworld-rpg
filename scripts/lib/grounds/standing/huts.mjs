// Public toilets and the places where waste is sorted, set where the game has room for them. MEASURED: place, and the outline of some. ESTIMATED: size and form elsewhere.
import { NOTE } from '../../../../public/grounds/standing/format.js';
import { onBuilding } from '../clear.mjs';
import { facing } from './across.mjs';
import { smallestRect } from '../shapes.mjs';

const SIZES = [[4.6, 3.4], [6.4, 4.2], [8.4, 5]]; // metres, for toilets mapped as points
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Towards the way beside a place, else to a side of its own */
const front = (way, x, z, [a, b], seed) => {
  const [dx, dz] = way ? [x + way.x - a, z + way.z - b] : [0, 0];
  return Math.hypot(dx, dz) > .3 ? facing(dx, dz) : way ? facing(-way.uz, way.ux) : seed(8) * 2 * Math.PI;
};

/** Of the four sides of a mapped rectangle the one that looks to the way */
function side(box, yaw) {
  let best = null;
  for (let q = 0; q < 4; q++) {
    const t = box.yaw + q * Math.PI / 2;
    const off = Math.abs(Math.atan2(Math.sin(t - yaw), Math.cos(t - yaw)));
    if (!best || off < best.off - 1e-9) best = { off, yaw: t, wide: q % 2 ? box.wide : box.long, deep: q % 2 ? box.long : box.wide };
  }
  return best;
}

/** Stands a hut of a size near its mapped place */
function stand(item, room, [wide, deep], reach) {
  const { x, z, way, seed } = item;
  const at = room.settle(x, z, Math.hypot(wide, deep) / 2 + .2, reach);
  return at && { x: at[0], z: at[1], yaw: front(way, x, z, at, seed), wide, deep };
}

export function toilet(item, { room }) {
  const { x, z, points, tags, cover, seed } = item;
  const taken = room.taken(x, z);
  if (taken) return { why: taken };
  if (tags.access === 'private' || tags.access === 'no') return { why: 'not for the public' };
  if (onBuilding(x, z)) return { why: 'the building stands' };
  const base = { look: Math.floor(seed(9) * 16) };
  const box = points.length > 2 ? smallestRect(points) : null;
  if (box) {
    if (box.long > 16 || box.wide > 11 || box.wide < 1.2) return { why: 'not the outline of a toilet' };
    const s = side(box, front(item.way, x, z, [box.x, box.z], seed));
    const at = room.settle(box.x, box.z, (a, b) => room.freeRect(a, b, s.yaw, s.wide, s.deep), 3);
    if (!at) return { why: 'no room' };
    const small = Math.max(s.wide, s.deep) < 2.6;
    return { ...base, x: at[0], z: at[1], yaw: s.yaw, wide: s.wide, deep: s.deep, high: small ? 2.3 : clamp(Number(tags.height) || 3, 2.6, 4.5), kind: small ? 'cabin' : 'toilet', notes: 0 };
  }
  // on a hill far from houses often a cabin
  const small = cover === 1 && seed(1) < .4;
  const size = small ? [1.2, 1.2] : SIZES[Math.floor(seed(2) * (cover === 1 ? 2 : 3))];
  const at = stand(item, room, size, 10) || (!small && stand(item, room, SIZES[0], 14));
  return at ? { ...base, ...at, high: small ? 2.3 : 3, kind: small ? 'cabin' : 'toilet', notes: NOTE.size } : { why: 'no room' };
}

/** Clothes bins, racks for sorted waste, and roofed places with bays for the larger ones */
export function waste(item, { room }) {
  const { x, z, points, tags, kind: mapped, seed } = item;
  const taken = room.taken(x, z);
  if (taken) return { why: taken };
  if (onBuilding(x, z) && points.length > 2) return { why: 'the building stands' };
  if (tags.access === 'private' && tags.landuse) return { why: 'a works' };
  const base = { look: Math.floor(seed(9) * 16), notes: NOTE.size };
  const box = points.length > 2 ? smallestRect(points) : null;
  if (box && box.long > 24) return { why: 'the outline of a works' };
  let kind = 'bins';
  if (mapped === 'waste_disposal' || tags.recycling_type === 'centre' || box) kind = 'station';
  else if (tags['operator:type'] === 'community' || tags.ref || seed(1) < .4) kind = 'rack';
  const size = { bins: [.9, .7], rack: [2.6, .9], station: [box ? clamp(box.long, 3, 9) : 4.2, box ? clamp(box.wide, 1.6, 3) : 1.8] }[kind];
  const at = stand(item, room, size, kind === 'station' ? 9 : 7);
  if (!at) return { why: 'no room' };
  return { ...base, ...at, kind, high: { bins: 1.6, rack: 1.5, station: 2.4 }[kind] };
}
