// Light roofs: corrugated sheet on purlins, open shelters on posts. Works on the Kit of wonju-hanok.
import { hexToLinear } from '../../../lib/heritage-park-kit.mjs';
import { lerp, range } from './parts-site.mjs';
import { strut } from './parts-steel.mjs';

const { max, round, hypot } = Math;
const sub = (a, b) => a.map((v, i) => v - b[i]), norm = v => { const l = hypot(...v) || 1; return v.map(x => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// Corrugated slope with corners eave left, eave right, ridge right, ridge left (seen from outside). The waves come from the normals,
// each sheet has its own tone, wear mixes in the second colour from the eave up. A triangle has equal ridge corners.
export function sheetRoof(k, [A, B, C, D], { hex = '#7d8080', worn = '#5b5e5e', under = '#4a4640', wave = .38, rows = 2, thick = .07, wear = .35, sheet = 3 } = {}) {
  const P = (u, v) => A.map((_, i) => lerp(lerp(A[i], B[i], u), lerp(D[i], C[i], u), v)), len = max(hypot(...sub(B, A)), hypot(...sub(C, D)));
  const n = max(2, round(len / wave)), U = norm(sub(B, A)), N = norm(cross(U, norm(sub(P(.5, 1), P(.5, 0))))), tilt = s => norm(N.map((v, i) => v + U[i] * s)), L = tilt(-.42), R = tilt(.42);
  const base = hexToLinear(hex), old = hexToLinear(worn);
  for (let r = 0; r < rows; r++) {
    let tone = 1, mixIn = 0;
    for (let i = 0; i < n; i++) {
      if (i % sheet === 0) { tone = .86 + .26 * k.rng(); mixIn = k.rng() < wear ? .3 + .7 * k.rng() : wear * .3; }
      const c = base.map((v, j) => lerp(v, old[j], mixIn) * tone), lap = r ? .012 : 0, q = (u, v) => P(u, v).map((x, j) => x + N[j] * lap);
      k.poly([q(i / n, r / rows), q((i + 1) / n, r / rows), q((i + 1) / n, (r + 1) / rows), q(i / n, (r + 1) / rows)], c, 0, [L, R, R, L]);
    }
  }
  const low = p => p.map((x, j) => x - N[j] * thick), Q = [A, B, C, D], u = hexToLinear(under);
  k.poly([low(D), low(C), low(B), low(A)], u);
  for (const [a, c] of [[A, B], [B, C], [D, A]]) if (hypot(...sub(a, c)) > .01) k.poly([low(a), low(c), c, a], u.map((v, i) => (v + base[i]) / 2));
  return Q;
}

// Gable roof with its ridge along x: ridge height yr, eaves ye at z ze and zn (front, back). ends: height added at each end of the ridge.
export function gableRoof(k, x0, x1, { yr, ye, zf, zb, zr = 0, rise = [0, 0], cap = '#5a5d5c', ...o }) {
  const [a, c] = rise;
  sheetRoof(k, [[x0, ye + a, zf], [x1, ye + c, zf], [x1, yr + c, zr], [x0, yr + a, zr]], o);
  sheetRoof(k, [[x1, ye + c, -zb], [x0, ye + a, -zb], [x0, yr + a, zr], [x1, yr + c, zr]], o);
  k.beam([x0 - .03, yr + a + .02, zr], [x1 + .03, yr + c + .02, zr], .34, .07, cap, { ends: 'both' });
}

// Crooked log post from the ground to y1.
export const post = (k, x, z, y0, y1, r = .09, hex = '#7c6c58', lean = .05) => {
  const o = (k.rng() - .5) * lean * 2, m = lerp(y0, y1, .55), P = [[x, y0, z], [x + o, m, z + o * .6], [x, y1, z]];
  for (let i = 0; i < 2; i++) strut(k, P[i], P[i + 1], r * 2, hex);
};

// Open shelter over a slope: bays from x list, ground g(x, z), timber or steel frame. Each bay is one roof length that may step.
// ridge(x) and eave(x) give heights, zf and zb the eave lines, posts stand at pf and pb.
export function shelter(k, xs, { g, ridge, eave, zf, zb, pf = zf - .45, pb = zb - .45, zr = 0, frame = '#7c6c58', r = .09, lean = .05, over = .5, brace = true, step = 0, roof = {}, footing }) {
  const n = xs.length - 1;
  range(n + 1, i => {
    const x = xs[i], ye = eave(x) - .14, yr = ridge(x) - .14, tie = ye + .06;
    for (const z of [pf, -pb]) {
      post(k, x, z, g(x, z) - .6, ye, r, frame, lean);
      if (footing) k.box(x - .22, x + .22, g(x, z) - .8, g(x, z) + .28, z - .22, z + .22, footing);
      const s = Math.sign(z);
      if (brace) strut(k, [x, ye - .85, z], [x, ye + .03, z - s * .8], r * 1.3, frame);
      k.beam([x, ye - .02 + (yr - ye) * .02, s > 0 ? zf - .1 : -zb + .1], [x, yr, zr], r * 1.5, r * 1.6, frame, { ends: 'both' });
    }
    k.beam([x, tie, -pb - .15], [x, tie, pf + .15], r * 1.5, r * 1.7, frame, { ends: 'both' });
    strut(k, [x, tie, zr], [x, yr, zr], r * 1.4, frame);
  });
  range(n, i => {
    const a = xs[i] - (i ? .02 : over), c = xs[i + 1] + (i === n - 1 ? over : .02), lift = step * (i % 2);
    const E = x => eave(x) + lift, Rr = x => ridge(x) + lift;
    for (const [z, y, w] of [[pf, E, 1.6], [-pb, E, 1.6], [zr, Rr, 1.6]]) k.beam([a, y(a) - .13, z], [c, y(c) - .13, z], r * w, r * w, frame, { ends: 'both' });
    for (const s of [1, -1]) k.beam([a, (E(a) + Rr(a)) / 2 - .09, s * (s > 0 ? zf : zb) / 2], [c, (E(c) + Rr(c)) / 2 - .09, s * (s > 0 ? zf : zb) / 2], r, r, frame, { ends: '' });
    gableRoof(k, a, c, { yr: 0, ye: 0, zf, zb, zr, ...roof, ...{ yr: Rr(a), ye: E(a), rise: [0, Rr(c) - Rr(a)] } });
  });
}
