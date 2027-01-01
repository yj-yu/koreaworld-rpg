// Openwork carvings of the front doors at Seonghyeolsa: the lotus pond on the two middle leaves and the leaf with one peony.
// Motifs are documented by the Korea Heritage Service, their places on the leaves are composed freely.
import { LATTICE, disc, strip } from './parts-doors.mjs';

const { sin, cos, PI } = Math, WOOD = '#b8966a', PALE = '#cdae80', DEEP = '#8b6b46', GREEN = '#8d8f63';
const at = (x, y, a, r, q = r) => [x + cos(a) * r, y + sin(a) * q];
const fan = (f, P, z, c) => f.poly(P.map(([x, y]) => [x, y, z]), c);

// Seen from above: a round leaf with ribs.
function leaf(f, x, y, r, z = .06, tilt = .7, c = GREEN) {
  disc(f, x, y, r, z, DEEP, 9, r * tilt); disc(f, x, y, r * .86, z + .006, f.v(c, .1), 9, r * tilt * .86);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + .3; strip(f, [x, y], at(x, y, a, r * .76, r * .76 * tilt), .009, z + .012, DEEP); }
}
// Open flower: a fan of pointed petals.
function lotus(f, x, y, r, z = .07) {
  for (const [n, q, d] of [[5, 1, 0], [4, .72, .008]]) for (let i = 0; i < n; i++) {
    const a = PI * (.12 + .76 * i / (n - 1)), t = at(x, y, a, r * q), l = at(x, y, a + .34, r * q * .6), m = at(x, y, a - .34, r * q * .6);
    fan(f, [[x, y - r * .12], m, t, l], z + d + i * .002, i % 2 ? PALE : f.v(WOOD, .1));
  }
}
function bird(f, x, y, s, turn = 1, z = .075) {
  const p = (u, v) => [x + u * s * turn, y + v * s], P = Q => (turn > 0 ? Q : [...Q].reverse()).map(([u, v]) => p(u, v));
  fan(f, P([[-.5, -.05], [-.1, -.22], [.35, -.02], [.1, .2], [-.25, .14]]), z, PALE); fan(f, P([[-.2, .08], [.12, .1], [-.3, .5]]), z + .006, WOOD);
  strip(f, p(.3, .02), p(.5, .3), .1 * s, z + .004, PALE); strip(f, p(.5, .3), p(.78, .28), .05 * s, z + .008, DEEP);
  for (const u of [-.05, .08]) strip(f, p(u, -.16), p(u - .1, -.6), .035 * s, z, DEEP);
}
function fish(f, x, y, s, turn = 1, z = .07) {
  const P = Q => (turn > 0 ? Q : [...Q].reverse()).map(([u, v]) => [x + u * s * turn, y + v * s]);
  fan(f, P([[-.4, 0], [-.05, -.17], [.35, -.08], [.5, .02], [.3, .13], [-.05, .17]]), z, PALE); fan(f, P([[-.34, 0], [-.66, .2], [-.58, 0], [-.66, -.2]]), z + .004, WOOD);
  disc(f, x + .34 * s * turn, y + .04 * s, .03 * s, z + .01, DEEP, 4);
}
function crab(f, x, y, s, z = .072) {
  disc(f, x, y, .3 * s, z, PALE, 7, .2 * s);
  for (const q of [-1, 1]) { for (let i = 0; i < 3; i++) strip(f, [x + q * .24 * s, y - .05 * s * i], [x + q * .52 * s, y + (.04 - .14 * i) * s], .045 * s, z - .004, WOOD); strip(f, [x + q * .2 * s, y + .12 * s], [x + q * .38 * s, y + .34 * s], .08 * s, z + .004, PALE); }
}
// A child on a lotus leaf with an oar.
function child(f, x, y, s, z = .078) {
  leaf(f, x, y - .3 * s, .42 * s, z - .014, .4); fan(f, [[x - .16 * s, y - .28 * s], [x + .16 * s, y - .28 * s], [x + .1 * s, y + .14 * s], [x - .1 * s, y + .14 * s]], z, PALE);
  disc(f, x, y + .26 * s, .13 * s, z + .006, '#d8bc8e', 7); strip(f, [x + .06 * s, y + .06 * s], [x + .3 * s, y - .06 * s], .06 * s, z + .004, WOOD); strip(f, [x + .36 * s, y + .3 * s], [x + .24 * s, y - .42 * s], .035 * s, z + .008, DEEP);
}

