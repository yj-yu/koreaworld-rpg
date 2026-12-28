// Shares the instances of the mesh out among the people in sight: an instance shows one person near by or four far ones.
import { FAR } from './shapes.js';

const { ceil, hypot, max, min } = Math;
export const MOST = 26; // instances: 8,736 triangles
export const FINE = 38; // metres to which a figure is drawn in full
export const SEEN = 190;
const LEAVE = 1.15; // a person keeps the fine shape a little beyond the distance it came at

/**
 * list: people with x, z and `fine` from the last time. Answers [{ a, near }], the nearest first
 * most: instances
 */
export function choose(list, px, pz, most = MOST) {
  const seen = list.map(a => ({ a, d: hypot(a.x - px, a.z - pz) })).filter(s => s.d < SEEN).sort((p, q) => p.d - q.d);
  // the far ones get what they need, but never more than a third
  let left = most - min(ceil(most / 3), ceil(seen.length / FAR));
  const near = [];
  const far = [];
  for (const { a, d } of seen) {
    if (left > 0 && d < FINE * (a.fine ? LEAVE : 1)) {
      left--;
      near.push({ a, near: true });
    } else far.push({ a, near: false });
  }
  far.length = min(far.length, max(0, most - near.length) * FAR);
  return [...near, ...far];
}

/** Lines of the table and instances for a choice: { lines: [choice or null], slots: [[first line, people in it], ...] } */
export function fill(chosen) {
  const near = chosen.filter(c => c.near);
  const far = chosen.filter(c => !c.near);
  const lines = [...near];
  const slots = near.map((_, i) => [i, 1]);
  for (let i = 0; i < far.length; i += FAR) {
    slots.push([lines.length, FAR]);
    for (let k = 0; k < FAR; k++) lines.push(far[i + k] || null);
  }
  return { lines, slots };
}
