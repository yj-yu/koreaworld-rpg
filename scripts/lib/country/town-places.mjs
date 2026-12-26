// Chooses the free places of one town centre: for every role the best kerb round its anchor that has room.
import { ROLES } from '../../../public/countryside/town/places.js';
import { atJunction, builtUp, isFree, isWet, kerbs, pavement } from './town-ground.mjs';

const RADIUS = Object.fromEntries(ROLES.map(r => [r.id, r.r]));
const GAP = 1.5;   // metres between two places
const TRIES = 60;  // kerbs looked at for a role
const LONELY = 3;  // buildings: fewer round a place and it is no town

const ALONE = new Set(['rental', 'memorial', 'march']); // these stand outside the towns as well

/** Metres a kerb may be from its anchor, and what counts against it beside that distance */
const WISHES = {
  notice: { reach: 110, cost: () => 0 },
  crossing: { reach: 220, cost: k => k.c * 12, only: k => k.c <= 4 && atJunction(k.px, k.pz, k.nx, k.nz, 16) },
  rest: { reach: 180, cost: k => Math.abs(k.c - 3) * 15 },
  square: { reach: 220, cost: k => k.c * 25 },
  clinic: { reach: 130, cost: k => k.c * 5 },
  lot: { reach: 260, cost: k => (k.c < 3 ? 40 : 0) },
  rental: { reach: 220, cost: () => 0 },
  memorial: { reach: 200, cost: k => (k.c < 3 ? 30 : 0) },
  march: { reach: 200, cost: k => (k.c < 3 ? 30 : 0) },
};

/** The place on a kerb. The parasol stands on the pavement, everything else behind it */
function placeOn(k, role) {
  const r = RADIUS[role];
  const off = k.half + (role === 'crossing' ? r + .15 : pavement(k.c) + r + .3);
  return { x: Math.round(k.px + k.nx * off), z: Math.round(k.pz + k.nz * off), yaw: Math.atan2(-k.nx, -k.nz), role };
}

/** The best place of a role round an anchor that keeps clear of the places in `taken`, or null */
export function find(anchor, role, taken) {
  const { reach, cost, only } = WISHES[role];
  const r = RADIUS[role];
  const list = [];
  for (const k of kerbs(anchor.x, anchor.z, reach)) {
    if (only && !(k.d < reach && only(k))) continue;
    if (role === 'crossing' && pavement(k.c) < 1.8) continue;
    list.push({ k, score: k.d + cost(k) });
  }
  list.sort((a, b) => a.score - b.score || a.k.px - b.k.px || a.k.pz - b.k.pz || a.k.nx - b.k.nx);
  let tries = 0;
  for (const { k } of list) {
    const p = placeOn(k, role);
    if (taken.some(q => Math.hypot(q.x - p.x, q.z - p.z) < r + RADIUS[q.role] + GAP)) continue;
    if (++tries > TRIES * (r > 5 ? 3 : 1)) return null;
    if (isWet(p.x, p.z) || !isFree(p.x, p.z, r)) continue;
    if (!ALONE.has(role) && builtUp(p.x, p.z) < LONELY) continue;
    return p;
  }
  return null;
}

/** All places of a town from what anchorsOf() knows about it. The anchored roles go first: they have no other place to go */
export function placesOf(town) {
  const out = [];
  const add = (anchor, role) => {
    const p = anchor && find(anchor, role, out);
    if (p) out.push(p);
  };
  for (const a of town.memorials) add(a, a.march ? 'march' : 'memorial');
  for (const a of town.rentals) add(a, 'rental');
  if (!town.office) return out;
  add(town.office, 'notice');
  add(town.health || town.office, 'clinic');
  add(town.stores[0] || town.office, 'lot');
  add(town.office, 'square');
  add(town.office, 'rest');
  add(town.office, 'crossing');
  add(town.office, 'rest');
  add(town.office, 'crossing');
  return out;
}
