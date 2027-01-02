// Furniture and things of a writer's desk, one function each: the foot at y = 0, +z towards the visitor, metres. ESTIMATED: every shape and size, after the
// furniture of the period. Nothing carries letters, names or faces.
import { dice } from '../museums/forms.js';
const { cos, PI, sin } = Math;
const PINE = [.62, .46, .3], WALNUT = [.36, .24, .16], BLACK = [.09, .09, .1], PAPER = [.94, .91, .82], BRASS = [.72, .56, .28], CLAY = [.55, .36, .25], WHITE = [.92, .92, .89], IRON = [.2, .2, .21];

/** Low desk of a room with a heated floor. curled: the ends turn up as on a scholar's desk */
export function lowDesk(F, { w = .92, d = .36, h = .29, curled = false, col = WALNUT } = {}) {
  F.as('wood').box(0, h - .025, 0, w, .025, d, col);
  for (const e of [-1, 1]) {
    F.box(e * (w / 2 - .06), 0, 0, .025, h - .02, d * .92, col);
    if (curled) F.tube([[e * (w / 2 - .01), h, -d / 2], [e * (w / 2 - .01), h, d / 2]], .02, col, { seg: 8 });
  }
  F.box(0, h - .11, d / 2 - .02, w - .14, .085, .02, col.map(v => v * 1.15)).as('gilt').ball(0, h - .07, d / 2, .012, BRASS, { seg: 7, rows: 4 });
}
export function desk(F, { w = 1.35, d = .66 } = {}) {
  F.as('wood').box(0, .71, 0, w, .035, d, PINE.map(v => v * .8));
  for (const e of [-1, 1]) {
    const x = e * (w / 2 - .21);
    F.box(x, .06, 0, .38, .65, d - .08, PINE.map(v => v * .66));
    for (let i = 0; i < 3; i++) F.as('wood').box(x, .1 + i * .2, d / 2 - .04, .34, .18, .02, PINE.map(v => v * .78)).as('gilt').box(x, .18 + i * .2, d / 2 - .025, .07, .012, .02, BRASS);
    for (const q of [-1, 1]) F.as('wood').box(x + q * .16, 0, 0, .04, .07, d - .12, PINE.map(v => v * .5));
  }
}
export function chair(F) {
  const c = PINE.map(v => v * .62);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) F.as('wood').box(x * .19, 0, z * .18, .035, z < 0 ? .88 : .44, .035, c);
  F.box(0, .43, 0, .43, .03, .41, c).box(0, .72, -.18, .4, .14, .025, c).as('cloth').box(0, .46, 0, .38, .035, .36, [.42, .22, .18], { top: .94 });
}
export const cushion = F => { F.as('cloth').box(0, 0, 0, .72, .07, .62, [.38, .3, .42], { top: .9 }).box(0, .07, 0, .5, .012, .42, [.62, .54, .6]); };

