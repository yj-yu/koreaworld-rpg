// How the crews of the grounds put somebody at a thing: one list of plans for each thing of a store, seats at the height of the bench, a place to stand.
import { drawsOf, footing } from '../../ground.js';
import { person } from '../../tasks.js';

export const LAID = .07; // metres by which paved or poured ground lies over that of the game (LIFT of public/grounds/drape.js)

/** Plans of a thing, made once: they stay the same objects while the thing is kept */
export function once(make) {
  const known = new WeakMap();
  return thing => {
    if (!known.has(thing)) known.set(thing, make(thing));
    return known.get(thing);
  };
}

/** A plan at a thing of a store. share(clock, sun): of such things with somebody now, place(put, env, clock, { seed, daily }) */
export const planAt = (thing, key, r, share, place) => ({
  key: `${key}:${thing.k}`, x: thing.x, z: thing.z, r,
  state: (clock, sun) => !thing.absent && drawsOf(thing.x, thing.z, clock.day).daily(1) < share(clock, sun),
  place: (put, env, clock) => place(put, env, clock, drawsOf(thing.x, thing.z, clock.day)),
});

/** Somebody whose seat, or whose grip on a bar, is at the height `top`: need is where the pose has it at full size */
export function seated(role, [x, z], top, need, yaw, seed, more) {
  const a = person(role, { x, y: 0, z }, yaw, seed, more);
  a.y = top - need * a.size;
  return a;
}

/** Somebody on their feet at a free and level place, or null. lift: of the paving there */
export function standing(env, role, at, yaw, seed, { lift = 0, r = .3, uneven, ...more } = {}) {
  const foot = footing(env, at, { r, ...(uneven && { uneven }) });
  return foot && person(role, { ...foot, y: foot.y + lift }, yaw, seed, more);
}

/** One of a list [[name, share] ...]. draw: 0 to 1 */
export function pick(list, draw) {
  let left = draw * list.reduce((s, [, w]) => s + w, 0);
  for (const [name, w] of list) if ((left -= w) < 0) return name;
  return list[0][0];
}

/** Whether [u, v] lies in an outline [[u, v] ...], margin metres from its edge at least */
export function within(P, u, v, margin = 0) {
  let inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [[a, b], [c, d]] = [P[j], P[i]];
    if ((b > v) !== (d > v) && u < (a - c) * (v - d) / (b - d) + c) inside = !inside;
    const [dx, dz] = [c - a, d - b];
    const t = Math.max(0, Math.min(1, ((u - a) * dx + (v - b) * dz) / (dx * dx + dz * dz || 1)));
    if (margin && Math.hypot(a + dx * t - u, b + dz * t - v) < margin) return false;
  }
  return inside;
}

