// Worked stone, wood and paper: reliquary niche, stele with Buddhas, lantern held by two lions, moulds for daggers, a zither, a dugout, an album, a pagoda for the yard.
// Published: heights, lengths, sides and parts. ESTIMATED: thickness, mouldings, the drawing on the pages (an abstract sheet, not a copy of the album).
import { rough, spline } from '../forms.js';
const { abs, cos, max, min, PI, sin } = Math;
const GRANITE = [.62, .6, .55], PALE = [.7, .68, .62], WOOD = [.42, .29, .18], LACQUER = [.16, .1, .07];
const grain = (c, k = .22, q = 1.3) => (i, j) => c.map(v => v * (1 - k / 2 + k * rough(i * q + 3, j * q)));

/** Niche for relics: a block with a rounded head and an arched hollow, ten characters down each side */
export function niche(F, { h, w }) {
  const r = w / 2, a0 = h - r, D = w / 2, arch = (k, y0, top, n = 14) => [[-k, y0], ...Array.from({ length: n + 1 }, (_, i) => { const a = PI - PI * i / n; return [cos(a) * k, top - k + sin(a) * k]; }), [k, y0]];
  const outer = [[-r, 0], ...Array.from({ length: 15 }, (_, i) => { const a = PI - PI * i / 14; return [cos(a) * r, a0 + sin(a) * r]; }), [r, 0]], hole = arch(w * .29, h * .16, h * .16 + .45), rim = arch(w * .33, h * .13, h * .16 + .48);
  F.as('stone');
  const n = outer.length, col = grain(GRANITE), at = (P, z) => P.map(([x, y]) => [x, y, z]), band = (A, B, c) => { for (let i = 0; i + 1 < n; i++) F.quad(B[i], B[i + 1], A[i + 1], A[i], c); };
  band(at(outer, D), at(rim, D), GRANITE); band(at(rim, D), at(rim, D - .035), PALE); band(at(rim, D - .035), at(hole, D - .035), GRANITE); band(at(hole, D - .035), at(hole, D - .3), [.5, .48, .44]);
  { const k = w * .29, y0 = h * .16, top = y0 + .45 - k, rows = Array.from({ length: 13 }, (_, i) => { const y = y0 + .45 * i / 12, half = k * (y > top ? max(0, 1 - ((y - top) / k) ** 2) ** .5 : 1); return Array.from({ length: 9 }, (_, j) => [(j / 4 - 1) * half, y, D - .3]); }); F.skin(rows, [.36, .35, .32]); }
  F.quad([-r, 0, D], [r, 0, D], [rim[n - 1][0], rim[n - 1][1], D], [rim[0][0], rim[0][1], D], GRANITE).quad([rim[0][0], rim[0][1], D], [rim[n - 1][0], rim[n - 1][1], D], [hole[n - 1][0], hole[n - 1][1], D - .3], [hole[0][0], hole[0][1], D - .3], PALE);
  F.skin([at(outer, -D), at(outer, D)].map(q => q.slice().reverse()), col); F.plate(outer.slice().reverse(), .002, GRANITE, (x, y) => [x, y, -D]);
  for (const e of [-1, 1]) for (let i = 0; i < 10; i++) for (let q = 0; q < 4; q++) { const s = .016, up = (i + q) % 2; F.box(e * w * .42 + (up ? ((q % 3) - 1) * s * .5 : 0), h * .72 - i * .05 + (up ? 0 : q * s * .5), D, up ? .003 : s * 1.2, up ? s * 1.6 : .003, .0016, [.3, .29, .26]); }
}