/** One of the two pond leaves (i 0 left, 1 right) on the rectangle r. */
export function lotusPond(f, r, i) {
  const [x0, x1, y0, y1] = r, W = x1 - x0, H = y1 - y0, X = u => x0 + W * u, Y = v => y0 + H * v, m = u => (i ? 1 - u : u), t = i ? -1 : 1;
  LATTICE.star(f, r, '#96764e', { gap: .1, w: .017 });
  // Stems rise from the water, leaves and flowers alternate up to the top.
  const L = [[.22, .1, .13], [.62, .2, .15], [.86, .4, .12], [.2, .37, .14], [.55, .52, .13], [.16, .68, .12], [.8, .73, .14], [.42, .9, .12]], F = [[.42, .3, .1], [.84, .06, .08], [.86, .56, .1], [.36, .73, .1], [.82, .92, .08]];
  for (const [u, v] of [...L, ...F]) strip(f, [X(m(u)), Y(v)], [X(m(.5 + (u - .5) * .6)), Y(Math.max(0, v - .3))], .014, .05, DEEP);
  L.forEach(([u, v, s], n) => leaf(f, X(m(u)), Y(v), s * Math.min(W, .62) * 1.25, .056 + (n % 3) * .004, n % 2 ? .62 : .8, n % 3 ? GREEN : WOOD));
  for (const [u, v, s] of F) lotus(f, X(m(u)), Y(v), s * 1.05);
  if (i) { child(f, X(.4), Y(.42), .2); bird(f, X(.7), Y(.84), .17, -1); fish(f, X(.45), Y(.06), .17, -1); bird(f, X(.24), Y(.62), .14, 1); crab(f, X(.84), Y(.27), .14); }
  else { crab(f, X(.45), Y(.12), .17); fish(f, X(.35), Y(.22), .16, t); bird(f, X(.66), Y(.63), .19, 1); bird(f, X(.24), Y(.84), .16, 1); fish(f, X(.78), Y(.3), .14, -1); }
}

/** Leaf filled by one peony bush: branches with large flowers and buds. */
export function peony(f, r) {
  const [x0, x1, y0, y1] = r, W = x1 - x0, H = y1 - y0, X = u => x0 + W * u, Y = v => y0 + H * v;
  LATTICE.bias(f, r, '#96764e', { gap: .16 });
  const N = [[.5, .02], [.46, .2], [.55, .38], [.44, .56], [.54, .74], [.48, .9]];
  for (let i = 0; i + 1 < N.length; i++) strip(f, [X(N[i][0]), Y(N[i][1])], [X(N[i + 1][0]), Y(N[i + 1][1])], .032 - i * .003, .052, DEEP);
  N.slice(1).forEach(([u, v], i) => { for (const s of [-1, 1]) {
    const x = X(u + s * .27), y = Y(v + (s > 0 ? .05 : -.02)), big = (i + (s > 0)) % 2;
    strip(f, [X(u), Y(v - .03)], [x, y], .018, .05, DEEP);
    if (big) { for (let j = 0; j < 6; j++) { const a = j / 6 * 2 * PI; disc(f, ...at(x, y, a, .055), .046, .062 + j % 2 * .005, j % 2 ? PALE : WOOD, 5); } disc(f, x, y, .036, .076, '#d8bc8e', 6); }
    else for (const a of [.4, 1.5, 2.7, 4.2]) { const q = at(x, y, a, .1), l = at(x, y, a + .45, .06), o = at(x, y, a - .45, .06); fan(f, [[x, y], o, q, l], .06, f.v(GREEN, .12)); }
  } });
}
