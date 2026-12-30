// The cut end of a log or pipe, which has another colour than its skin, and heaps of loose stuff.
import { hash, tint } from '../../nature/kit.js';
import { face } from '../town/forms.js';

/** Closes a bar of sculpt() that lies along an axis ('x' or 'z') at one of its ends. to: 1 or -1, the way the end looks */
export function cutEnd(S, x, y, z, axis, to, r, sides, col) {
  const ring = Array.from({ length: sides }, (_, i) => {
    const t = i / sides * 2 * Math.PI; // the corners of the bar
    const across = Math.cos(t) * r;
    return axis === 'z' ? [x - across, y - Math.sin(t) * r, z] : [x, y - Math.sin(t) * r, z + across];
  });
  face(S, ring, col, axis === 'z' ? [0, 0, to] : [to, 0, 0]);
}

/** A heap as it falls from a belt: steep sides, a round top. r: radius of its foot at y, tall: height above y, rough: how uneven the foot is */
export function cone(S, x, y, z, r, tall, col, { seed, sides = 9, rough = .1 }) {
  const rings = [[1, 0], [.62, .56], [.2, .94]].map(([wide, up], k) => Array.from({ length: sides }, (_, i) => {
    const t = (i + k * .5) / sides * 2 * Math.PI;
    const q = r * wide * (1 - rough * hash(seed + i, k, 84));
    return [x + Math.cos(t) * q, y + up * tall, z + Math.sin(t) * q];
  }));
  const next = i => (i + 1) % sides;
  for (let k = 0; k < 2; k++) for (let i = 0; i < sides; i++) {
    const [low, high] = [rings[k], rings[k + 1]];
    const c = tint(col, .96 + .08 * k);
    S.tri(low[i], high[i], low[next(i)], c);
    S.tri(low[next(i)], high[i], high[next(i)], c);
  }
  for (let i = 0; i < sides; i++) S.tri(rings[2][i], [x, y + tall, z], rings[2][next(i)], tint(col, 1.1));
}
