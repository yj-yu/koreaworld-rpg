// Cast metal: bells, the great incense burner of Baekje, cannon, fine-lined mirrors, reliquary jars.
// Published: heights, mouths, lengths, the parts named in the sources. ESTIMATED: thickness of bands, number of waves, peaks and small figures.
import { dice, spline } from '../forms.js';
const { abs, cos, max, min, PI, sin } = Math;
const BRONZE = [.33, .36, .27], WARM = [.4, .33, .2], GILT = [.88, .68, .28], DARKGILT = [.62, .47, .2], IRON = [.2, .19, .18], WOOD = [.4, .28, .17], GOLD = [.98, .74, .25];

/** Korean bell: h with its dragon loop, d at the mouth. Four fields of nine bosses, two flying figures, two striking roses, a pipe beside the loop */
export function bell(F, { h, d, plain = false }) {
  const body = h * .82, r = d / 2, at = y => r * (.66 + .34 * sin(min(1, y + .06) * PI * .5) ** .8 * (y > .72 ? 1 - (y - .72) * .12 : 1)), R = y => at(1 - y), relief = plain ? .4 : 1;
  F.as('bronze');
  F.lathe([[r * .9, 0], [r, 0, 1], [R(.02) * 1.012, .004 * h], ...Array.from({ length: 13 }, (_, i) => { const y = .03 + i / 12 * .9; return [R(y), y * body]; }), [R(.97) * .93, body * .975], [R(.97) * .72, body, 1], [0, body * 1.004]], BRONZE, { seg: 48 });
  F.lathe([[r * .5, body * .88], [r * .72, body * .6], [r * .9, 0]], [.1, .11, .09], { seg: 32 });
  const ring = (y0, y1, out) => F.lathe([[R(y0), y0 * body], [R(y0) + out, y0 * body + .001, 1], [R(y1) + out, y1 * body, 1], [R(y1), y1 * body + .001]], WARM, { seg: 48 });
  ring(.02, .1, r * .02 * relief); ring(.88, .95, r * .02 * relief);
  const on = (a, y, f) => F.on({ x: sin(a) * R(y), y: y * body, z: cos(a) * R(y), ry: a }, f);
  for (let q = 0; q < 4; q++) {
    const a = PI / 4 + q * PI / 2, wide = r * .5, tall = body * .2;
    on(a, .77, () => {
      for (const e of [-1, 1]) { F.box(e * wide / 2, -tall / 2, 0, r * .05, tall, r * .05, WARM); F.box(0, e > 0 ? tall / 2 - r * .05 : -tall / 2, 0, wide, r * .05, r * .05, WARM); }
      for (let i = 0; i < 9; i++) { const x = (i % 3 - 1) * wide * .28, y = (Math.floor(i / 3) - 1) * tall * .28; F.ball(x, y, r * .02, r * .032, WARM, { seg: 8, rows: 5 }); }
    });
  }
  for (const a of [0, PI]) on(a, .36, () => { // striking rose
    F.on({ rx: PI / 2 }, () => F.lathe([[r * .17, 0], [r * .17, r * .025], [r * .13, r * .03, 1], [r * .06, r * .02], [r * .05, r * .05], [0, r * .055]], WARM, { seg: 24, shape: (t, y, k) => (k > r * .1 && k < r * .16 ? k * (1 + .06 * cos(t * 8)) : k) }));
  });
  for (const a of [PI / 2, -PI / 2]) on(a, .44, () => { // a figure kneeling on a cloud, scarves blown upwards
    const s = r * .3;
    F.ball(0, 0, 0, [s * .3, s * .34, s * .1], WARM).ball(0, s * .48, 0, [s * .13, s * .16, s * .1], WARM).ball(s * .16, -s * .32, 0, [s * .42, s * .14, s * .1], WARM);
    for (const e of [-1, 1]) F.tube(spline([[0, s * .2, 0], [e * s * .5, s * .5, .01], [e * s * .32, s * 1.05, 0], [e * s * .75, s * 1.5, 0]], 6), t => s * .055 * (1 - t * .8), WARM, { seg: 6 });
    F.tube(spline([[-s * .7, -s * .5, 0], [0, -s * .62, .01], [s * .8, -s * .45, 0]], 5), s * .1, WARM, { seg: 6 });
  });
  const top = body, u = h - body, neck = spline([[-u * .62, top + u * .02, 0], [-u * .6, top + u * .55, 0], [-u * .1, top + u * .94, 0], [u * .42, top + u * .66, 0], [u * .5, top + u * .1, 0]], 8);
  F.tube(neck, t => u * (.13 + .05 * sin(PI * t)), WARM, { seg: 10 }); // the dragon arches with its mouth on the crown of the bell
  F.ball(u * .5, top + u * .16, 0, [u * .2, u * .16, u * .17], WARM).ball(u * .64, top + u * .12, 0, [u * .15, u * .09, u * .13], WARM);
  for (const e of [-1, 1]) F.tube([[u * .42, top + u * .28, e * u * .1], [u * .24, top + u * .5, e * u * .2]], [u * .05, u * .01], WARM, { seg: 5 }).tube(spline([[-u * .1, top + u * .7, e * u * .1], [0, top + u * .4, e * u * .36], [u * .12, top + u * .02, e * u * .34]], 4), u * .055, WARM, { seg: 6 });
  F.lathe([[u * .2, top], [u * .17, top + u * .3], [u * .18, top + u * .8], [u * .2, top + u * .84, 1], [u * .13, top + u * .84, 1], [u * .12, top + u * .5]], WARM, { seg: 14 });
}

