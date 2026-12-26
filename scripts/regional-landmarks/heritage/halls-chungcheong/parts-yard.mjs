// What stands round the halls: ground heights, stone terraces, steps, banner posts, small pagodas and site collision boxes.
import { flat, survey, toWorld, groundAt } from '../../../lib/modern-kit.mjs';

const { hypot, atan2, floor, max, min, round, PI, sin, cos } = Math;

// Ground of the game round a place, relative to the ground at its origin: G(x, z) in the local frame of ry.
export function groundOf(lat, lon, ry, R = 36, step = 3) {
  const { X, Z } = survey(lat, lon, ry, 5), n = Math.ceil(2 * R / step) + 1, P = [[X, Z]];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const [a, c] = toWorld(-R + i * step, -R + j * step, ry); P.push([X + a, Z + c]); }
  const H = groundAt(P, false), A = H.slice(1).map(h => h - H[0]);
  return (x, z) => {
    const u = max(0, min(n - 1.001, (x + R) / step)), v = max(0, min(n - 1.001, (z + R) / step)), i = floor(u), j = floor(v), a = u - i, c = v - j, q = j * n + i;
    return (A[q] * (1 - a) + A[q + 1] * a) * (1 - c) + (A[q + n] * (1 - a) + A[q + n + 1] * a) * c;
  };
}

export const STONES = {
  rubble: ['#8f8472', '#a3957f', '#7d766a', '#9a8f80', '#746a5c'], warm: ['#b59a72', '#a88c68', '#c2ab86', '#94806a', '#b3a288'], ashlar: ['#a9a59b', '#9b968b', '#b7b2a6', '#8f8b82', '#a59c88'],
};
// Stone face over the edge p to q, facing +z of the frame that runs from p to q. Top y, down to the ground G or to a fixed level.
export function stoneFace(k, p, q, y, G, { kind = 'rubble', tone = STONES[kind === 'ashlar' ? 'ashlar' : 'rubble'], w = kind === 'ashlar' ? 1.3 : .66, h = kind === 'ashlar' ? .42 : .36, to, deep = 4, cap = .16 } = {}) {
  const L = hypot(q[0] - p[0], q[1] - p[1]), f = k.at(p[0], p[1], atan2(-(q[1] - p[1]), q[0] - p[0])), at = u => (to ?? G(p[0] + (q[0] - p[0]) * u / L, p[1] + (q[1] - p[1]) * u / L)), low = min(...[0, .25, .5, .75, 1].map(t => at(t * L)));
  f.poly([[0, low - deep, -.03], [L, low - deep, -.03], [L, y, -.03], [0, y, -.03]], k.v('#57524a', .05));
  const rows = max(1, Math.ceil((y - cap - low + .2) / h)), rough = kind === 'ashlar' ? .012 : .07;
  for (let r = 0; r < rows; r++) {
    const top = y - cap - r * h;
    for (let u = r % 2 ? -w * .4 : 0; u < L;) {
      const a = max(0, u), l = w * (.7 + k.rng() * .7), c = min(L, u + l); u += l; if (c - a < .08 || top < at((a + c) / 2) - .25) continue;
      const j = () => (k.rng() - .5) * rough, g = .014;
      f.poly([[a + g, top - h + g + j(), .012], [c - g, top - h + g + j(), .012], [c - g + min(0, j()), top - g + j(), .012], [a + g, top - g + j(), .012]], k.v(tone[floor(k.rng() * tone.length)], .08));
    }
  }
  if (cap) for (let u = 0; u < L - .05;) { const c = min(L, u + (kind === 'ashlar' ? 1.7 : 1.1) * (.8 + k.rng() * .5)); f.box(u + .008, c - .008, y - cap, y, -.5, .07, k.v(tone[floor(k.rng() * tone.length)], .06), { skip: 'newb', amt: 0 }); u = c; }
}
/** Level terrace over an outline, counter clockwise seen from above starting at the front left: [[-x, z], [x, z], [x, -z], [-x, -z]]. */
export function terrace(k, P, y, G, { floorHex = '#a89a80', skip = [], ...o } = {}) {
  flat(k.b, P, y - .012, floorHex);
  P.forEach((p, i) => { if (!skip.includes(i)) stoneFace(k, p, P[(i + 1) % P.length], y, G, o); });
}
// Rectangle for terrace(): half width, front and rear z, centre.
export const block = (x, zf, zb = -zf, cx = 0) => [[cx - x, zf], [cx + x, zf], [cx + x, zb], [cx - x, zb]];

