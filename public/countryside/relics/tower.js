// Memorial to the war dead on a plaza of its own (충혼탑, 현충탑): a tower on three broad steps with an altar and a bowl for incense, reliefs to its sides, stands
// for flowers and three flagpoles. The smaller monument in the middle of a town is public/countryside/town/monument.js.
// ESTIMATED: form and height, 9 to 15 m, as such towers of the sixties to eighties stand in many towns. It bears its general name only. No unit, no person.
import { hash, tint } from '../../nature/kit.js';
import { GRANITE, PALE, worn } from '../../heritage-kr/stone.js';
import { levels } from '../../heritage-kr/parts/hall.js';
import { block } from '../../heritage-kr/parts/lay.js';
import { textDown } from '../village/forms.js';

const { PI, cos, sin } = Math;
const BRONZE = [.3, .27, .2];
const STEEL = [.74, .76, .77];
const SLATE = [.22, .23, .24];

export function* obelisk({ far, near, out, at, seed }, { w, d, high, form, sign }) {
  const { high: up } = levels(at, w, d);
  const rise = .17;
  for (let i = 0; i < 3; i++) {
    const s = w - i * 1.1;
    far.box(0, i ? up + .1 + (i - 1) * rise : -.5, 0, s, i ? rise : up + .6, s, worn(GRANITE, seed, i), { top: tint(PALE, .97 + .03 * i) });
  }
  const y = up + .1 + 2 * rise;
  // joints of the paving
  for (let k = -3; k <= 3; k++) near.box(k * .95, y - .002, 0, .025, .012, w - 2.3, tint(GRANITE, .75)).box(0, y - .002, k * .95, w - 2.3, .012, .025, tint(GRANITE, .75));
  yield;
  const back = -w * .12;
  far.box(0, y, back, w * .42, .9, w * .3, worn(GRANITE, seed, 5), { taper: .94, top: PALE });
  const foot = y + .9;
  const tall = high - foot;
  let front;
  if (form === 'pair') {
    // two blades that lean on each other over a dark core
    for (const e of [-1, 1]) far.box(e * w * .085, foot, back, w * .1, tall * (e > 0 ? 1 : .92), w * .17, tint(PALE, e > 0 ? 1.03 : .98), { taper: .55 });
    far.box(0, foot, back, w * .09, tall * .8, w * .12, SLATE, { taper: .8 });
    front = back + w * .085;
  } else {
    far.box(0, foot, back, w * .19, tall * .92, w * .17, PALE, { taper: .62 });
    far.box(0, foot + tall * .92, back, w * .118, tall * .08, w * .105, tint(PALE, 1.05), { taper: .1 });
    front = back + w * .085;
  }
  yield;
  // an upright tablet for the word
  const plate = Math.min(3.4, tall * .42);
  far.box(0, foot, front + .06, .74, plate, .24, SLATE);
  const [x, z] = at.at(0, front + .06 + .12 + .05);
  textDown(out, sign, x, z, sin(at.yaw), cos(at.yaw), at.y + foot + plate - .2, Math.min(.62, (plate - .4) / sign.length / 1.12), [.93, .92, .87]);
  // altar and incense
  const table = back + w * .15 + 1;
  far.box(0, y, table, 1.8, .72, .6, worn(PALE, seed, 7)).box(0, y + .72, table, 2.1, .1, .76, tint(PALE, 1.05), { bottom: true });
  near.bar([0, y + .82, table], [0, y + 1.05, table], .12, .19, 9, BRONZE, 1);
  for (let k = 0; k < 3; k++) near.bar([(k - 1) * .05, y + 1, table], [(k - 1) * .06, y + 1.3, table], .006, .006, 3, [.55, .35, .2]);
  yield;
  // low posts with chains at the corners of the upper step
  const c = w / 2 - 1.3;
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    far.box(a * c, y, b * c, .24, .7, .24, worn(GRANITE, seed, 12), { taper: .85 });
    if (b < 0) near.bar([a * c, y + .55, -c], [a * c, y + .36, 0], .02, .02, 4, STEEL).bar([a * c, y + .36, 0], [a * c, y + .55, c], .02, .02, 4, STEEL);
  }
  near.bar([-c, y + .55, -c], [0, y + .36, -c], .02, .02, 4, STEEL).bar([0, y + .36, -c], [c, y + .55, -c], .02, .02, 4, STEEL);
  block(out, at, 0, back, w * .2, high);
  block(out, at, 0, table, .5, y + .9);
}