/** Gilt bronze incense burner: a dragon holds a lotus bowl, mountains rise on the lid, a phoenix stands on top. h: 61.8 cm */
export function incenseBurner(F, { h }) {
  const s = h / 61.8, c = v => v * s, G = GILT;
  F.as('gilt');
  // the dragon: a coil on the ground, three legs, the neck climbs to the bowl
  F.tube(Array.from({ length: 57 }, (_, i) => { const t = i / 56, a = t * 2 * PI * 1.35, r = c(8.6 - 3.8 * t); return [cos(a) * r, c(1.5 + 5.2 * t * t + .6 * sin(a * 3)), sin(a) * r]; }), t => c(1.35 - .35 * t), (i, j) => (j % 3 ? G : DARKGILT), { seg: 9 });
  F.tube(spline([[-3.1, 6.6, 3.9], [-3.4, 9.6, 1.6], [-.6, 12.4, 1.2], [1.1, 15.2, .5], [0, 18.6, 0]].map(p => p.map(c)), 7), t => c(1.25 - .25 * t), (i, j) => (j % 3 ? G : DARKGILT), { seg: 9 });
  F.ball(0, c(17.8), 0, [c(1.7), c(2.1), c(1.9)], G).tube([[0, c(17.4), c(1)], [0, c(19.6), c(2.7)]], [c(.8), c(.2)], G, { seg: 6 });
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + .4; F.tube(spline([[cos(a) * 5, 4, sin(a) * 5], [cos(a) * 8.2, 5.4, sin(a) * 8.2], [cos(a) * 10, 1, sin(a) * 10]].map(p => p.map(c)), 5), t => c(.85 - .4 * t), G, { seg: 7 }); for (const e of [-.16, 0, .16]) F.tube([[cos(a) * c(9.8), c(1), sin(a) * c(9.8)], [cos(a + e) * c(11.4), c(.25), sin(a + e) * c(11.4)]], [c(.35), c(.1)], G, { seg: 5 }); }
  for (let i = 0; i < 7; i++) { const a = i * .9; F.tube(spline([[cos(a) * 6.4, 2.6, sin(a) * 6.4], [cos(a + .2) * 8, 5.5, sin(a + .2) * 8], [cos(a + .5) * 6.4, 8, sin(a + .5) * 6.4]].map(p => p.map(c)), 4), t => c(.5 * (1 - t) + .08), DARKGILT, { seg: 5 }); }
  // bowl: three rows of eight petals that overlap, an animal on every petal
  F.lathe([[c(1.6), c(18.6)], [c(5), c(20)], [c(8.4), c(23)], [c(9.6), c(27)], [c(9.7), c(30)], [c(9.9), c(30.4)], [c(9.9), c(31.6), 1], [c(9.2), c(31.7)]], G, { seg: 32 });
  for (let row = 0; row < 3; row++) for (let i = 0; i < 8; i++) {
    const a = (i + (row % 2) * .5) / 8 * 2 * PI, y0 = [19.6, 22.2, 25.4][row], up = [5.2, 5.6, 4.6][row], r = y => 9.75 * sin(min(1, (y - 18) / 11.5) * PI / 2) ** .62 + .25 + row * .05;
    F.skin(Array.from({ length: 6 }, (_, k) => Array.from({ length: 7 }, (_, j) => { const t = k / 5, x = j / 3 - 1, y = y0 + up * t - .5 * x * x * t, w = .37 * (t < .75 ? .7 + .4 * t : 1 - 2.2 * (t - .75) ** 1.4), q = a + x * w, k2 = c(r(y) + .5 * t ** 3 * (1 - x * x * .4) + .12 * (1 - x * x)); return [sin(q) * k2, c(y), cos(q) * k2]; })), row === 1 && i % 2 ? DARKGILT : G);
    const y = y0 + up * .62, k = c(r(y) + .5); F.ball(sin(a) * k, c(y), cos(a) * k, [c(.75), c(.5), c(.75)], G, { seg: 7, rows: 4 }).ball(sin(a + .07) * k, c(y + .55), cos(a + .07) * k, c(.34), G, { seg: 6, rows: 4 });
  }
  // lid: five rings of peaks, each with a brighter rim, higher towards the middle
  F.lathe([[c(9.9), c(31.8), 1], [c(9.9), c(33)], [c(9.4), c(33.4)], [c(8.6), c(37)], [c(6.9), c(42)], [c(4.4), c(47)], [c(1.9), c(50.4)], [c(1.2), c(51.4)]], DARKGILT, { seg: 32 });
  for (let row = 0; row < 5; row++) {
    const n = 13 - row * 2, y0 = 33.2 + row * 3.7, r0 = [9.5, 8.7, 7.5, 5.9, 4][row];
    for (let i = 0; i < n; i++) {
      const tall = (4.9 - row * .3) * (.78 + .5 * dice(i, row)), a = (i + (row % 2) * .5) / n * 2 * PI, w = PI / n * 1.15, lean = .8;
      F.skin(Array.from({ length: 5 }, (_, k) => Array.from({ length: 7 }, (_, j) => { const t = k / 4, x = j / 3 - 1, wide = w * (1 - t * .86), q = a + x * wide, out = r0 + .9 * (1 - x * x) * (1 - t * .5) - t * lean; return [sin(q) * c(out), c(y0 + tall * t * (1 - .12 * abs(x))), cos(q) * c(out)]; })), (k, j) => (k > 2 || !j || j === 5 ? G : DARKGILT));
      if ((i + row) % 3 === 0) { const q = a + w, k = c(r0 + .7); F.ball(sin(q) * k, c(y0 + 1.5), cos(q) * k, [c(.45), c(.75), c(.45)], G, { seg: 6, rows: 4 }).ball(sin(q) * k, c(y0 + 2.5), cos(q) * k, c(.34), G, { seg: 6, rows: 4 }); }
      if ((i + row) % 4 === 1) { const q = a - w, k = c(r0 + .6); F.tube([[sin(q) * k, c(y0 + .6), cos(q) * k], [sin(q) * k * .97, c(y0 + 2), cos(q) * k * .97]], c(.12), G, { seg: 4 }).ball(sin(q) * k * .97, c(y0 + 2.4), cos(q) * k * .97, [c(.55), c(.4), c(.55)], G, { seg: 6, rows: 4 }); }
    }
  }
  for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + .3, k = c(3); F.ball(sin(a) * k, c(50), cos(a) * k, [c(.7), c(.95), c(.7)], G, { seg: 7, rows: 5 }).ball(sin(a) * k, c(51.4), cos(a) * k, c(.45), G, { seg: 6, rows: 4 }).ball(sin(a) * k * 1.25, c(50), cos(a) * k * 1.25, c(.4), DARKGILT, { seg: 6, rows: 4 }); } // five musicians
  // the phoenix on its pearl
  F.ball(0, c(51.9), 0, c(1), G);
  for (const e of [-1, 1]) F.tube([[c(.45) * e, c(52.6), 0], [c(.55) * e, c(54), 0]], c(.17), G, { seg: 5 });
  F.on({ y: c(55.3), rx: -.35 }, () => F.ball(0, 0, 0, [c(1.05), c(1.25), c(1.9)], G));
  F.tube(spline([[0, 55.9, 1.1], [0, 57.4, 1.9], [0, 59.2, 1.5], [0, 60.2, 1.7]].map(p => p.map(c)), 5), t => c(.78 - .3 * t), G, { seg: 8 }).ball(0, c(60.3), c(1.8), [c(.6), c(.62), c(.75)], G, { seg: 8, rows: 5 }).tube([[0, c(60.3), c(2.3)], [0, c(59.7), c(3.4)]], [c(.28), c(.05)], G, { seg: 5 }).ball(0, c(59.2), c(2.4), c(.42), G, { seg: 6, rows: 4 }).tube(spline([[0, 60.7, 1.8], [0, 61.6, 1.4], [0, 61.5, .7]].map(p => p.map(c)), 3), c(.16), G, { seg: 4 });
  for (const e of [-1, 1]) F.skin(Array.from({ length: 6 }, (_, i) => { const t = i / 5; return Array.from({ length: 5 }, (_, j) => { const u = j / 4; return [e * c(.9 + 3.6 * t - .5 * u * t), c(56 + 3.6 * t ** .7 - 2.3 * u * (1 - .35 * t)), c(.6 - .9 * u - .7 * t)]; }); }), (i, j) => (j % 2 ? G : DARKGILT));
  for (const e of [-.5, 0, .5]) F.tube(spline([[e * .6, 55.2, -1.4], [e * 1.2, 57, -3.4], [e * 2, 59.6, -3.7], [e * 2.4, 60.8, -2.4]].map(p => p.map(c)), 6), t => c(.42 * (1 - t * .7)), G, { seg: 6 });
}