export function inkstone(F) {
  F.as('stone').box(0, 0, 0, .13, .024, .19, BLACK).box(0, .024, .02, .1, .001, .12, [.03, .03, .035]).box(.1, 0, 0, .022, .018, .085, [.05, .05, .055], { yaw: .2 });
}
export function brushes(F) {
  F.as('jade').lathe([[.04, 0], [.046, .005, 1], [.043, .1], [.046, .115, 1], [.04, .115], [.038, .02], [0, .02]], WHITE, { seg: 16 });
  for (let i = 0; i < 4; i++) { const a = i * 1.7, t = [sin(a) * .05, .24 + .02 * i, cos(a) * .05]; F.as('wood').tube([[sin(a) * .02, .03, cos(a) * .02], t], .005, [.7, .56, .34], { seg: 6 }).as('cloth').tube([t, [t[0] * 1.14, t[1] + .035, t[2] * 1.14]], [.006, .001], [.2, .16, .13], { seg: 6 }); }
}
/** One sheet for writing by hand: twenty columns of red squares, empty */
export function sheet(F, y = 0) {
  F.as('cloth').box(0, y, 0, .26, .002, .182, PAPER);
  for (let i = 0; i <= 10; i++) F.box(-.12 + i * .024, y + .002, 0, .0012, .0004, .16, [.74, .42, .36]);
  for (let i = 0; i <= 10; i++) F.box(0, y + .002, -.08 + i * .016, .24, .0004, .0012, [.74, .42, .36]);
}
export function papers(F) {
  for (let i = 0; i < 9; i++) F.as('cloth').box((dice(i, 1) - .5) * .008, i * .006, (dice(i, 2) - .5) * .008, .262, .006, .184, PAPER.map(v => v * (.92 + .08 * dice(i, 3))));
  sheet(F, .054);
  F.as('iron').tube([[.03, .064, .05], [.12, .066, -.02]], [.0045, .0055], BLACK, { seg: 8 }).as('gilt').tube([[.03, .064, .05], [.016, .06, .061]], [.004, .0008], BRASS, { seg: 6 });
}
export function ink(F) { F.as('jade').box(0, 0, 0, .055, .045, .055, [.08, .1, .2], { top: .92 }).as('iron').lathe([[.019, .045], [.019, .062, 1], [0, .064]], BLACK, { seg: 12 }); }
export function spectacles(F) {
  for (const e of [-1, 1]) { F.as('iron').on({ x: e * .032, y: .022, rx: .25 }, () => F.tube(Array.from({ length: 19 }, (_, i) => [.024 * cos(i / 18 * 2 * PI), .02 * sin(i / 18 * 2 * PI), 0]), .0018, BLACK, { seg: 5, caps: false })); F.tube([[e * .056, .026, 0], [e * .06, .016, -.09], [e * .05, .004, -.12]], .0018, BLACK, { seg: 5 }); }
  F.tube([[-.009, .026, 0], [0, .031, 0], [.009, .026, 0]], .0018, BLACK, { seg: 5 });
}
export function notebooks(F) { for (let i = 0; i < 7; i++) F.as('cloth').box((dice(i, 1) - .5) * .02, i * .014, (dice(i, 2) - .5) * .02, .15, .0135, .205, [[.24, .3, .36], [.42, .2, .17], [.3, .36, .26], [.55, .48, .36]][i % 4], { yaw: (dice(i, 4) - .5) * .2 }); }