/** Stele with a Buddha between attendants under a pointed halo */
export function buddhaStele(F, { h }) {
  const w = h * .62, d = h * .4, C = [.5, .44, .36], L = C.map(v => v * 1.22);
  F.as('stone').box(0, 0, 0, w, h, d, C, { top: .9 });
  F.on({ z: d / 2 - h * .002, rx: -.02 }, () => {
    for (const e of [-1, 1]) F.box(e * w * .43, h * .06, 0, w * .07, h * .86, h * .03, L);
    F.box(0, h * .02, 0, w * .92, h * .07, h * .05, L).box(0, h * .92, 0, w * .84, h * .05, h * .035, L);
    F.plate(spline([[-w * .34, h * .16], [-w * .36, h * .45], [-w * .27, h * .68], [0, h * .9], [w * .27, h * .68], [w * .36, h * .45], [w * .34, h * .16]], 5).reverse(), h * .02, C.map(v => v * 1.08));
    for (const k of [.13, .1]) F.tube(Array.from({ length: 25 }, (_, i) => [cos(i / 24 * 2 * PI) * h * k, h * .57 + sin(i / 24 * 2 * PI) * h * k, h * .013]), h * .006, L, { seg: 5, caps: false });
    const body = (x, y, s, sit) => {
      F.ball(x, y + s * 2.9, h * .03, [s * .44, s * .54, s * .4], L).ball(x, y + s * 3.45, h * .024, s * .22, C).ball(x, y + s * 1.6, h * .02, [s * .8, s * 1.05, s * .42], L);
      if (sit) F.ball(x, y + s * .5, h * .035, [s * 1.35, s * .5, s * .6], L).box(x, y - s * .75, h * .02, s * 2.5, s * .8, s * .9, L); else F.tube([[x, y - s * 1.9, h * .012], [x, y + s * 1.2, h * .016]], [s * .66, s * .6], L, { seg: 9 }).ball(x, y - s * 2.05, h * .014, [s * .85, s * .3, s * .5], L);
      for (let i = 0; i < 3; i++) F.tube(spline([[x - s * .6, y + s * (1.7 - i * .45), h * .035], [x, y + s * (1.25 - i * .45), h * .05], [x + s * .6, y + s * (1.7 - i * .45), h * .035]], 3), s * .05, C, { seg: 4 });
    };
    body(0, h * .3, h * .072, true);
    for (const e of [-1, 1]) { body(e * w * .22, h * .27, h * .045, false); body(e * w * .36, h * .24, h * .04, false); F.ball(e * w * .13, h * .49, h * .012, h * .026, L).ball(e * w * .32, h * .72, h * .01, [h * .05, h * .024, h * .014], L); F.tube(spline([[e * w * .3, h * .74, h * .012], [e * w * .22, h * .82, h * .012], [e * w * .27, h * .88, h * .012]], 4), h * .007, L, { seg: 5 }); }
    for (let i = 0; i < 7; i++) F.ball((i - 3) * w * .095, h * .12, h * .025, [w * .042, h * .03, h * .012], L);
  });
}

