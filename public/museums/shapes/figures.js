// Buddhas, bodhisattvas, arhats, the stone guardian of the tomb of King Muryeong and the rider of Gaya, modelled as simple bodies in the pose that the sources describe.
// Published: heights and lengths, material, crown and hands. ESTIMATED: faces, folds of the robes, everything finer.
import { mixed, rough, spline } from '../forms.js';
const { abs, cos, max, min, PI, sin } = Math;
const GILT = [.84, .65, .3], DULL = [.5, .4, .22], MARBLE = [.86, .84, .78], GRANITE = [.55, .54, .5], CLAY = [.36, .36, .36];

/** Body of stacked ovals [y, half width, half depth, z]; fold: depth of the pleats of the cloth */
function draped(F, rows, col, { fold = 0, pleats = 9, seg = 32 } = {}) {
  F.skin(rows.map(([y, w, d, z = 0], i) => Array.from({ length: seg + 1 }, (_, j) => {
    const a = -(j % seg) / seg * 2 * PI, k = 1 + fold * (1 - i / rows.length) * sin(a * pleats);
    return [-sin(a) * w * k, y, cos(a) * d * k + z];
  })), col, { ring: true });
}
function face(F, y, s, col, dark, { long = 1.18 } = {}) {
  F.ball(0, y, 0, [s, s * long, s * .98], col, { seg: 18, rows: 12 });
  F.tube([[0, y + s * .25, s * .94], [0, y - s * .18, s * 1.12]], [s * .07, s * .13], col, { seg: 7 });
  F.ball(0, y - s * .5, s * .84, [s * .24, s * .07, s * .1], dark, { seg: 8, rows: 4 });
  for (const e of [-1, 1]) {
    F.tube(spline([[e * s * .16, y + s * .08, s * .97], [e * s * .4, y + s * .13, s * .92], [e * s * .66, y + s * .1, s * .74]], 4), s * .035, dark, { seg: 5 });
    F.tube(spline([[e * s * .1, y + s * .3, s * .97], [e * s * .4, y + s * .42, s * .88], [e * s * .74, y + s * .3, s * .66]], 4), s * .03, col, { seg: 5 });
    F.tube(spline([[e * s * .98, y + s * .4, 0], [e * s * 1.12, y - s * .1, 0], [e * s * 1.02, y - s * .85, .02 * s]], 4), s * .13, col, { seg: 6 });
  }
}
const arm = (F, P, r, col) => F.tube(spline(P, 5), t => r * (1 - .35 * t), col, { seg: 9 });
function hand(F, x, y, z, s, col, up) { F.ball(x, y, z, [s * .8, s, s * .45], col, { seg: 8, rows: 6 }); for (let i = 0; i < 4; i++) F.tube([[x + (i - 1.5) * s * .38, y + up * s * .5, z], [x + (i - 1.5) * s * .42, y + up * s * 1.9, z + s * .12]], s * .18, col, { seg: 5 }); }
function lotus(F, y, r, h, col, n = 12) {
  F.lathe([[r * .5, y], [r * .8, y + h * .1], [r * .95, y + h * .6], [r * .9, y + h, 1], [0, y + h]], col, { seg: 24 });
  for (let i = 0; i < n; i++) { const a = (i + .5) / n * 2 * PI, w = PI / n; F.skin(Array.from({ length: 5 }, (_, k) => Array.from({ length: 5 }, (_, j) => { const t = k / 4, x = j / 2 - 1, q = a + x * w * (t < .7 ? 1 : 1 - (t - .7) * 2.6), R = r * (.62 + .46 * sin(t * PI * .6)) + r * .06 * (1 - x * x); return [sin(q) * R, y + h * (.05 + 1.02 * t - .12 * x * x), cos(q) * R]; })), col); }
}