/** Oil lamp on its stand, before the time of paraffin */
export function oilLamp(F) {
  F.as('wood').lathe([[.1, 0], [.1, .025, 1], [.03, .045], [.018, .1], [.022, .3], [.016, .52], [.05, .545], [.05, .56, 1], [0, .56]], WALNUT, { seg: 16 }).as('jade').lathe([[.03, .56], [.052, .585, 1], [.045, .583], [0, .57]], WHITE, { seg: 16 });
  F.as('glow').lathe([[0, .59], [.007, .6], [.009, .612], [0, .645]], [1, .78, .4], { seg: 8 });
}
/** Paraffin lamp with a glass chimney (its glass goes into the sink G) */
export function paraffin(F, G) {
  F.as('jade').lathe([[.062, 0], [.066, .01, 1], [.03, .035], [.03, .06], [.068, .09], [.068, .13], [.03, .15, 1], [0, .15]], [.36, .5, .46], { seg: 18 }).as('gilt').lathe([[.03, .15], [.036, .165], [.03, .185, 1], [0, .185]], BRASS, { seg: 16 });
  F.as('glow').lathe([[0, .19], [.012, .2], [.013, .215], [0, .25]], [1, .82, .48], { seg: 8 });
  G.lathe([[.03, .185], [.05, .23], [.032, .3], [.026, .39]], [1, 1, 1], { seg: 14 });
}
export function deskLamp(F) {
  F.as('iron').lathe([[.085, 0], [.085, .012, 1], [.02, .025], [0, .026]], [.18, .28, .24], { seg: 18 }).tube([[0, .02, 0], [0, .3, -.03], [.02, .39, .03]], .009, BRASS, { seg: 8 });
  F.on({ x: .02, y: .38, z: .06, rx: .5 }, () => F.as('jade').lathe([[.085, 0], [.075, .04], [.03, .085], [0, .09]], [.14, .36, .28], { seg: 20 }).as('glow').ball(0, .02, 0, .026, [1, .9, .7], { seg: 8, rows: 5 }));
}
export function brazier(F) {
  F.as('clay').lathe([[.1, 0], [.12, .01, 1], [.1, .05], [.17, .12], [.21, .2], [.23, .22, 1], [.2, .22], [.17, .15], [0, .15]], CLAY, { seg: 22 });
  F.as('stone').lathe([[.18, .165], [.1, .185], [0, .19]], [.62, .6, .57], { seg: 14 });
  for (let i = 0; i < 7; i++) F.as(i % 3 ? 'stone' : 'glow').box((dice(i, 1) - .5) * .16, .175, (dice(i, 2) - .5) * .16, .045, .035, .04, i % 3 ? [.16, .15, .15] : [.8, .26, .08], { yaw: i });
  for (const e of [-.02, .03]) F.as('iron').tube([[.1 + e, .19, .06], [.26 + e, .33, .12]], .004, IRON, { seg: 5 });
}
/** Folding screen of n panels with hills in washed ink */
export function screen(F, { n = 8, h = 1.45, w = .36 } = {}) {
  let x = -n * w * .47, z = 0;
  for (let i = 0; i < n; i++) {
    const a = i % 2 ? .34 : -.34;
    F.on({ x: x + cos(a) * w / 2, z: z - sin(a) * w / 2, ry: a }, () => {
      F.as('wood').box(0, 0, -.012, w, h, .02, [.2, .13, .1]).as('cloth').box(0, .16, 0, w - .05, h - .28, .006, [.88, .84, .74]);
      for (let k = 0; k < 3; k++) { const y0 = .3 + k * .27, P = [[-w / 2 + .026, y0 - .06], [w / 2 - .026, y0 - .06], ...Array.from({ length: 7 }, (_, e) => [w / 2 - .026 - e / 6 * (w - .052), y0 + .05 + .16 * dice(i * 7 + e, k) * (1 - k * .15)])]; F.on({ z: .0045 - k * .0006 }, () => F.plate(P, .0006, [.42 + k * .14, .43 + k * .13, .42 + k * .11])); }
    });
    x += cos(a) * w; z -= sin(a) * w;
  }
}
const SPINES = [[.36, .2, .16], [.2, .27, .32], [.62, .54, .4], [.26, .32, .22], [.52, .4, .24], [.44, .42, .4], [.3, .2, .28]];
/** Books upright in a row of `w` metres */
export function row(F, w, seed, high = .21) {
  let x = -w / 2;
  for (let i = 0; x < w / 2 - .05; i++) {
    const t = .014 + .03 * dice(i, seed), h = high * (.78 + .22 * dice(i, seed + 1)), c = SPINES[Math.floor(dice(i, seed + 2) * 7)];
    F.as('cloth').box(x + t / 2, 0, -.01 * dice(i, 4), t * .94, h, .14, c);
    if (i % 3 === 0) F.as('gilt').box(x + t / 2, h * .78, .071, t * .95, .006, .002, BRASS);
    x += t;
  }
}
export function bookcase(F, { w = 1.1, n = 5, seed = 1, h = 1.85 } = {}) {
  const c = PINE.map(v => v * .7), step = (h - .1) / n;
  F.as('wood').box(0, 0, -.115, w, h, .02, c.map(v => v * .7));
  for (const e of [-1, 1]) F.box(e * (w / 2 - .012), 0, 0, .025, h, .25, c);
  for (let i = 0; i <= n; i++) F.as('wood').box(0, .06 + i * step, 0, w - .04, .022, .24, c);
  for (let i = 0; i < n; i++) F.on({ y: .082 + i * step }, () => row(F, w - .08, seed + i * 13, step * .82));
}
/** Open stand of a scholar's room with books that lie flat, bound with thread */
export function openShelves(F) {
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) F.as('wood').box(x * .2, 0, z * .15, .025, 1.5, .025, WALNUT);
  for (let i = 0; i < 4; i++) { F.as('wood').box(0, .12 + i * .45, 0, .43, .02, .33, WALNUT); if (i < 3) F.on({ y: .14 + i * .45 }, () => threadBooks(F, 4 + i * 2, i)); }
  F.on({ y: 1.49 }, () => whiteJar(F, .24));
}
export function threadBooks(F, n, seed) {
  for (let i = 0; i < n; i++) F.as('cloth').on({ x: (dice(i, seed) - .5) * .02, y: i * .017, ry: (dice(i, seed + 4) - .5) * .06 }, () => {
    F.box(0, 0, 0, .2, .015, .29, [.7, .55, .3].map(v => v * (.85 + .2 * dice(i, seed + 2)))).box(.002, .002, 0, .2, .011, .285, PAPER);
    for (let k = 0; k < 5; k++) F.box(-.085, .0151, -.12 + k * .06, .03, .0006, .0025, [.6, .22, .16]);
  });
}
export function lowChest(F) {
  F.as('wood').box(0, .08, 0, .86, .3, .27, WALNUT).box(0, .38, 0, .92, .025, .3, WALNUT.map(v => v * 1.2));
  for (const x of [-1, 1]) { F.as('wood').box(x * .4, 0, 0, .05, .09, .26, WALNUT).box(x * .21, .11, .138, .38, .24, .012, WALNUT.map(v => v * 1.35)).as('gilt').box(x * .035, .2, .146, .045, .06, .005, BRASS); }
}
/** Chest of many drawers of a house that dealt in herbs */
export function medicine(F) {
  F.as('wood').box(0, .06, 0, 1.12, 1.2, .3, WALNUT).box(0, 1.26, 0, 1.2, .03, .34, WALNUT.map(v => v * 1.2)); for (const x of [-1, 1]) F.box(x * .5, 0, 0, .06, .07, .28, WALNUT);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 7; j++) { const x = -.476 + i * .136, y = .1 + j * .164; F.as('wood').box(x, y, .15, .122, .148, .014, PINE.map(v => v * (.72 + .16 * dice(i, j)))).as('iron').tube([[x - .016, y + .07, .159], [x, y + .054, .17], [x + .016, y + .07, .159]], .0025, IRON, { seg: 4 }); }
}
/** Trench coat and beret on a stand */
export function coat(F) {
  F.as('wood').lathe([[.2, 0], [.2, .025, 1], [.03, .05], [.02, .4], [.02, 1.72], [.03, 1.76, 1], [0, 1.78]], WALNUT, { seg: 12 });
  const c = [.68, .58, .42], ring = (y, a, b) => Array.from({ length: 19 }, (_, i) => { const t = -(i % 18) / 18 * 2 * PI, f = 1 + .05 * cos(t * 7) * (1.5 - y); return [-sin(t) * a * f, y, cos(t) * b * f]; });
  F.as('cloth').skin([ring(.52, .27, .16), ring(.8, .24, .14), ring(1.02, .2, .12), ring(1.06, .2, .125), ring(1.3, .24, .12), ring(1.46, .22, .1), ring(1.53, .08, .06)], c, { ring: true });
  F.skin([ring(1.0, .206, .126), ring(1.05, .206, .13)], c.map(v => v * .72), { ring: true });
  for (const e of [-1, 1]) F.tube([[e * .21, 1.45, 0], [e * .28, 1.2, .02], [e * .27, .92, .05]], [.06, .062, .058], c, { seg: 10 }).box(e * .05, 1.34, .12, .07, .15, .012, c.map(v => v * .88));
  F.on({ y: 1.73, rz: .16 }, () => F.lathe([[.08, 0], [.15, .025], [.155, .04], [.09, .075], [.01, .085], [0, .1]], [.16, .17, .22], { seg: 20 }));
}
export function clock(F) {
  F.as('wood').box(0, 0, 0, .24, .3, .1, WALNUT, { top: .92 }).as('jade').on({ y: .17, z: .052, rx: PI / 2 }, () => F.lathe([[.085, 0], [.085, .004, 1], [0, .004]], WHITE, { seg: 24 }));
  for (let i = 0; i < 12; i++) { const a = i / 6 * PI; F.as('iron').box(sin(a) * .07, .168 + cos(a) * .07, .058, .005, .006, .001, BLACK); }
  F.tube([[0, .17, .059], [-.036, .2, .059]], .002, BLACK, { seg: 4 }).tube([[0, .17, .06], [.05, .19, .06]], .0016, BLACK, { seg: 4 });
}
export function whiteJar(F, h = .3) { F.as('jade').lathe([[.2, 0], [.22, .02, 1], [.42, .3], [.48, .55], [.4, .82], [.24, .95], [.25, 1, 1], [.21, 1], [.2, .93], [0, .8]].map(([r, y, s]) => [r * h, y * h, s]), WHITE, { seg: 24 }); }
export function bed(F) {
  F.as('wood').box(0, .06, 0, 1.05, .24, 2, WALNUT).box(0, 0, -1, 1.1, .92, .05, WALNUT).box(0, 0, 1, 1.1, .5, .05, WALNUT);
  F.as('cloth').box(0, .3, 0, 1, .16, 1.92, WHITE, { top: .98 }).box(0, .44, .28, 1.06, .07, 1.36, [.5, .52, .42], { top: .97 }).box(0, .5, -.34, 1.04, .03, .2, [.9, .88, .8]).box(0, .45, -.74, .62, .11, .34, WHITE, { top: .86 });
}
/** The pile of all the sheets of a long novel: n sheets */
export function tower(F, n) {
  const h = n * .00011, k = Math.round(h / .012); // 0.11 mm a sheet, estimated
  for (let i = 0; i < k; i++) F.as('cloth').box((dice(i, 1) - .5) * .012, i * .012, (dice(i, 2) - .5) * .012, .27, .012, .19, PAPER.map(v => v * (.8 + .2 * dice(i, 3))), { yaw: (dice(i, 5) - .5) * .03 });
  F.on({ y: k * .012 }, () => sheet(F));
}
export function stool(F) { for (let i = 0; i < 3; i++) { const a = i * 2.094; F.as('wood').tube([[sin(a) * .17, 0, cos(a) * .17], [sin(a) * .1, .44, cos(a) * .1]], [.016, .02], WALNUT, { seg: 6 }); } F.lathe([[.17, .43], [.175, .45], [.165, .465, 1], [0, .465]], WALNUT, { seg: 18 }); }
/** A few stems in a plain bottle */
export function vase(F) {
  F.as('jade').lathe([[.035, 0], [.04, .004, 1], [.055, .05], [.04, .11], [.018, .15], [.02, .18, 1], [0, .16]], [.5, .6, .54], { seg: 18 });
  for (let i = 0; i < 5; i++) { const a = i * 1.26, t = [sin(a) * .06, .34 + .02 * i, cos(a) * .06]; F.as('cloth').tube([[0, .16, 0], [t[0] * .4, .27, t[2] * .4], t], .0025, [.32, .42, .22], { seg: 4 }).ball(t[0], t[1], t[2], [.022, .015, .022], [.93, .9, .82], { seg: 7, rows: 4 }).ball(t[0], t[1] + .01, t[2], .008, [.85, .66, .2], { seg: 5, rows: 3 }); }
}