/** Flight that runs down towards +z of its frame (turn), top edge at x, z. Solid sides reach below the ground. */
export function flight(k, x, z, w, y1, y0, { turn = 0, tread = .33, rise = .18, hex = '#b3ada0', cheek, deep = 1.2 } = {}) {
  const f = k.at(x, z, turn), n = max(1, round((y1 - y0) / rise)), h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) f.box(-w / 2, w / 2, y0 - deep, y1 - h * i - .006, i * tread, (i + 1) * tread, k.v(hex, .1), { skip: 'nb', amt: 0 });
  if (cheek) for (const s of [-1, 1]) f.beam([s * (w / 2 + .15), y1 - .02, -.15], [s * (w / 2 + .15), y0 + .02, n * tread + .1], .28, .5, cheek, { ends: 'both' });
  return n * tread;
}
/** Two stone uprights with holes that held the pole of a hanging scroll. */
export function bannerPosts(k, x, z, y, { h = 1.1, gap = .32, w = .3, t = .2, turn = 0, hex = '#a5a096' } = {}) {
  const f = k.at(x, z, turn, y);
  for (const s of [-1, 1]) {
    const a = s * (gap + t) / 2, c = k.v(hex, .08); f.box(a - t / 2, a + t / 2, -1.5, h - .06, -w / 2, w / 2, c, { amt: 0 }); f.box(a - t / 2 + .03, a + t / 2 - .03, h - .06, h, -w / 2 + .03, w / 2 - .03, c);
    for (const v of [.36, .74]) for (const e of [1, -1]) { const q = [[a - .055, h * v - .06], [a + .055, h * v - .06], [a + .055, h * v + .06], [a - .055, h * v + .06]].map(([u, g]) => [u, g, e * (w / 2 + .006)]); f.poly(e > 0 ? q : q.reverse(), '#4c4842'); }
  }
}
/** Small stone pagoda: storeys = [[body half width, body height, roof half width], ...]. */
export function pagoda(k, x, z, y, storeys, { base = [[.75, .22], [.55, .42], [.68, .14]], hex = '#a8a295', finial = .5 } = {}) {
  const f = k.at(x, z, 0, y); let h = 0;
  f.box(-base[0][0], base[0][0], -1.5, .02, -base[0][0], base[0][0], hex);
  for (const [r, t] of base) { f.box(-r, r, h, h + t, -r, r, k.v(hex, .1), { skip: '' }); h += t; }
  for (const [r, t, e] of storeys) {
    f.box(-r, r, h, h + t, -r, r, k.v(hex, .1)); h += t;
    for (const [q, s] of [[(r + e) / 2, .045], [e * .9, .045]]) { f.box(-q, q, h, h + s, -q, q, k.v('#8f8a7e', .06), { skip: 't' }); h += s; }
    const c = [[-1, 1], [1, 1], [1, -1], [-1, -1]], lift = e * .09, p = e * .1;
    c.forEach((a, i) => {
      const b = c[(i + 1) % 4], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], E = (v, d) => [v[0] * e, h + d, v[1] * e], T = v => [v[0] * r * .8, h + p + e * .3, v[1] * r * .8], col = k.v(hex, .12);
      f.poly([E(a, 0), E(m, 0), E(b, 0), E(b, p + lift), E(m, p), E(a, p + lift)], k.v('#8f8a7e', .08)); f.poly([E(a, p + lift), E(m, p), E(b, p + lift), T(b), T(a)], col);
    });
    h += p + e * .3;
  }
  f.cyl(0, 0, h - .02, h + finial * .4, .1, .17, 8, hex, { cap: true }); f.cyl(0, 0, h + finial * .4, h + finial, .1, .02, 8, hex, { cap: true });
  return h + finial;
}
// Collision box of a turned rectangle.
export const wallBox = (p, q, t, h) => { const L = hypot(q[0] - p[0], q[1] - p[1]) || 1, u = -(q[1] - p[1]) / L * t / 2, v = (q[0] - p[0]) / L * t / 2; return { pts: [[p[0] + u, p[1] + v], [q[0] + u, q[1] + v], [q[0] - u, q[1] - v], [p[0] - u, p[1] - v]], h }; };
/** Clipped shrub: a low dome with a ragged edge. */
export function shrub(k, x, z, y, r, hex = '#4d6b3a') {
  const n = 6, R = [[1, -.1], [.95, .5], [.05, .95]].map(([a, h]) => Array.from({ length: n }, (_, i) => { const t = i / n * 2 * PI, q = r * a * (.88 + k.rng() * .24); return [x + sin(t) * q, y + h * r, z + cos(t) * q]; }));
  for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const m = (i + 1) % n; k.poly([R[j][i], R[j][m], R[j + 1][m], R[j + 1][i]], k.v(hex, .22).map(v => v * (.75 + j * .3))); }
}
export const SOURCE = code => `Korea Heritage Service open API, https://www.khs.go.kr, record ${code}`;
