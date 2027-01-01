// What stands on the 7 x 4.5 m yard of a small Seoul park (small-parks-seoul.js): exercise machines, a small combination play structure or a swing set,
//   and the pergola. All made of boxes for the shared street box pool (box-pool.js: no draw call; thin square boxes are lit as round tubes there).
//   Frame of a piece: x along its long side, z across, y up from the top of its floor. A maker m has
//     m.box(x, y, z, [sx, sy, sz], linear RGB, pitch, turn)   m.bar([x, y, z], [x, y, z], thick, colour)   m.post(x, z, half, top)   m.solid(x, z, half x, half z, top)
//   m.lod: 0 always drawn, 1 kerbs, rails, treads and small panels, 2 ropes, rungs and handles. The nearest park shows all (within 110 m), the next one all but
//   the ropes (within 180 m), the others the large shapes and, within 120 m, the bench frames (.5): levelOf.
//   Sizes are ESTIMATES in the usual range: deck 1.2 m, posts 0.11 m, swing beam 2.3 m with a guard rail 1.75 m before and behind, machine posts 1.8 m
//   (as public/nature/play-parks.js, which gives its sources), pull-up bars 2.05 and 1.7 m. Which park holds what is an estimate too. Colours as after years of sun.
const { PI, sin, cos, abs, max, min, hypot, atan2 } = Math;
export const levelOf = (rank, d) => rank < 1 && d < 110 ? 2 : rank < 2 && d < 180 ? 1 : d < 120 ? .5 : 0;
export const HX = 3.5, HZ = 2.25, KINDS = ['gym', 'play', 'swing'];
const lin = c => c.map(v => v ** 2.2), tint = (c, k) => c.map(v => min(1, v * k));
const pal = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, lin(v)]));
const PLAY = [
  { post: [.20, .33, .56], roof: [.70, .27, .21], a: [.83, .67, .24], b: [.27, .50, .36], sl: [.80, .61, .20], deck: [.30, .32, .34], net: [.55, .20, .17], fl: [.45, .30, .26], f2: [.30, .39, .32] },
  { post: [.40, .29, .20], roof: [.33, .37, .30], a: [.60, .47, .33], b: [.72, .69, .61], sl: [.60, .61, .61], deck: [.36, .30, .25], net: [.24, .24, .24], fl: [.58, .47, .36], f2: [.42, .46, .33] },
  { post: [.55, .55, .54], roof: [.30, .46, .49], a: [.78, .62, .30], b: [.50, .52, .53], sl: [.74, .43, .23], deck: [.31, .32, .33], net: [.21, .31, .42], fl: [.46, .47, .47], f2: [.36, .49, .56] },
  { post: [.25, .36, .27], roof: [.45, .56, .28], a: [.54, .40, .27], b: [.62, .67, .42], sl: [.58, .64, .29], deck: [.32, .32, .29], net: [.28, .24, .19], fl: [.38, .46, .33], f2: [.60, .50, .37] },
  { post: [.62, .62, .60], roof: [.62, .33, .26], a: [.72, .72, .69], b: [.44, .55, .66], sl: [.63, .64, .65], deck: [.30, .31, .33], net: [.52, .24, .20], fl: [.51, .30, .25], f2: [.62, .55, .44] },
].map(pal);
// exercise machines: frame, moving parts, seats and pads, floor, floor 2
const GYM = [
  { p: [.17, .31, .24], s: [.72, .60, .24], t: [.20, .20, .21], fl: [.46, .33, .29], f2: [.38, .42, .38] }, { p: [.22, .29, .42], s: [.62, .63, .63], t: [.55, .24, .19], fl: [.42, .43, .43], f2: [.33, .41, .47] },
  { p: [.44, .44, .44], s: [.72, .42, .20], t: [.19, .20, .22], fl: [.52, .43, .34], f2: [.41, .44, .35] }, { p: [.33, .25, .19], s: [.60, .53, .42], t: [.24, .23, .22], fl: [.40, .44, .36], f2: [.52, .38, .31] },
].map(pal);
const STEEL = lin([.60, .61, .61]), GALV = lin([.48, .50, .50]), KERB = lin([.60, .59, .56]), RUB = lin([.13, .13, .14]), WHITE = lin([.84, .84, .81]);
const TIMBER = [[.41, .30, .21], [.46, .35, .25], [.37, .28, .21]].map(lin), STONE = lin([.60, .59, .56]), JOINT = lin([.40, .39, .37]);

