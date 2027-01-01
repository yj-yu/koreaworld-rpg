// Round bodies and what is fixed to them: walls and roofs turned from a profile, handrails, ladders with a cage.
import { strip } from '../barriers/lay.js';

const TURN = Math.PI * 2;
const UP = [0, 1, 0];

/** Sides of a cylinder of radius r that looks round from where it is seen */
export const sidesOf = r => Math.max(10, Math.min(24, Math.round(8 + r)));

const at = (r, y, t) => [r * Math.cos(t), y, r * Math.sin(t)];

/** A body turned round the middle from its profile [[radius, height] ...], from the foot outwards and up. smooth: round edges between its rings too */
export function lathe(S, profile, sides, colour, { smooth = false, x = 0, z = 0 } = {}) {
  const paint = typeof colour === 'function' ? colour : () => colour;
  const slope = profile.slice(1).map(([r, y], i) => {
    const [dr, dy] = [r - profile[i][0], y - profile[i][1]];
    const l = Math.hypot(dr, dy) || 1;
    return [dy / l, -dr / l];
  });
  const normal = (i, k) => {
    const [a, b] = smooth ? [slope[Math.max(0, k - 1)], slope[Math.min(slope.length - 1, k)]] : [slope[i], slope[i]];
    const [r, y] = [a[0] + b[0], a[1] + b[1]];
    const l = Math.hypot(r, y) || 1;
    return t => at(r / l, y / l, t);
  };
  for (let i = 0; i < slope.length; i++) {
    const [[r0, y0], [r1, y1]] = [profile[i], profile[i + 1]];
    const [low, high] = [normal(i, i), normal(i, i + 1)];
    for (let j = 0; j < sides; j++) {
      const [a, b] = [j / sides * TURN, (j + 1) / sides * TURN];
      const put = (r, y, t) => {
        const p = at(r, y, t);
        return [p[0] + x, p[1], p[2] + z];
      };
      const c = paint(i, j);
      if (r0 > .001) S.tri(put(r0, y0, b), put(r0, y0, a), put(r1, y1, a), c, [low(b), low(a), high(a)]);
      if (r1 > .001) S.tri(put(r0, y0, b), put(r1, y1, a), put(r1, y1, b), c, [low(b), high(a), high(b)]);
    }
  }
}

/** A handrail along points [x, y, z] that stand on something: top and middle rail and posts. 8 + 4 triangles for each stretch */
export function handrail(S, points, colour, { high = 1.1, closed = false, half = .022 } = {}) {
  const all = closed ? [...points, points[0]] : points;
  for (let i = 1; i < all.length; i++) {
    const [a, b] = [all[i - 1], all[i]];
    for (const h of [high, high / 2]) strip(S, [a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], half, UP, colour);
    post(S, a, high, colour, half);
  }
  if (!closed) post(S, all.at(-1), high, colour, half);
}
const post = (S, [x, y, z], high, colour, half) => strip(S, [x, y, z], [x, y + high, z], half, [Math.SQRT1_2, 0, Math.SQRT1_2], colour);

export const ring = (r, y, sides) => Array.from({ length: sides }, (_, i) => at(r, y, i / sides * TURN));

/** A ladder on the side +z of a body, z metres from the middle, with the hoops of a cage from 2.5 m up (산업안전보건기준에 관한 규칙, article 24: from 2.5 m on ladders over 7 m) */
export function ladder(S, z, from, to, colour, x = 0) {
  for (const e of [-.2, .2]) strip(S, [x + e, from, z], [x + e, to + .9, z], .025, [1, 0, 0], colour);
  const n = Math.min(26, Math.floor((to - from) / .45));
  for (let i = 1; i <= n; i++) {
    const y = from + (to - from) * i / (n + 1);
    strip(S, [x - .2, y, z], [x + .2, y, z], .014, UP, colour);
  }
  if (to - from <= 7) return;
  const hoops = Math.min(9, Math.floor((to - from - 2.5) / 1.5));
  for (let i = 0; i <= hoops; i++) {
    const y = from + 2.5 + (to - from - 2.5) * i / hoops;
    const P = [[-.35, 0], [-.35, .5], [.35, .5], [.35, 0]].map(([u, v]) => [x + u, y, z + v]);
    for (let k = 1; k < 4; k++) strip(S, P[k - 1], P[k], .025, UP, colour);
  }
}