/** Standing gilt figure. crown: bodhisattva with a tall headdress, scarves and strings of pearls; else a Buddha with curls and a robe over both shoulders */
export function standing(F, { h, crown = false, base = true }) {
  const foot = base ? h * .15 : h * .012, b = h - foot, s = b * (crown ? .058 : .068), Y = t => foot + b * t;
  const col = (i, j) => mixed(GILT, DULL, .55 * max(0, rough(i * 2.7, j * .9) - .5)), topFace = crown ? .86 : .885;
  F.as('gilt');
  if (base) { F.lathe([[h * .125, 0], [h * .13, h * .01, 1], [h * .11, h * .03], [h * .07, h * .05]], GILT, { seg: 8 }); lotus(F, h * .045, h * .1, foot - h * .045, GILT); }
  for (const e of [-1, 1]) F.ball(e * b * .038, foot + b * .012, b * .035, [b * .026, b * .014, b * .055], GILT);
  const sway = crown ? .008 : 0;
  draped(F, [[Y(.02), .098, .062], [Y(.1), .092, .06], [Y(.25), .088, .062, .002], [Y(.4), .092, .064, .004], [Y(.5), .086, .06, .006], [Y(.58), .074, .054, .004], [Y(.68), .094, .06], [Y(.75), .106, .056], [Y(.79), .09, .048], [Y(.81), .036, .034]].map(([y, w, d, z = 0], i) => [y, b * w * (crown ? .86 : 1), b * d * (crown ? .9 : 1), b * z + (i % 2) * b * sway]), col, { fold: crown ? .05 : .035 });
  F.tube([[0, Y(.795), 0], [0, Y(.84), b * .004]], b * .03, GILT, { seg: 10, caps: false });
  // folds that hang in a curve between the shoulders and the feet
  for (let i = 0; i < (crown ? 4 : 9); i++) { const y = crown ? .3 + i * .09 : .16 + i * .062, w = .078 - abs(y - .4) * .04; F.tube(spline([[-w, y + .05, .034], [-w * .5, y + .008, .062], [0, y - .012, .068], [w * .5, y + .008, .062], [w, y + .05, .034]].map(([x, v, z]) => [x * b, Y(v), z * b * (crown ? .95 : 1.02)]), 4), b * .0045, GILT, { seg: 5 }); }
  const k = b * .024;
  arm(F, [[-b * .1, Y(.75), 0], [-b * .135, Y(.63), b * .01], [-b * .1, Y(.6), b * .075]], b * .032, GILT); hand(F, -b * .098, Y(.635), b * .088, k, GILT, 1);
  arm(F, [[b * .1, Y(.75), 0], [b * .14, Y(.62), 0], [b * .125, Y(.5), b * .05]], b * .032, GILT); hand(F, b * .122, Y(.47), b * .062, k, GILT, -1);
  face(F, Y(topFace), s, GILT, DULL);
  if (crown) {
    F.lathe([[s * .92, Y(topFace) + s * .55], [s * 1.02, Y(topFace) + s * .8], [s * .7, Y(topFace) + s * 1.35], [s * .42, Y(topFace) + s * 1.9], [0, Y(topFace) + s * 2.1]], GILT, { seg: 18 });
    for (const [x, z] of [[0, 1], [-.78, .6], [.78, .6]]) F.on({ x: x * s * .98, y: Y(topFace) + s * .75, z: z * s, ry: x * .9 }, () => F.plate([[-s * .42, 0], [s * .42, 0], [s * .5, s * .5], [s * .2, s * .8], [0, s * 1.35], [-s * .2, s * .8], [-s * .5, s * .5]], s * .12, GILT).ball(0, s * .5, s * .1, [s * .17, s * .24, s * .1], DULL, { seg: 7, rows: 5 }));
    for (const e of [-1, 1]) {
      F.tube(spline([[e * .06, .95, .02], [e * .1, .84, .012], [e * .118, .76, .02]].map(([x, y, z]) => [x * b, Y(y - .03), z * b]), 4), b * .008, GILT, { seg: 6 });
      F.tube(spline([[e * .1, .77, .02], [e * .155, .6, .03], [e * .165, .35, .02], [e * .15, .12, .04], [e * .175, .03, .03]].map(([x, y, z]) => [x * b, Y(y), z * b]), 6), b * .011, GILT, { seg: 6 }); // scarf ends beside the body
      for (let i = 0; i < 22; i++) { const t = i / 21, x = e * (.075 - .15 * t), y = .77 - .42 * t; F.ball(x * b * .9, Y(y), b * (.05 + .022 * sin(t * PI)), b * .0062, GILT, { seg: 6, rows: 4 }); }
    }
    F.tube(spline([[-.14, .44, .03], [-.05, .33, .07], [.05, .33, .07], [.14, .44, .03]].map(([x, y, z]) => [x * b, Y(y), z * b]), 6), b * .011, GILT, { seg: 6 });
    F.ball(0, Y(.555), b * .07, [b * .017, b * .017, b * .006], DULL);
  } else {
    F.ball(0, Y(topFace) + s * .32, -s * .12, [s * 1.03, s * .98, s * 1.0], DULL, { seg: 18, rows: 10 }).ball(0, Y(topFace) + s * 1.36, -s * .1, [s * .5, s * .42, s * .5], DULL);
    for (let i = 0; i < 70; i++) { const t = .32 + i / 70 * .6, a = i * 2.4, r = sin(t * PI * .5 + .02); if (cos(a) > .3 && t < .56) continue; F.ball(sin(a) * r * s * 1.02 * (1 - t * .25), Y(topFace) + s * (.32 + cos(t * PI * .5) * 1.0), -s * .12 + cos(a) * r * s * (1 - t * .25), s * .13, DULL, { seg: 5, rows: 3 }); }
  }
}

