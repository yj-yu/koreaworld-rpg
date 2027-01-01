// Stone lanterns (seokdeung): foot with lotus petals, shaft, lotus stone, fire box with openings, roof stone, bud.
// Known by name: the twin lions of Beopjusa; the drum shaped shaft (gobok) of Silsangsa, Cheongnyangsa and Seollimwon; the four guardian kings
// of Beopjusa, Baegam-ri and Balsan-ri, whose shaft carries a dragon; the square lantern of Mireuk Daewon with four posts for a fire box;
// lanterns in front of graves (jangmyeongdeung), squat and square; of the lantern of Mireuksa only the lotus base is left.
// All others are the common octagonal type with four openings, 2.3 to 3.2 m high: an estimate, like all sizes but those of the known tall ones.
import { hash, tint } from '../../nature/kit.js';
import { GRANITE, PALE, lotus, steps, turned, worn } from '../stone.js';
import { cover, fireBox, openBox } from '../parts/fire-box.js';
import { faceOf, facePlane, flatOf, groundStone, prism, stack } from '../parts/polygon.js';
import { ansang } from '../parts/relief.js';
import { twinLions } from '../parts/twin-lions.js';
const { PI, cos, max, sin } = Math;

const KNOWN = [
  [/하대석/, { form: 'base', k: 1.3 }],
  [/쌍사자/, { form: 'lions', k: 1.15 }],
  [/실상사 석등/, { form: 'drum', k: 1.45, every: 1, stairs: true, ears: true }],
  [/청량사|선림원/, { form: 'drum', k: 1.12, ears: true }],
  [/발산리/, { form: 'dragon', k: .95, kings: true }],
  [/사천왕|백암리/, { form: 'plain', k: 1.2, kings: true }],
  [/사각석등/, { form: 'square', k: .9 }],
  [/장명|묘전/, { form: 'grave', k: 1 }],
];

/** Form and size after the name, else the common type. */
export function plan(name = '', seed = 0) {
  return { form: 'plain', k: .85 + .3 * hash(seed, 41), every: 2, ...KNOWN.find(([sign]) => sign.test(name))?.[1] };
}

export const foot = ({ name, seed }) => { const p = plan(name, seed); return p.stairs ? [1.7, 3] : [1.1 * p.k, 1.1 * p.k]; };

export function* make({ far, near, out, at, seed, name }) {
  const p = plan(name, seed), k = p.k, col = hash(seed, 42) < .3 ? PALE : GRANITE;
  far.at(at.x, at.y, at.z, at.yaw); near.at(at.x, at.y, at.z, at.yaw);
  const y = max(0, at.ground(0, 0) - .06), o = { y, k, col, seed };
  if (p.form === 'grave') { out.solid(at.x, at.z, .5 * k, at.y + grave(far, near, o)); return; }
  if (p.form === 'square') { out.solid(at.x, at.z, .5 * k, at.y + square(far, near, o)); return; }
  let v = lotusFoot(far, near, o);
  if (p.form === 'base') {
    turned(near, [[0, v + .004], [.12 * k, v + .004]].reverse(), 8, tint(col, .4), { flat: true });
    out.solid(at.x, at.z, .55 * k, at.y + v); return;
  }
  yield;
  v = SHAFT[p.form](far, near, { ...o, y: v });
  // lotus stone under the fire box
  stack(far, 8, [[.2 * k, v], [.36 * k, v + .15 * k], [.43 * k, v + .2 * k], [.43 * k, v + .26 * k]], worn(col, seed, 5));
  lotus(near, v, .2 * k, 8, .19 * k, .17 * k, col); v += .26 * k;
  yield;
  const r = (p.form === 'drum' ? .34 : .31) * k;
  prism(near, 8, r * 1.12, v, .04 * k, tint(col, .97));
  v = fireBox(far, near, { y: v + .03 * k, r, h: .48 * k, every: p.every, kings: p.kings, col, seed });
  yield;
  const top = cover(far, near, { y: v, r, ears: p.ears ? .16 * k : 0, rich: p.form === 'drum', col, seed });
  out.solid(at.x, at.z, .52 * k, at.y + top);
  if (p.stairs) stairs(far, out, at, col);
}

// Ground stone, eight sided foot with panels, lying lotus.
function lotusFoot(far, near, { y, k, col, seed }) {
  groundStone(far, .54 * k, y, .1 * k, worn(col, seed, 1, .4)); let v = y + .1 * k;
  prism(far, 8, .5 * k, v, .16 * k, worn(col, seed, 2, .2));
  for (let i = 0; i < 8; i++) ansang(near, facePlane(8, i, flatOf(8, .5 * k)), v + .03 * k, faceOf(8, .5 * k) * .74, .11 * k, col);
  v += .16 * k;
  stack(far, 8, [[.44 * k, v], [.42 * k, v + .06 * k], [.24 * k, v + .17 * k], [.22 * k, v + .2 * k]], worn(col, seed, 3));
  lotus(near, v + .18 * k, .23 * k, 8, -.17 * k, .19 * k, col);
  return v + .2 * k;
}