/** Wall with a bronze relief: plain figures of rows of people, no scene and nobody in particular */
export function* relief({ far, near, out, at, seed }, { w }) {
  const { high: up } = levels(at, w, 1);
  far.box(0, -.4, 0, w - .3, up + .75, .9, worn(GRANITE, seed, 1));
  far.box(0, up + .35, 0, w - .8, 1.9, .42, PALE, { top: tint(PALE, 1.05) });
  far.box(0, up + .6, .23, w - 1.3, 1.4, .06, BRONZE, { bottom: true });
  yield;
  const n = Math.round((w - 1.6) / .42);
  for (let k = 0; k < n; k++) {
    const x = (k - (n - 1) / 2) * .42;
    const tall = .95 + .16 * hash(seed, k, 1);
    const col = tint(BRONZE, 1.15 + .25 * hash(seed, k, 2));
    near.box(x, up + .64, .29, .26, tall * .8, .08, col, { taper: .8, bottom: true });
    near.rock(x, up + .64 + tall * .9, .3, .085, .11, .06, col, { seed: seed + k, sides: 6, rows: 2, sunk: 0, rough: .05, smooth: true });
  }
  for (const u of [-w / 4, w / 4]) block(out, at, u, 0, w / 5, 2.3);
}

/** Stand with a round wreath and a vase */
export function* flowers({ far, near, out, at, seed }, { w, d }) {
  const { high: g } = levels(at, w, d);
  const x = -.25;
  for (const e of [-1, 1]) near.bar([x + e * .3, -.1, .1], [x, g + 1.5, -.1], .02, .02, 4, STEEL);
  near.bar([x, -.1, -.4], [x, g + 1.5, -.1], .02, .02, 4, STEEL);
  far.bar([x, g + 1.05, -.06], [x, g + 1.05, .06], .42, .38, 10, [.22, .38, .2], 2);
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * 2 * PI;
    const r = i % 2 ? .31 : .2;
    near.box(x + cos(a) * r, g + 1 + sin(a) * r, .09, .11, .11, .05, i % 2 ? [.95, .94, .9] : [.94, .8, .25], { bottom: true, taper: .8, yaw: hash(seed, i, 3) });
  }
  yield;
  far.bar([.45, -.2, 0], [.45, g + .5, 0], .13, .17, 8, worn(GRANITE, seed, 4), 1);
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * 2 * PI;
    near.rock(.45 + cos(a) * .11, g + .56 + .08 * hash(seed, i, 5), sin(a) * .11, .07, .07, .07, i % 3 ? [.95, .94, .9] : [.94, .82, .35], { seed: i, sides: 5, rows: 1 });
  }
  block(out, at, 0, 0, .5, 1.4);
}

/** Three bare flagpoles on one base: flags are hoisted for ceremonies */
export function* flagpoles({ far, near, out, at, seed }, { w, d }) {
  const { high: g } = levels(at, w, d);
  far.box(0, -.4, 0, w - .2, g + .65, .7, worn(GRANITE, seed, 1), { top: PALE });
  for (const [k, u] of [-1.4, 0, 1.4].entries()) {
    const top = g + (k === 1 ? 8.4 : 7.8);
    far.bar([u, g + .2, 0], [u, top, 0], .055, .035, 6, STEEL, 1);
    far.rock(u, top + .04, 0, .08, .08, .08, [.8, .68, .3], { seed: k + 1, sides: 6, rows: 2, sunk: 0, rough: 0, smooth: true });
    near.bar([u + .07, g + .9, .03], [u + .05, top - .2, .02], .008, .008, 3, [.85, .85, .82]);
    near.box(u + .07, g + 1, .03, .05, .14, .04, STEEL, { bottom: true });
    block(out, at, u, 0, .22, 7);
  }
  yield;
}