/** Seated bodhisattva of white marble with a high round crown and a lotus stalk before the shoulder (Hansongsa) */
export function seatedMarble(F, { h }) {
  const s = h * .105, neck = h * .56, Y = h * .665, col = (i, j) => MARBLE.map(v => v * (.93 + .1 * rough(i * 1.7, j * 1.3)));
  F.as('stone');
  F.skin(Array.from({ length: 7 }, (_, i) => { const t = i / 6, w = sin(PI * (.5 + t * .5)) ** .5 || 0; return Array.from({ length: 33 }, (_, j) => { const a = -(j % 32) / 32 * 2 * PI, k = i < 6 ? w : .3; return [-sin(a) * h * .39 * k, h * .19 * t, cos(a) * h * .25 * k + h * .03]; }); }), col, { ring: true });
  for (const e of [-1, 1]) F.tube(spline([[e * .3, .09, .02], [e * .24, .1, .2], [-e * .02, .12, .27], [-e * .2, .12, .22]].map(p => p.map(v => v * h)), 6), t => h * (.075 - .025 * t), MARBLE, { seg: 10 }); // legs, the right one loose before the other
  draped(F, [[.12, .2, .15], [.22, .15, .125], [.32, .135, .11], [.42, .165, .118], [.5, .19, .11], [.54, .15, .09], [.57, .066, .06]].map(p => p.map(v => v * h)), col, { fold: .012 });
  F.tube([[0, neck, 0], [0, h * .6, 0]], h * .05, MARBLE, { caps: false, seg: 12 });
  arm(F, [[-h * .19, h * .5, 0], [-h * .25, h * .34, h * .03], [-h * .17, h * .33, h * .15]], h * .055, MARBLE); hand(F, -h * .15, h * .375, h * .165, h * .034, MARBLE, 1);
  arm(F, [[h * .19, h * .5, 0], [h * .26, h * .33, h * .02], [h * .22, h * .2, h * .16]], h * .055, MARBLE); hand(F, h * .2, h * .2, h * .22, h * .034, MARBLE, -1);
  F.tube(spline([[-.14, .4, .19], [-.17, .5, .13], [-.16, .57, .1]].map(p => p.map(v => v * h)), 5), h * .011, MARBLE, { seg: 6 }).ball(-h * .16, h * .585, h * .1, [h * .03, h * .036, h * .03], MARBLE);
  for (let i = 0; i < 17; i++) { const a = (i / 16 - .5) * 2.3; F.ball(sin(a) * h * .11, h * (.515 - .06 * cos(a)), h * (.055 + .055 * cos(a)), h * .0085, MARBLE, { seg: 6, rows: 4 }); }
  face(F, Y, s, MARBLE, MARBLE.map(v => v * .72), { long: 1.12 });
  F.lathe([[s * .98, Y + s * .5], [s * 1.06, Y + s * .55], [s * 1.06, Y + s * .82, 1], [s * .98, Y + s * .84], [s * .9, Y + s * 1.9], [s * .96, h - s * .22], [s * .96, h - s * .1, 1], [s * .55, h], [0, h]], MARBLE, { seg: 28 });
  for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 2.6; F.ball(sin(a) * s * .95, Y + s * 1.3, cos(a) * s * .95, [s * .16, s * .34, s * .08], MARBLE, { seg: 7, rows: 5 }); }
}

