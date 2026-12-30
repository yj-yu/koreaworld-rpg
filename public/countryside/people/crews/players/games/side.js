// At the side of the game: reserves in the colours of their side, friends and parents. They stand between the line and the edge of the ground, look at the game
// and keep off everything that stands there. ESTIMATED: how many.
import { hash } from '../../../../../nature/kit.js';

const { PI, abs, hypot, max } = Math;

/**
 * lines: [length, width] of the lines, edge: [length, width] of the ground within its fence, solids: [[u, v, r] ...], who: roles in turn, count: people
 */
export function aside({ lines: [long, wide], edge: [far, broad], solids, who, count, seed }) {
  const out = [];
  const gap = (broad - wide) / 2;
  if (gap < .75) return out;
  const off = wide / 2 + max(.6, Math.min(gap - .4, 1.5));
  const e = hash(seed, 91) < .5 ? 1 : -1;
  const reach = Math.min(long, far) / 2 - 1;
  for (let i = 0; i < count * 4 && out.length < count; i++) {
    // in two groups beside the middle, as the benches are
    const side = i % 2 ? 1 : -1;
    const u = side * (2.2 + 1.05 * (i >> 1) + .4 * hash(seed, i, 92));
    const v = e * (off + .25 * (hash(seed, i, 93) - .5));
    if (abs(u) > reach || solids.some(([p, q, r]) => hypot(p - u, q - v) < r + .5)) continue;
    out.push({ role: who[(side > 0 ? 0 : 1) % who.length], u, v, yaw: (e > 0 ? PI : 0) + .5 * (hash(seed, i, 94) - .5) });
  }
  return out;
}