/** Lantern: two lions stand breast to breast on a lotus and carry the fire chamber (h over all) */
export function lionLantern(F, { h }) {
  const s = h / 2.5, G = grain(PALE, .3), P = PALE, oct = (r, a = PI / 8) => Array.from({ length: 9 }, (_, i) => [sin(a + i / 8 * 2 * PI) * r, cos(a + i / 8 * 2 * PI) * r]);
  const prism = (r0, r1, y0, y1, c = G) => { const A = oct(r0), B = oct(r1); for (let i = 0; i < 8; i++) F.quad([A[i][0], y0, A[i][1]], [A[i + 1][0], y0, A[i + 1][1]], [B[i + 1][0], y1, B[i + 1][1]], [B[i][0], y1, B[i][1]], c(i, 1)); }, lid = (r, y, up = 1) => { const A = oct(r); for (let i = 0; i < 8; i++) up > 0 ? F.tri([0, y, 0], [A[i][0], y, A[i][1]], [A[i + 1][0], y, A[i + 1][1]], P) : F.tri([0, y, 0], [A[i + 1][0], y, A[i + 1][1]], [A[i][0], y, A[i][1]], P); };
  const petals = (r, y, n, up, size) => { for (let i = 0; i < n; i++) { const a = (i + .5) / n * 2 * PI; F.on({ x: sin(a) * r, y, z: cos(a) * r, ry: a, rx: up ? -.55 : .75 }, () => F.ball(0, 0, 0, [r * PI / n * .92, size, size * .34], P, { seg: 8, rows: 5 })); } };
  F.as('stone').box(0, 0, 0, s * .98, s * .14, s * .98, P);
  prism(s * .44, s * .44, s * .14, s * .36); lid(s * .44, s * .36);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; F.on({ x: sin(a) * s * .407, y: s * .25, z: cos(a) * s * .407, ry: a }, () => F.ball(0, 0, 0, [s * .1, s * .05, s * .006], P.map(v => v * .72), { seg: 10, rows: 4 })); }
  petals(s * .33, s * .41, 8, false, s * .12); F.lathe([[s * .4, s * .36], [s * .3, s * .47], [s * .26, s * .49, 1], [0, s * .49]], P, { seg: 24 });
  for (const e of [-1, 1]) F.on({ y: s * .49, ry: e > 0 ? 0 : PI }, () => { // hind legs on the lotus, breast to the other lion, forepaws under the upper stone
    F.tube(spline([[0, .2, .235], [0, .42, .185], [0, .62, .125], [0, .8, .1]].map(p => p.map(v => v * s)), 5), t => s * (.105 + .02 * sin(t * PI)), G, { seg: 12 });
    F.ball(0, s * .87, s * .13, [s * .105, s * .115, s * .115], P).ball(0, s * .93, s * .05, [s * .07, s * .055, s * .07], P).ball(0, s * .93, s * .17, [s * .125, s * .12, s * .08], P.map(v => v * .88));
    for (const x of [-1, 1]) {
      F.tube(spline([[x * .07, .26, .24], [x * .115, .16, .19], [x * .1, .08, .24], [x * .1, .02, .19]].map(p => p.map(v => v * s)), 4), t => s * (.065 - .025 * t), P, { seg: 8 }).ball(x * s * .1, s * .025, s * .16, [s * .045, s * .03, s * .07], P);
      F.tube(spline([[x * .08, .68, .12], [x * .13, .82, .08], [x * .12, 1.0, .06]].map(p => p.map(v => v * s)), 4), t => s * (.05 - .016 * t), P, { seg: 8 }).ball(x * s * .12, s * 1.01, s * .06, [s * .045, s * .028, s * .05], P).ball(x * s * .08, s * .95, s * .13, [s * .025, s * .04, s * .02], P);
    }
    F.tube(spline([[0, .24, .32], [0, .36, .37], [0, .5, .3], [0, .45, .25]].map(p => p.map(v => v * s)), 5), s * .024, P, { seg: 7 });
    for (let i = 0; i < 8; i++) F.tube([[(i - 3.5) * s * .025, s * .98, s * .22], [(i - 3.5) * s * .032, s * .78, s * .215]], s * .012, P.map(v => v * .8), { seg: 5 });
  });
  const y = s * 1.5;
  petals(s * .31, y + s * .05, 16, true, s * .1); F.lathe([[s * .2, y - s * .01], [s * .3, y + s * .04], [s * .37, y + s * .1]], P, { seg: 24 }); prism(s * .4, s * .4, y + s * .09, y + s * .16); lid(s * .4, y + s * .16); lid(s * .4, y + s * .09, -1);
  const c0 = y + s * .16, c1 = c0 + s * .36, A = oct(s * .235);
  for (let i = 0; i < 8; i++) { // fire chamber with four windows
    const [a, b] = [A[i], A[i + 1]], q = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], wall = (t0, t1, y0, y1) => F.quad([q(t0)[0], y0, q(t0)[1]], [q(t1)[0], y0, q(t1)[1]], [q(t1)[0], y1, q(t1)[1]], [q(t0)[0], y1, q(t0)[1]], P);
    if (i % 2) { wall(0, 1, c0, c1); continue; }
    wall(0, .24, c0, c1); wall(.76, 1, c0, c1); wall(.24, .76, c0, c0 + s * .06); wall(.24, .76, c1 - s * .05, c1);
  }
  prism(s * .17, s * .17, c0, c1, () => [.12, .11, .1]);
  const roof = (r0, y0, r1, y1) => F.skin(Array.from({ length: 6 }, (_, i) => { const t = i / 5; return Array.from({ length: 33 }, (_, j) => { const a = -(j / 32) * 2 * PI, k = cos(PI / 8) / cos(((((a % (PI / 4)) + PI / 4) % (PI / 4)) - PI / 8)), r = (r1 + (r0 - r1) * (1 - t) ** 1.5) * k; return [-sin(a) * r, y0 + (y1 - y0) * t + s * .05 * (k - .92) * (1 - t) ** 2 * 6, cos(a) * r]; }); }), G);
  prism(s * .43, s * .45, c1, c1 + s * .06); lid(s * .43, c1, -1); roof(s * .45, c1 + s * .06, s * .09, c1 + s * .27);
  F.lathe([[s * .09, c1 + s * .27], [s * .12, c1 + s * .3], [s * .06, c1 + s * .33], [s * .05, c1 + s * .35], [s * .085, c1 + s * .4], [s * .05, h - s * .02], [0, h]], P, { seg: 14 });
}

/** A pair of stone moulds for slender bronze daggers. l long, w wide */
export function moulds(F, { l, w }) {
  const C = [.55, .52, .44], b = w * 1.9;
  for (const e of [-1, 1]) F.as('stone').on({ x: e * b * .75, y: .012, ry: e * .05 }, () => {
    F.box(0, 0, 0, b, b * .55, l, C);
    const y = b * .55 + .0006, S = [[0, -.46], [.16, -.36], [.27, -.12], [.18, .02], [.3, .14], [.32, .3], [.1, .335], [.09, .42]], c = [.33, .31, .27];
    for (let i = 0; i + 1 < S.length; i++) for (const s of [-1, 1]) { const [[x0, z0], [x1, z1]] = [S[i], S[i + 1]], P = [[0, y, z0 * l], [0, y, z1 * l], [s * x1 * b, y, z1 * l], [s * x0 * b, y, z0 * l]]; s > 0 ? F.quad(...P, c) : F.quad(...P.reverse(), c); }
    F.tube([[0, y, -l * .44], [0, y, l * .33]], w * .05, C, { seg: 6 });
  });
}