/** An arhat of rough granite wrapped in a hood. Every seed tilts the head and shapes the smile another way */
export function arhat(F, { h, seed = 1 }) {
  const q = (n, a = 0, b = 1) => a + (b - a) * rough(seed * 13.7 + n * 5.1, n * 2.3), w = h * q(1, .34, .42), col = (i, j) => GRANITE.map(v => v * (.72 + .5 * rough(i * 1.9 + seed * 7, j * 1.7))), dark = GRANITE.map(v => v * .42), tilt = q(2, -.22, .22);
  F.as('stone');
  F.skin(Array.from({ length: 15 }, (_, i) => { const t = i / 14, k = (t < .58 ? 1 - .22 * t : .87 - 1.5 * (t - .58) ** 1.25 * 1.1) * (i === 14 ? 0 : 1); return Array.from({ length: 25 }, (_, j) => { const a = -(j % 24) / 24 * 2 * PI, n = 1 + .13 * (rough(j % 24 * .9 + seed * 3, i * .8) - .5); return [-sin(a) * w * .5 * max(0, k) * n + tilt * h * .14 * t * t, h * t, cos(a) * w * .42 * max(0, k) * n]; }); }), col, { ring: true });
  F.on({ x: tilt * h * .08, y: h * .73, z: w * .2, rz: -tilt, rx: q(3, -.1, .16) }, () => {
    const s = h * .125;
    F.ball(0, 0, 0, [s * .92, s * 1.12, s * .8], GRANITE.map(v => v * 1.12), { seg: 14, rows: 9 });
    F.tube([[0, s * .28, s * .74], [0, -s * .2, s * .95]], [s * .1, s * .2], GRANITE, { seg: 6 });
    for (const e of [-1, 1]) F.tube(spline([[e * s * .2, s * .12, s * .76], [e * s * .42, s * (.12 + q(4, .02, .14)), s * .7], [e * s * .62, s * .1, s * .54]], 4), s * .05, dark, { seg: 5 });
    F.tube(spline([[-s * .34, -s * .48, s * .64], [0, -s * (.52 + q(5, .02, .14)), s * .76], [s * .34, -s * .48, s * .64]], 4), s * .045, dark, { seg: 5 });
    F.tube(spline([[-s * 1.05, -s * .6, s * .1], [-s * 1.12, s * .4, s * .15], [0, s * 1.32, s * .2], [s * 1.12, s * .4, s * .15], [s * 1.05, -s * .6, s * .1]], 5), s * .17, col, { seg: 6 });
  });
  for (let i = 0; i < 4; i++) F.tube(spline([[-w * .4, h * (.5 - i * .1), w * .2], [0, h * (.42 - i * .1), w * .44], [w * .4, h * (.52 - i * .1), w * .2]], 5), h * .008, dark, { seg: 5 });
  F.ball(0, h * .4, w * .42, [w * .16, h * .045, w * .09], GRANITE);
}