/** A gun cast in bronze on two rests: l long, bore (inner width), bulge: chamber wider than the barrel (a mortar) */
export function gun(F, { l, bore, d, mortar = false }) {
  const r = d / 2, b = bore / 2, tilt = mortar ? .5 : .06;
  const P = mortar ? [[0, 0], [r * .5, .005], [r * .56, l * .1], [r * .52, l * .42], [r * .6, l * .47], [r * .97, l * .53], [r, l * .75], [r * .97, l * .97], [r * 1.04, l * .98], [r * 1.04, l, 1], [b, l, 1], [b * .92, l * .6], [0, l * .5]]
    : [[0, 0], [r * .8, .004], [r, l * .03], [r * .98, l * .12], ...Array.from({ length: 9 }, (_, i) => i).flatMap(i => { const y = l * (.14 + i * .092), k = r * (.94 - .012 * i); return [[k * .95, y], [k * 1.09, y + l * .006], [k * 1.09, y + l * .02], [k * .95, y + l * .026]]; }), [r * .84, l * .97], [r * .98, l * .98], [r * .98, l, 1], [b, l, 1], [b, l * .25], [0, l * .2]];
  const lift = mortar ? r * 1.25 : r * 1.5;
  F.as('bronze').on({ y: lift, z: -l / 2 * cos(tilt), rx: PI / 2 - tilt }, () => {
    F.lathe(P, mortar ? WARM : BRONZE, { seg: 28 });
    for (const y of mortar ? [l * .74] : [l * .3, l * .72]) F.tube(spline([[-r * .4, y, r * .8], [-r * .3, y, r * 1.5], [r * .3, y, r * 1.5], [r * .4, y, r * .8]].map(([x, q, z]) => [0, q + x, -z]), 5), r * .11, WARM, { seg: 7 }); // carrying loops on the back
  });
  for (const z of [-l * .3, l * .28]) { // rests cut to the round of the barrel
    const k = r * (mortar && z < 0 ? .56 : 1.02) / cos(tilt), y = lift + (z + l / 2 * cos(tilt)) * Math.tan(tilt);
    F.as('wood').box(0, 0, z, k * 2.9, max(.02, y - k), l * .09, WOOD);
    for (const e of [-1, 1]) F.box(e * k * 1.18, 0, z, k * .54, y - k * .4, l * .09, WOOD);
  }
}
/** The iron-cased shell that a mortar threw, with its wooden lid */
export const shell = (F, { d }) => F.as('iron').lathe([[0, .002], [d * .22, .004], [d * .44, d * .2], [d * .5, d * .46], [d * .44, d * .74], [d * .22, d * .92], [d * .12, d * .93, 1], [d * .12, d * .9], [0, d * .9]], IRON, { seg: 22 });

