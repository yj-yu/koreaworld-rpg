// Masonry of the royal shrine: flower walls with tile caps that step down a slope, and the stone and brick bays of the gatehouses.
import { bar, quad } from './parts-doors.mjs';

const { hypot, atan2, max, min, round, floor } = Math;
const BRICK = '#a9805a', MORTAR = '#d8ccb2', EARTH = '#c3a57a', TILE = '#3c4147', FIELD = ['#9c8a72', '#86796a', '#a99a84'];

// Tile motifs set in the plaster: a longevity character reduced to bars, a square meander, a blossom.
const MOTIF = {
  long(k, x, y, s, z) { quad(k, x - s, x + s, y - s, y + s, z, '#cdb98f'); for (const [a, b, c, d] of [[-.7, .7, .7, .7], [-.7, .25, .7, .25], [-.7, -.25, .7, -.25], [-.7, -.7, .7, -.7], [0, .7, 0, -.7], [-.7, .25, -.7, -.25], [.7, .7, .7, .25]]) bar(k, x + a * s, y + b * s, x + c * s, y + d * s, s * .16, z + .012, '#5d4636'); },
  meander(k, x, y, s, z) { for (const [a, b, c, d] of [[-.85, -.8, .85, -.8], [.8, -.8, .8, .8], [.8, .8, -.8, .8], [-.8, .8, -.8, -.4], [-.8, -.4, .4, -.4], [.4, -.4, .4, .4], [.4, .4, -.4, .4], [-.4, .4, -.4, 0]]) bar(k, x + a * s, y + b * s, x + c * s, y + d * s, s * .16, z + .006, '#6b4a38'); },
  blossom(k, x, y, s, z) { for (let i = 0; i < 6; i++) { const t = i / 6 * 2 * Math.PI, X = x + Math.sin(t) * s * .55, Y = y + Math.cos(t) * s * .55, r = s * .3; k.poly([[X - r, Y, z + .01], [X, Y - r, z + .01], [X + r, Y, z + .01], [X, Y + r, z + .01]], i % 2 ? '#a5583f' : '#7c6a58'); } },
};

/** Wall through points [x, z] on the ground G, stepped every seg metres. motifs: names in turn, one a segment, outside and inside. */
export function flowerWall(k, pts, G, { h = 1.75, t = .46, seg = 3.2, deep = 2, motifs = ['long', 'blossom', 'meander'] } = {}) {
  let m = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, q] = [pts[i], pts[i + 1]], L = hypot(q[0] - p[0], q[1] - p[1]), n = max(1, round(L / seg)), f = k.at(p[0], p[1], atan2(-(q[1] - p[1]), q[0] - p[0]));
    for (let j = 0; j < n; j++) {
      const a = L * j / n, c = L * (j + 1) / n, at = u => G(p[0] + (q[0] - p[0]) * u / L, p[1] + (q[1] - p[1]) * u / L), hi = max(at(a), at(c)), lo = min(at(a), at(c)), y = hi + h, s = hi + .5, u = (a + c) / 2, name = motifs[m++ % motifs.length];
      for (const g of [f, f.at(a + c, 0, Math.PI)]) {
        quad(g, a, c, lo - deep, s, t / 2, '#7d725f'); quad(g, a, c, s, y - .3, t / 2, k.v(EARTH, .05));
        for (let r = 0; r < 3; r++) { const e = a + (c - a) * r / 3, r0 = () => k.rng() * .09; g.poly([[e + .04, s - .42 + r0(), t / 2 + .02], [e + (c - a) / 3 - .04, s - .42 + r0(), t / 2 + .02], [e + (c - a) / 3 - .04 - r0(), s - .04 - r0(), t / 2 + .02], [e + .04 + r0(), s - .04 - r0(), t / 2 + .02]], k.v(FIELD[floor(k.rng() * 3)], .1)); }
        quad(g, a, c, s + .05, s + .13, t / 2 + .015, BRICK);
        MOTIF[name](g, u, (s + y - .28) / 2, .24, t / 2 + .012);
        g.poly([[a - .04, y - .34, t / 2 + .24], [c + .04, y - .34, t / 2 + .24], [c + .04, y, 0], [a - .04, y, 0]], k.v('#50565c', .1)); quad(g, a - .04, c + .04, y - .43, y - .33, t / 2 + .23, '#2f3337');
      }
      f.beam([a - .05, y + .03, 0], [c + .05, y + .03, 0], .17, .15, TILE, { ends: 'both', under: false });
    }
  }
}
// Bay of a gatehouse: field stones in ochre mortar below, brick courses with wide joints above, maybe a small barred window.
export const masonry = ({ window: hole = false, share = .52, plain = false } = {}) => (k, w, y0, y1) => {
  const x = w / 2, m = y0 + (y1 - y0) * share, n = max(2, round(w / .85));
  quad(k, -x, x, y0, m, 0, '#c0a47c'); quad(k, -x, x, m, y1, 0, MORTAR);
  for (let r = 0; r < (plain ? 0 : 2); r++) for (let i = 0; i < n; i++) { const a = -x + w * (i + .12 + k.rng() * .1) / n, h = (m - y0) / 2, y = y0 + h * r + .06, l = w / n * .74, u = k.rng() * .1; k.poly([[a + .05, y, .02], [a + l - u, y, .02], [a + l, y + h * .55, .02], [a + l * .6, y + h * .84, .02], [a, y + h * .5 + u, .02]], k.v(FIELD[floor(k.rng() * 3)], .1)); }
  for (let v = m + .1; v < y1 - .08; v += .3) quad(k, -x, x, v, v + .16, .015, k.v(BRICK, .06));
  if (hole) { const a = min(.55, x * .6), b = y1 - .75; k.box(-a - .07, a + .07, b - .07, y1 - .16, 0, .05, '#5b4636', { skip: 'n' }); quad(k, -a, a, b, y1 - .23, .06, '#201b17'); for (let i = 1; i < 5; i++) quad(k, -a + 2 * a * i / 5 - .02, -a + 2 * a * i / 5 + .02, b, y1 - .23, .07, '#7a6350'); }
};
