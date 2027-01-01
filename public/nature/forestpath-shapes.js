// Pieces of forestpath.js. Every shape is an estimate made by eye after street level pictures of June 2026; the words on boards are our own.
import { hash, tint } from './kit.js';
import { GIRL, BOY } from './forestpath-figures.js';
const { hypot, sin, cos, PI, max, min, abs, floor } = Math;
const IRON = [.13, .135, .14], WOOD = [.43, .30, .195], DECK = [.50, .38, .27], GRANITE = [.60, .595, .58], STEEL = [.60, .62, .63], BRONZE = [.56, .47, .325], RAIL = [.24, .185, .15], RUST = [.33, .20, .13], CREAM = [.74, .67, .55], DARK = [.27, .225, .19], TILE = [.20, .21, .22];
const two = (S, a, b, c, d, col) => { S.quad(a, b, c, d, col); S.quad(d, c, b, a, col); };
const bytes = (s, T) => new T(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
/** a figure of forestpath-figures.js standing at y, z; dark(point): clothes and hair, darker than what hands have rubbed bright */
function figure(S, f, y, z, x, dark) {
  f.at ||= { v: bytes(f.v, Uint8Array), n: bytes(f.n, Int8Array), q: bytes(f.q, Uint16Array) }; const { v, n, q } = f.at, p = i => [0, 1, 2].map(k => f.lo[k] + v[i * 3 + k] * f.step[k] + [x, y, z][k]), m = i => [0, 1, 2].map(k => n[i * 3 + k] / 127);
  for (let i = 0; i < q.length; i += 3) { const N = [m(q[i]), m(q[i + 1]), m(q[i + 2])], up = (N[0][1] + N[1][1] + N[2][1]) / 3; S.tri(p(q[i]), p(q[i + 1]), p(q[i + 2]), tint(BRONZE, (.94 + up * .18) * (dark([0, 1, 2].map(k => f.lo[k] + (v[q[i] * 3 + k] + v[q[i + 1] * 3 + k] + v[q[i + 2] * 3 + k]) / 3 * f.step[k])) ? .74 : 1)), N); }
}
export const AT = {
  /** metasequoia: straight reddish trunk, a slim cone of sprays; twigs only in winter */
  meta(far, near, x, y, z, h, seed, leaf) {
    const c = tint([.36, .30, .255], .85 + hash(seed, 1) * .25); far.at(x, y, z, seed); far.bar([0, -.2, 0], [0, 1.1, 0], .30, .19, 6, c); far.bar([0, 1.1, 0], [0, h, 0], .19, .02, 5, c);
    const n = leaf ? 44 : 34;
    for (let i = 0; i < n; i++) {
      const t = i / n, a = i * 2.4 + seed, y0 = h * (.17 + t * .8), l = ((leaf ? 2.7 : 2.1) * (1 - t) ** .85 + .3) * (.75 + hash(seed, i, 6) * .45), u = [sin(a), cos(a)];
      if (leaf) break;
      { const w = .02, up = .35 + t * .5, p = [u[0] * l, y0 + l * up, u[1] * l], A = [u[1] * w, y0 - w * 2, -u[0] * w], B = [-u[1] * w, y0 + w * 2, u[0] * w], k = tint(c, .85 + t * .2); far.tri(A, B, p, k); far.tri(B, A, p, k); if (l > .9) for (const e of [-1, 1]) { const m = [u[0] * l * .5, y0 + l * up * .5, u[1] * l * .5], g = [m[0] + u[0] * l * .3 + e * u[1] * l * .3, m[1] + l * .28, m[2] + u[1] * l * .3 - e * u[0] * l * .3], b = [m[0], m[1] + .03, m[2]]; near.at(x, y, z, seed); near.tri(m, b, g, k); near.tri(b, m, g, k); } }
    }
    // tiers of leaves, each a slim cone with a ragged outline over the next
    if (leaf) for (let j = 0; j < 4; j++) {
      const y0 = h * (.15 + j * .205), y1 = min(h * 1.02, y0 + h * .33), r = (2.5 - j * .5) * (.9 + hash(seed, j, 7) * .2), k = tint(leaf, .8 + hash(seed, j, 9) * .3 + j * .06), m = (y0 + y1) / 2, n = 8, q = (i, t) => { const a = (i + j * .5) / n * 2 * PI, e = 1 + (hash(seed + j, i % n, 5) - .5) * .4 * (1 - t), R = max(.05, r * (1 - t) * e); return [[sin(a) * R, y0 + (y1 - y0) * t - (t ? 0 : hash(seed + j, i % n, 6) * .7), cos(a) * R], [sin(a) * .93, .36, cos(a) * .93]]; };
      far.at(x, y, z, seed).mark(0, 0, 0); far.skin('shell', { at: [0, m, 0] });
      for (let i = 0; i < n; i++) for (const [u, v] of [[0, .5], [.5, 1]]) { const A = q(i, u), B = q(i + 1, u), C = q(i + 1, v), D = q(i, v); far.quad(A[0], B[0], C[0], D[0], k, [A[1], B[1], C[1], D[1]]); }
      far.skin(); far.bar([0, y0 + .5, 0], [0, y1 - .6, 0], r * .5, .05, 5, tint(leaf, .8));
    }
  },
  back(far, near) { // timber bench on iron legs; it looks along +z
    far.box(0, .40, .02, 1.7, .05, .44, WOOD, { bottom: true }); far.box(0, .56, -.23, 1.7, .30, .04, WOOD);
    for (const e of [-.68, .68]) { near.box(e, 0, .02, .05, .40, .40, IRON); near.box(e, .40, -.25, .05, .48, .04, IRON); near.box(e, .60, .02, .05, .03, .42, IRON, { bottom: true }); near.box(e, .43, .2, .04, .18, .04, IRON); }
    for (let i = 0; i < 3; i++) near.box(0, .451, -.13 + i * .15, 1.7, .012, .125, tint(WOOD, 1.2)); near.box(0, .68, -.205, 1.7, .012, .012, DARK);
  },
  stone(far) { far.box(0, 0, 0, 1.8, .43, .5, GRANITE, { top: tint(GRANITE, 1.1) }); },
  lamp(far) { far.bar([0, -.05, 0], [0, .35, 0], .075, .075, 6, IRON); far.bar([0, .35, 0], [0, 4.1, 0], .05, .04, 6, IRON); far.mark(0, 1).bar([0, 4.08, 0], [0, 4.2, 0], .13, .2, 8, [1, .88, .66]); far.mark(); far.bar([0, 4.2, 0], [0, 4.32, 0], .27, .1, 9, IRON, 2); },
  // two rails of 1,435 mm gauge on timber sleepers in a bed of broken stone
  rails(far, near) {
    const L = 11.6, W = [-2, 2.7]; far.skin('ground', { bin: 5, of: v => [v[0] + L + .2, v[2] + 2.2] });
    for (let i = 0; i < 6; i++) { const u = -L + i * L / 3, v = u + L / 3; far.quad([u, .125, W[1]], [v, .125, W[1]], [v, .125, W[0]], [u, .125, W[0]], tint([.47, .47, .45], .95 + hash(i, 4) * .1)); }
    far.skin(); for (const e of [-1, 1]) { far.box(0, .12, e * .7525, L * 2, .012, .13, tint(RAIL, .8)); far.box(0, .13, e * .7525, L * 2, .11, .02, tint(RAIL, .7)); far.box(0, .235, e * .7525, L * 2, .035, .065, RAIL, { top: [.40, .37, .34], bottom: true }); }
    for (let i = 0; i < 33; i++) far.box(-L + .35 + i * .7, .06, 0, .22, .085 + hash(i, 3) * .01, 2.3, tint([.52, .46, .37], .85 + hash(i, 8) * .3));
    for (let i = 0; i < 40; i++) { const x = (hash(i, 31) - .5) * 2 * L, z = W[0] + hash(i, 32) * (W[1] - W[0]); if (abs(abs(z) - .75) < .12) continue; const a = hash(i, 35) * 6, c = cos(a) * .05, d = sin(a) * .05; two(near, [x - c, .13, z - d], [x + d * .6, .15, z - c * .6], [x + c, .135, z + d], [x - d * .6, .145, z + c * .6], [.45, .30, .19]); }
  },
  // what is left of a level crossing: boards between the rails, a raised barrier on its housing, a mast with two signals
  gate(far, near, { P, t, o, solid }) {
    for (let i = 0; i < 7; i++) far.box(0, .05, -1.35 + i * .45, 1.9, .215 + hash(i, 2) * .008, .42, tint([.47, .39, .30], .85 + hash(i, 6) * .3));
    const z = -2.5; far.box(-.6, -.05, z, .34, 1.05, .30, IRON); far.box(-.6, 1, z, .44, .42, .40, [.20, .20, .205]); for (let i = 0; i < 12; i++) far.bar([-.6, 1.3 + i * .36, z + .26], [-.6, 1.66 + i * .36, z + .26], .04, .038, 6, i % 2 ? [.84, .84, .82] : [.68, .12, .10], i === 11 ? 1 : 0); near.box(-.6, .86, z + .26, .16, .5, .05, [.45, .45, .45]);
    far.bar([-1.5, -.1, z - .5], [-1.5, 4.6, z - .5], .09, .08, 8, [.36, .37, .37], 1); for (const h of [2.7, 3.35]) { far.box(-1.72, h, z - .5, .2, .46, .26, IRON, { bottom: true }); for (const k of [.12, .33]) near.rock(-1.83, h + k, z - .5, .03, .085, .085, k < .2 ? [.34, .10, .09] : [.36, .28, .10], { rough: 0, sides: 8, rows: 2, sunk: .5 }); }
    for (const [u, v] of [[-.6, z], [-1.5, z - .5]]) { const p = P(t + u, o + v); solid(p[0], p[2], .24, p[1] + 1.4); }
  },
  // a trough of dark boards with spring flowers
  trough(far, near, { g, solid, C }) {
    const D = [.235, .225, .215]; far.box(0, .1, 0, 1.2, .64, .7, D); for (let i = 1; i < 4; i++) near.box(0, .1 + i * .16, 0, 1.206, .012, .706, tint(D, .45)); far.box(0, .72, 0, 1.28, .045, .78, [.44, .40, .33], { bottom: true });
    far.skin('leaf', { at: [0, .78, 0], colour: 'white', share: .9 }); far.rock(0, .76, 0, .56, .13, .30, C.hedge, { rough: .15, sunk: .5, sides: 9, rows: 2, smooth: true }); far.skin();
    for (let i = 0; i < 24; i++) { const x = (hash(i, 51) - .5) * 1.0, z = (hash(i, 52) - .5) * .56, r = .035 + hash(i, 53) * .018, y = .80 + .09 * (1 - (x / .56) ** 2) * (1 - (z / .34) ** 2) + hash(i, 54) * .03, c = [[.80, .22, .42], [.88, .70, .14], [.86, .46, .58], [.86, .84, .78], [.42, .16, .40]][floor(hash(i, 55) * 4.99)]; near.rock(x, y, z, r, r * .55, r, c, { rough: .2, sides: 5, rows: 1, sunk: .3 }); }
    solid(g[0], g[2], .5, g[1] + .75);
  },
  girl(far, near, { g, solid }) { figure(far, GIRL, .27, .7525, 0, ([x, y]) => (y > .49 && y < .84) || (y > 1.24 && x < .06)); solid(g[0], g[2], .3, g[1] + 1.5); }, // on the northern rail, toward Sogang University station
  boy(far, near, { g, solid }) { figure(far, BOY, .27, .7525, .06, ([, y, z]) => z > .40 && y > .0 && (y < .155 || z > .585 - .25 * Math.max(.33 - y, 0) + .003)); solid(g[0] + sin(g[3]) * 1.2, g[2] + cos(g[3]) * 1.2, .35, g[1] + .8); }, // his ear on the southern rail
  // the little halt: an open shelter of dark timber, lattice under the roof, slabs in the grass
  halt(far, near, { g, solid, P, t, o, C }) {
    const L = 5, W = 3.5, D = [.345, .275, .235], H = 2.55, R = 3.75, E = 2.35, X = L / 2 + .7;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) near.box(-3.1 + i * 1.25, .1, -1.9 + j * 1.27, 1.12, .045 + hash(i, j) * .008, 1.12, tint(GRANITE, .92 + hash(i, j, 3) * .12)); far.skin('ground', { bin: 2, of: v => [v[0] + 5, v[2] + 5] }); far.quad([-3.9, .125, 2.7], [3.9, .125, 2.7], [3.9, .125, -2.7], [-3.9, .125, -2.7], C.lawn); far.skin();
    for (const a of [-1, 0, 1]) for (const b of [-1, 1]) { const x = a * L / 2, z = b * W / 2; far.box(x, .05, z, .19, H, .19, D); near.box(x, .1, z, .34, .09, .34, GRANITE); const p = P(t + x, o + z); solid(p[0], p[2], .16, p[1] + H); }
    for (const b of [-1, 1]) far.box(0, H - .15, b * W / 2, L + 1.2, .22, .14, D, { bottom: true });
    for (const a of [-1, 1]) far.box(a * L / 2, H - .12, 0, .14, .22, W, D, { bottom: true });
    far.box(0, R - .24, 0, L + 1.2, .2, .12, D, { bottom: true });
    const slope = b => { const y = z => R - z / E * (R - H + .15), up = [[-X, R, 0], [X, R, 0], [X, y(E), b * E], [-X, y(E), b * E]]; b > 0 ? far.quad(up[3], up[2], up[1], up[0], TILE) : far.quad(up[0], up[1], up[2], up[3], TILE); const lo = up.map(p => [p[0], p[1] - .09, p[2]]); b > 0 ? far.quad(lo[0], lo[1], lo[2], lo[3], tint(D, 1.35)) : far.quad(lo[3], lo[2], lo[1], lo[0], tint(D, 1.35));
      for (const a of [-1, 1]) { const q = a * X, A = [q, R + .03, 0], B = [q, y(E) + .03, b * E], F = [q, y(E) - .2, b * E], K = [q, R - .2, 0]; two(far, A, B, F, K, D); } far.box(0, y(E) - .13, b * E, X * 2, .15, .05, D, { bottom: true });
      for (let i = 1; i < 6; i++) { const z = i / 6 * E; near.quad([-X, y(z) + .035, b * z], [X, y(z) + .035, b * z], [X, y(z) - .012, b * z], [-X, y(z) - .012, b * z], tint(TILE, .55)); near.quad([X, y(z) + .035, b * z], [-X, y(z) + .035, b * z], [-X, y(z) - .012, b * z], [X, y(z) - .012, b * z], tint(TILE, .55)); }
      // the lattice under the boards
      const n = 16, k = E * .94, at = (x, z, d) => [x, y(z) - .13 - d, b * z]; for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const x0 = -L / 2 + (i + .5) * L / n, x1 = x0 + e * 1.1; if (abs(x1) > L / 2 + .3) continue; const A = at(x0 - .025, .1, .01), B = at(x0 + .025, .1, .01), F = at(x1 + .025, k, .01), K = at(x1 - .025, k, .01); two(near, A, B, F, K, tint(D, .8)); } };
    slope(1); slope(-1);
    for (const a of [-1.25, 1.25]) { far.box(a, .1, -W / 2 + .42, 1.7, .42, .42, D, { top: tint(D, 1.5) }); for (let i = 0; i < 9; i++) near.box(a - .76 + i * .19, .12, -W / 2 + .635, .012, .36, .012, tint(D, .4)); const p = P(t + a, o - W / 2 + .42); for (const e of [-.5, 0, .5]) solid(p[0] + e, p[2], .3, p[1] + .5); } far.box(-L / 2 + .3, .42, .3, .42, .1, 2, D, { bottom: true, top: tint(D, 1.5) }); for (const e of [-.5, 1.1]) near.box(-L / 2 + .3, .1, e, .3, .34, .1, D);
  },
  // its name on a sheet of rusted steel, it looks to the street (+z)
  sheet(far, near, { g, text, solid }) {
    const [x, y, z, yaw] = g, f = [sin(yaw), cos(yaw)], K = [.455, .325, .25]; far.box(0, .52, 0, 1.3, .92, .02, K, { bottom: true }); for (const e of [-.66, .66]) far.box(e, -.05, 0, .055, 1.53, .055, tint(K, .8)); for (const h of [.49, 1.43]) far.box(0, h, 0, 1.32, .05, .055, tint(K, .8), { bottom: true });
    for (let i = 0; i < 9; i++) near.box((hash(i, 61) - .5) * 1.1, .56 + hash(i, 62) * .5, .0105, .05 + hash(i, 63) * .16, .1 + hash(i, 64) * .25, .001, tint(K, .82 + hash(i, 65) * .3));
    const w = (s, h, hw, k, u = 0) => text(s, x + f[0] * .016 + cos(yaw) * u, z + f[1] * .016 - sin(yaw) * u, ...f, hw, y + h, k, [.085, .075, .065], 'near'); w('간이역', 1.13, .40, .27); w('서울', .68, .13, .13, -.33); w('신의주', .68, .19, .13, .33); near.box(0, .845, .013, 1.0, .014, .004, [.085, .075, .065]); for (const e of [-1, 1]) near.box(e * .46, .838, .013, .06, .028, .004, [.085, .075, .065], { yaw: 0 });
    for (const e of [-.5, 0, .5]) solid(x + cos(yaw) * e, z - sin(yaw) * e, .2, y + 1.4);
  },
  // African daisies in front of the halt
  daisies(far, near, { C }) { if (C.cold) return; far.skin('leaf', { at: [0, .1, 0] }); far.rock(0, .1, 0, 1.5, .26, .5, tint(C.hedge, 1.2), { rough: .25, sunk: .4, sides: 10, rows: 3, smooth: true }); far.skin(); for (let i = 0; i < 26; i++) { const a = hash(i, 71) * 6.28, r = hash(i, 72) ** .5, x = cos(a) * r * 1.4, z = sin(a) * r * .46; near.rock(x, .18 + (1 - r * r) * .2 + hash(i, 73) * .05, z, .045, .012, .045, i % 3 ? [.72, .26, .58] : [.88, .86, .88], { rough: 0, sides: 7, rows: 1, sunk: .4 }); } },
  pergola(far, near, { g, solid, P, t, o }) { // steel posts, a grid of timber beams, two benches under it
    const L = 5.6, W = 3; for (const a of [-1, 1]) for (const b of [-1, 1]) { far.box(a * L / 2 * .9, -.1, b * W / 2 * .86, .13, 2.75, .13, [.22, .20, .19]); const p = P(t + a * L * .45, o + b * W * .43); solid(p[0], p[2], .14, p[1] + 2.6); }
    for (const b of [-1, 1]) far.box(0, 2.6, b * W / 2 * .86, L, .18, .09, WOOD, { bottom: true }); for (let i = 0; i < 12; i++) far.box(-L / 2 + .2 + i * (L - .4) / 11, 2.78, 0, .07, .15, W + .5, tint(WOOD, .9 + hash(i, 2) * .2), { bottom: true });
    for (const b of [-1, 1]) { far.box(0, .38, b * .85, 3.6, .07, .42, DECK, { bottom: true }); for (const a of [-1.5, 0, 1.5]) near.box(a, 0, b * .85, .08, .38, .36, IRON); } for (let i = 0; i < 9; i++) near.box(0, 2.93, -W / 2 + i * W / 8, L, .03, .035, tint(WOOD, 1.1), { bottom: true });
  },
  // little shelter: a raised timber floor, four round posts, a hipped roof of dark shingle
  pavilion(far, near, { g, solid, P, t, o }) {
    const a = 2.1; far.box(0, -.1, 0, a * 2, .52, a * 2, tint(DECK, .8), { top: DECK }); for (const u of [-1, 1]) for (const v of [-1, 1]) { far.bar([u * 1.8, .4, v * 1.8], [u * 1.8, 2.75, v * 1.8], .1, .09, 8, WOOD); far.box(u * 1.8, 2.6, 0, .12, .18, 3.7, WOOD, { bottom: true }); far.box(0, 2.6, v * 1.8, 3.7, .18, .12, WOOD, { bottom: true }); }
    const E = 2.85, C = [[-E, 2.72, -E], [E, 2.72, -E], [E, 2.72, E], [-E, 2.72, E]], T = [0, 4.15, 0]; for (let i = 0; i < 4; i++) { const p = C[i], q = C[(i + 1) % 4]; far.tri(q, p, T, TILE); far.tri(p, q, [0, 2.95, 0], tint(WOOD, .75)); far.box((p[0] + q[0]) / 2, 2.62, (p[2] + q[2]) / 2, i % 2 ? .07 : E * 2, .13, i % 2 ? E * 2 : .07, tint(WOOD, .8), { bottom: true }); for (let r = 1; r < 6; r++) { const k = r / 6, m = 1 - k, y = 2.735 + (4.15 - 2.72) * k; near.quad([q[0] * m, y, q[2] * m], [p[0] * m, y, p[2] * m], [p[0] * m * .985, y + .03, p[2] * m * .985], [q[0] * m * .985, y + .03, q[2] * m * .985], tint(TILE, .6)); } } far.rock(0, 4.2, 0, .13, .16, .13, TILE, { rough: 0, sides: 6, rows: 2, sunk: .4 });
    for (const v of [-1, 1]) { near.box(0, .85, v * 1.8, 3.5, .06, .05, WOOD, { bottom: true }); for (let i = 0; i < 11; i++) near.box(-1.6 + i * .32, .42, v * 1.8, .035, .44, .03, WOOD); } near.box(2.35, 0, 0, .4, .2, 1.4, GRANITE); for (let i = 0; i < 12; i++) near.box(-1.92 + i * .35, .421, 0, .012, .004, a * 2, DARK);
    for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const p = P(t + u * 1.5, o + v * 1.5); solid(p[0], p[2], .75, p[1] + .42); } for (const u of [-1, 1]) for (const v of [-1, 1]) { const p = P(t + u * 1.8, o + v * 1.8); solid(p[0], p[2], .12, p[1] + 2.7); }
  },
  // the toilets of the park: a barrel vault of buff render, a dark slatted screen in front of the doors
  dome(far, near, { g, solid, text, P, t, o }) {
    far.mark(0, .012); const r = 2.35, L = 2.5, n = 12, q = (i, z, k = 1) => { const a = PI * i / n; return [-cos(a) * r * k, max(-.1, sin(a) * r * 1.18 * k + (i % n ? .25 : -.1)), z]; };
    for (let i = 0; i < n; i++) { const a = q(i, -L), b = q(i + 1, -L), c = q(i + 1, L), d = q(i, L), A = PI * i / n, B = PI * (i + 1) / n, N = k => [-cos(k), sin(k), 0]; far.quad(d, c, b, a, CREAM, [N(A), N(B), N(B), N(A)]); for (const [z, f] of [[L - .25, 1], [-L + .25, -1]]) { const p = q(i, z, .93), w = q(i + 1, z, .93), m = [0, 0, z], k = f > 0 ? [.50, .43, .35] : [.46, .40, .33]; f > 0 ? far.tri(m, w, p, k) : far.tri(m, p, w, k); } for (const [z, f] of [[L, 1], [-L, -1]]) { const p = q(i, z), w = q(i + 1, z), p1 = q(i, z, .9), w1 = q(i + 1, z, .9); f > 0 ? far.quad(p1, w1, w, p, tint(CREAM, .85)) : far.quad(p, w, w1, p1, tint(CREAM, .85)); } }
    for (const [x, col] of [[-.85, [.22, .33, .48]], [.85, [.55, .24, .24]]]) { far.box(x, 0, L - .2, .95, 2.1, .06, [.35, .34, .33]); near.box(x, 1.35, L - .16, .42, .42, .03, col); near.box(x, 1.45, L - .14, .1, .2, .02, [.9, .9, .88]); near.rock(x, 1.68, L - .13, .05, .05, .02, [.9, .9, .88], { rough: 0, sides: 6, rows: 1, sunk: .5 }); }
    for (let i = 0; i < 22; i++) far.box(3 + i * .16, 0, L - .5, .075, 2.3, .16, DARK); far.box(4.7, 2.3, L - .5, 3.6, .08, .2, DARK, { bottom: true });
    const [x, y, z, yaw] = g, f = [sin(yaw), cos(yaw)], at = (u, v) => [x + cos(yaw) * u + f[0] * v, z - sin(yaw) * u + f[1] * v]; { const p = at(0, L - .22); text('화장실', p[0], p[1], ...f, .62, y + 2.42, .30, [.12, .12, .12]); }
    for (let u = -2; u <= 2; u++) for (let v = -3; v <= 3; v++) { const p = P(t + u, o + v); solid(p[0], p[2], .55, p[1] + 3); } for (let i = 0; i < 6; i++) { const p = P(t + 3.2 + i * .6, o + L - .5); solid(p[0], p[2], .3, p[1] + 2.3); }
  },
  // screen of upright and lying slats round a ventilation shaft
  fins(far, near, { solid, P, t, o }) {
    const a = 1.7, H = 3.1, c = [.36, .30, .25]; far.box(0, 0, 0, a * 1.7, H - .2, a * 1.7, DARK);
    for (const e of [-1, 1]) for (let i = 0; i < 15; i++) { far.box(-a + i * a / 7, 0, e * a, .05, H, .17, c); far.box(e * a, .08 + i * .205, 0, .17, .05, a * 2 + .5, tint(c, 1.15), { bottom: true }); } for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const p = P(t + u * 1.2, o + v * 1.2); solid(p[0], p[2], .7, p[1] + H); }
  },
  slats(far) { const n = 40; far.box(0, 0, .06, n * .25, 1.9, .04, tint(DARK, 1.2)); for (let i = 0; i <= n; i++) far.box(-n * .125 + i * .25, 0, 0, .11, 2 + (i % 5 ? 0 : .05), .05, tint([.24, .19, .16], .9 + hash(i, 5) * .25)); },
  board(far, near, { g, text, solid }) { // the map of the park on a tall rounded panel, it looks along +z
    const [x, y, z, yaw] = g, f = [sin(yaw), cos(yaw)], K = [.265, .29, .30], M = [.44, .50, .50], W = .8; for (let i = 0; i < 4; i++) { const a = i * PI / 6, c = .11 * (1 - cos(a)), d = .11 * (1 - sin(a)); far.box(0, .1 + d, 0, W - c * 2, 2.32 - d * 2, .05, K, { bottom: true }); } for (const e of [-.22, .22]) far.box(e, -.1, -.01, .07, .3, .04, IRON);
    const ln = (a, b, c, d, w, col, h = .0262) => { const l = hypot(c - a, d - b) || 1, u = (d - b) / l * w / 2, v = (c - a) / l * w / 2; near.quad([a + u, b - v, h], [c + u, d - v, h], [c - u, d + v, h], [a - u, b + v, h], col); };
    for (let i = 0; i < 13; i++) { const h = .35 + i * .15 + hash(i, 91) * .05; ln(-.37, h, .05 + hash(i, 92) * .12, h + (hash(i, 93) - .5) * .24, .010 + hash(i, 94) * .012, M); if (i % 2) ln(-.34 + hash(i, 95) * .3, h - .14, -.32 + hash(i, 96) * .34, h + .17, .009, M); }
    const T = [[.02, 2.12], [0, 1.82], [.03, 1.5], [-.06, 1.12], [-.07, .8], [.0, .34]]; T.slice(1).forEach((b, i) => ln(...T[i], ...b, i ? .038 : .06, i ? [.34, .74, .26] : [.80, .66, .60], .0272)); for (const [u, v] of [[.0, 2.0], [-.02, .72], [-.2, 1.42], [-.27, .95], [.12, 1.25]]) near.box(u + .055, v, .0272, .04, .04, .002, [.16, .40, .70]);
    const w = (s, u, h, hw, k, col = [.92, .93, .92]) => text(s, x + f[0] * .03 + cos(yaw) * u, z + f[1] * .03 - sin(yaw) * u, ...f, hw, y + h, k, col, 'near'); [...'경의선숲길'].forEach((c, i) => w(c, .31, 2.02 - i * .095, .055, .10)); w('서강대역', -.17, 2.05, .10, .052); w('대흥역', .14, .71, .08, .052); w('서강대학교', .24, 1.12, .12, .048); w('공덕역 방향', .20, .36, .12, .046);
    for (const e of [-.25, .25]) solid(x + cos(yaw) * e, z - sin(yaw) * e, .2, y + 2.4);
  },
  tap(far, near, { g, solid }) { far.skin('stone'); far.box(0, 0, 0, .42, .82, .42, GRANITE); far.skin(); far.bar([0, .82, 0], [0, .88, 0], .2, .24, 8, STEEL, 1); near.bar([.1, .88, 0], [.1, 1.02, 0], .015, .015, 5, STEEL); near.bar([.1, 1.02, 0], [0, 1.0, 0], .015, .015, 5, STEEL, 1); near.box(0, 0, .36, .5, .04, .3, tint(STEEL, .6)); solid(g[0], g[2], .28, g[1] + .9); },
  // three machines of the outdoor gym: a pair of turning discs, a walker and a pull down seat
  gym(far, near, { solid, P, t, o }) {
    const G = [.16, .38, .30], Y = [.80, .62, .16], post = (x, h) => far.bar([x, -.1, 0], [x, h, 0], .06, .055, 7, G, 1);
    post(-2.6, 1.35); for (const e of [-1, 1]) { far.bar([-2.6 + e * .42, 0, 0], [-2.6 + e * .42, .16, 0], .19, .19, 9, Y, 1); near.bar([-2.6, 1.2, 0], [-2.6 + e * .42, 1.3, 0], .02, .02, 5, STEEL, 1); near.bar([-2.6, .1, 0], [-2.6 + e * .42, .08, 0], .03, .03, 4, G); }
    for (const e of [-.42, .42]) { far.bar([e, -.1, 0], [e, 1.25, 0], .05, .05, 6, G); near.bar([e * .6, 1.2, -.02], [e * .6, .22, -.32 * Math.sign(e)], .02, .02, 5, STEEL); near.box(e * .6, .18, -.36 * Math.sign(e), .16, .04, .36, Y); } far.bar([-.42, 1.25, 0], [.42, 1.25, 0], .04, .04, 6, Y);
    post(2.6, 2.05); far.bar([2.6, 1.95, 0], [2.6, 1.95, .75], .04, .04, 5, Y); near.bar([2.25, 1.62, .72], [2.95, 1.62, .72], .02, .02, 5, STEEL, 2); near.bar([2.6, 1.95, .72], [2.6, 1.62, .72], .012, .012, 4, STEEL); far.box(2.6, .42, .45, .36, .06, .34, Y, { bottom: true }); near.bar([2.6, .45, .3], [2.6, .3, 0], .03, .03, 5, G);
    for (const e of [-2.6, 0, 2.6]) { const p = P(t + e, o); solid(p[0], p[2], .32, p[1] + 1.3); }
  },
  pots(far, near, { solid, P, t, o, C }) { for (let i = 0; i < 4; i++) { const u = (i - 1.5) * 2.7; far.box(u, 0, 0, 1.5, .52, .6, GRANITE); near.box(u, .47, 0, 1.36, .06, .48, [.24, .19, .15]); for (let j = 0; j < 7; j++) near.rock(u - .55 + j * .18, .56, (hash(i, j) - .5) * .22, .12, .1, .12, tint(C.hedge, 1 + hash(j, i) * .5), { sides: 5, rows: 2, smooth: true }); for (const e of [-.4, .4]) { const p = P(t + u + e, o); solid(p[0], p[2], .32, p[1] + .5); } } },
  // the big zelkova of the square with a round timber seat
  round(far, near, { g, solid, crown }) { crown('zelk', g[0], g[1], g[2], 10.5, 1.15, 1.3); const n = 14; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, q = (k, r, y) => [cos(k) * r, y, sin(k) * r]; two(far, q(a, 1.05, .43), q(b, 1.05, .43), q(b, 1.6, .43), q(a, 1.6, .43), tint(DECK, .9 + hash(i, 4) * .2)); far.quad(q(b, 1.6, .33), q(a, 1.6, .33), q(a, 1.6, .43), q(b, 1.6, .43), tint(DECK, .7)); if (i % 2) near.box(cos(a) * 1.35, 0, sin(a) * 1.35, .07, .43, .07, IRON); } for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; solid(g[0] + cos(a) * 1.3, g[2] + sin(a) * 1.3, .4, g[1] + .43); } },
};