/** Zither of cherry wood under lacquer from the marsh of Sinchang-dong: a hollowed board with pegs at one end. Lies along x */
export function zither(F, { l, w }) {
  const half = x => w / 2 * (x < -.25 ? .62 + .38 * min(1, (x + .5) / .12) : x < .3 ? 1 - .1 * (x + .25) : .94 - .9 * (x - .3)), n = 30, C = (i, j) => LACQUER.map((v, k) => v + [.28, .2, .12][k] * (rough(i * .8, j * 2.4) > .62 ? .8 : .1));
  F.as('wood').on({ y: .05, rx: .16 }, () => {
    const row = (dy, k) => Array.from({ length: n + 1 }, (_, i) => { const x = i / n - .5; return [x * l, dy + .012 * sin(PI * (x + .5)), half(x) * k]; });
    F.skin([row(-.012, 1), row(.018, 1), row(.026, .8), row(.03, 0), row(.026, -.8), row(.018, -1), row(-.012, -1), row(-.03, -.5), row(-.034, 0), row(-.03, .5), row(-.012, 1)], C);
    for (let i = 0; i < 10; i++) { const z = (i - 4.5) * w * .075; F.as('wood').tube([[-l * .44, .012, z * .8], [-l * .44, .045, z * .8]], .004, WOOD, { seg: 6 }); }
    F.box(l * .36, .024, 0, .016, .014, w * .7, WOOD);
  });
  for (const e of [-1, 1]) F.box(e * l * .28, 0, 0, .05, .035, w * .7, [.75, .75, .72]);
}

/** What is left of the dugout of Bibong-ri: a thin trough of pine without its ends. Lies along x */
export function dugout(F, { l, w }) {
  const n = 40, edge = (x, s) => w / 2 * (.96 - .5 * max(0, abs(x) - .3) * 2) - w * .24 * max(0, rough(x * 9 + s * 5, s * 3 + 4) - .46), C = (i, j) => [.33, .23, .15].map(v => v * (.62 + .8 * rough(i * .9, j * .35)));
  const row = (a, inner) => Array.from({ length: n + 1 }, (_, i) => { const x = i / n - .5, k = edge(x, a > 0 ? 1 : 2), t = inner ? .028 : 0; return [x * l, .16 * (1 - cos(a)) * (abs(a) > 1.2 ? .7 + .5 * rough(x * 13, a) : 1) + t, sin(a) * (k - t)]; });
  const A = Array.from({ length: 11 }, (_, i) => -1.45 + i * .29);
  F.as('wood').on({ y: .12 }, () => {
    F.skin(A.map(a => row(a, false)), C); F.skin(A.map(a => row(a, true)).reverse(), C);
    for (const a of [A[0], A[10]]) { const [p, q] = [row(a, false), row(a, true)]; F.skin(a < 0 ? [q, p] : [p, q], C); }
    for (const i of [0, n]) F.skin([A.map(a => row(a, false)[i]), A.map(a => row(a, true)[i])].map(r => (i ? r : r.slice().reverse())), C);
  });
  for (const x of [-.36, -.12, .12, .36]) F.as('iron').box(x * l, 0, 0, .03, .12, w * .5, [.28, .28, .29]);
}