/** Stone beast that guarded the passage of the tomb: blunt snout, wings like flames, an iron horn like a twig */
export function guardian(F, { h, l, w }) {
  const col = (i, j) => [.46, .47, .42].map(v => v * (.8 + .35 * rough(i * 1.3, j * 1.1))), leg = [.42, .43, .39], y = h * .52;
  F.as('stone');
  F.tube([[0, y, -l * .46], [0, y + h * .02, -l * .4], [0, y + h * .03, -l * .2], [0, y + h * .02, l * .05], [0, y + h * .05, l * .22], [0, y + h * .08, l * .32]], [.13, .3, .35, .34, .33, .3].map(v => v * w * 1.18), col, { seg: 18 });
  F.on({ y: y + h * .1, z: l * .34 }, () => {
    F.box(0, -h * .2, 0, w * .7, h * .38, l * .16, leg, { top: .92 });
    F.box(0, -h * .19, l * .1, w * .6, h * .22, l * .13, leg, { top: .8 });
    F.box(0, -h * .165, l * .163, w * .5, h * .035, .006, [.45, .16, .12]);
    F.ball(0, h * .04, l * .13, [w * .14, h * .06, l * .05], leg);
    for (const e of [-1, 1]) F.ball(e * w * .2, h * .1, l * .08, [w * .075, h * .035, l * .02], [.16, .16, .14]).ball(e * w * .31, h * .13, -l * .03, [w * .06, h * .09, l * .035], leg);
  });
  for (const x of [-1, 1]) for (const z of [-.3, .22]) {
    F.tube([[x * w * .3, y - h * .02, l * z], [x * w * .33, h * .2, l * (z + .01)], [x * w * .33, .004, l * (z + .02)]], [w * .16, w * .13, w * .14], leg, { seg: 10 });
    for (const f of [0, 1, 2]) F.tube(spline([[x * w * .42, y - h * .02, l * (z + .04 - f * .035)], [x * w * .47, y + h * (.08 + f * .04), l * (z - .01 - f * .04)], [x * w * .43, y + h * (.2 + f * .03), l * (z - .07 - f * .03)]], 5), t => w * .045 * (1 - t * .8), leg.map(v => v * 1.12), { seg: 6 });
  }
  F.tube(spline([[0, y + h * .02, -l * .44], [0, y + h * .1, -l * .49], [0, y - h * .06, -l * .5]], 4), w * .07, leg, { seg: 7 });
  F.as('iron').tube(spline([[0, y + h * .27, l * .33], [0, h * .92, l * .3], [0, h, l * .23]], 5), .006, [.24, .15, .1], { seg: 6 });
  for (const e of [-1, 1]) F.tube([[0, h * .88, l * .305], [e * w * .14, h * .97, l * .28]], [.005, .003], [.24, .15, .1], { seg: 5 });
}