/** Back of a mirror with fine lines: three zones of hatched triangles round two small loops, leaning on a rest */
export function mirror(F, { d }) {
  const r = d / 2, light = [.36, .4, .33], dark = [.14, .17, .14];
  const zone = (r0, r1, n, rings) => F.skin(Array.from({ length: rings + 1 }, (_, i) => Array.from({ length: n * 8 + 1 }, (_, j) => { const a = j / (n * 8) * 2 * PI, k = r0 + (r1 - r0) * i / rings; return [cos(a) * k, sin(a) * k, .0022]; })).reverse(),
    (i, j) => { const u = (j % 8) / 8, v = 1 - i / rings, up = Math.floor(j / 8) % 2, inside = up ? abs(u - .44) * 2 < v : abs(u - .44) * 2 > v; return inside ? (i % 2 ? light : dark) : (j % 2 ? light : dark); });
  F.on({ y: .004, rx: -.32 }, () => F.on({ y: r }, () => {
    F.as('bronze').on({ rx: PI / 2 }, () => F.lathe([[0, -.002], [r, -.002], [r, .004], [r * .965, .0052], [r * .93, .002, 1]], BRONZE, { seg: 48 }));
    zone(r * .64, r * .93, 24, 10); zone(r * .34, r * .62, 18, 9); zone(.004, r * .32, 8, 8);
    for (const k of [.63, .33]) F.tube(Array.from({ length: 41 }, (_, i) => [cos(i / 40 * 2 * PI) * r * k, sin(i / 40 * 2 * PI) * r * k, .0026]), .0009, light, { seg: 4, caps: false });
    for (const e of [-1, 1]) F.tube(spline([[e * r * .16 - r * .07, r * .2, .002], [e * r * .16, r * .2, .011], [e * r * .16 + r * .07, r * .2, .002]], 5), .0022, BRONZE, { seg: 6 });
  }));
}