// Shafts: each draws from y up and returns its top.
const SHAFT = {
  plain(far, near, { y, k, col, seed }) {
    const h = (.95 + .25 * hash(seed, 43)) * k;
    stack(far, 8, [[.175 * k, y], [.155 * k, y + h]], worn(col, seed, 4));
    return y + h;
  },
  // two flaring ends and a drum between bands in the middle, like a janggu standing up with a thick waist
  drum(far, near, { y, k, col, seed }) {
    const h = 1.15 * k, c = worn(col, seed, 4), at = L => L.map(([r, v]) => [r * k, y + v * h]);
    turned(far, at([[.29, 0], [.27, .07], [.2, .1], [.17, .3], [.21, .34], [.27, .37], [.3, .44], [.3, .56], [.27, .63], [.21, .66], [.17, .7], [.2, .9], [.27, .93], [.29, 1]]), 10, c);
    for (const v of [.4, .6]) turned(near, at([[.29, v - .02], [.325, v], [.29, v + .02]]), 10, tint(c, 1.06));
    for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; near.box(sin(a) * .3 * k, y + .46 * h, cos(a) * .3 * k, .09 * k, .08 * h, .04 * k, tint(c, 1.1), { yaw: a, taper: .6 }); }
    return y + h;
  },
  // a dragon climbs round the shaft through clouds
  dragon(far, near, { y, k, col, seed }) {
    const h = 1.02 * k, n = 16, at = i => { const a = i / n * 4 * PI; return [sin(a) * .18 * k, y + h * (.06 + .84 * i / n), cos(a) * .18 * k]; };
    stack(far, 8, [[.17 * k, y], [.16 * k, y + h]], worn(col, seed, 4));
    for (let i = 0; i < n; i++) near.bar(at(i), at(i + 1), (.038 + .024 * sin(i / n * PI)) * k, (.038 + .024 * sin((i + 1) / n * PI)) * k, 5, tint(col, i % 2 ? 1.04 : 1.12));
    for (let i = 1; i < n; i += 3) { const [x, v, z] = at(i + .5 + n / 4); near.rock(-x * .9, v - .12 * h, -z * .9, .08 * k, .05 * k, .08 * k, tint(col, 1.06), { seed: i, sunk: .5, sides: 5, rows: 1 }); }
    const [x, v, z] = at(n);
    near.rock(x, v, z, .085 * k, .08 * k, .085 * k, tint(col, 1.1), { rough: .3, sunk: .4, sides: 6, rows: 2 });
    return y + h;
  },
  lions(far, near, { y, k, col }) {
    twinLions(far, near, y, 1.12 * k, col);
    return y + 1.1 * k;
  },
};

// Square lantern: block, thick square shaft, slab, four posts, square roof.
function square(far, near, { y, k, col, seed }) {
  groundStone(far, .5 * k, y, .16 * k, worn(col, seed, 1, .4)); let v = y + .16 * k;
  stack(far, 4, [[.6 * k, v], [.6 * k, v + .12 * k], [.36 * k, v + .24 * k]], worn(col, seed, 2)); v += .24 * k;
  prism(far, 4, .27 * k, v, .95 * k, worn(col, seed, 3)); v += .95 * k;
  stack(far, 4, [[.3 * k, v], [.52 * k, v + .14 * k], [.52 * k, v + .24 * k]], worn(col, seed, 4)); v += .24 * k;
  v = openBox(far, { y: v, half: .3 * k, h: .48 * k, col, seed });
  return cover(far, near, { sides: 4, y: v, r: .44 * k, over: 1.75, steep: .3, col, seed });
}

// Grave lantern: a squat table shaped foot, a square box with an opening in front and behind, a steep square roof.
function grave(far, near, { y, k, col, seed }) {
  groundStone(far, .44 * k, y, .1 * k, worn(col, seed, 1, .4)); let v = y + .1 * k;
  stack(far, 4, [[.54 * k, v], [.54 * k, v + .14 * k], [.4 * k, v + .24 * k], [.4 * k, v + .6 * k], [.55 * k, v + .72 * k], [.55 * k, v + .84 * k]], worn(col, seed, 2));
  for (let i = 0; i < 4; i++) ansang(near, facePlane(4, i, flatOf(4, .4 * k)), v + .29 * k, .36 * k, .27 * k, col);
  v = fireBox(far, near, { sides: 4, y: v + .84 * k, r: .46 * k, h: .46 * k, every: 2, col, seed });
  return cover(far, near, { sides: 4, y: v, r: .46 * k, over: 1.65, steep: .55, col, seed });
}

// The short flight of steps in front of the great lantern, for whoever lit the lamp.
function stairs(far, out, at, col) {
  const ground = max(0, at.ground(0, 1.15));
  steps(far, .5, ground - .1, ground + .8, .78, tint(col, .97), { rise: .23, tread: .19 });
  const [x, z] = at.at(0, 1.15);
  out.solid(x, z, .35, at.y + ground + .8);
}