/** Album of painted sheets, open on a rest: title, square picture and rows of notes on each page. w, h: one page */
export function album(F, { w, h }) {
  const ink = [.2, .18, .16], red = [.62, .2, .14], paper = [.86, .8, .66];
  F.as('cloth').on({ y: .02, rx: -.5 }, () => {
    for (const e of [-1, 1]) F.on({ x: e * w * .5, ry: -e * .06 }, () => {
      F.box(0, 0, -.012, w, h, .02, [.8, .74, .6]).box(0, 0, -.026, w * 1.03, h * 1.02, .006, [.2, .26, .36]);
      const z = -.0015, line = (x0, y0, x1, y1, c, t = .0016) => F.ribbon([[x0 * w, y0 * h], [x1 * w, y1 * h]], t, .0008, c, (x, y, q) => [x, y, z + q]), rect = (x0, x1, y0, y1, c) => { line(x0, y0, x1, y0, c); line(x0, y1, x1, y1, c); line(x0, y0, x0, y1, c); line(x1, y0, x1, y1, c); };
      F.quad([-w * .48, h * .02, z - .0002], [w * .48, h * .02, z - .0002], [w * .48, h * .98, z - .0002], [-w * .48, h * .98, z - .0002], paper);
      rect(-.41, .41, .32, .85, red); rect(-.41, .41, .87, .95, red); rect(-.41, .41, .05, .3, red);
      for (let i = 0; i < 4; i++) line(-.2 + i * .13, .885, -.17 + i * .13, .935, ink, .012);
      for (let i = 0; i < 15; i++) for (let j = 0; j < 7; j++) if (rough(i * 3 + e, j * 5) > .3) line(-.37 + i * .053, .275 - j * .031, -.37 + i * .053, .255 - j * .031, ink, .006);
      const hill = (y, k, c, q) => F.ribbon(Array.from({ length: 15 }, (_, i) => [(-.4 + i * .057) * w, (y + k * sin((i / 14) * PI) * (.7 + .4 * rough(i, q)) ) * h]), .003, .0008, c, (x, v, d) => [x, v, z + d]);
      hill(.42, .1, [.35, .42, .36], 1); hill(.52, .16, [.3, .38, .42], 2 + e); hill(.63, .14, [.45, .5, .5], 7);
      for (let i = 0; i < 6; i++) { const x = -.3 + i * .11, y = .38 + .05 * rough(i, 9 + e); rect(x, x + .06, y, y + .025, ink); line(x - .01, y + .03, x + .07, y + .03, ink, .004); }
    });
  });
  F.as('wood').box(0, 0, -.12, w * 1.7, .02, .22, [.3, .22, .16]);
}

/** Stone pagoda of three storeys on a double base, for the yard. h over all, the finial is lost */
export function pagoda(F, { h }) {
  const s = h / 4.8, col = PALE, slab = (y, w, t, up = 1) => F.box(0, y, 0, w * s, t * s, w * s, col, { top: up });
  F.as('stone'); slab(-.4, 2.3, .52);
  slab(.12, 1.95, .34); for (const k of [-.93, -.32, .32, .93]) for (let q = 0; q < 4; q++) F.on({ ry: q * PI / 2 }, () => F.box(k * s, .12 * s, .975 * s, .12 * s, .34 * s, .03 * s, col));
  slab(.46, 2.14, .1, .97); slab(.56, 1.5, .05);
  slab(.61, 1.36, .82); slab(1.43, 1.66, .1, .96); slab(1.53, 1.06, .05);
  for (let q = 0; q < 4; q++) F.on({ ry: q * PI / 2 }, () => { for (const k of [-.63, 0, .63]) F.box(k * s, .61 * s, .68 * s, .1 * s, .82 * s, .03 * s, col); for (const k of [-.31, .31]) F.ball(k * s, .98 * s, .68 * s, [.14 * s, .2 * s, .05 * s], col).ball(k * s, 1.24 * s, .69 * s, [.07 * s, .085 * s, .06 * s], col).ball(k * s, .74 * s, .69 * s, [.17 * s, .06 * s, .05 * s], col); });
  let y = 1.58;
  for (const [w, t, e] of [[.92, .78, 1.42], [.8, .32, 1.26], [.7, .28, 1.1]]) {
    slab(y, w, t);
    for (let q = 0; q < 4; q++) F.on({ ry: q * PI / 2 }, () => { for (const k of [-1, 1]) F.box(k * (w / 2 - .06) * s, y * s, w / 2 * s, .11 * s, t * s, .025 * s, col); if (w > .9) F.ball(0, (y + .3) * s, w / 2 * s, [.15 * s, .16 * s, .05 * s], col).ball(0, (y + .52) * s, w / 2 * s, [.065 * s, .075 * s, .055 * s], col); });
    y += t;
    for (let i = 0; i < 4; i++) slab(y + i * .035, w + .1 + i * .085, .036);
    y += .14; slab(y, e, .07);
    const r = e / 2, k = w * .42; // roof stone: hollow slopes, corners that lift
    F.on({ y: (y + .07) * s }, () => { for (let q = 0; q < 4; q++) F.on({ ry: q * PI / 2 }, () => F.skin(Array.from({ length: 6 }, (_, i) => { const u = i / 5, c = r + (k - r) * u; return Array.from({ length: 9 }, (_, j) => { const x = j / 4 - 1; return [x * c * s, (.3 * u ** 1.35 + .05 * abs(x) ** 3 * (1 - u)) * s, c * s]; }); }), grain(col, .2))); });
    y += .37; slab(y, k * 2, .05); y += .05;
  }
  slab(y, .42, .2, .9);
}
