// Gold and gilt bronze worn on the head and the feet: crowns of Silla, Gaya and the Yeongsan River, the cap ornaments of the tomb of King Muryeong, funeral shoes.
// Published: heights, widths, number and order of the uprights (data/museums/museums.json). ESTIMATED: widths of the strips, number and places of spangles and beads.
import { curl, spline } from '../forms.js';
const { cos, PI, sin } = Math;
const GOLD = [.98, .74, .25], DEEP = [.86, .6, .17], GILT = [.86, .68, .3], GREEN = [.36, .52, .42], JADE = [.33, .6, .42];

const heart = (w, h) => spline([[0, -h * .5], [w * .42, -h * .12], [w * .46, h * .24], [w * .2, h * .42], [0, h * .5], [-w * .2, h * .42], [-w * .46, h * .24], [-w * .42, -h * .12], [0, -h * .5]], 3).slice(0, -1);
/** Sheet metal on a ring of radius r: x runs round it, z stands off from it; lean opens it upwards */
const round = (r, at, lean = 0) => (x, y, z) => { const a = at + x / r, k = r + z + y * lean; return [sin(a) * k, y, cos(a) * k]; };
function spangle(F, p, a, s = .0055) { F.as('gold').on({ x: p[0], y: p[1] - s, z: p[2], ry: a, rx: .25 }, () => F.plate(Array.from({ length: 7 }, (_, i) => [sin(-i / 7 * 2 * PI) * s, cos(-i / 7 * 2 * PI) * s]), .0004, GOLD)); }
function comma(F, p, a, s = .009) {
  F.as('jade').on({ x: p[0], y: p[1], z: p[2], ry: a }, () => F.tube([[0, s * .8, 0], [s * .35, s * .3, .001], [s * .3, -s * .4, .001], [-s * .15, -s * .9, 0]], [s * .48, s * .42, s * .3, s * .1], JADE, { seg: 6 }));
}
const stand = (bend, a, x, y, z = .003) => [bend(x, y, z), a + x / .09];