/** Gilt jar with a lid like a bud for grains of relics, chased with scrolls. h, d at the shoulder */
export function relicJar(F, { h, d }) {
  const r = d / 2, chased = (i, j) => (i % 3 === 1 && j % 2 ? [.82, .6, .2] : GOLD);
  F.as('gold').lathe([[r * .5, 0], [r * .62, .002], [r * .6, h * .04], [r * .52, h * .06], [r * .7, h * .14], [r * .93, h * .27], [r, h * .4], [r * .96, h * .5], [r * .74, h * .6], [r * .44, h * .655], [r * .38, h * .7], [r * .42, h * .74]], chased, { seg: 40 });
  F.lathe([[r * .5, h * .74], [r * .52, h * .755], [r * .46, h * .8], [r * .22, h * .85], [r * .09, h * .87], [r * .08, h * .885], [r * .16, h * .92], [r * .14, h * .96], [0, h]], chased, { seg: 28 });
  for (const y of [.22, .4, .5]) F.lathe([0, .012].map(up => [r * (y === .4 ? 1.012 : y > .4 ? .985 : .87), h * (y + up)]), DARKGILT, { seg: 32 });
}
/** Bottle of green glass on a golden lotus */
export function relicBottle(F, { h }) {
  F.as('gold').box(0, 0, 0, h * .8, h * .1, h * .8, GOLD, { top: .86 }).lathe([[h * .18, h * .1], [h * .34, h * .16], [h * .36, h * .22], [h * .2, h * .2]], GOLD, { seg: 32, shape: (a, y, r) => r * (1 + .12 * abs(cos(a * 4))) });
  F.as('jade').lathe([[0, h * .2], [h * .2, h * .22], [h * .29, h * .38], [h * .25, h * .54], [h * .1, h * .64], [h * .065, h * .72], [h * .065, h * .86], [h * .085, h * .88]], [.16, .48, .3], { seg: 24 });
  F.as('gold').lathe([[h * .07, h * .86], [h * .1, h * .9], [h * .05, h * .97], [0, h]], GOLD, { seg: 12 });
}
/** Gold plate with eleven columns of cut characters, painted red. The strokes only suggest writing */
export function goldPlate(F, { w, h }) {
  F.on({ y: .004, rx: -.35 }, () => {
    F.as('gold').box(0, 0, 0, w, h, .0013, GOLD);
    for (let i = 0; i < 11; i++) for (let j = 0; j < 9; j++) {
      const x = w * (.43 - i * .086), y = h * (.9 - j * .1), s = h * .034, k = i * 9 + j;
      for (let q = 0; q < 4; q++) { const v = (k * 7 + q * 5) % 3, up = (k + q) % 2; F.box(x + (up ? (v - 1) * s * .5 : 0), y - s + (up ? 0 : q * s * .5), .0009, up ? s * .16 : s * 1.3, up ? s * 1.7 : s * .16, .0004, [.62, .09, .05]); }
    }
  });
}
