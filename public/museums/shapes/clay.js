// Fired clay and turned vessels: jars, coffins, cups on wheels, roof tiles, bricks with landscapes, and the everyday pots that fill a case.
// Published: heights, mouths, sides. ESTIMATED: profiles between them. The pots of a case show a type of their period, not one numbered object.
import { rough, spline } from '../forms.js';
const { abs, cos, exp, max, min, PI, sin } = Math;
const GREY = [.42, .42, .42], RED = [.62, .38, .25], BROWN = [.47, .33, .23], DARK = [.2, .19, .18];
const burnt = (c, seed = 0, k = .3) => (i, j) => c.map(v => v * (1 - k / 2 + k * rough(i * 1.3 + seed, j * .9 + seed * 2)));

/** Large jar: h high, mouth and belly as shares of h. bands: raised strips of clay round it */
export function jar(F, { h, belly = .36, mouth = .24, foot = .12, neck = .1, bands = 0, colour = BROWN, seed = 1, seg = 36 }) {
  const P = spline([[foot, 0], [foot * 1.5, .06], [belly * .8, .28], [belly, .56], [belly * .84, .78], [mouth * .82, 1 - neck], [mouth * .84, 1 - neck * .5], [mouth, .99]], seg > 30 ? 4 : 2).map(([r, y]) => [r * h, y * h]);
  F.as('clay').lathe([[0, 0, 1], ...P, [mouth * h * .98, h, 1], [mouth * h * .9, h * .995], [mouth * h * .74, h * (1 - neck)], [mouth * h * .7, h * (1 - neck * 1.6)], [0, h * .5]], burnt(colour, seed), { seg, shape: (a, y, r) => r * (1 + .012 * sin(a * 2 + seed + y * 3)) });
  for (let i = 0; i < bands; i++) { const y = .3 + i / bands * .5, k = P.reduce((b, p) => (abs(p[1] - y * h) < abs(b[1] - y * h) ? p : b)); F.lathe([[k[0] * .99, k[1] - .01 * h], [k[0] * 1.03, k[1]], [k[0] * .99, k[1] + .01 * h]], burnt(colour, seed), { seg: 36 }); }
}

/** Jar coffin of the Yeongsan River lying on its side: l long, d across the mouth, open towards +x */
export function jarCoffin(F, { l, d }) {
  const r = d / 2, col = burnt([.5, .46, .4], 3, .36), rows = [[.02, .1], [.03, .3], [.1, .52], [.25, .72], [.45, .82], [.68, .83], [.84, .8], [.92, .86], [1, 1]];
  F.as('clay').on({ y: r * .96, x: -l / 2, rz: -PI / 2 }, () => {
    F.lathe([[0, .012 * l], ...spline(rows, 3).map(([y, k]) => [k * r, y * l]), [r * .97, l * 1.004, 1], [r * .9, l * .99], [r * .72, l * .85], [r * .72, l * .4], [0, l * .1]], col, { seg: 40 });
    for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI; F.on({ x: sin(a) * r * .8, y: l * .86, z: cos(a) * r * .8, ry: a }, () => F.tri([-.035 * l, 0, .012], [.035 * l, 0, .012], [0, .045 * l, .014], [.36, .33, .29])); } // sawtooth marks round the shoulder
  });
  for (const x of [-.27, .24]) F.as('wood').box(x * l, 0, 0, .1, r * .26, d * .7, [.35, .26, .18]);
  for (const x of [-.27, .24]) for (const e of [-1, 1]) F.box(x * l, 0, e * d * .36, .1, r * .5, .1, [.35, .26, .18]);
}