// kind of yard. known: a playground stands or will be drawn there, or no playground is likely (square, historic place, hill top ...)
export const kindOf = (h, known) => known || h < .45 ? 'gym' : h < .84 ? 'play' : 'swing';

// round plate as a regular corner shape of 2 n sides: n turned strips, each lift above the one below
function disc(m, x, y, z, r, th, col, n, lift = .001, whole = 2) { for (let i = 0; i < n; i++) { m.lod = i < whole ? 0 : 1; m.box(x, y + i * lift, z, [2 * r * cos(PI / 2 / n), th, 2 * r * sin(PI / 2 / n)], col, 0, i * PI / n); } m.lod = 0; }
// poured floor: base colour, round fields [x, z, radius] of the second colour, granite kerb. deep: how far the sides reach down
function floor(m, deep, fl, f2, fields) {
  m.box(0, -deep / 2, 0, [HX * 2 - .1, deep, HZ * 2 - .1], fl);
  fields.forEach(([x, z, r], j) => disc(m, x, .004 + j * .015, z, r, .016, f2, 5, .003));
  m.lod = 1; for (const s of [-1, 1]) { m.box(0, .02 - deep / 2, s * (HZ - .06), [HX * 2, deep + .04, .12], KERB); m.box(s * (HX - .06), .02 - deep / 2, 0, [.12, deep + .04, HZ * 2 - .24], tint(KERB, .94)); } m.lod = 0;
}
// two decks (1.2 and 1.35 m) under roofs, a plank bridge, slide, net, stairs and a climbing wall
function play(m, C, v) {
  const D = .56, A = [-1.55, 1.2], B = [.35, 1.35], top = 2.05, barrel = v(5) < .5;
  for (const [i, [x, h]] of [A, B].entries()) {
    for (const a of [-1, 1]) for (const b of [-1, 1]) { m.box(x + a * D, (h + top) / 2 - .02, b * D, [.11, h + top + .04, .11], C.post); m.post(x + a * D, b * D, .08, h + top); m.lod = 2; m.box(x + a * D, .03, b * D, [.2, .05, .2], tint(C.post, .7)); m.lod = 0; }
    m.box(x, h - .05, 0, [1.12, .1, 1.12], tint(C.post, .8)); m.lod = 1; m.box(x, h + .012, 0, [1.1, .024, 1.1], C.deck); m.lod = 0;
    if (barrel === !i) for (let k = 0; k < 5; k++) { const a = (k - 2) * .56, w = .47; m.box(x, h + top + .5 * cos(a) - .28, .8 * sin(a), [1.6, .05, w], tint(C.roof, [.86, .95, 1.05, 1, .9][k]), a * .72); } // curved roof
    else { for (const s of [-1, 1]) m.box(x, h + top + .27, s * .42, [1.66, .05, 1.0], tint(C.roof, s > 0 ? 1.04 : .88), s * .6); m.lod = 1; m.box(x, h + top + .56, 0, [1.7, .07, .12], tint(C.roof, .72)); for (const s of [-1, 1]) m.box(x + s * .56, h + top + .14, 0, [.05, .3, .62], C.a); m.lod = 0; }
  }
  // panels: closed plastic boards with a window, or upright bars
  const panel = (x, y, z, turn, c, o) => { const s = turn ? 1 : 0; m.box(x, y + .46, z, [1.0, .72, .035], c, 0, turn); m.lod = 2; m.box(x, y + .5, z, [.36, .36, .05], o, 0, turn); m.box(x, y + .86, z, [1.02, .06, .06], tint(c, .8), 0, turn); m.lod = 0; };
  panel(A[0], A[1], -D, 0, C.a, C.b); panel(B[0], B[1], D, 0, C.b, C.sl); if (v(6) < .6) panel(B[0], 0.05, D, 0, C.a, C.roof);
  // bridge
  const x0 = A[0] + D, x1 = B[0] - D, L = x1 - x0, at = t => A[1] + (B[1] - A[1]) * t - .09 * sin(t * PI);
  m.lod = 1; for (let k = 0; k < 4; k++) { const t = (k + .5) / 4; m.box(x0 + L * t, at(t) - .02, 0, [L / 4 - .02, .05, .9], k & 1 ? C.deck : tint(C.deck, 1.25)); }
  for (const s of [-1, 1]) { m.bar([x0, A[1] + .8, s * .5], [x1, B[1] + .8, s * .5], .045, C.post); m.bar([x0, A[1] + .08, s * .5], [x1, B[1] + .08, s * .5], .045, C.post); m.lod = 2; for (let k = 1; k < 5; k++) { const x = x0 + L * k / 5; m.bar([x, A[1] + .1, s * .5], [x, A[1] + .85, s * .5], .02, C.net); } m.lod = 0; }
  // slide: bed and two sides in three stretches, the last nearly level
  const P = [[B[0] + D - .02, B[1] + .02], [B[0] + D + .24, B[1] - .05], [2.38, .34], [3.02, .2]];
  for (let i = 0; i < 3; i++) { const [a, h] = P[i], [b, g] = P[i + 1]; m.bar([a, h, 0], [b, g, 0], [.5, .035], tint(C.sl, 1.12)); for (const s of [-1, 1]) { m.lod = i === 1 ? 0 : 1; m.bar([a, h + .07, s * .26], [b, g + .07, s * .26], [.035, .2], tint(C.sl, .92)); } m.lod = 0; }
  m.lod = 1; m.box(3.02, .1, 0, [.06, .2, .3], C.post); m.bar([1.75, 0, 0], [1.75, .72, 0], .06, C.post); m.solid(1.6, 0, .72, .3, 1.1); m.solid(2.7, 0, .38, .3, .4);
  for (const s of [-1, 1]) m.box(B[0] + D + .1, B[1] + .34, s * .32, [.42, .64, .04], C.b); m.bar([B[0] + D, B[1] + .78, -.5], [B[0] + D, B[1] + .78, .5], .045, C.post); m.lod = 1;
  // net from the low deck
  const n0 = A[0] - D, n1 = n0 - .82, nt = (t, z) => [n0 + (n1 - n0) * t, A[1] - A[1] * t, z];
  for (const s of [-1, 1]) { m.bar(nt(0, s * .52), nt(1, s * .52), .05, C.post); m.bar([n0, A[1], s * .52], [n0, A[1] + .8, s * .52], .045, C.post); }
  m.lod = 2; for (let i = 0; i < 4; i++) m.bar(nt(0, -.33 + i * .22), nt(1, -.33 + i * .22), .022, C.net); for (let j = 1; j < 6; j++) m.bar(nt(j / 6, -.52), nt(j / 6, .52), .022, C.net); m.lod = 1; m.solid(n0 - .4, 0, .3, .5, .7);
  // stairs to the low deck, climbing wall with holds at the high one
  const N = 5, run = 1.2;
  for (const s of [-1, 1]) { m.bar([A[0] + s * .42, A[1] - .06, D], [A[0] + s * .42, .04, D + run], [.04, .16], C.post); m.bar([A[0] + s * .42, A[1] + .8, D], [A[0] + s * .42, .85, D + run], .04, C.post); m.bar([A[0] + s * .42, 0, D + run], [A[0] + s * .42, .87, D + run], .04, C.post); }
  for (let i = 1; i < N; i++) m.box(A[0], A[1] * (1 - i / N), D + run * i / N, [.8, .04, .23], C.deck); m.solid(A[0], D + run * .55, .42, run * .5, .8);
  m.lod = 0; m.bar([B[0], B[1], -D - .02], [B[0], 0, -D - .5], [1.04, .05], C.a); m.lod = 2;
  for (let i = 0; i < 8; i++) { const t = (i + .7) / 8.4, x = (i % 2 ? .24 : -.26) + (v(20 + i) - .5) * .24; m.box(B[0] + x, B[1] * (1 - t), -D - .06 - .48 * t, [.11, .08, .08], [C.sl, C.b, C.roof][i % 3], .3, i); } m.lod = 0; m.solid(B[0], -D - .3, .52, .25, .9);
  // sand toys or a spring rider do not fit: a low bench step for parents at the free corner
  m.lod = 1; m.box(2.55, .4, -1.72, [1.3, .06, .36], TIMBER[1]); for (const s of [-1, 1]) m.box(2.55 + s * .45, .19, -1.72, [.1, .38, .3], KERB); m.solid(2.55, -1.72, .65, .18, .45); m.lod = 0;
}
// two seats under a beam on splayed legs, guard rails, two spring riders beside it
function swing(m, C, v) {
  const X = -1.35, H = 2.3, w = 1.5, c = C.post;
  for (const s of [-1, 1]) { for (const q of [-1, 1]) { m.bar([X + s * w, H, 0], [X + s * (w + .12), -.05, q * .85], .08, c); m.post(X + s * (w + .1), q * .78, .08, 1.6); } m.lod = 1; m.bar([X + s * (w + .07), .9, -.52], [X + s * (w + .07), .9, .52], .05, c); m.lod = 0; }
  m.bar([X - w - .08, H, 0], [X + w + .08, H, 0], .1, c);
  for (const s of [-1, 1]) {
    const a = (v(s + 8) - .5) * .18, y = H - 1.8 * cos(a), z = 1.8 * sin(a), x = X + s * .74, baby = s > 0 && v(12) < .5;
    m.lod = 1; m.box(x, y, z, [.46, .04, .18], RUB); if (baby) for (const q of [-1, 1]) { m.box(x, y + .12, z + q * .12, [.4, .16, .03], RUB); m.box(x + q * .2, y + .12, z, [.03, .16, .24], RUB); }
    for (const e of [-1, 1]) { m.bar([x + e * .22, y + .02, z], [x + e * .22, H, 0], .022, STEEL); m.lod = 2; m.box(x + e * .22, H - .07, 0, [.05, .1, .05], GALV); m.lod = 1; }
  }
  m.lod = 0; for (const q of [-1, 1]) { const z = q * 1.75; m.lod = 1; for (const e of [-1, 1]) { m.box(X + e * 1.45, .3, z, [.05, .62, .05], C.a); m.post(X + e * 1.45, z, .05, .62); } m.lod = 0; m.bar([X - 1.47, .61, z], [X + 1.47, .61, z], .05, C.a); m.lod = 1; m.bar([X - 1.45, .33, z], [X + 1.45, .33, z], .04, C.a); m.solid(X, z, 1.45, .04, .6); } m.lod = 0;
  for (const [i, z] of [-1.05, 1.0].entries()) {
    const x = 1.9 + i * .35, t = i ? .5 : -.35, col = i ? C.b : C.sl, co = cos(t), si = sin(t), B = (lx, y, lz, sz, k, p) => m.box(x + co * lx + si * lz, y, z - si * lx + co * lz, sz, k, p, t);
    m.lod = 1; B(0, .03, 0, [.32, .06, .32], GALV); for (let k = 0; k < 4; k++) B(0, .1 + k * .07, 0, [.17, .035, .17], k & 1 ? RUB : tint(GALV, .6)); // spring
    for (const s of [-1, 1]) { m.lod = s > 0 ? 0 : 1; B(s * .13, .5, 0, [.035, .24, .78], col); m.lod = 1; B(s * .13, .7, .3, [.035, .34, .24], tint(col, 1.06), .25); B(s * .13, .84, .42, [.035, .15, .2], col); B(s * .13, .64, -.32, [.035, .2, .12], tint(col, .9), -.4); }
    B(0, .6, -.06, [.24, .04, .3], C.a); m.lod = 2; B(0, .78, .2, [.5, .032, .032], RUB); B(0, .42, .08, [.5, .032, .032], STEEL); m.lod = 0; m.post(x, z, .22, .9);
  }
}
// pull-up bars of two heights, waist twister, air walker, shoulder wheels, sit-up benches
function gym(m, G) {
  const { p, s, t } = G, mast = (x, z, h = 1.8) => { m.box(x, h / 2, z, [.12, h, .12], p); m.lod = 1; m.box(x, h + .02, z, [.09, .05, .09], tint(p, .75)); m.lod = 2; m.box(x, .025, z, [.24, .05, .24], GALV); m.box(x, 1.42, z + .07, [.2, .28, .012], WHITE); m.box(x, 1.5, z + .078, [.16, .06, .006], s); m.lod = 0; m.post(x, z, .1, h); };
  // bars along the back
  for (const [x, h] of [[-3.0, 2.1], [-1.75, 2.1], [-.5, 1.75]]) { m.box(x, h / 2, -1.45, [.09, h, .09], p); m.post(x, -1.45, .08, h); }
  m.bar([-3.0, 2.05, -1.45], [-1.75, 2.05, -1.45], .036, STEEL); m.bar([-1.75, 1.7, -1.45], [-.5, 1.7, -1.45], .036, STEEL);
  // twister: three round plates about a mast with a ring of handles
  mast(-2.35, .75); m.lod = 1; for (const a of [.35, 2.45, 4.54]) { const x = -2.35 + .5 * sin(a), z = .75 + .5 * cos(a); m.lod = 1; m.box(x, .08, z, [.1, .16, .1], p); disc(m, x, .18, z, .19, .04, s, 4, .001, 0); m.post(x, z, .13, .25); }
  m.lod = 1; m.bar([-2.75, 1.12, .75], [-1.95, 1.12, .75], .036, STEEL); m.bar([-2.35, 1.12, .45], [-2.35, 1.12, 1.15], .036, STEEL); m.lod = 0;
  // air walker: beam on two posts, a pair of swinging legs with foot plates, hand rail before it
  for (const e of [-1, 1]) { m.box(-.05 + e * .72, .62, .7, [.1, 1.24, .1], p); m.post(-.05 + e * .72, .7, .09, 1.24); } m.bar([-.8, 1.2, .7], [.7, 1.2, .7], .08, p);
  for (const e of [-1, 1]) { const x = -.05 + e * .28, z = .7 + e * .3; m.bar([x, 1.2, .7], [x, .2, z], .05, s); m.lod = 1; m.box(x + e * .02, .17, z, [.16, .035, .36], RUB); m.bar([x, 1.2, .7], [x, 1.55, .7 - e * .1], .032, STEEL); m.lod = 2; m.bar([x - .09, 1.55, .7 - e * .1], [x + .09, 1.55, .7 - e * .1], .036, RUB); m.lod = 0; }
  m.solid(-.05, .7, .7, .3, 1.2);
  // shoulder wheels on both sides of a mast
  mast(1.35, .95); for (const e of [-1, 1]) { const z = .95, x = 1.35 + e * .13; m.lod = 1; for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * 2 * PI, b = PI / 8, q = o => [x, 1.2 + .34 * sin(a + o), z + .34 * cos(a + o)]; m.bar(q(-b), q(b), .034, s); } m.lod = 2; for (let k = 0; k < 3; k++) { const a = k / 3 * PI + .4; m.bar([x, 1.2 - .33 * sin(a), z - .33 * cos(a)], [x, 1.2 + .33 * sin(a), z + .33 * cos(a)], .026, STEEL); } m.lod = 0; }
  m.lod = 1; m.bar([1.18, 1.2, .95], [1.52, 1.2, .95], .07, p); m.solid(1.35, .95, .2, .36, 1.5);
  // two sit-up benches side by side, feet bar at the high end
  for (const x of [1.6, 2.5]) { m.lod = 0; m.bar([x, .30, -1.75], [x, .52, -.85], [.36, .05], t); m.lod = 1; m.bar([x, .52, -.85], [x, .42, -.45], [.36, .05], t); for (const z of [-1.55, -.75]) m.box(x, .2, z, [.06, .42, .06], p); m.bar([x, .28, -1.7], [x, .44, -.6], .05, p); m.bar([x, .4, -.42], [x, .8, -.34], .045, p); m.bar([x - .18, .78, -.34], [x + .18, .78, -.34], .07, RUB); m.solid(x, -1.05, .2, .65, .55); }
  // rules of use on a small board
  m.lod = 1; for (const e of [-1, 1]) m.box(2.85 + e * .24, .85, 1.75, [.045, 1.7, .045], GALV); m.lod = 0; m.box(2.85, 1.32, 1.75, [.62, .7, .03], WHITE); m.lod = 1; m.box(2.85, 1.59, 1.767, [.62, .13, .006], tint(p, 1.3)); m.lod = 2; for (let i = 0; i < 5; i++) m.box(2.8, 1.45 - i * .075, 1.767, [.46 - (i % 3) * .05, .02, .005], GALV); m.lod = 0; m.solid(2.85, 1.75, .3, .05, 1.7);
}
export function yard(m, kind, deep, v) {
  const C = PLAY[(v(1) * 5) | 0], G = GYM[(v(2) * 4) | 0];
  if (kind === 'gym') { floor(m, deep, G.fl, G.f2, [[-1.9, .3, 1.7], [1.7, -.1, 1.9]]); gym(m, G); } else if (kind === 'play') { floor(m, deep, C.fl, C.f2, [[-1.5, .15, 1.9], [1.9, .1, 1.45]]); play(m, C, v); } else { floor(m, deep, C.fl, C.f2, [[-1.35, 0, 1.95], [2.05, 0, 1.2]]); swing(m, C, v); }
}
// pergola (파고라), 4.4 m square: paved floor with a kerb, posts in steel shoes, double beams, knee braces, cross rafters and slats
export function pergola(m, deep, v) {
  const T = TIMBER[(v(3) * 3) | 0], T2 = tint(T, .82), a = 1.95;
  m.box(0, -deep / 2, 0, [4.3, deep, 4.3], STONE); m.lod = 1; for (const s of [-1, 1]) { m.box(0, .01 - deep / 2, s * 2.15, [4.4, deep + .03, .1], KERB); m.box(s * 2.15, .01 - deep / 2, 0, [.1, deep + .03, 4.2], KERB); }
  m.lod = 2; for (let i = 1; i < 7; i++) { const q = -2.1 + i * .6; m.box(q, 0, 0, [.012, .008, 4.2], JOINT); m.box(0, 0, q, [4.2, .008, .012], JOINT); } m.lod = 0;
  for (const x of [-a, a]) for (const z of [-a, a]) { m.box(x, 1.25, z, [.17, 2.5, .17], T); m.lod = 1; m.box(x, .08, z, [.24, .16, .24], GALV); m.post(x, z, .12, 2.5); m.bar([x, 1.95, z], [x, 2.5, z - Math.sign(z) * .55], .08, T2); m.bar([x, 1.95, z], [x - Math.sign(x) * .55, 2.5, z], .08, T2); m.lod = 0; }
  for (const x of [-a, a]) for (const s of [-1, 1]) { m.lod = s > 0 ? 0 : 1; m.box(x + s * .115, 2.56, 0, [.055, .2, 4.9], T); }
  m.lod = 1; for (const z of [-a, 0, a]) m.box(0, 2.72, z, [4.9, .15, .07], T2);
  for (let k = 0; k < 13; k++) { m.lod = k & 1; m.box(-2.28 + k * .38, 2.83, 0, [.09, .07, 4.8], k & 1 ? T : tint(T, 1.08)); } m.lod = 0;
}
// a maker that writes boxes [x, y, z, yaw, sx, sy, sz, colour, pitch, lod] and solids of a piece at (px, pz, yaw) with its floor at gy
export function maker(px, pz, yaw, gy, boxes, coll) {
  const c = cos(yaw), s = sin(yaw), at = (x, z) => [px + c * x + s * z, pz - s * x + c * z];
  const m = {
    lod: 0, at,
    box(x, y, z, sz, col, p = 0, turn = 0) { const [a, b] = at(x, z); boxes.push([a, gy + y, b, yaw + turn, ...sz, col, p, m.lod]); },
    // thick: side of a square bar, or [width, height] of a board
    bar(p, q, thick, col) { const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], h = hypot(dx, dz), [w, t] = Array.isArray(thick) ? thick : [thick, thick]; m.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, [w, t, hypot(h, dy)], col, -atan2(dy, h), atan2(dx, dz)); },
    solid(x, z, hx, hz, top, more) { const P = []; for (const [i, j] of [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]]) P.push(...at(x + i, z + j)); const X = [P[0], P[2], P[4], P[6]], Z = [P[1], P[3], P[5], P[7]]; coll.push({ pts: new Float32Array(P), x0: min(...X), z0: min(...Z), x1: max(...X), z1: max(...Z), top: gy + top, spark: 1, ...more }); },
    post(x, z, r, top) { m.solid(x, z, r, r, top); },
    // floor to stand on: it lifts the feet and stops nobody (streamer.js roofAt, ledge)
    ground(hx, hz) { m.solid(0, 0, hx, hz, 0, { walkableRoof: true, ledge: 1, lb: gy, spark: 0 }); },
  };
  return m;
}
