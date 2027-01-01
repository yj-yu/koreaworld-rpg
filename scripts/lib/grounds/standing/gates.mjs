// The gates of the map: set into the walls and fences of the game where one runs there, else across the way they are a point of.
// ESTIMATED: the form, the width, and whether one is open. One that the map calls private or closed is shut, but never on a road or long trail of the game.
import { NOTE, leafOf } from '../../../../public/grounds/standing/format.js';
import { crossed, lie, placer, postFree } from './across.mjs';

const SHUT = new Set(['private', 'no', 'permit', 'restricted', 'military', 'emergency']);
const THROUGH = new Set(['block', 'brick', 'stone', 'basalt', 'concrete', 'picket', 'low', 'mesh', 'chain', 'wire', 'wood']); // walls with gates
const NEAR = 1;      // metres to a wall that a gate belongs to
const OPENING = 5.5; // metres to the ends of a wall on both sides
const PIER = .5;     // metres that the piers at an opening take
const WIDEST = 9;
const TRAIL = 4;

const heightOf = ({ height }) => {
  const v = Number(height);
  return v >= .8 && v <= 4 ? v : null;
};

/** The opening of a wall that a place lies in: { x, z, yaw, wide, high } or null */
export function openingAt(x, z, walls) {
  const ends = [];
  for (const q of walls) {
    if (q.free[0]) ends.push([q.ax, q.az, q.piece]);
    if (q.free[1]) ends.push([q.bx, q.bz, q.piece]);
  }
  let best = null;
  for (const [i, a] of ends.entries()) {
    for (const b of ends.slice(i + 1)) {
      const wide = Math.hypot(a[0] - b[0], a[1] - b[1]);
      const cost = Math.hypot(a[0] - x, a[1] - z) + Math.hypot(b[0] - x, b[1] - z);
      // the place lies between the two ends
      if (wide < 1.4 || wide > WIDEST || cost > wide + 1.5 || (best && cost >= best.cost)) continue;
      best = { cost, x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, yaw: Math.atan2(a[1] - b[1], b[0] - a[0]), wide: wide - PIER, high: Math.max(a[2].high, b[2].high) };
    }
  }
  return best;
}

/** The place on an unbroken wall: { x, z, yaw, wide, high, deep } or null where the straight part is too short */
function onWall(x, z, q, wide) {
  const l = Math.hypot(q.bx - q.ax, q.bz - q.az);
  const [ux, uz] = [(q.bx - q.ax) / l, (q.bz - q.az) / l];
  const w = Math.min(wide, l - .3);
  if (w < .9) return null;
  const t = Math.max(w / 2 + .1, Math.min(l - w / 2 - .1, (x - q.ax) * ux + (z - q.az) * uz));
  return { x: q.ax + ux * t, z: q.az + uz * t, yaw: Math.atan2(-uz, ux), wide: w, high: q.piece.high, deep: q.piece.wide };
}

/** Room for the leaves of an open gate, which stand along the way behind the posts: the yaw it is turned to, or null */
function swings(at, long) {
  for (const turn of [0, Math.PI]) {
    const place = placer(at.x, at.z, at.yaw + turn);
    const edge = at.wide / 2 + .12;
    if ([-edge, edge].every(u => [.5, 1].every(k => postFree(...place(u, long * k))))) return at.yaw + turn;
  }
  return null;
}

export function gate({ x, z, tags, way, cover, seed }, { room, trails }) {
  const taken = room.taken(x, z);
  if (taken) return { why: taken };
  const walls = room.walls.near(x, z, OPENING);
  const wide = way?.on ? way.wide + (way.walk ? -.2 : .4) : 3;
  const narrow = way?.on && way.walk;
  const told = heightOf(tags);
  const base = { look: Math.floor(seed(9) * 16) };
  let at = openingAt(x, z, walls);
  if (!at && walls[0]?.d < NEAR) {
    if (!THROUGH.has(walls[0].piece.name)) return { why: 'in a wall without gates' };
    const place = onWall(x, z, walls[0], wide);
    if (!place) return { why: 'no room in the wall' };
    if (room.clash(place.x, place.z, place.wide / 2 - .3)) return { why: 'beside another' };
    return { ...base, ...place, high: Math.max(told ?? 0, place.high + .1), kind: place.wide < 2 ? 'wicket' : 'leaves', notes: NOTE.wall + NOTE.size };
  }
  if (!at) {
    if (!way || way.d > 1.5) return { why: 'no way through it' };
    at = lie(x + way.x, z + way.z, way, wide, WIDEST);
    if (!at) return { why: 'the road is too wide' };
  }
  if (at.wide < .8) return { why: 'no room in the wall' };
  if (room.clash(at.x, at.z, at.wide / 2 - .3)) return { why: 'beside another' };
  const place = placer(at.x, at.z, at.yaw);
  const edge = at.wide / 2 + .1;
  if (![-edge, edge].every(u => postFree(...place(u)))) return { why: 'no room for its posts' };
  // neither a road nor a trail of the game may be shut
  const shut = SHUT.has(tags.access) && !crossed(at) && !trails(at.x, at.z, TRAIL + at.wide / 2);
  const draw = seed(1);
  let kind;
  if (narrow || at.wide < 2) kind = 'wicket';
  else if (way?.kind === 'track' || (cover === 1 && draw < .7)) kind = draw < .35 ? 'chain' : 'bar';
  else kind = at.high || draw < .55 ? 'leaves' : draw < .8 ? 'slide' : 'bar';
  let { yaw } = at;
  if (kind === 'slide') {
    // it runs aside before the wall, to the side where there is room
    const side = [0, Math.PI].find(turn => [.6, 1, 1.5].every(k => postFree(...placer(at.x, at.z, yaw + turn)(k * at.wide, .25))));
    if (side === undefined) kind = 'leaves';
    else yaw += side;
  }
  if ((kind === 'leaves' || kind === 'wicket' || kind === 'bar') && !shut) {
    const turned = swings({ ...at, yaw }, leafOf(kind, at.wide));
    if (turned === null) return { why: 'no room for its leaves' };
    yaw = turned;
  }
  const high = told ?? (at.high ? at.high + .1 : kind === 'chain' ? .8 : kind === 'bar' ? 1 : narrow ? 1.5 : 1.8);
  return { ...base, x: at.x, z: at.z, yaw, wide: at.wide, high, deep: .1, kind, notes: (shut ? 0 : NOTE.open) + NOTE.size };
}