/** Gold crown of Silla: a band, three uprights like branching trees in front, two like antlers behind, spangles and curved jades */
export function sillaCrown(F, { h, d, tiers = 4, birds = false }) {
  const r = d / 2, band = .038, top = h - .02, step = (top - band - .03) / tiers;
  F.as('gold').skin([.001, band * .5, band].map(y => Array.from({ length: 49 }, (_, j) => { const a = -j / 48 * 2 * PI; return [-sin(a) * r, y, cos(a) * r]; })), GOLD, { ring: true });
  for (const y of [.002, band - .001]) F.tube(Array.from({ length: 41 }, (_, j) => { const a = j / 40 * 2 * PI; return [sin(a) * r, y, cos(a) * r]; }), .0009, DEEP, { seg: 4, caps: false });
  for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI, p = [sin(a) * (r + .003), band * (i % 2 ? .72 : .42), cos(a) * (r + .003)]; i % 3 ? spangle(F, p, a) : comma(F, [p[0], band * .4, p[2]], a, .008); }
  for (const at of [0, -.95, .95]) {
    const bend = round(r, at, .02), leaf = (x, y) => F.as('gold').plate(heart(.017, .02).map(([a, b]) => [a + x, b + y]), .0006, GOLD, bend);
    F.as('gold').ribbon([[0, .004], [0, top * .5], [0, top]], .0115, .0006, GOLD, bend);
    leaf(0, top + .008);
    for (let k = 0; k < tiers; k++) for (const e of [-1, 1]) {
      const y = band + .012 + step * k, w = .029 - k * .001;
      F.as('gold').ribbon([[0, y], [e * w * .5, y], [e * w, y]], .009, .0006, GOLD, bend).ribbon([[e * w, y - .0045], [e * w, y + step * .5], [e * w, y + step * .78]], .009, .0006, GOLD, bend);
      leaf(e * w, y + step * .86);
      spangle(F, ...stand(bend, at, e * w * .55, y)); spangle(F, ...stand(bend, at, e * w, y + step * .5));
      if (k % 2 === (e > 0 ? 0 : 1)) comma(F, ...stand(bend, at, e * w, y + step * .3));
    }
    for (let k = 0; k < tiers; k++) comma(F, ...stand(bend, at, 0, band + .03 + step * k));
  }
  for (const e of [-1, 1]) { // antlers: a stem that leans out, with prongs to alternate sides
    const at = PI + e * .62, bend = round(r, at, .1);
    F.as('gold').ribbon(spline([[0, .004], [e * .006, top * .35], [-e * .004, top * .7], [e * .008, top * .93]], 6), .0105, .0006, GOLD, bend);
    for (let k = 0; k < 3; k++) {
      const s = k % 2 ? -e : e, y = band + .05 + k * .055;
      F.ribbon(spline([[0, y], [s * .024, y + .012], [s * .033, y + .05]], 5), t => .0095 - t * .002, .0006, GOLD, bend);
      F.plate(heart(.015, .018).map(([a, b]) => [a + s * .033, b + y + .057]), .0006, GOLD, bend);
      spangle(F, ...stand(bend, at, s * .024, y + .02)); spangle(F, ...stand(bend, at, 0, y + .02));
    }
    F.as('gold').plate(heart(.015, .018).map(([a, b]) => [a + e * .008, b + top * .93 + .007]), .0006, GOLD, bend);
  }
  if (birds) { // two crossing hoops under which three small birds sit on a twig
    for (const q of [0, PI / 2]) F.as('gold').skin([-.004, .004].map(w => Array.from({ length: 17 }, (_, i) => { const a = PI * i / 16; return [cos(q) * cos(a) * r - sin(q) * w, band + sin(a) * r * .95, sin(q) * cos(a) * r + cos(q) * w]; })), GOLD);
    for (const x of [-.02, 0, .02]) F.on({ x, y: band + r * .95 + .012, z: 0, ry: x * 20 }, () => F.ball(0, 0, 0, [.004, .005, .009], GOLD, { seg: 6, rows: 4 }).tube([[0, 0, -.007], [0, .006, -.016]], [.003, .0008], GOLD, { seg: 4 }).ball(0, .006, .007, .003, GOLD, { seg: 6, rows: 4 }));
  }
  for (const e of [-1, 1]) for (let k = 0; k < 8; k++) { // two chains that hang beside the ears, on the front rim of the stand
    const a = e * 1.25, p = [sin(a) * (r + .006), -.008 - k * .0125, cos(a) * (r + .006)];
    F.as('gold').ball(...p, .0024, GOLD, { seg: 6, rows: 4 });
    if (k < 7) spangle(F, [p[0] + .004 * e, p[1], p[2] + .002], a, .0045); else F.on({ x: p[0], y: p[1] - .012, z: p[2], ry: a }, () => F.plate(heart(.012, .018), .0006, GOLD));
  }
}

/** Band with one broad plate like a halo in front, a bud on top and a small branch on each side (Jisan-dong tomb 32) */
export function haloCrown(F, { h, d = .19 }) {
  const r = d / 2, bend = round(r, 0, 0), col = (i, j) => ((i * 5 + j * 3) % 11 < 2 ? GREEN : GILT), w = .062, p = h - .034;
  F.as('gilt').skin([.001, .017, .034].map(y => Array.from({ length: 41 }, (_, j) => { const a = -j / 40 * 2 * PI; return [-sin(a) * r, y, cos(a) * r]; })), col, { ring: true });
  const half = [[w * .72, .03], [w * .9, p * .42], [w, p * .62], [w * .8, p * .86], [w * .34, p * .99], [.011, p]], line = [...half, [.013, h - .02], [.006, h - .008], [0, h]];
  F.plate(spline([...line, ...line.slice(0, -1).map(([x, y]) => [-x, y]).reverse()], 3), .001, GILT, bend);
  for (const e of [-1, 1]) for (const s of [0, 1]) F.ribbon([[e * w * .72, .036 + s * .002], [-e * w * .1, p * .5], [-e * w * .72, p * .9]], .0022, .0024, [.7, .52, .2], bend); // crossed lines of punched dots
  F.ribbon([[-w * .72, .038], [-w * .96, p * .62], [-w * .7, p * .88], [0, p * .97], [w * .7, p * .88], [w * .96, p * .62], [w * .72, .038]], .003, .0026, [.7, .52, .2], bend);
  for (const e of [-1, 1]) { const side = round(r, e * .98, .04); F.ribbon([[0, .01], [0, .07]], .008, .001, GILT, side).plate(heart(.026, .03).map(([x, y]) => [x, y + .084]), .001, GILT, side); }
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 2 * PI; F.ball(sin(a) * (r + .001), .017, cos(a) * (r + .001), .0032, GILT, { seg: 6, rows: 4 }); }
}