/** Grey stoneware cup of Gaya: an armoured rider on an armoured horse on a pierced foot, two horns behind the saddle */
export function rider(F, { h, l, foot }) {
  const r = foot / 2, top = h * .36, col = (i, j) => CLAY.map(v => v * (.85 + .3 * rough(i * 2.1, j * 1.9))), dark = [.17, .17, .17];
  F.as('clay').lathe([[r * .84, 0], [r, .001], [r * .98, h * .03, 1], [r * .8, h * .1], [r * .6, h * .2], [r * .55, h * .28], [r * .62, h * .31]], col, { seg: 28 });
  for (const [y, k] of [[.085, .85], [.19, .66]]) F.lathe([[r * k * .99, h * y], [r * (k + .05), h * (y + .008)], [r * k * .97, h * (y + .018)]], CLAY, { seg: 28 });
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 2 * PI; for (const [y, k, s] of [[.035, .93, .042], [.115, .8, .06]]) F.on({ x: sin(a) * r * k, y: h * y, z: cos(a) * r * k, ry: a, rx: -.35 }, () => F.box(0, 0, .0006, r * .2, h * s, .0015, dark)); }
  F.box(0, h * .3, 0, l * .46, h * .035, l * .8, CLAY);
  for (const x of [-1, 1]) for (const z of [-.25, .22]) F.tube([[x * l * .1, top + h * .02, z * l], [x * l * .1, top + h * .16, z * l]], [l * .034, l * .05], CLAY, { seg: 8 });
  const b = top + h * .2;
  F.tube([[0, b, -l * .38], [0, b, -l * .3], [0, b, 0], [0, b, l * .24], [0, b + h * .05, l * .3]], [.07, .135, .14, .13, .1].map(v => v * l), col, { seg: 14 });
  for (const e of [-1, 1]) F.skin([[-.36, 0], [-.1, .02], [.24, 0]].map(([z, out]) => [0, .5, 1].map(t => [e * l * (.135 + .035 * t + out), b + h * (.05 - .16 * t), z * l])).map(row => (e > 0 ? row : row.reverse())), (i, j) => ((i + j) % 2 ? CLAY : dark)); // skirts of scales
  F.tube(spline([[0, b + h * .03, l * .24], [0, b + h * .17, l * .33], [0, b + h * .21, l * .37]], 5), [.095, .09, .085, .08, .078, .075, .07, .07, .07, .065, .06].map(v => v * l), CLAY, { seg: 10 }).tube([[0, b + h * .23, l * .34], [0, b + h * .13, l * .49]], [l * .062, l * .04], CLAY, { seg: 9 });
  for (const e of [-1, 1]) F.tube([[e * l * .04, b + h * .26, l * .33], [e * l * .055, b + h * .33, l * .32]], [l * .02, l * .006], CLAY, { seg: 6 });
  F.tube(spline([[0, b + h * .04, -l * .36], [0, b + h * .02, -l * .43], [0, b - h * .1, -l * .44]], 4), l * .025, CLAY, { seg: 7 });
  F.tube([[0, b + h * .08, -l * .02], [0, b + h * .2, -l * .02], [0, b + h * .29, -l * .02]], [l * .085, l * .075, l * .05], (i, j) => ((i + j) % 2 ? CLAY : [.27, .27, .27]), { seg: 10 }).ball(0, h - h * .075, 0, [l * .052, h * .05, l * .055], CLAY).lathe([[l * .06, h - h * .07], [l * .045, h - h * .03], [0, h]], CLAY, { seg: 10 });
  for (const e of [-1, 1]) {
    F.tube(spline([[e * l * .08, b + h * .05, 0], [e * l * .17, b - h * .03, l * .08], [e * l * .16, b - h * .14, l * .12]], 4), l * .034, CLAY, { seg: 7 }).tube([[e * l * .07, b + h * .26, 0], [e * l * .12, b + h * .15, l * .08]], l * .024, CLAY, { seg: 7 });
    F.tube(spline([[e * l * .05, b + h * .1, -l * .2], [e * l * .1, b + h * .24, -l * .26], [e * l * .15, b + h * .4, -l * .24]], 6), t => l * (.02 + .045 * t), CLAY, { seg: 10, caps: false }); // horns
  }
  F.tube([[-l * .12, b + h * .15, l * .08], [-l * .12, b + h * .2, l * .28]], l * .009, CLAY, { seg: 5 });
  F.on({ x: l * .15, y: b + h * .14, z: l * .09, ry: .5 }, () => F.box(0, -h * .07, 0, l * .16, h * .15, l * .015, CLAY));
}