/** Cup of Gaya: a bow of clay on a pierced foot, a flared mouth in the middle, a spoked wheel on each side */
export function wheelCup(F, { h, w }) {
  const r = w * .24, y = h * .62, foot = w * .22, col = burnt([.33, .33, .33], 5);
  F.as('clay').lathe([[foot * .85, 0], [foot, .001], [foot * .96, h * .03, 1], [foot * .62, h * .16], [foot * .42, h * .32], [foot * .5, h * .42]], col, { seg: 26 });
  for (const a of [0, PI]) for (const q of [.1, .22]) F.on({ x: 0, y: h * q, z: cos(a) * foot * (q < .2 ? .78 : .55), ry: a, rx: -.4 }, () => F.box(0, 0, 0, foot * .24, h * .09, .002, DARK));
  F.tube(spline([[-w * .5, h * .88, 0], [-w * .36, h * .56, 0], [0, h * .42, 0], [w * .36, h * .56, 0], [w * .5, h * .88, 0]], 6), w * .062, col, { seg: 12, caps: false });
  F.lathe([[w * .03, h * .46], [w * .05, h * .6], [w * .09, h * .86], [w * .11, h, 1], [w * .1, h], [w * .04, h * .6]], col, { seg: 20 });
  for (const e of [-1, 1]) F.on({ y, z: e * w * .15 }, () => {
    const ring = (k0, k1, t) => { for (const s of [-1, 1]) F.skin([k0, k1].map(k => Array.from({ length: 29 }, (_, i) => { const a = s * i / 28 * 2 * PI; return [cos(a) * r * k, sin(a) * r * k, s * t]; })).reverse(), col); };
    ring(.72, 1, w * .022); ring(.02, .3, w * .03);
    F.on({ rx: PI / 2 }, () => F.lathe([[r, -w * .022], [r, w * .022]], col, { seg: 28 }).lathe([[r * .72, w * .022], [r * .72, -w * .022]], col, { seg: 28 }));
    for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI; F.tube([[cos(a) * r * .25, sin(a) * r * .25, 0], [cos(a) * r * .8, sin(a) * r * .8, 0]], w * .02, col, { seg: 6 }); }
  });
}

/** Round end tile with a smiling face; the lower right was lost and is missing here too. d: across, leaning on a rest */
export function faceTile(F, { d }) {
  const r = d / 2, bump = (x, y, cx, cy, sx, sy, k) => k * exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
  const relief = (x, y) => { // x, y -1..1; heights as shares of r
    const cheek = .13 * max(0, 1 - (x * x + (y * .95) ** 2) * 1.05) ** .5 * 2, eye = e => -bump(x, y, e * .33, .2 - .05 * abs(x - e * .33), .16, .035, .055) + bump(x, y, e * .33, .27, .2, .07, .05), smile = -.38 + .32 * x * x;
    return cheek + eye(-1) + eye(1) + bump(x, y, 0, .02, .085, .3, .13) + bump(x, y, 0, -.13, .13, .08, .06) - .07 * exp(-(((y - smile) / .06) ** 2)) * exp(-((x / .44) ** 6)) + bump(x, y, -.05, -.5, .2, .07, .05) + bump(x, y, .5, -.13, .17, .17, .05) + bump(x, y, -.5, -.13, .17, .17, .05) - bump(x, y, 0, -.24, .05, .06, .03);
  };
  // the break takes the lower right away: how far the clay reaches in every direction
  const reach = a => { const k = cos(a) * .78 - sin(a) * .62, u = sin(a * 11) * .025 + sin(a * 27) * .014; return k > .001 ? min(1, (.8 + u) / k) : 1; };
  const R = 36, T = 140, z = (x, y) => (x * x + y * y > .93 ? .1 : relief(x, y)) * r * 1.25 + .006, at = (i, j) => { const a = j / T * 2 * PI, k = reach(a) * i / R; return [cos(a) * k, sin(a) * k]; };
  const clay = (i, j) => [.5, .47, .42].map(v => v * (.86 + .24 * rough(i * .7, (j % T) * .5)));
  F.as('clay').on({ y: .004, rx: -.3 }, () => F.on({ y: r }, () => {
    F.skin(Array.from({ length: R + 1 }, (_, i) => Array.from({ length: T + 1 }, (_, j) => { const [x, y] = at(R - i, j); return [x * r, y * r, z(x, y)]; })), clay, { ring: true });
    const edge = q => Array.from({ length: T + 1 }, (_, j) => { const [x, y] = at(R, j); return [x * r, y * r, q ?? z(x, y)]; });
    F.skin([edge(-.012), edge()], [.44, .41, .36], { ring: true }).skin([edge().map(() => [0, 0, -.012]), edge(-.012)], [.44, .41, .36], { ring: true });
  }));
}