/** Cap of two curved plates inside a band with three flowering branches (Sinchon-ri tomb 9). cap: height of the cap, d: length of the cap */
export function branchCrown(F, { h, cap, d }) {
  const r = d / 2, col = (i, j) => ((i * 7 + j * 5) % 13 < 2 ? GREEN : GILT);
  F.as('gilt').skin([.001, .015, .03].map(y => Array.from({ length: 41 }, (_, j) => { const a = -j / 40 * 2 * PI; return [-sin(a) * r, y, cos(a) * r]; })), col, { ring: true });
  F.skin(Array.from({ length: 11 }, (_, i) => { const t = i / 10 * PI / 2, y = sin(t) * cap, k = cos(t); return Array.from({ length: 29 }, (_, j) => { const a = -(j % 28) / 28 * 2 * PI; return [-sin(a) * r * .62 * k ** .8, y, cos(a) * r * .9 * k]; }); }), col, { ring: true });
  F.tube(Array.from({ length: 25 }, (_, i) => { const a = PI * i / 24; return [0, sin(a) * cap + .001, cos(a) * r * .905]; }), .0035, GILT, { seg: 6 });
  for (const at of [0, -.95, .95]) {
    const bend = round(r, at, .05), up = h;
    F.ribbon([[0, .004], [0, up * .5], [0, up * .86]], t => .013 - t * .004, .001, GILT, bend).plate(heart(.026, .032).map(([x, y]) => [x, y + up - .016]), .001, GILT, bend);
    for (const e of [-1, 1]) for (const [y, x, u] of [[.05, .036, .05], [.095, .034, .046], [.14, .026, .036]]) {
      F.ribbon(spline([[0, y], [e * x * .7, y + u * .15], [e * x, y + u * .7]], 5), .007, .001, GILT, bend).plate(heart(.017, .021).map(([a, b]) => [a + e * x, b + y + u * .85]), .001, GILT, bend);
      const p = bend(e * x, y + u * .8, .004); F.as('jade').ball(...p, .0034, [.2, .3, .55], { seg: 6, rows: 4 }).as('gilt');
    }
  }
}

