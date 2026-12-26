// Stone work under the halls: rubble terraces that follow the slope, long dressed courses, natural base stones and steps.
import { C } from '../../gangwon/wonju-hanok.mjs';

const { PI, max, min, round, cos, sin } = Math;
const shade = (c, f) => c.map(v => v * f);

// Field stones on a vertical face: local x 0..L, plane z = 0, facing +z. foot(x) is the ground, stones stop a little below it.
export function rubble(k, L, top, foot, { size = .7, tone = C.stone, joint = C.stoneDark, deep = 5, cap = true } = {}) {
  const low = min(foot(0), foot(L / 2), foot(L)), dark = shade(k.v(joint, 0), .42);
  k.poly([[0, low - deep, -.05], [L, low - deep, -.05], [L, top, -.05], [0, top, -.05]], dark);
  for (let y = top - (cap ? .2 : 0), row = 0; y > low - .2; row++) {
    const h = size * (.42 + .3 * k.rng());
    for (let x = row % 2 ? -size * .5 : 0; x < L - .05;) {
      const w = size * (.75 + .8 * k.rng()), a = max(0, x) + .02, c = min(L, x + w) - .02, j = () => (k.rng() - .5) * size * .2;
      if (c - a > .1 && y > foot((a + c) / 2) - .25) {
        const t = k.v(tone, .22), d = shade(t, .7);
        k.poly([[a, y - h + .02 + j(), .01], [c, y - h + .02 + j(), .01], [c - .02 - size * .1 * k.rng(), y - .015 + j() * .4, .03], [a + .02 + size * .1 * k.rng(), y - .015 + j() * .4, .03]], [d, d, t, t]);
      }
      x += w;
    }
    y -= h;
  }
  if (!cap) return;
  for (let x = 0; x < L - .05;) { const w = min(L - x, .8 + .9 * k.rng()); k.box(x, x + w - .02, top - .2, top + .01, -.55, .07, C.stoneHi, { skip: 'nb', amt: .13, low: .8 }); x += w; }
}
// Dressed long stones in level courses on the same face.
export function courses(k, L, top, n, { h = .3, block = 1.7, tone = C.stoneHi, deep = 4 } = {}) {
  k.poly([[0, top - n * h - deep, -.05], [L, top - n * h - deep, -.05], [L, top, -.05], [0, top, -.05]], shade(k.v(C.stoneDark, 0), .5));
  for (let r = 0; r < n; r++) for (let x = r % 2 ? -block * .45 : 0; x < L - .05;) {
    const w = block * (.8 + .5 * k.rng()), a = max(0, x) + .012, c = min(L, x + w) - .012, y = top - r * h; x += w;
    if (c - a < .08) continue;
    if (r) k.poly([[a, y - h + .012, .02], [c, y - h + .012, .02], [c, y - .012, .02], [a, y - .012, .02]], k.v(tone, .13));
    else k.box(a, c, y - h + .012, y + .01, -.5, .06, tone, { skip: 'nb', amt: .13, low: .85 });
  }
}
// Faces round a rectangle, drawn by face(frame, length, foot) where the ground lies below the top, and the earth on it. The back is plain.
export function terrace(k, { x0, x1, z0, z1, top, G, face = rubble, opt = {}, floor = C.earth, deep = 5, sides = 'senw' }) {
  const run = [['s', x0, z1, 0, x1 - x0, u => G(x0 + u, z1)], ['e', x1, z1, PI / 2, z1 - z0, u => G(x1, z1 - u)], ['n', x1, z0, PI, x1 - x0, u => G(x1 - u, z0)], ['w', x0, z0, -PI / 2, z1 - z0, u => G(x0, z0 + u)]];
  for (const [s, x, z, r, L, foot] of run) if (sides.includes(s)) {
    const hidden = s === 'n' || min(foot(0), foot(L / 2), foot(L)) > top - .15;
    if (hidden) k.at(x, z, r).poly([[0, top - deep, 0], [L, top - deep, 0], [L, top, 0], [0, top, 0]], C.stoneDark);
    else face(k.at(x, z, r), L, top, foot, opt);
  }
  k.poly([[x0 + .3, top, z1 - .3], [x1 - .3, top, z1 - .3], [x1 - .3, top, z0 + .3], [x0 + .3, top, z0 + .3]], floor);
}
export const dressed = (n, o = {}) => (k, L, top) => courses(k, L, top, n, o);

// Steps from y1 at z down to the ground G in front, or to y0. Returns collision slabs. rough: field stones of uneven width.
export function steps(k, { x = 0, z, w, y1, G, y0 = null, rise = .2, tread = .34, rough = true, cheek = false, tone = C.stoneHi }) {
  let n = 1; while (n < 40 && y1 - rise * n > (y0 ?? G(x, z + n * tread)) + .04) n++;
  const end = y1 - rise * n, coll = [];
  for (let i = 0; i < n; i++) {
    const t = y1 - rise * i - (i ? 0 : .01), za = z + i * tread, e = rough ? .16 : 0, a = x - w / 2 - e * k.rng(), c = x + w / 2 + e * k.rng(), m = rough && w > 2 ? 2 : 1;
    for (let j = 0; j < m; j++) { const p = a + (c - a) * (j + (j ? (k.rng() - .5) * .2 : 0)) / m, q = a + (c - a) * (j + 1) / m + (j < m - 1 ? .1 : 0); k.box(p, q, t - rise - (i === n - 1 ? .7 : .03), t - (rough ? k.rng() * .025 : 0), za - .02, za + tread + (rough ? k.rng() * .05 : 0), tone, { skip: 'nb' + (j ? 'w' : '') + (j < m - 1 ? 'e' : ''), amt: .15, low: .7 }); }
    if (i % 2 === 0 && t - rise / 2 > .2) coll.push([x - w / 2, x + w / 2, z, za + tread * 2, t]);
  }
  for (const s of [1, -1]) {
    const X = x + s * (w / 2 + (cheek ? .16 : 0)), Z = z + n * tread;
    if (cheek) k.beam([X, y1 - .05, z - .1], [X, end - .05, Z + .15], .3, .4, C.stone, { ends: 'both' });
    const q = [[X, end - 2, z], [X, end - 2, Z], [X, end, Z], [X, y1 - .1, z]]; k.poly(s > 0 ? [q[1], q[0], q[3], q[2]] : q, k.v(C.stone, .1));
  }
  return coll;
}
// Natural stone under a post: an uneven low boulder.
export function plinth(k, x, z, y, r, h = .2, n = 7) {
  const t = k.v(C.stoneHi, .14), d = shade(t, .7), a0 = k.rng() * 6, R = Array.from({ length: n }, () => r * (.88 + .3 * k.rng())), p = (i, f, Y) => { const a = a0 + i / n * 2 * PI, q = R[i % n] * f; return [x + sin(a) * q, Y, z + cos(a) * q]; };
  for (let i = 0; i < n; i++) k.poly([p(i, 1.15, y - .1), p(i + 1, 1.15, y - .1), p(i + 1, .9, y + h), p(i, .9, y + h)], [d, d, t, t]);
  k.poly(Array.from({ length: n }, (_, i) => p(i, .9, y + h)), t);
}
// Flat stepping stones along a line.
export function pavers(k, x, z0, z1, y, { w = 1.1, n = round((z1 - z0) / .8) } = {}) {
  for (let i = 0; i < n; i++) { const z = z0 + (z1 - z0) * (i + .5) / n, h = w * (.42 + .1 * k.rng()); k.box(x - h, x + h, y - .1, y + .03, z - .34, z + .34, C.stone, { skip: 'nb', amt: .15 }); }
}
