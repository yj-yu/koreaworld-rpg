// A tall weeping willow whose crown falls in curtains nearly to the ground, as at Hagosari (addWillowTree of the kit has a
// round crown with a few short strands): a forked trunk, flat domes, and many ragged strips of twigs hanging from them.
import { range } from './parts-site.mjs';

const { cos, sin, PI } = Math;
/** Willow of height h and crown radius r at x, z on the ground y. */
export function willow(k, x, z, y, h, r, { hex = '#8b9552', dark = '#727d42', bark = '#5b4a3b', curtains = 84 } = {}) {
  const f = k.at(x, z, 0, y); f.cyl(0, 0, -1.5, h * .42, r * .085, r * .06, 7, bark);
  range(6, i => { const a = i / 6 * 2 * PI + .3, q = r * (.35 + .2 * (i % 2)); f.beam([0, h * .36, 0], [cos(a) * q, h * (.74 + .08 * (i % 3)), sin(a) * q], r * .045, r * .05, bark, { ends: '' }); });
  const lobes = [[0, .93, 0, .5], ...Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 2 * PI + .3, q = .5 + .1 * (i % 2); return [cos(a) * q, .76 + .07 * (i % 3), sin(a) * q, .4]; })];
  for (const [u, t, v, s] of lobes) { // a shallow cap of eight faces for each lobe, darker below
    const c = [u * r, h * t, v * r], R = r * s, P = i => { const a = i % 8 / 8 * 2 * PI, w = 1 + .14 * sin(i % 8 * 2.4 + u * 9); return [c[0] + cos(a) * R * w, c[1] - h * .07, c[2] + sin(a) * R * w]; };
    range(8, i => { const T = f.v(hex, .12), lo = T.map(q => q * .8); f.poly([P(i + 1), P(i), [c[0], c[1] + h * .055, c[2]]], [lo, lo, T]); f.poly([P(i), P(i + 1), [c[0], c[1] - h * .03, c[2]]], f.v(dark, .1)); });
  }
  range(curtains, i => { // seen from both sides
    const [u, t, v, s] = lobes[1 + i % 6], a = Math.atan2(v, u) + (f.rng() - .5) * 3.4, g = .55 + .42 * f.rng(), w = r * (.05 + .05 * f.rng()), top = h * (t - .03 - .06 * g), low = h * (.1 + .4 * f.rng() ** 1.3), out = 1.02 + .08 * f.rng();
    const c = [u * r + cos(a) * r * s * g, v * r + sin(a) * r * s * g], n = [-sin(a) * w, cos(a) * w], at = (e, y, m = 1) => [c[0] * m + n[0] * e, y, c[1] * m + n[1] * e];
    const A = at(-1, top), B = at(1, top), M = at(.8, (top + low) / 2, out), N = at(-.9, (top + low) / 2 - h * .04, out), E = at(f.rng() - .5, low, out), q = f.v(i % 3 ? hex : dark, .14), lo = q.map(p => p * .75);
    f.poly([B, A, N, E, M], [q, q, q, lo, q]); f.poly([M, E, N, A, B], q.map(p => p * .7));
  });
}
