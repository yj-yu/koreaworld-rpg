// The stele of Manan Bridge: a slab with a carved roof stone on the back of a turtle, and the lattice railing round it.
import { range } from '../works/parts-site.mjs';

const { cos, sin, PI } = Math;

/** Turtle facing +z, l long: a base block, an egg-shaped shell with plates, head on a raised neck, four feet. Returns the height of its back. */
export function turtle(k, l, { hex = '#a08f76', shade = '#8a7a63' } = {}) {
  const w = l * .72, h = l * .42, R = [[0, 1.04], [.35, 1.05], [.7, .86], [1, .52]];
  k.box(-w * .56, w * .56, -1.2, .1, -l * .56, l * .56, shade, { amt: .04 });
  const P = (j, i) => { const t = i / 12 * 2 * PI; return [w / 2 * R[j][1] * sin(t), .1 + h * R[j][0], l * .46 * R[j][1] * cos(t)]; };
  for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) k.poly([P(j, i), P(j, i + 1), P(j + 1, i + 1), P(j + 1, i)], k.v(j % 2 ? hex : shade, .12));
  k.poly(range(12, i => P(3, i)), hex);
  const n = l * .13, H = [[.4, .28, 1], [.56, .4, .95], [.7, .5, 1.15], [.82, .44, .75]].map(([z, y, s]) => range(8, i => { const t = (i + .5) / 8 * 2 * PI; return [n * s * cos(t), .1 + l * y * .8 + n * s * .85 * sin(t), l * z]; }));
  for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) { const q = (i + 1) % 8; k.poly([H[j][i], H[j][q], H[j + 1][q], H[j + 1][i]], k.v(hex, .1)); }
  k.poly(H[3], shade);
  for (const s of [-1, 1]) {
    k.box(s * n * .7 - .035, s * n * .7 + .035, .1 + l * .45, .1 + l * .49, l * .69, l * .76, '#5c5142', { skip: '' });
    for (const z of [-.33, .3]) k.box(s * w * .5 - .16, s * w * .5 + .16, .05, .1 + h * .42, l * z - .2, l * z + .2, hex);
  }
  return .1 + h;
}

/** Slab with red strokes on its front in the place of three characters, under a stone cut like a tiled hip roof. */
export function slab(k, y, { w = .98, d = .34, h = 2.15, hex = '#b2a58e', roof = '#8f8068', ink = '#a03a26' } = {}) {
  k.box(-w / 2, w / 2, y - .1, y + h, -d / 2, d / 2, hex, { amt: .03, low: .92 });
  const stroke = (u, v, a, b) => k.box(u - a / 2, u + a / 2, v - b / 2, v + b / 2, d / 2, d / 2 + .012, ink, { skip: 'nb' });
  range(3, i => y + h * (.8 - .3 * i)).forEach((v, i) => {
    for (const q of [.15, .02, -.13]) stroke(0, v + q, .36 - .06 * ((i + (q > 0)) % 2), .035);
    for (const q of [-.12, .1]) stroke(q, v + .02 * i, .035, .34 - .08 * (i % 2)); stroke(0, v - .2, .42, .03);
  });
  const e = y + h, E = [w / 2 + .3, d / 2 + .32], T = [w / 2 - .06, .07];
  const ring = (a, b, v, lift) => [[-a, v + lift, b], [0, v, b], [a, v + lift, b], [a, v, 0], [a, v + lift, -b], [0, v, -b], [-a, v + lift, -b], [-a, v, 0]];
  const S = [ring(w / 2 + .02, d / 2 + .02, e, 0), ring(E[0], E[1], e + .1, .1), ring(E[0] - .02, E[1] - .02, e + .19, .12), ring((E[0] + T[0]) / 2, (E[1] + T[1]) / 2, e + .31, .03), ring(T[0], T[1], e + .52, .04)];
  for (let j = 0; j + 1 < S.length; j++) for (let i = 0; i < 8; i++) { const q = (i + 1) % 8; k.poly([S[j][i], S[j][q], S[j + 1][q], S[j + 1][i]], k.v(roof, .1).map(v => v * (j ? 1 : .6))); }
  k.beam([-T[0] - .08, e + .58, 0], [T[0] + .08, e + .58, 0], .2, .16, roof, { ends: 'both' });
}

/** Square railing with a key pattern between its posts, half size a. */
export function lattice(k, a, y, { h = 1.05, hex = '#9a9cab', posts = 3 } = {}) {
  for (const q of range(4, i => i * PI / 2)) {
    const f = k.at(0, 0, q), n = posts, p = 2 * a / n, bar = (x0, x1, v0, v1) => f.box(x0, x1, y + v0, y + v1, a - .02, a + .02, hex, { skip: '', amt: .03 });
    for (let i = 0; i < n; i++) {
      const x = -a + i * p, c = x + p / 2; f.box(x - .04, x + .04, y - .5, y + h + .06, a - .04, a + .04, hex);
      for (const v of [.12, h - .04]) bar(x, x + p, v, v + .04);
      bar(c - p * .24, c + p * .24, h * .36, h * .36 + .035); bar(c - p * .24, c + p * .24, h * .7, h * .7 + .035);
      for (const s of [-1, 1]) { bar(c + s * p * .24 - .018, c + s * p * .24 + .018, h * .36, h * .73); bar(c + s * p * .1 - .018, c + s * p * .1 + .018, s > 0 ? .12 : h * .7, s > 0 ? h * .36 : h); bar(Math.min(c + s * p * .24, c + s * p * .5), Math.max(c + s * p * .24, c + s * p * .5), h * .53, h * .53 + .035); }
    }
  }
}
