// Parts of the upper works that both kinds of navy ship share: deck houses with ports and doors, round tubs, masts, boats on davits.
import { railing, skin } from '../forms.js';

const { PI, cos, sin } = Math;
const GLASS = [.10, .14, .17], DOOR = [.42, .45, .47];

/** House on a deck: x, z its middle, y its foot. ports: height of a row of round ports along the sides, front: a band of bridge windows [low, high], doors: [side, z] */
export function house(S, x, y, z, w, h, d, col, roof, { ports = 0, front = null, doors = [], rail = 0 } = {}) {
  S.box(x, y, z, w, h, d, col, { top: roof });
  for (const s of [-1, 1]) {
    const e = x + s * (w / 2 + .015);
    if (ports) for (let v = z - d / 2 + 1.1; v < z + d / 2 - .7; v += 2.2) if (!doors.some(q => q[0] === s && Math.abs(q[1] - v) < .8)) S.bar([e - s * .02, y + ports, v], [e + s * .02, y + ports, v], .2, .2, 8, GLASS, 1);
  }
  for (const [s, v] of doors) { const e = x + s * (w / 2 + .03), p = [[e, y + .15, v - .38], [e, y + .15, v + .38], [e, y + 1.95, v + .38], [e, y + 1.95, v - .38]]; S.quad(...(s < 0 ? p : p.reverse()), DOOR); }
  if (front) {
    const [a, b] = front, f = z + d / 2 + .02, n = Math.max(3, Math.round(w / .95)), k = w / n;
    for (let i = 0; i < n; i++) { const u = x - w / 2 + i * k; S.quad([u + .09, y + a, f], [u + k - .09, y + a, f], [u + k - .09, y + b, f], [u + .09, y + b, f], GLASS); }
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const e = x + s * (w / 2 + .02), v0 = f - .3 - i * 1.1, v1 = v0 - .9, p = [[e, y + a, v0], [e, y + a, v1], [e, y + b, v1], [e, y + b, v0]]; if (v1 > z - d / 2) S.quad(...(s > 0 ? p : p.reverse()), GLASS); }
  }
  if (rail) { const [a, b, t] = [w / 2 - .05, d / 2 - .05, y + h]; railing(S, [[x - a, t, z - b], [x + a, t, z - b], [x + a, t, z + b], [x - a, t, z + b], [x - a, t, z - b]], col, { gap: rail }); }
}
/** Round tub with a wall and an open top, empty */
export function tub(S, x, y, z, r, col, floor, { high = 1.1, n = 12, foot = 0 } = {}) {
  if (foot) S.bar([x, y - foot, z], [x, y, z], r * .45, r * .6, 8, col);
  S.bar([x, y - .12, z], [x, y, z], r, r, n, col, 2);
  const ring = (q, v) => Array.from({ length: n }, (_, i) => { const a = -i / n * 2 * PI; return [x + q * cos(a), v, z + q * sin(a)]; });
  skin(S, [ring(r, y), ring(r, y + high), ring(r - .06, y + high), ring(r - .06, y)], col, { closed: true, crease: .4 });
  const f = ring(r - .06, y + .02);
  for (let i = 1; i < n - 1; i++) S.tri(f[0], f[i], f[i + 1], floor);
}
/** Mast with a yard, signal lines and a radar bar. legs: spread of the feet of a tripod, 0 for a pole */
export function mast(S, x, y, z, high, col, { legs = 0, yard = 5, dish = 2.4, r = .16 } = {}) {
  S.bar([x, y, z], [x, y + high, z], r, r * .45, 7, col, 1);
  if (legs) for (const s of [-1, 1]) S.bar([x + s * legs, y, z - legs], [x, y + high * .72, z], r * .6, r * .5, 5, col);
  for (const [t, w] of [[.70, yard], [.86, yard * .6]]) S.bar([x - w / 2, y + high * t, z], [x + w / 2, y + high * t, z], .06, .06, 5, col, 2);
  S.box(x, y + high * .78, z + .35, 1.5, .08, 1.5, col, { bottom: true });
  if (dish) { S.box(x, y + high * .78 + .5, z + .5, dish, .55, .12, col, { bottom: true }); S.bar([x, y + high * .78, z + .5], [x, y + high * .78 + .5, z + .5], .1, .1, 6, col); }
}
/** Ship's boat of length l hanging between two davits on side s */
export function boat(S, x, y, z, l, s, col, inside) {
  const w = l * .15, rows = [[-.5, .75, .72], [-.25, .95, .85], [.1, 1, .9], [.36, .7, .8], [.5, .05, .55]].map(([t, k, q]) => [[-w * k, .95, t * l], [-w * k * .8, .95 - q * .6, t * l], [0, .95 - q, t * l], [w * k * .8, .95 - q * .6, t * l], [w * k, .95, t * l]].map(([a, b, c]) => [x + a, y + b, z + c]));
  skin(S, rows, col, { flip: false });
  for (let i = 0; i + 1 < rows.length; i++) S.quad([rows[i][0][0], y + .8, rows[i][0][2]], [rows[i][4][0], y + .8, rows[i][4][2]], [rows[i + 1][4][0], y + .8, rows[i + 1][4][2]], [rows[i + 1][0][0], y + .8, rows[i + 1][0][2]], inside);
  for (const v of [-l * .36, l * .36]) {
    S.bar([x - s * w * 1.7, y - .4, z + v], [x - s * w * 1.5, y + 1.9, z + v], .1, .09, 5, col);
    S.bar([x - s * w * 1.5, y + 1.9, z + v], [x + s * w * .1, y + 2.3, z + v], .09, .07, 5, col, 1);
    S.bar([x, y + 2.25, z + v], [x, y + .9, z + v], .025, .025, 4, col);
  }
}
/** Funnel: rings raked aft by `rake`, open and dark at the top */
export function funnel(S, x, y, z, high, wide, deep, col, { rake = .8, cap = [.10, .10, .11] } = {}) {
  const rows = [0, .84, .85, 1].map(t => Array.from({ length: 14 }, (_, i) => { const a = -i / 14 * 2 * PI; return [x + wide / 2 * cos(a), y + high * t, z - rake * t + deep / 2 * sin(a)]; }));
  skin(S, rows, i => (i > 1 ? cap : col), { closed: true });
  const top = rows.at(-1);
  for (let i = 1; i < 13; i++) S.tri(top[0], top[i], top[i + 1], [.05, .05, .05]);
}