/** One of a pair of gold cap ornaments: a flame of honeysuckle scrolls cut from sheet. queen: symmetrical, on a lotus base, without spangles */
export function flameOrnament(F, { h, w, queen = false }) {
  const t = .0016, u = h / 10, v = w / 5;
  F.as('gold');
  const band = (P, a, b = a * .3) => F.ribbon(spline(P.map(([x, y]) => [x * v, y * u]), 5), k => a + (b - a) * k, t, GOLD);
  band([[0, 0], [0, 2.2], [0, 6], [0, 10]], .011, .003);
  const whirl = (x, y, r, from, turns) => F.ribbon(curl(x * v, y * u, r, r * .16, from, turns, 16), k => .0062 - k * .003, t, GOLD);
  for (const e of [-1, 1]) {
    const lean = queen ? 0 : e * .22;
    band([[0, 1.3], [e * 1.2, 1.7], [e * 2.1, 3], [e * 2.35, 4.6], [e * 1.6, 6.2 + lean], [e * 1.15, 7.4 + lean], [e * .3, 9.3]], .0085, .0022);
    band([[0, 2.4], [e * .8, 3.2], [e * 1.25, 4.4], [e * .9, 5.8], [e * .15, 7.4]], .007, .002);
    band([[e * 2.1, 3], [e * 2.5, 2.4 + lean], [e * 2.45, 1.6]], .0065, .002);
    band([[e * 2.3, 4.7], [e * 2.5, 5.6], [e * 2.2, 6.8 + lean]], .006, .0016);
    band([[e * 1.6, 6.2 + lean], [e * 1.95, 7], [e * 1.6, 8.1 + lean]], .0055, .0015);
    whirl(e * 1.55, 3.4, v * .62, e > 0 ? PI : 0, e * -1.15); whirl(e * .62, 5, v * .4, e > 0 ? PI : 0, e * 1.1); whirl(e * 1.75, 5.2, v * .42, e > 0 ? 0 : PI, e * 1.1); whirl(e * .72, 7, v * .32, e > 0 ? PI : 0, e * -1);
    if (queen) for (const x of [.5, 1.1]) band([[0, .5], [e * x, .55], [e * x * 1.55, 1.25 - x * .3]], .009, .003); // petals of the lotus
  }
  F.plate(heart(w * .12, h * .06).map(([x, y]) => [x, y + h * (queen ? .56 : .48)]), t, DEEP);
  if (queen) F.plate(heart(w * .2, h * .1).map(([x, y]) => [x, y + h * .27]), t * 1.6, GOLD);
  else for (let i = 0; i < 64; i++) { const y = .16 + .72 * ((i * .618) % 1), wide = .42 * sin(PI * Math.min(1, y * 1.05)) ** .8, x = (((i * .377) % 1) * 2 - 1) * wide; spangle(F, [x * w, y * h, .004], ((i * .73) % 1 - .5) * .9, .0042); }
}

/** A pair of gilt bronze shoes with a tortoiseshell net and studs under the sole */
export function giltShoes(F, { l, w, h }) {
  const cell = (i, j) => ((i + (j % 2) * 1.5) % 3 < 1 ? [.55, .42, .2] : (i * j) % 7 === 3 ? GREEN : GILT);
  for (const e of [-1, 1]) F.on({ x: e * w * .72, y: .02, ry: e * .07 }, () => {
    const rows = Array.from({ length: 9 }, (_, i) => {
      const t = i / 8;
      return Array.from({ length: 37 }, (_, j) => {
        const a = -(j % 36) / 36 * 2 * PI, s = -sin(a), c = cos(a), toe = Math.max(0, c), narrow = 1 - .16 * Math.max(0, -c) - .1 * toe ** 4, high = h * (.36 + .62 * (1 - toe) ** 1.2 * (.8 + .2 * (c < 0 ? 1 : 1 + c)));
        const bow = 1 + .05 * sin(PI * t) - .2 * t * t * (1 - toe * .2);
        return [s * w / 2 * narrow * bow, t * Math.min(high, h - .02), c * l / 2 * (toe > 0 ? 1 - .14 * t * toe : 1 - .05 * t)];
      });
    });
    F.as('gilt').skin(rows, cell, { ring: true });
    F.skin([rows[8], rows[8].map(([x, , z]) => [x * .6, h * .36, z * .62])], [.2, .15, .09], { ring: true });
    F.tube(rows[8], .0016, GOLD, { seg: 5, caps: false });
    F.on({ y: .001 }, () => { for (let i = 0; i < 36; i++) F.tri([0, 0, 0], rows[0][i + 1], rows[0][i], DEEP); });
    for (let i = 0; i < 18; i++) { const row = i % 6, x = (Math.floor(i / 6) - 1) * w * .27; F.tube([[x, 0, (row - 2.5) * l * .15], [x, -.017, (row - 2.5) * l * .15]], [.0032, .0006], GILT, { seg: 5 }); }
  });
}