/** Square brick with round peaks in rows, pines, a path of cloud above and water below. s: side, t: thickness */
export function landscapeTile(F, { s, t }) {
  const n = 58, hill = (x, y, cx, cy, w, k) => { const u = (x - cx) / w, line = cy + k * max(0, 1 - u * u) ** .5, d = line - y; return abs(u) < 1 && d > 0 && y > cy - .05 ? .35 + .3 * exp(-d * 34) + .28 * exp(-(((d - .055) / .012) ** 2)) : 0; };
  const relief = (x, y) => { // 0..1 across and up
    if (min(x, y, 1 - x, 1 - y) < .035) return .85;
    let z = 0;
    for (const [cx, cy, w, k] of [[.5, .5, .17, .26], [.2, .46, .15, .22], [.8, .46, .15, .22], [.35, .34, .16, .22], [.65, .34, .16, .22], [.12, .27, .13, .18], [.5, .24, .17, .2], [.88, .27, .13, .18]]) z = max(z, hill(x, y, cx, cy, w, k));
    if (y < .23) z = max(z, .3 + .24 * sin(y * 95 + 1.6 * sin(x * 21)) * (y < .19 ? 1 : 0));
    if (y > .78) z = max(z, .5 * exp(-(((y - .87 - .035 * sin(x * 13)) / .025) ** 2)));
    return z;
  };
  F.as('clay').on({ y: .004, rx: -.3 }, () => {
    F.skin(Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => [(j / n - .5) * s, i / n * s, t * (.74 + .26 * relief(j / n, i / n))])), (i, j) => [.5, .42, .34].map(v => v * (.84 + .28 * rough(i * .5, j * .5))));
    F.box(0, 0, t * .37, s, s, t * .74, [.42, .35, .28]);
  });
}

/** Pots of a wall case, by the age that the hall tells of */
const POTS = {
  comb: { colour: [.55, .41, .29], pots: [{ h: .4, belly: .25, mouth: .3, foot: .015, neck: .04 }, { h: .3, belly: .27, mouth: .31, foot: .02, neck: .04 }] },
  plain: { colour: RED, pots: [{ h: .34, belly: .25, mouth: .19, foot: .1 }, { h: .24, belly: .34, mouth: .2, foot: .13, neck: .2 }, { h: .42, belly: .27, mouth: .22, foot: .1 }] },
  grey: { colour: GREY, pots: [{ h: .3, belly: .4, mouth: .24, foot: .16, neck: .16 }, { h: .27, belly: .33, mouth: .25, foot: .14, neck: .42 }, { h: .19, belly: .46, mouth: .3, foot: .2, neck: .14 }] },
  celadon: { colour: [.46, .58, .5], glaze: true, pots: [{ h: .32, belly: .3, mouth: .085, foot: .16, neck: .09 }, { h: .1, belly: .72, mouth: .86, foot: .3, neck: .06 }, { h: .27, belly: .28, mouth: .13, foot: .16, neck: .32 }] },
  white: { colour: [.88, .88, .84], glaze: true, pots: [{ h: .34, belly: .43, mouth: .2, foot: .17, neck: .07 }, { h: .09, belly: .75, mouth: .9, foot: .34, neck: .06 }, { h: .28, belly: .29, mouth: .1, foot: .17, neck: .34 }] },
};
export const AGES = Object.keys(POTS);
export function pot(F, age, i) {
  const { colour, pots, glaze } = POTS[age], p = pots[i % pots.length], h = p.h * (.9 + .2 * rough(i * 3.3, 1)), seed = i + 1;
  jar(F.as('clay'), { ...p, h, seed, colour, seg: 22 });
  if (glaze) return;
  if (age === 'comb') for (let k = 0; k < 7; k++) for (let j = 0; j < 16; j++) { const y = h * (.45 + k * .07), r = h * .262 * (1 + .1 * (y / h - .5)), a = j / 16 * 2 * PI; F.tube([[sin(a) * r, y, cos(a) * r], [sin(a + .22) * r * 1.01, y + (k % 2 ? 1 : -1) * h * .03, cos(a + .22) * r * 1.01]], .0016, DARK, { seg: 3, caps: false }); }
}
export const glazed = age => !!POTS[age].glaze;
