// Carved keystones: dragon heads that look out of the face or hang from the vault, and a tiger mask. A head is drawn in its own
// axes (u to the right, v towards its brow, n out of its snout); at(u, v, n) puts it in the frame. All carving is simplified.
import { range } from '../works/parts-site.mjs';

const { cos, sin, PI } = Math;

// Rounded sections [n, v, half width, half height] joined along n.
function body(f, at, S, hex, sides = 8) {
  const c = f.v(hex, .05), P = S.map(([n, v, a, b]) => range(sides, i => { const t = (i + .5) / sides * 2 * PI, s = q => Math.sign(q) * Math.abs(q) ** .7; return at(a * s(cos(t)), v + b * s(sin(t)), n); }));
  for (let j = 0; j + 1 < P.length; j++) for (let i = 0; i < sides; i++) { const q = (i + 1) % sides; f.poly([P[j][i], P[j][q], P[j + 1][q], P[j + 1][i]], c.map(v => v * (sin((i + 1) / sides * 2 * PI) < -.3 ? .6 : .82 + .2 * f.rng()))); }
  f.poly(P.at(-1), c.map(v => v * .9));
}
const knob = (f, at, u, v, n, r, hex) => body(f, (a, b, d) => at(u + a, v + b, n + d), [[-r, 0, r, r], [r * .5, 0, r, r], [r, 0, r * .5, r * .5]], hex, 6);

export const outwards = (x, y, z = 0) => (u, v, n) => [x + u, y + v, z + n];
export const hanging = (x, y, z = 0) => (u, v, n) => [x - v, y - n, z + u]; // snout down, brow towards -x

/** Dragon head of size s: neck block, snout with open jaws, eyes under brows, horns laid back. pearl: a ball in the mouth. */
export function dragon(f, at, s, { hex = '#a39c8d', dark = '#5b564d', pearl = false } = {}) {
  const A = (u, v, n) => at(u * s, v * s, n * s);
  body(f, A, [[-.3, .05, .36, .4], [.3, .08, .38, .42], [.62, .12, .34, .34]], hex);
  body(f, A, [[.5, .16, .3, .22], [.95, .16, .24, .16], [1.18, .24, .22, .15], [1.25, .24, .12, .08]], hex);
  body(f, A, [[.45, -.24, .24, .1], [.95, -.3, .18, .07], [1.05, -.27, .1, .04]], hex);
  body(f, A, [[.4, -.08, .2, .12], [.86, -.1, .14, .07]], dark, 6);
  for (const q of [-1, 1]) {
    knob(f, A, q * .25, .4, .62, .1, hex); knob(f, A, q * .12, .38, 1.16, .06, hex);
    f.beam(A(q * .22, .48, .45), A(q * .3, .62, -.2), .1 * s, .1 * s, hex, { ends: 'both' });
    for (const n of [.75, .95]) f.beam(A(q * .17, .02, n), A(q * .17, -.12, n), .05 * s, .05 * s, '#cfc8b8', { ends: 'both' });
  }
  if (pearl) knob(f, A, 0, -.08, 1, .12, '#c2baa8');
}

/** Tiger face carved on the end of a keystone: broad mask with ears, round eyes, nose and teeth. */
export function tiger(f, at, s, { hex = '#aaa294', dark = '#5d574d' } = {}) {
  const A = (u, v, n) => at(u * s, v * s, n * s);
  body(f, A, [[-.4, 0, .5, .5], [.3, 0, .5, .5], [.45, 0, .4, .4]], hex);
  body(f, A, [[.3, -.16, .3, .2], [.6, -.14, .22, .13]], hex);
  for (const q of [-1, 1]) {
    knob(f, A, q * .4, .46, .18, .13, hex); knob(f, A, q * .19, .14, .46, .1, hex); knob(f, A, q * .19, .14, .55, .045, dark);
    f.beam(A(q * .08, .3, .47), A(q * .32, .27, .43), .05 * s, .06 * s, dark, { ends: 'both' });
    for (const v of [-.06, -.14]) f.beam(A(q * .26, v, .44), A(q * .44, v - .02, .34), .03 * s, .03 * s, dark, { ends: 'both' });
  }
  knob(f, A, 0, -.04, .6, .07, dark); f.beam(A(-.16, -.25, .57), A(.16, -.25, .57), .05 * s, .06 * s, dark, { ends: 'both' });
}
