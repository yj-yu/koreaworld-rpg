// How a garden or a zoo is set out on the map of the game. A theme garden that OpenStreetMap names stands there; enclosures stand inside the mapped outline of the
// zoo. ESTIMATED: every other spot. It is the free ground nearest to the middle, off paths, water, car parks and fields, first where no trees have to go.
import { ROLES } from '../../../public/gardens/places.js';
import { HOUSES } from '../../../public/gardens/plants/themes.js';
import { createGround } from '../retreats/ground.mjs';
import { field, mapOf, treeless } from './ground.mjs';

const REACH = 380;
const BESIDE = 45; // metres from a mapped name
const SIZE = Object.fromEntries(ROLES.map(r => [r.id, r.r]));

function set(place, names, roleFor, keep) {
  const map = mapOf(place.name);
  const g = createGround(place.x, place.z, { keep, sizeOf: role => SIZE[role] });
  const fenced = roleFor(names[0]) === 'pen' && map.hasZoo;
  /** A piece as near to (x, z) as it can be. named: the spot is known, so trees have to give way */
  function put(role, x, z, reach, { named = false } = {}) {
    const r = SIZE[role];
    const good = (a, b) => !field(a, b) && (role !== 'pen' || !fenced || map.inZoo(a, b, r)) && map.fits(a, b, r);
    const [open] = named ? [] : g.spread(role, 1, x, z, 0, reach, (a, b) => treeless(a, b, r) && good(a, b));
    return open || [...g.spread(role, 1, x, z, 0, reach, good)][0];
  }
  const front = [put('board', place.x, place.z, 160)];
  if (place.fee && front[0]) front.push(put('booth', front[0].x, front[0].z, 60));
  const placed = {};
  const missing = [];
  const known = [];
  const pieces = front.filter(Boolean);
  // the named ones first, so that nobody else takes their ground
  const spot = new Map();
  for (const name of names) {
    const at = map.named(name);
    const piece = at && put(roleFor(name), ...at, BESIDE, { named: true });
    if (piece) { spot.set(name, piece); known.push(name); }
  }
  for (const name of names) {
    const role = roleFor(name);
    const piece = spot.get(name) || put(role, place.x, place.z, REACH);
    if (!piece) { missing.push(name); continue; }
    pieces.push(piece);
    (placed[role] ||= []).push(name);
  }
  // the woods and parks of the live map are not known here, so every bed, house and enclosure gets a clearing, and an enclosure one for its visitors too
  const glades = pieces.filter(p => p.r > 5).map(({ x, z, r, role }) => ({ x, z, r: r + (role === 'pen' ? 4 : 2), role }));
  return { pieces, placed, missing, known, glades };
}

export const garden = (p, themes, keep) => set(p, themes, name => (HOUSES[name] ? 'glass' : 'bed'), keep);
export const zoo = (p, animals, keep) => set(p, animals, () => 'pen', keep);
